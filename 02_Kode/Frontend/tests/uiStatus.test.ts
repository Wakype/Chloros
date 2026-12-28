import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { HistoryItem } from '../src/utils/historyStore';
import { getGreeting, getHistoryDisplay, getHistoryStats, getItemTone, toneColors } from '../src/utils/uiStatus';

function at(hour: number): Date {
  const d = new Date(2026, 11, 20, hour, 15, 0);
  return d;
}

function item(partial: Partial<HistoryItem>): HistoryItem {
  return {
    id: Math.random().toString(36).slice(2),
    createdAt: new Date().toISOString(),
    status: 'success',
    predicted_label: 'Bercak Daun',
    candidate_label: null,
    confidence: 0.9,
    message: null,
    probabilities: {},
    knowledge_graph: null,
    imageUri: '',
    ...partial,
  };
}

describe('getGreeting', () => {
  it('maps hours to Indonesian greetings', () => {
    assert.equal(getGreeting(at(6)), 'Selamat pagi');
    assert.equal(getGreeting(at(12)), 'Selamat siang');
    assert.equal(getGreeting(at(16)), 'Selamat sore');
    assert.equal(getGreeting(at(21)), 'Selamat malam');
    assert.equal(getGreeting(at(2)), 'Selamat malam');
  });
});

describe('getHistoryStats', () => {
  it('returns zeros for empty history', () => {
    assert.deepEqual(getHistoryStats([]), { total: 0, healthy: 0, detected: 0, uncertain: 0 });
  });

  it('counts healthy, detected and uncertain items', () => {
    const stats = getHistoryStats([
      item({ predicted_label: 'Tomat Sehat' }),
      item({ predicted_label: 'Hawar Daun' }),
      item({ predicted_label: 'Karat Daun' }),
      item({ status: 'low_confidence', predicted_label: null, candidate_label: 'Hawar Daun' }),
    ]);
    assert.deepEqual(stats, { total: 4, healthy: 1, detected: 2, uncertain: 1 });
  });
});

describe('getItemTone', () => {
  it('maps status to tone', () => {
    assert.equal(getItemTone(item({ status: 'low_confidence', predicted_label: null })), 'warning');
    assert.equal(getItemTone(item({ predicted_label: 'Daun Sehat' })), 'healthy');
    assert.equal(getItemTone(item({ predicted_label: 'Bercak Daun' })), 'danger');
  });
});

describe('toneColors', () => {
  it('returns fg/bg/solid for every tone', () => {
    for (const tone of ['healthy', 'danger', 'warning', 'neutral'] as const) {
      const c = toneColors(tone);
      assert.match(c.fg, /^#/);
      assert.match(c.bg, /^#/);
      assert.match(c.solid, /^#/);
    }
  });
});

describe('getHistoryDisplay', () => {
  it('formats a detected disease with plant name from the knowledge graph', () => {
    const d = getHistoryDisplay(
      item({ predicted_label: 'Bercak_Daun', confidence: 0.694, knowledge_graph: { penyakit: 'Bercak Daun', tanaman: 'Tomat' } })
    );
    assert.equal(d.tone, 'danger');
    assert.equal(d.statusLabel, 'Terdeteksi');
    assert.equal(d.title, 'Bercak Daun');
    assert.equal(d.plantName, 'Tomat');
    assert.equal(d.confidencePct, 69);
  });

  it('labels healthy and low-confidence items', () => {
    assert.equal(getHistoryDisplay(item({ predicted_label: 'Sehat', confidence: 1 })).statusLabel, 'Sehat');
    const low = getHistoryDisplay(
      item({ status: 'low_confidence', predicted_label: null, candidate_label: 'Potato___Late_blight', confidence: 0.42 })
    );
    assert.equal(low.statusLabel, 'Kurang yakin');
    assert.equal(low.title, 'Dugaan: Potato Late blight');
    assert.equal(low.plantName, null);
  });

  it('hides the score for blurry photos', () => {
    const d = getHistoryDisplay(
      item({ status: 'low_confidence', predicted_label: null, candidate_label: 'sehat', confidence: 0.95, reason: 'blurry' })
    );
    assert.equal(d.title, 'Foto buram');
    assert.equal(d.statusLabel, 'Perlu foto ulang');
    assert.equal(d.confidencePct, null);
  });

  it('falls back when labels are missing and clamps confidence', () => {
    const d = getHistoryDisplay(item({ status: 'low_confidence', predicted_label: null, candidate_label: null, confidence: 7 }));
    assert.equal(d.title, 'Tidak dikenali');
    assert.equal(d.confidencePct, 100);
  });
});
