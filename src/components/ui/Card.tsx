import { StyleSheet, View, ViewProps } from 'react-native';

import { Palette, Radius, Space } from '@/constants/theme';

export interface CardProps extends ViewProps {
  /** default = white, muted = grey fill, lime = accent, ink = the one dark card a screen may have */
  tone?: 'default' | 'muted' | 'lime' | 'ink';
  padded?: boolean;
}

/** Borderless, shadowless surface. Contrast with the grey background does the work. */
export function Card({ tone = 'default', padded = true, style, ...rest }: Readonly<CardProps>) {
  return <View {...rest} style={[styles.base, styles[tone], padded && styles.padded, style]} />;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  padded: {
    padding: Space.lg,
  },
  default: { backgroundColor: Palette.surface },
  muted: { backgroundColor: Palette.surfaceMuted },
  lime: { backgroundColor: Palette.lime },
  ink: { backgroundColor: Palette.ink },
});
