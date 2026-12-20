import { StyleSheet, Text, TextProps } from 'react-native';

import { Font, Palette } from '@/constants/theme';

export type TextVariant =
  | 'display'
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

export function AppText({ variant = 'body', color, style, ...rest }: Readonly<AppTextProps>) {
  return <Text {...rest} style={[styles[variant], color ? { color } : null, style]} />;
}

const styles = StyleSheet.create({
  display: {
    fontFamily: Font.extrabold,
    fontSize: 30,
    lineHeight: 37,
    letterSpacing: -0.8,
    color: Palette.ink,
  },
  title: {
    fontFamily: Font.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: Palette.ink,
  },
  heading: {
    fontFamily: Font.bold,
    fontSize: 16.5,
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
    fontFamily: Font.semibold,
    fontSize: 14.5,
    lineHeight: 21,
    color: Palette.ink,
  },
  caption: {
    fontFamily: Font.medium,
    fontSize: 12.5,
    lineHeight: 17,
    color: Palette.muted,
  },
  label: {
    fontFamily: Font.bold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Palette.muted,
  },
});
