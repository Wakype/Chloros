import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Palette, Space } from '@/constants/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

export interface ScreenHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
}

export function ScreenHeader({ eyebrow, title, subtitle, onBack, right }: Readonly<ScreenHeaderProps>) {
  return (
    <View style={styles.wrap}>
      {onBack || right ? (
        <View style={styles.topRow}>
          {onBack ? (
            <IconButton icon="chevron-back" onPress={onBack} accessibilityLabel="Kembali" />
          ) : (
            <View />
          )}
          {right}
        </View>
      ) : null}
      {eyebrow ? (
        <AppText variant="label" color={Palette.green} style={styles.eyebrow}>
          {eyebrow}
        </AppText>
      ) : null}
      <AppText variant="display" accessibilityRole="header">
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="body" style={styles.subtitle}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: Space.sm,
    paddingBottom: Space.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Space.xl,
  },
  eyebrow: {
    marginBottom: 6,
  },
  subtitle: {
    marginTop: 6,
  },
});
