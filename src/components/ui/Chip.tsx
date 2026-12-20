import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { Font, Palette, Radius } from '@/constants/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export interface ChipProps {
  label: string;
  active?: boolean;
  icon?: IoniconName;
  onPress?: () => void;
}

export function Chip({ label, active = false, icon, onPress }: Readonly<ChipProps>) {
  const fg = active ? Palette.white : Palette.inkSoft;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active ? styles.active : styles.idle]}
    >
      {icon ? <Ionicons name={icon} size={14} color={active ? Palette.lime : Palette.muted} /> : null}
      <AppText style={styles.text} color={fg}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  idle: {
    backgroundColor: Palette.surface,
    borderColor: Palette.line,
  },
  active: {
    backgroundColor: Palette.forest,
    borderColor: Palette.forest,
  },
  text: {
    fontFamily: Font.semibold,
    fontSize: 13,
  },
});
