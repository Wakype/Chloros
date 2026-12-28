import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
  PredictionLowConfidenceResponse,
  PredictionSuccessResponse,
} from '../src/services/api';
import {
  addScanHistoryItem,
  clearScanHistory,
  formatHistoryDate,
  getScanHistory,
  HISTORY_STORAGE_KEY,
  historyItemToAnalysisResult,
  ImageStorageAdapter,
  removeScanHistoryItem,
  resetHistoryCacheForTesting,
  setImageStorageAdapter,
  subscribeScanHistory,
} from '../src/utils/historyStore';
import {
  KeyValueStorage,
  resetStorageAdapter,
  setStorageAdapter,
} from '../src/utils/storage';

function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  data: Map<string, string>;
} {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

function createMockImageAdapter(): ImageStorageAdapter & {
  persisted: string[];
  deleted: string[];
  clearedCount: number;
} {
  const persisted: string[] = [];
  const deleted: string[] = [];
  let clearedCount = 0;

  return {
    persisted,
    deleted,
    get clearedCount() {
      return clearedCount;
    },
    async persistImage(_sourceUri: string, id: string) {
      const target = `file:///doc/scan-history/${id}.jpg`;
      persisted.push(target);
      return target;
    },
    async deleteImage(uri: string) {
      deleted.push(uri);
    },
    async clearAllImages() {
      clearedCount += 1;
    },
  };
}

const sampleSuccess: PredictionSuccessResponse = {
  status: 'success',
  predicted_label: 'Bercak Daun',
  confidence: 0.9412,
  probabilities: {
    'Bercak Daun': 0.9412,
    'Hawar Daun': 0.0315,
    Sehat: 0.0273,
  },
  knowledge_graph: {
    penyakit: 'Bercak Daun',
    penyebab: ['Cercospora'],
    penanganan: ['Fungisida'],
  },
};

const sampleLowConfidence: PredictionLowConfidenceResponse = {
  status: 'low_confidence',
  predicted_label: null,
  candidate_label: 'Bercak Daun',
  confidence: 0.4218,
  message: 'Citra kurang jelas atau tidak dikenali. Silakan foto ulang.',
  probabilities: {
    'Bercak Daun': 0.4218,
    'Hawar Daun': 0.3105,
    Sehat: 0.2677,
  },
  knowledge_graph: null,
};

describe('historyStore', () => {
  beforeEach(() => {
    resetStorageAdapter();
    resetHistoryCacheForTesting();
  });

  it('starts completely empty with zero dummy items', () => {
    const storage = createMemoryStorage();
    setStorageAdapter(storage);
    setImageStorageAdapter(createMockImageAdapter());
    resetHistoryCacheForTesting();

    assert.deepEqual(getScanHistory(), []);
  });

  it('persists success and low_confidence items to storage and survives cache reset', async () => {
    const storage = createMemoryStorage();
    const imgAdapter = createMockImageAdapter();
    setStorageAdapter(storage);
    setImageStorageAdapter(imgAdapter);
    resetHistoryCacheForTesting();

    const first = await addScanHistoryItem('file:///cache/1.jpg', sampleSuccess);
    const second = await addScanHistoryItem(
      'file:///cache/2.jpg',
      sampleLowConfidence
    );

    assert.equal(imgAdapter.persisted.length, 2);
    assert.equal(first.imageUri, `file:///doc/scan-history/${first.id}.jpg`);
    assert.equal(second.status, 'low_confidence');
    assert.equal(second.candidate_label, 'Bercak Daun');

    assert.ok(storage.data.has(HISTORY_STORAGE_KEY));

    resetHistoryCacheForTesting();
    const hydrated = getScanHistory();
    assert.equal(hydrated.length, 2);
    assert.equal(hydrated[0].status, 'low_confidence');
    assert.equal(hydrated[1].status, 'success');
    assert.equal(hydrated[1].predicted_label, 'Bercak Daun');
  });

  it('keeps the blurry reason after a cache reset and when reopened', async () => {
    setStorageAdapter(createMemoryStorage());
    await addScanHistoryItem('', { ...sampleLowConfidence, reason: 'blurry' });
    resetHistoryCacheForTesting();

    const [saved] = getScanHistory();
    assert.equal(saved.reason, 'blurry');
    const reopened = historyItemToAnalysisResult(saved);
    assert.ok(reopened.status === 'low_confidence');
    assert.equal(reopened.reason, 'blurry');
  });

  it('recovers safely to [] when localStorage contains corrupted JSON', () => {
    const storage = createMemoryStorage({
      [HISTORY_STORAGE_KEY]: 'not-json{{{',
    });
    setStorageAdapter(storage);
    resetHistoryCacheForTesting();

    assert.deepEqual(getScanHistory(), []);
  });

  it('removes a single item and deletes its persisted image', async () => {
    const storage = createMemoryStorage();
    const imgAdapter = createMockImageAdapter();
    setStorageAdapter(storage);
    setImageStorageAdapter(imgAdapter);
    resetHistoryCacheForTesting();

    const first = await addScanHistoryItem('file:///cache/1.jpg', sampleSuccess);
    const second = await addScanHistoryItem(
      'file:///cache/2.jpg',
      sampleLowConfidence
    );

    await removeScanHistoryItem(first.id);

    const remaining = getScanHistory();
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].id, second.id);
    assert.deepEqual(imgAdapter.deleted, [first.imageUri]);
  });

  it('clears all history items and clears all persisted images', async () => {
    const storage = createMemoryStorage();
    const imgAdapter = createMockImageAdapter();
    setStorageAdapter(storage);
    setImageStorageAdapter(imgAdapter);
    resetHistoryCacheForTesting();

    let notifications = 0;
    const unsub = subscribeScanHistory(() => {
      notifications += 1;
    });

    await addScanHistoryItem('file:///cache/1.jpg', sampleSuccess);
    await clearScanHistory();
    unsub();

    assert.deepEqual(getScanHistory(), []);
    assert.equal(imgAdapter.clearedCount, 1);
    assert.equal(notifications, 2);
  });

  it('handles QuotaExceededError gracefully when saving imageUri', async () => {
    let calls = 0;
    const map = new Map<string, string>();
    const quotaStorage: KeyValueStorage = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => {
        calls += 1;
        if (v.includes('data:image/jpeg;base64,')) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        map.set(k, v);
      },
      removeItem: (k) => {
        map.delete(k);
      },
    };
    setStorageAdapter(quotaStorage);
    setImageStorageAdapter({
      persistImage: async () => 'data:image/jpeg;base64,HUGE',
      deleteImage: async () => {},
      clearAllImages: async () => {},
    });
    resetHistoryCacheForTesting();

    const saved = await addScanHistoryItem('blob:http://localhost/1', sampleSuccess);
    assert.equal(saved.imageUri, '');
    assert.ok(calls >= 2);
    assert.equal(getScanHistory().length, 1);
  });

  it('caps stored history at 100 items and deletes evicted image files', async () => {
    const storage = createMemoryStorage();
    const imgAdapter = createMockImageAdapter();
    setStorageAdapter(storage);
    setImageStorageAdapter(imgAdapter);
    resetHistoryCacheForTesting();

    for (let i = 0; i < 101; i += 1) {
      await addScanHistoryItem(`file:///cache/${i}.jpg`, sampleSuccess);
    }

    const list = getScanHistory();
    assert.equal(list.length, 100);
    assert.equal(imgAdapter.deleted.length, 1);
  });

  it('formats history dates for today, yesterday, and older dates', () => {
    const now = new Date('2026-12-20T15:30:00');
    const todayIso = new Date('2026-12-20T09:05:00').toISOString();
    const yesterdayIso = new Date('2026-12-19T14:20:00').toISOString();
    const olderIso = new Date('2026-09-26T08:15:00').toISOString();

    assert.match(formatHistoryDate(todayIso, now), /^Hari ini, 09[:.]05$/);
    assert.match(formatHistoryDate(yesterdayIso, now), /^Kemarin, 14[:.]20$/);
    assert.match(formatHistoryDate(olderIso, now), /26.*08[:.]15/);
  });

  it('converts history items back to PredictionApiResponse accurately', async () => {
    const storage = createMemoryStorage();
    setStorageAdapter(storage);
    setImageStorageAdapter(createMockImageAdapter());
    resetHistoryCacheForTesting();

    const okItem = await addScanHistoryItem('file:///cache/1.jpg', sampleSuccess);
    const lowItem = await addScanHistoryItem(
      'file:///cache/2.jpg',
      sampleLowConfidence
    );

    assert.deepEqual(historyItemToAnalysisResult(okItem), sampleSuccess);
    assert.deepEqual(historyItemToAnalysisResult(lowItem), sampleLowConfidence);
  });
});
