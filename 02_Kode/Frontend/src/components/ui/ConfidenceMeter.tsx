import { StyleSheet, View } from 'react-native';

import { Font, Palette } from '@/constants/theme';
import { StatusTone, toneColors } from '@/utils/uiStatus';

import { AppText } from './AppText';

export interface ConfidenceMeterProps {
  /** 0..1 */
  value: number;
  tone: StatusTone;
  label?: string;
}

/** Big percentage figure + small label, right-aligned. */
export function ConfidenceMeter({ value, tone, label = 'keyakinan' }: Readonly<ConfidenceMeterProps>) {
  const pct = Math.round(Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)) * 100);
  return (
    <View style={styles.wrap} accessible accessibilityLabel={`Tingkat keyakinan ${pct} persen`}>
      <AppText variant="number" color={toneColors(tone).fg}>
        {pct}
        <AppText style={styles.unit} color={toneColors(tone).fg}>
          %
        </AppText>
      </AppText>
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'flex-end',
  },
  unit: {
    fontFamily: Font.medium,
    fontSize: 20,
    color: Palette.ink,
  },
});
