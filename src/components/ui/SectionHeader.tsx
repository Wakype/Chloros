import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Font, Palette, Space } from '@/constants/theme';

import { AppText } from './AppText';

export interface SectionHeaderProps {
  title: string;
  /** Muted text on the right (e.g. "5 artikel") */
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, meta, actionLabel, onAction }: Readonly<SectionHeaderProps>) {
  return (
    <View style={styles.row}>
      <AppText variant="heading" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={12} style={styles.action} accessibilityRole="button">
          <AppText style={styles.actionText}>{actionLabel}</AppText>
          <Ionicons name="arrow-forward" size={14} color={Palette.ink} />
        </Pressable>
      ) : meta ? (
        <AppText variant="caption">{meta}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Space.md,
    marginTop: Space.xxl,
  },
  title: {
    fontSize: 17,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontFamily: Font.medium,
    fontSize: 13.5,
    color: Palette.ink,
  },
});
