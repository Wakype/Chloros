import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, SectionList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  LeafMark,
  PressableScale,
  ScreenHeader,
  StatusPill,
} from '@/components/ui';
import type { IoniconName } from '@/components/ui';
import { Font, Palette, Radius, Space, TabBarClearance } from '@/constants/theme';
import {
  clearScanHistory,
  formatHistoryDate,
  getScanHistory,
  HistoryItem,
  historyItemToAnalysisResult,
  removeScanHistoryItem,
  subscribeScanHistory,
} from '@/utils/historyStore';
import { confirmAction } from '@/utils/imagePicker';
import { setActiveScanImageUri } from '@/utils/imageUri';
import { formatPredictionLabel, getHistorySummaryText } from '@/utils/knowledgeGraph';
import { getHistoryStats, getItemTone, StatusTone, toneColors } from '@/utils/uiStatus';

interface HistoriScreenProps {
  onStartScan: () => void;
}

type HistoryFilter = 'all' | 'healthy' | 'detected' | 'low_confidence';

const FILTER_TONE: Record<Exclude<HistoryFilter, 'all'>, StatusTone> = {
  healthy: 'healthy',
  detected: 'danger',
  low_confidence: 'warning',
};

const TONE_META: Record<
  'healthy' | 'danger' | 'warning',
  { label: string; icon: IoniconName }
> = {
  healthy: { label: 'Sehat', icon: 'checkmark-circle' },
  danger: { label: 'Terdeteksi', icon: 'medkit' },
  warning: { label: 'Kurang yakin', icon: 'alert-circle' },
};

interface HistorySection {
  key: string;
  title: string;
  data: HistoryItem[];
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function groupByDay(items: readonly HistoryItem[], now: Date = new Date()): HistorySection[] {
  const today = startOfDay(now);
  const yesterday = today - 24 * 60 * 60 * 1000;
  const groups: Record<'today' | 'yesterday' | 'older', HistoryItem[]> = {
    today: [],
    yesterday: [],
    older: [],
  };

  for (const item of items) {
    const time = new Date(item.createdAt).getTime();
    if (Number.isNaN(time)) groups.older.push(item);
    else if (time >= today) groups.today.push(item);
    else if (time >= yesterday) groups.yesterday.push(item);
    else groups.older.push(item);
  }

  const sections: HistorySection[] = [
    { key: 'today', title: 'Hari ini', data: groups.today },
    { key: 'yesterday', title: 'Kemarin', data: groups.yesterday },
    { key: 'older', title: 'Lebih lama', data: groups.older },
  ];
  return sections.filter((s) => s.data.length > 0);
}

function getItemTitle(item: HistoryItem, tone: StatusTone): string {
  if (tone === 'warning') {
    const candidate = formatPredictionLabel(item.candidate_label);
    return candidate ? `Dugaan: ${candidate}` : 'Tidak Dikenali';
  }
  if (tone === 'healthy') {
    return formatPredictionLabel(item.predicted_label) || 'Sehat';
  }
  return formatPredictionLabel(item.predicted_label) || 'Penyakit Terdeteksi';
}

export function HistoriScreen({ onStartScan }: Readonly<HistoriScreenProps>) {
  const [historyList, setHistoryList] = useState<HistoryItem[]>(() => getScanHistory());
  const [activeFilter, setActiveFilter] = useState<HistoryFilter>('all');

  useEffect(() => {
    const unsubscribe = subscribeScanHistory(() => {
      setHistoryList(getScanHistory());
    });
    return unsubscribe;
  }, []);

  const stats = useMemo(() => getHistoryStats(historyList), [historyList]);

  const filteredList = useMemo(() => {
    if (activeFilter === 'all') return historyList;
    const tone = FILTER_TONE[activeFilter];
    return historyList.filter((item) => getItemTone(item) === tone);
  }, [activeFilter, historyList]);

  const sections = useMemo(() => groupByDay(filteredList), [filteredList]);

  const filters: { key: HistoryFilter; label: string; count: number }[] = [
    { key: 'all', label: 'Semua', count: stats.total },
    { key: 'healthy', label: 'Sehat', count: stats.healthy },
    { key: 'detected', label: 'Terdeteksi', count: stats.detected },
    { key: 'low_confidence', label: 'Kurang yakin', count: stats.uncertain },
  ];

  const handleOpenDetail = (item: HistoryItem) => {
    setActiveScanImageUri(item.imageUri, item.imageUri);
    const resultPayload = historyItemToAnalysisResult(item);
    router.push({
      pathname: '/result',
      params: {
        imageUri: encodeURIComponent(item.imageUri),
        originalUri: encodeURIComponent(item.imageUri),
        resultJson: JSON.stringify(resultPayload),
      },
    });
  };

  const handleDeleteItem = (item: HistoryItem) => {
    const label =
      item.status === 'low_confidence'
        ? formatPredictionLabel(item.candidate_label) || 'hasil ini'
        : formatPredictionLabel(item.predicted_label) || 'hasil ini';
    confirmAction(
      'Hapus Riwayat',
      `Hapus catatan pemindaian "${label}" dari perangkat?`,
      'Hapus',
      async () => {
        await removeScanHistoryItem(item.id);
      }
    );
  };

  const handleClearAll = () => {
    confirmAction(
      'Hapus Semua Riwayat',
      'Seluruh riwayat pemindaian dan foto tersimpan di perangkat ini akan dihapus permanen.',
      'Hapus Semua',
      async () => {
        await clearScanHistory();
        setActiveFilter('all');
      }
    );
  };

  const hasHistory = historyList.length > 0;

  const listHeader = (
    <Animated.View entering={FadeInDown.duration(300)}>
      <ScreenHeader
        eyebrow="Riwayat"
        title="Histori Pemindaian"
        subtitle={
          hasHistory
            ? `${historyList.length} hasil tersimpan di perangkat ini`
            : 'Hasil pemindaian akan tersimpan otomatis di perangkat ini'
        }
        right={
          <View style={styles.headerActions}>
            {hasHistory ? (
              <IconButton
                icon="trash-outline"
                onPress={handleClearAll}
                accessibilityLabel="Hapus semua riwayat"
              />
            ) : null}
            <IconButton
              icon="settings-outline"
              onPress={() => router.push('/settings')}
              accessibilityLabel="Pengaturan Aplikasi"
            />
          </View>
        }
      />

      {hasHistory ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterRow}
        >
          {filters.map((filter) => (
            <Chip
              key={filter.key}
              label={`${filter.label} · ${filter.count}`}
              active={activeFilter === filter.key}
              onPress={() => setActiveFilter(filter.key)}
            />
          ))}
        </ScrollView>
      ) : null}
    </Animated.View>
  );

  const listEmpty = hasHistory ? (
    <EmptyState
      icon="filter-outline"
      title="Tidak ada riwayat di kategori ini"
      body="Coba pilih kategori lain untuk melihat hasil pemindaian lainnya."
      actions={
        <Button
          label="Tampilkan Semua"
          variant="outline"
          onPress={() => setActiveFilter('all')}
        />
      }
    />
  ) : (
    <EmptyState
      icon="time-outline"
      title="Belum ada riwayat"
      body="Foto daun tanaman yang bergejala untuk melihat hasil klasifikasi & informasi Knowledge Graph yang tersimpan otomatis di perangkat ini."
      actions={
        <Button label="Mulai Scan" icon="camera" variant="primary" onPress={onStartScan} />
      }
    />
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        renderSectionHeader={({ section }) => (
          <AppText variant="label" style={styles.sectionHeader}>
            {section.title}
          </AppText>
        )}
        ItemSeparatorComponent={RowSeparator}
        renderItem={({ item }) => (
          <HistoryRow
            item={item}
            onOpen={() => handleOpenDetail(item)}
            onDelete={() => handleDeleteItem(item)}
          />
        )}
      />
    </SafeAreaView>
  );
}

function RowSeparator() {
  return <View style={styles.separator} />;
}

interface HistoryRowProps {
  item: HistoryItem;
  onOpen: () => void;
  onDelete: () => void;
}

function HistoryRow({ item, onOpen, onDelete }: Readonly<HistoryRowProps>) {
  const tone = getItemTone(item);
  const colors = toneColors(tone);
  const meta = TONE_META[tone === 'neutral' ? 'warning' : tone];
  const title = getItemTitle(item, tone);
  const pct = Math.round(Math.max(0, Math.min(1, item.confidence)) * 100);
  const summary = getHistorySummaryText(item);

  return (
    <View>
      <PressableScale
        onPress={onOpen}
        scaleTo={0.98}
        accessibilityRole="button"
        accessibilityLabel={`${meta.label}: ${title}, ${pct}% yakin. Buka detail`}
      >
        <Card padded={false} style={styles.rowCard}>
          {item.imageUri ? (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.thumb}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <View style={[styles.thumb, styles.thumbFallback]}>
              <LeafMark size={30} color={Palette.green} veinColor={Palette.greenSoft} />
            </View>
          )}

          <View style={styles.rowBody}>
            <View style={styles.rowTop}>
              <StatusPill tone={tone} label={meta.label} icon={meta.icon} />
              {/* space reserved for the delete button, which is a sibling (no nested buttons) */}
              <View style={styles.deleteSpacer} />
            </View>

            <AppText variant="heading" numberOfLines={1}>
              {title}
            </AppText>
            <AppText variant="caption" numberOfLines={1} style={styles.date}>
              {formatHistoryDate(item.createdAt)}
            </AppText>
            {summary ? (
              <AppText variant="caption" color={Palette.inkSoft} numberOfLines={2} style={styles.summary}>
                {summary}
              </AppText>
            ) : null}

            <View style={styles.confidenceRow}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct}%`, backgroundColor: colors.solid }]} />
              </View>
              <AppText variant="caption" color={colors.fg} style={styles.pct}>
                {pct}% yakin
              </AppText>
            </View>
          </View>
        </Card>
      </PressableScale>
      <View style={styles.deleteWrap}>
        <PressableScale
          onPress={onDelete}
          accessibilityRole="button"
          accessibilityLabel={`Hapus riwayat ${title}`}
          style={styles.deleteButton}
        >
          <Ionicons name="trash-outline" size={16} color={Palette.muted} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  listContent: {
    paddingHorizontal: Space.xl,
    paddingTop: Space.lg,
    paddingBottom: TabBarClearance,
    flexGrow: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  filterScroll: {
    marginHorizontal: -Space.xl,
    marginBottom: Space.sm,
  },
  filterRow: {
    paddingHorizontal: Space.xl,
    gap: Space.sm,
  },
  sectionHeader: {
    marginTop: Space.lg,
    marginBottom: Space.md,
  },
  separator: {
    height: Space.md,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: Space.md,
    borderRadius: Radius.lg,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Palette.surfaceMuted,
  },
  thumbFallback: {
    backgroundColor: Palette.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
    marginBottom: 6,
  },
  deleteSpacer: {
    width: 30,
    height: 24,
  },
  deleteWrap: {
    position: 'absolute',
    top: Space.md - 6,
    right: Space.md - 6,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surfaceMuted,
  },
  date: {
    marginTop: 2,
  },
  summary: {
    marginTop: 6,
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  track: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: Palette.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: 5,
    borderRadius: 3,
  },
  pct: {
    fontFamily: Font.bold,
    fontVariant: ['tabular-nums'],
  },
});
