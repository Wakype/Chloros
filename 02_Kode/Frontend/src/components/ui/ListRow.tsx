import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Palette, Space } from '@/constants/theme';

import { AppText } from './AppText';
import type { IoniconName } from './Chip';
import { IconCircle } from './IconCircle';
import { PressableScale } from './PressableScale';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Leading icon in a grey circle */
  icon?: IoniconName;
  /** Leading emoji in a grey circle (e.g. a plant) */
  emoji?: string;
  iconTone?: 'default' | 'danger' | 'lime';
  /** Custom leading node (thumbnail etc.) — overrides `icon` */
  leading?: ReactNode;
  /** Custom trailing node. Default: chevron when pressable */
  trailing?: ReactNode;
  /** Extra content under the subtitle */
  children?: ReactNode;
  destructive?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  titleLines?: number;
}

/** The single row used by lists, settings, articles and accordions. */
export function ListRow({
  title,
  subtitle,
  icon,
  emoji,
  iconTone,
  leading,
  trailing,
  children,
  destructive,
  onPress,
  accessibilityLabel,
  titleLines = 2,
}: Readonly<ListRowProps>) {
  const content = (
    <View style={styles.row}>
      {leading ??
        (icon || emoji ? <IconCircle icon={icon} emoji={emoji} tone={destructive ? 'danger' : iconTone} /> : null)}
      <View style={styles.text}>
        <AppText variant="bodyStrong" color={destructive ? Palette.danger : undefined} numberOfLines={titleLines}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
        {children}
      </View>
      {trailing !== undefined
        ? trailing
        : onPress
          ? <Ionicons name="chevron-forward" size={18} color={Palette.muted} />
          : null}
    </View>
  );

  if (!onPress) return content;
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingHorizontal: Space.lg,
    paddingVertical: 14,
    minHeight: 64,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
