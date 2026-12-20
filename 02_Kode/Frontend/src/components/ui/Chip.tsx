import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text } from 'react-native';

import { Font, Palette, Radius } from '@/constants/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export interface ChipProps {
  label: string;
  active?: boolean;
  icon?: IoniconName;
  /** A real-world glyph (e.g. 🌽) shown before the label */
  emoji?: string;
  /** Optional count shown after the label */
  count?: number;
  onPress?: () => void;
}

/** Filter chip: white when idle, black when active. No borders. */
export function Chip({ label, active = false, icon, emoji, count, onPress }: Readonly<ChipProps>) {
  const fg = active ? Palette.white : Palette.ink;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, { backgroundColor: active ? Palette.ink : Palette.surface }]}
    >
      {emoji ? (
        <Text style={styles.emoji} allowFontScaling={false}>
          {emoji}
        </Text>
      ) : icon ? (
        <Ionicons name={icon} size={15} color={fg} />
      ) : null}
      <AppText style={styles.text} color={fg}>
        {label}
      </AppText>
      {count !== undefined ? (
        <AppText style={styles.text} color={active ? 'rgba(255,255,255,0.55)' : Palette.muted}>
          {count}
        </AppText>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: Radius.pill,
  },
  emoji: {
    fontSize: 15,
    lineHeight: 19,
  },
  text: {
    fontFamily: Font.medium,
    fontSize: 13.5,
  },
});
