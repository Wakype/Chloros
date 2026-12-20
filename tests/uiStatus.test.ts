import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { HistoryItem } from '../src/utils/historyStore';
import { getGreeting, getHistoryStats, getItemTone, toneColors } from '../src/utils/uiStatus';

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
