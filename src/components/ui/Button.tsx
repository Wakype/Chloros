import { Ionicons } from '@expo/vector-icons';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { Font, Palette, Radius } from '@/constants/theme';

import { AppText } from './AppText';
import type { IoniconName } from './Chip';
import { PressableScale } from './PressableScale';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'light';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IoniconName;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const VARIANTS: Record<ButtonVariant, { bg: string; fg: string }> = {
  /** black pill — the main action of a screen */
  primary: { bg: Palette.ink, fg: Palette.white },
  /** lime pill — scan actions */
  accent: { bg: Palette.lime, fg: Palette.ink },
  secondary: { bg: Palette.surfaceMuted, fg: Palette.ink },
  ghost: { bg: 'transparent', fg: Palette.ink },
  danger: { bg: Palette.dangerSoft, fg: Palette.danger },
  /** white pill on coloured cards */
  light: { bg: Palette.surface, fg: Palette.ink },
};

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  size = 'md',
  disabled,
  style,
  accessibilityLabel,
}: Readonly<ButtonProps>) {
  const v = VARIANTS[variant];
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.base,
        size === 'lg' && styles.lg,
        { backgroundColor: v.bg },
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={v.fg} /> : null}
      <AppText style={styles.text} color={v.fg} numberOfLines={1}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: Radius.pill,
  },
  lg: {
    minHeight: 56,
    paddingHorizontal: 24,
  },
  disabled: {
    opacity: 0.45,
  },
  text: {
    fontFamily: Font.semibold,
    fontSize: 15,
  },
});
