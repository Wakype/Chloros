import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/IconButton';
import { LeafMark } from '@/components/ui/LeafMark';
import { PressableScale } from '@/components/ui/PressableScale';
import { StatusLabel } from '@/components/ui/StatusLabel';
import { Palette, Radius, Space } from '@/constants/theme';
import { formatHistoryDate, HistoryItem } from '@/utils/historyStore';
import { getHistoryDisplay } from '@/utils/uiStatus';

export interface HistoryRowProps {
  item: HistoryItem;
  onPress: () => void;
  /** When set, a delete button replaces the chevron (Histori screen). */
  onDelete?: () => void;
}

/**
 * One scan in a list. Shared by Beranda and Histori so both look identical.
 * The delete button is a sibling of the row pressable (no nested buttons).
 */
export function HistoryRow({ item, onPress, onDelete }: Readonly<HistoryRowProps>) {
  const d = getHistoryDisplay(item);
  const meta = [d.plantName, formatHistoryDate(item.createdAt)].filter(Boolean).join(' · ');

  return (
    <View style={styles.wrap}>
      <PressableScale
        onPress={onPress}
        scaleTo={0.985}
        accessibilityRole="button"
        accessibilityLabel={[
          d.title,
          d.statusLabel,
          d.confidencePct === null ? null : `keyakinan ${d.confidencePct} persen`,
          meta,
        ]
          .filter(Boolean)
          .join(', ')}
        style={styles.row}
      >
        {item.imageUri ? (
          <Image source={{ uri: item.imageUri }} style={styles.thumb} contentFit="cover" transition={150} />
        ) : (
          <View style={[styles.thumb, styles.thumbFallback]}>
            <LeafMark size={24} color={Palette.muted} veinColor={Palette.surfaceMuted} />
          </View>
        )}

        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.title}>
            {d.title}
          </AppText>
          <StatusLabel
            tone={d.tone}
            label={d.statusLabel}
            meta={d.confidencePct === null ? undefined : `${d.confidencePct}% yakin`}
          />
          <AppText variant="caption" numberOfLines={1}>
            {meta}
          </AppText>
        </View>

        {onDelete ? <View style={styles.trailingSpace} /> : (
          <Ionicons name="chevron-forward" size={18} color={Palette.muted} />
        )}
      </PressableScale>

      {onDelete ? (
        <View style={styles.deleteWrap}>
          <IconButton
            icon="trash-outline"
            tone="muted"
            size={36}
            iconColor={Palette.inkSoft}
            onPress={onDelete}
            accessibilityLabel={`Hapus ${d.title}`}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    paddingRight: Space.lg,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    backgroundColor: Palette.surface,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: Radius.sm + 2,
    borderCurve: 'continuous',
    backgroundColor: Palette.surfaceMuted,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15.5,
  },
  trailingSpace: {
    width: 36,
  },
  deleteWrap: {
    position: 'absolute',
    right: Space.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
