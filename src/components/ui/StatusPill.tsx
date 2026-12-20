import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Font, Radius } from '@/constants/theme';
import { StatusTone, toneColors } from '@/utils/uiStatus';

import { AppText } from './AppText';
import type { IoniconName } from './Chip';

export interface StatusPillProps {
  tone: StatusTone;
  label: string;
  icon?: IoniconName;
  size?: 'sm' | 'md';
}

export function StatusPill({ tone, label, icon, size = 'sm' }: Readonly<StatusPillProps>) {
  const c = toneColors(tone);
  const md = size === 'md';
  return (
    <View style={[styles.pill, md && styles.pillMd, { backgroundColor: c.bg }]}>
      {icon ? (
        <Ionicons name={icon} size={md ? 14 : 12} color={c.fg} />
      ) : (
        <View style={[styles.dot, { backgroundColor: c.solid }]} />
      )}
      <AppText style={[styles.text, md && styles.textMd]} color={c.fg} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  pillMd: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontFamily: Font.bold,
    fontSize: 11.5,
    letterSpacing: 0.1,
  },
  textMd: {
    fontSize: 13,
  },
});
