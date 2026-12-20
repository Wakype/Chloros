import { StyleSheet, View } from 'react-native';

import { Font } from '@/constants/theme';
import { StatusTone, toneColors } from '@/utils/uiStatus';

import { AppText } from './AppText';

export interface StatusLabelProps {
  tone: StatusTone;
  label: string;
  /** Extra muted text after the label, e.g. "Tomat · 20:46" */
  meta?: string;
}

/** The one way status is shown everywhere: a coloured dot + text. */
export function StatusLabel({ tone, label, meta }: Readonly<StatusLabelProps>) {
  const c = toneColors(tone);
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: c.solid }]} />
      <AppText variant="caption" numberOfLines={1} style={styles.text}>
        <AppText variant="caption" color={c.fg} style={styles.label}>
          {label}
        </AppText>
        {meta ? ` · ${meta}` : ''}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  text: {
    flexShrink: 1,
  },
  label: {
    fontFamily: Font.medium,
  },
});
