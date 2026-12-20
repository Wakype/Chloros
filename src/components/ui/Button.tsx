import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, StyleProp, ViewStyle } from 'react-native';

import { Font, Palette, Radius } from '@/constants/theme';

import { AppText } from './AppText';
import type { IoniconName } from './Chip';
import { PressableScale } from './PressableScale';

export type ButtonVariant = 'primary' | 'lime' | 'outline' | 'ghostDark' | 'danger';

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

const VARIANTS: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: Palette.forest, fg: Palette.white },
  lime: { bg: Palette.lime, fg: Palette.forestDeep },
  outline: { bg: Palette.surface, fg: Palette.ink, border: Palette.line },
  ghostDark: { bg: 'rgba(255,255,255,0.12)', fg: Palette.white, border: 'rgba(255,255,255,0.22)' },
  danger: { bg: Palette.dangerSoft, fg: Palette.danger },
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
        v.border ? { borderWidth: 1, borderColor: v.border } : null,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={size === 'lg' ? 19 : 17} color={v.fg} /> : null}
      <AppText style={[styles.text, size === 'lg' && styles.textLg]} color={v.fg} numberOfLines={1}>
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
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: Radius.pill,
  },
  lg: {
    minHeight: 54,
    paddingHorizontal: 22,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontFamily: Font.bold,
    fontSize: 14.5,
  },
  textLg: {
    fontSize: 15.5,
  },
});
