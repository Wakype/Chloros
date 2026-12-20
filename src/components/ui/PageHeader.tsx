import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Palette, Space } from '@/constants/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

export interface PageHeaderProps {
  /** First line, ink */
  title: string;
  /** Second line, muted, same size */
  subtitle?: string;
  /** Shows a back button row above the title */
  onBack?: () => void;
  backIcon?: 'chevron-back' | 'close';
  /** One action on the right of the title (usually a single IconButton) */
  right?: ReactNode;
}

/** The single header pattern used by every screen. */
export function PageHeader({ title, subtitle, onBack, backIcon = 'chevron-back', right }: Readonly<PageHeaderProps>) {
  return (
    <View style={styles.wrap}>
      {onBack ? (
        <View style={styles.backRow}>
          <IconButton
            icon={backIcon}
            onPress={onBack}
            accessibilityLabel={backIcon === 'close' ? 'Tutup' : 'Kembali'}
          />
        </View>
      ) : null}
      <View style={styles.titleRow}>
        <View style={styles.titles}>
          <AppText variant="display" accessibilityRole="header">
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="display" color={Palette.muted}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: Space.md,
    paddingBottom: Space.xxl,
  },
  backRow: {
    marginBottom: Space.xl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  titles: {
    flex: 1,
  },
  right: {
    paddingTop: 2,
  },
});
