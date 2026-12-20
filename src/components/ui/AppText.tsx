import { StyleSheet, Text, TextProps } from 'react-native';

import { Font, Palette } from '@/constants/theme';

export type TextVariant =
  | 'display'
  | 'number'
  | 'title'
  | 'heading'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'label';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
}

/** The only text component screens should use. Weights stop at semibold. */
export function AppText({ variant = 'body', color, style, ...rest }: Readonly<AppTextProps>) {
  return <Text {...rest} style={[styles[variant], color ? { color } : null, style]} />;
}

const styles = StyleSheet.create({
  /** Page titles (two lines: ink + muted) */
  display: {
    fontFamily: Font.medium,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -1,
    color: Palette.ink,
  },
  /** Hero figures: confidence %, counters */
  number: {
    fontFamily: Font.medium,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.6,
    color: Palette.ink,
  },
  title: {
    fontFamily: Font.medium,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.6,
    color: Palette.ink,
  },
  heading: {
    fontFamily: Font.semibold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    color: Palette.ink,
  },
  body: {
    fontFamily: Font.regular,
    fontSize: 14.5,
    lineHeight: 21,
    color: Palette.inkSoft,
  },
  bodyStrong: {
    fontFamily: Font.medium,
    fontSize: 14.5,
    lineHeight: 21,
    color: Palette.ink,
  },
  caption: {
    fontFamily: Font.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: Palette.muted,
  },
  /** Small muted labels above values ("Kemungkinan", section group names) */
  label: {
    fontFamily: Font.medium,
    fontSize: 12.5,
    lineHeight: 16,
    color: Palette.muted,
  },
});
