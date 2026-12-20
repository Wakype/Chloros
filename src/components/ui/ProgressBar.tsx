import { StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';

export interface ProgressBarProps {
  /** 0..1 */
  value: number;
  color?: string;
  height?: number;
  trackColor?: string;
}

/** Slim bar used for confidence and probabilities. */
export function ProgressBar({ value, color = Palette.ink, height = 4, trackColor = Palette.surfaceMuted }: Readonly<ProgressBarProps>) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)) * 100;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor }]}>
      <View style={[styles.fill, { width: `${pct}%`, borderRadius: height / 2, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
