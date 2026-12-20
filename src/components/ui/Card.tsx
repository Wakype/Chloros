import { StyleSheet, View, ViewProps } from 'react-native';

import { Palette, Radius, Shadow, Space } from '@/constants/theme';

export interface CardProps extends ViewProps {
  tone?: 'default' | 'muted' | 'forest';
  padded?: boolean;
}

export function Card({ tone = 'default', padded = true, style, ...rest }: Readonly<CardProps>) {
  return (
    <View
      {...rest}
      style={[styles.base, styles[tone], padded && styles.padded, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  padded: {
    padding: Space.lg,
  },
  default: {
    backgroundColor: Palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Palette.line,
    ...Shadow.card,
  },
  muted: {
    backgroundColor: Palette.surfaceMuted,
  },
  forest: {
    backgroundColor: Palette.forest,
    ...Shadow.float,
  },
});
