import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { Palette, Shadow } from '@/constants/theme';

import type { IoniconName } from './Chip';
import { PressableScale } from './PressableScale';

export interface IconButtonProps {
  icon: IoniconName;
  onPress: () => void;
  accessibilityLabel: string;
  /** light = white button on light bg; dark = translucent button over photos/forest */
  tone?: 'light' | 'dark';
  size?: number;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = 'light',
  size = 44,
}: Readonly<IconButtonProps>) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        tone === 'light' ? styles.light : styles.dark,
      ]}
    >
      <Ionicons name={icon} size={20} color={tone === 'light' ? Palette.ink : Palette.white} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  light: {
    backgroundColor: Palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Palette.line,
    ...Shadow.card,
  },
  dark: {
    backgroundColor: 'rgba(11, 42, 28, 0.45)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.25)',
  },
});
