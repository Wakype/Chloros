import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/theme';

import type { IoniconName } from './Chip';

export interface IconCircleProps {
  icon?: IoniconName;
  /** A real-world glyph (e.g. 🌾) instead of a line icon */
  emoji?: string;
  size?: number;
  /** default = grey circle + ink icon; danger = soft red; lime = accent */
  tone?: 'default' | 'danger' | 'lime' | 'onSurfaceMuted';
}

const TONES = {
  default: { bg: Palette.surfaceMuted, fg: Palette.ink },
  onSurfaceMuted: { bg: Palette.surface, fg: Palette.ink },
  danger: { bg: Palette.dangerSoft, fg: Palette.danger },
  lime: { bg: Palette.lime, fg: Palette.ink },
} as const;

/** Leading icon (or emoji) used by list rows. Always a circle, always the same greys. */
export function IconCircle({ icon, emoji, size = 40, tone = 'default' }: Readonly<IconCircleProps>) {
  const t = TONES[tone];
  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg }]}>
      {emoji ? (
        <Text style={{ fontSize: Math.round(size * 0.5), lineHeight: Math.round(size * 0.62) }} allowFontScaling={false}>
          {emoji}
        </Text>
      ) : icon ? (
        <Ionicons name={icon} size={Math.round(size * 0.45)} color={t.fg} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
