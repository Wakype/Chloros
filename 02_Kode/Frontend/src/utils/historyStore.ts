/**
 * Persistent local scan history store backed by localStorage
 * (`expo-sqlite/localStorage/install` on native, `window.localStorage` on web).
 *
 * Pure TypeScript (no react-native/expo imports) so it can be tested directly in Node.
 * Image persistence is delegated through a pluggable `ImageStorageAdapter`.
 */

import {
  KnowledgeGraphData,
  PredictionApiResponse,
  PredictionProbabilities,
} from '@/services/api';
import { isQuotaExceededError, storage } from './storage';

export const HISTORY_STORAGE_KEY = 'daunsehat:scan_history:v1';
export const MAX_HISTORY_ITEMS = 100;

export interface HistoryItem {
  id: string;
  createdAt: string; // ISO-8601 timestamp
  status: 'success' | 'low_confidence';
  predicted_label: string | null;
  candidate_label: string | null;
  confidence: number;
  message: string | null;
  probabilities: PredictionProbabilities;
  knowledge_graph: KnowledgeGraphData | null;
  imageUri: string;
  /** Only present on low_confidence items rejected for blur. */
  reason?: 'blurry';
}

export interface ImageStorageAdapter {
  persistImage(sourceUri: string, id: string): Promise<string>;
  deleteImage(uri: string): Promise<void>;
  clearAllImages(): Promise<void>;
}

const noopImageAdapter: ImageStorageAdapter = {
  async persistImage(sourceUri: string): Promise<string> {
    return sourceUri;
  },
  async deleteImage(): Promise<void> {},
  async clearAllImages(): Promise<void> {},
};

let imageAdapter: ImageStorageAdapter = noopImageAdapter;
let historyCache: HistoryItem[] | null = null;
const listeners = new Set<() => void>();

export function setImageStorageAdapter(adapter: ImageStorageAdapter): void {
  imageAdapter = adapter;
}

function isValidHistoryItem(value: unknown): value is HistoryItem {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.createdAt !== 'string') {
    return false;
  }
  if (obj.status !== 'success' && obj.status !== 'low_confidence') {
    return false;
  }
  if (typeof obj.confidence !== 'number' || !Number.isFinite(obj.confidence)) {
    return false;
  }
  if (!obj.probabilities || typeof obj.probabilities !== 'object') {
    return false;
  }
  return true;
}

function loadHistory(): HistoryItem[] {
  if (historyCache) return historyCache;
  const parsed = storage.getJson<unknown>(HISTORY_STORAGE_KEY, []);
  if (!Array.isArray(parsed)) {
    historyCache = [];
    return historyCache;
  }
  historyCache = parsed.filter(isValidHistoryItem);
  return historyCache;
}

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

function persistHistoryList(items: HistoryItem[]): boolean {
  try {
    storage.setJson(HISTORY_STORAGE_KEY, items);
    return true;
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return false;
    }
    return false;
  }
}

export function getScanHistory(): HistoryItem[] {
  return [...loadHistory()];
}

export async function addScanHistoryItem(
  sourceImageUri: string,
  result: PredictionApiResponse
): Promise<HistoryItem> {
  const id = `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  let storedImageUri = '';
  if (sourceImageUri) {
    try {
      storedImageUri = await imageAdapter.persistImage(sourceImageUri, id);
    } catch {
      storedImageUri = sourceImageUri;
    }
  }

  const newItem: HistoryItem =
    result.status === 'success'
      ? {
          id,
          createdAt: new Date().toISOString(),
          status: 'success',
          predicted_label: result.predicted_label,
          candidate_label: null,
          confidence: result.confidence,
          message: null,
          probabilities: { ...result.probabilities },
          knowledge_graph: result.knowledge_graph
            ? { ...result.knowledge_graph }
            : null,
          imageUri: storedImageUri,
        }
      : {
          id,
          createdAt: new Date().toISOString(),
          status: 'low_confidence',
          predicted_label: null,
          candidate_label: result.candidate_label,
          confidence: result.confidence,
          message: result.message,
          probabilities: { ...result.probabilities },
          knowledge_graph: null,
          imageUri: storedImageUri,
          ...(result.reason ? { reason: result.reason } : {}),
        };

  const current = loadHistory();
  const combined = [newItem, ...current];
  const evicted = combined.slice(MAX_HISTORY_ITEMS);
  const next = combined.slice(0, MAX_HISTORY_ITEMS);

  let saved = persistHistoryList(next);
  if (!saved && newItem.imageUri) {
    // Retry without embedding large imageUri (e.g. Web data URL hitting localStorage quota)
    newItem.imageUri = '';
    saved = persistHistoryList(next);
  }
  if (!saved && next.length > 1) {
    // Last resort: drop oldest entries until persistence succeeds
    const trimmed = [...next];
    while (!saved && trimmed.length > 1) {
      const removed = trimmed.pop();
      if (removed?.imageUri) {
        await imageAdapter.deleteImage(removed.imageUri).catch(() => {});
      }
      saved = persistHistoryList(trimmed);
    }
    historyCache = trimmed;
  } else {
    historyCache = next;
  }

  for (const oldItem of evicted) {
    if (oldItem.imageUri) {
      await imageAdapter.deleteImage(oldItem.imageUri).catch(() => {});
    }
  }

  notifyListeners();
  return newItem;
}

export async function removeScanHistoryItem(id: string): Promise<void> {
  const current = loadHistory();
  const target = current.find((item) => item.id === id);
  if (!target) return;

  const next = current.filter((item) => item.id !== id);
  historyCache = next;
  persistHistoryList(next);

  if (target.imageUri) {
    await imageAdapter.deleteImage(target.imageUri).catch(() => {});
  }

  notifyListeners();
}

export async function clearScanHistory(): Promise<void> {
  historyCache = [];
  storage.removeItem(HISTORY_STORAGE_KEY);
  await imageAdapter.clearAllImages().catch(() => {});
  notifyListeners();
}

export function subscribeScanHistory(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function historyItemToAnalysisResult(
  item: HistoryItem
): PredictionApiResponse {
  if (item.status === 'success') {
    return {
      status: 'success',
      predicted_label: item.predicted_label ?? 'Tidak Diketahui',
      confidence: item.confidence,
      probabilities: { ...item.probabilities },
      knowledge_graph: item.knowledge_graph ? { ...item.knowledge_graph } : null,
    };
  }

  return {
    status: 'low_confidence',
    predicted_label: null,
    candidate_label: item.candidate_label ?? 'Tidak Diketahui',
    confidence: item.confidence,
    message:
      item.message ??
      'Citra kurang jelas atau tidak dikenali. Silakan foto ulang.',
    probabilities: { ...item.probabilities },
    knowledge_graph: null,
    ...(item.reason === 'blurry' ? { reason: item.reason } : {}),
  };
}

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatHistoryDate(isoDate: string, now: Date = new Date()): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';

  const timeStr = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;

  if (isSameCalendarDay(date, now)) {
    return `Hari ini, ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameCalendarDay(date, yesterday)) {
    return `Kemarin, ${timeStr}`;
  }

  const month = MONTH_SHORT_ID[date.getMonth()] ?? '';
  return `${date.getDate()} ${month}, ${timeStr}`;
}

export function resetHistoryCacheForTesting(): void {
  historyCache = null;
  listeners.clear();
}
