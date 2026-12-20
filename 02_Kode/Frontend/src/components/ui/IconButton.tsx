import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { Palette } from '@/constants/theme';

import type { IoniconName } from './Chip';
import { PressableScale } from './PressableScale';

export type IconButtonTone = 'surface' | 'muted' | 'glass' | 'ink' | 'lime';

export interface IconButtonProps {
  icon: IoniconName;
  onPress: () => void;
  accessibilityLabel: string;
  /** surface = white on grey bg, muted = grey on white, glass = over photos, ink/lime = filled */
  tone?: IconButtonTone;
  size?: number;
  iconColor?: string;
}

const TONES: Record<IconButtonTone, { bg: string; fg: string }> = {
  surface: { bg: Palette.surface, fg: Palette.ink },
  muted: { bg: Palette.surfaceMuted, fg: Palette.ink },
  glass: { bg: 'rgba(18,21,18,0.35)', fg: Palette.white },
  ink: { bg: Palette.ink, fg: Palette.white },
  lime: { bg: Palette.lime, fg: Palette.ink },
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = 'surface',
  size = 44,
  iconColor,
}: Readonly<IconButtonProps>) {
  const t = TONES[tone];
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.base, { width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg }]}
    >
      <Ionicons name={icon} size={Math.round(size * 0.43)} color={iconColor ?? t.fg} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
