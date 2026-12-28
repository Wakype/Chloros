/**
 * Pure presentation helpers shared by screens (no react-native imports).
 */
import { Palette } from '@/constants/palette';

import type { HistoryItem } from './historyStore';
import { formatPredictionLabel, isHealthyLabel, parseKnowledgeGraph } from './knowledgeGraph';

export type StatusTone = 'healthy' | 'danger' | 'warning' | 'neutral';

export interface ToneColors {
  /** Foreground (text / icon) color */
  fg: string;
  /** Soft tinted background */
  bg: string;
  /** Solid fill (bars, dots) */
  solid: string;
}

const TONES: Record<StatusTone, ToneColors> = {
  healthy: { fg: Palette.healthy, bg: Palette.healthySoft, solid: Palette.healthy },
  danger: { fg: Palette.danger, bg: Palette.dangerSoft, solid: Palette.danger },
  warning: { fg: Palette.warning, bg: Palette.warningSoft, solid: '#E39B1B' },
  neutral: { fg: Palette.inkSoft, bg: Palette.surfaceMuted, solid: Palette.muted },
};

export function toneColors(tone: StatusTone): ToneColors {
  return TONES[tone];
}

export function getGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h >= 4 && h <= 10) return 'Selamat pagi';
  if (h >= 11 && h <= 14) return 'Selamat siang';
  if (h >= 15 && h <= 17) return 'Selamat sore';
  return 'Selamat malam';
}

export function getItemTone(item: HistoryItem): StatusTone {
  if (item.status === 'low_confidence') return 'warning';
  return isHealthyLabel(item.predicted_label) ? 'healthy' : 'danger';
}

export interface HistoryStats {
  total: number;
  healthy: number;
  detected: number;
  uncertain: number;
}

export function getHistoryStats(items: readonly HistoryItem[]): HistoryStats {
  const stats: HistoryStats = { total: items.length, healthy: 0, detected: 0, uncertain: 0 };
  for (const item of items) {
    const tone = getItemTone(item);
    if (tone === 'warning') stats.uncertain += 1;
    else if (tone === 'healthy') stats.healthy += 1;
    else stats.detected += 1;
  }
  return stats;
}

export const STATUS_LABELS: Record<StatusTone, string> = {
  healthy: 'Sehat',
  danger: 'Terdeteksi',
  warning: 'Kurang yakin',
  neutral: 'Tidak diketahui',
};

export interface HistoryDisplay {
  tone: StatusTone;
  statusLabel: string;
  title: string;
  plantName: string | null;
  /** 0..100, rounded; null when the score is not meaningful (blurry photo) */
  confidencePct: number | null;
}

/** Everything a history row needs to render, derived in one place. */
export function getHistoryDisplay(item: HistoryItem): HistoryDisplay {
  const tone = getItemTone(item);
  const confidencePct = Math.round(
    Math.max(0, Math.min(1, Number.isFinite(item.confidence) ? item.confidence : 0)) * 100
  );

  if (item.status === 'low_confidence' && item.reason === 'blurry') {
    return {
      tone,
      statusLabel: 'Perlu foto ulang',
      title: 'Foto buram',
      plantName: null,
      confidencePct: null,
    };
  }

  if (tone === 'warning') {
    const candidate = formatPredictionLabel(item.candidate_label);
    return {
      tone,
      statusLabel: STATUS_LABELS.warning,
      title: candidate ? `Dugaan: ${candidate}` : 'Tidak dikenali',
      plantName: null,
      confidencePct,
    };
  }

  const kg = parseKnowledgeGraph(item.knowledge_graph);
  const label = formatPredictionLabel(item.predicted_label);
  return {
    tone,
    statusLabel: STATUS_LABELS[tone],
    title: kg.diseaseName && tone === 'danger' ? kg.diseaseName : label || STATUS_LABELS[tone],
    plantName: kg.plantName || null,
    confidencePct,
  };
}
