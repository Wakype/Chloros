/**
 * Pure presentation helpers shared by screens (no react-native imports).
 */
import { Palette } from '@/constants/palette';

import type { HistoryItem } from './historyStore';
import { isHealthyLabel } from './knowledgeGraph';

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
