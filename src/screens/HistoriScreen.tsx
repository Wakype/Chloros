import { useEffect, useMemo, useState } from 'react';
import { ScrollView, SectionList, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HistoryRow } from '@/components/HistoryRow';
import { AppText, Button, Chip, EmptyState, IconButton, PageHeader } from '@/components/ui';
import { Palette, Space, TabBarClearance } from '@/constants/theme';
import {
  clearScanHistory,
  getScanHistory,
  HistoryItem,
  removeScanHistoryItem,
  subscribeScanHistory,
} from '@/utils/historyStore';
import { confirmAction } from '@/utils/imagePicker';
import { formatPredictionLabel } from '@/utils/knowledgeGraph';
import { openHistoryItem } from '@/utils/scanFlow';
import { getHistoryStats, getItemTone, StatusTone } from '@/utils/uiStatus';

interface HistoriScreenProps {
  onStartScan: () => void;
}

type HistoryFilter = 'all' | 'healthy' | 'detected' | 'low_confidence';

const FILTER_TONE: Record<Exclude<HistoryFilter, 'all'>, StatusTone> = {
  healthy: 'healthy',
  detected: 'danger',
  low_confidence: 'warning',
};

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const ENTER = [0, 1].map((i) => FadeInDown.duration(320).delay(i * 60).easing(EASE_OUT));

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

export function HistoriScreen({ onStartScan }: Readonly<HistoriScreenProps>) {
  const [historyList, setHistoryList] = useState<HistoryItem[]>(() => getScanHistory());
  const [activeFilter, setActiveFilter] = useState<HistoryFilter>('all');

  useEffect(() => subscribeScanHistory(() => setHistoryList(getScanHistory())), []);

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

  const total = historyList.length;
  const hasHistory = total > 0;

  const listHeader = (
    <View>
      <Animated.View entering={ENTER[0]}>
        <PageHeader
          title="Riwayat"
          subtitle={hasHistory ? `${total} hasil tersimpan` : 'Belum ada hasil'}
          right={
            hasHistory ? (
              <IconButton
                icon="trash-outline"
                tone="surface"
                onPress={handleClearAll}
                accessibilityLabel="Hapus semua riwayat"
              />
            ) : undefined
          }
        />
      </Animated.View>

      {hasHistory ? (
        <Animated.View entering={ENTER[1]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chipRow}
          >
            {filters.map((filter) => (
              <Chip
                key={filter.key}
                label={filter.label}
                count={filter.count}
                active={activeFilter === filter.key}
                onPress={() => setActiveFilter(filter.key)}
              />
            ))}
          </ScrollView>
        </Animated.View>
      ) : null}
    </View>
  );

  const listEmpty = hasHistory ? (
    <View style={styles.filterEmpty}>
      <EmptyState
        icon="funnel-outline"
        title="Tidak ada hasil"
        body="Belum ada hasil scan di kategori ini."
        actions={
          <Button
            label="Tampilkan semua"
            variant="secondary"
            onPress={() => setActiveFilter('all')}
          />
        }
      />
    </View>
  ) : (
    <EmptyState
      icon="time-outline"
      title="Belum ada riwayat"
      body="Setiap hasil scan akan tersimpan otomatis di sini."
      actions={
        <Button label="Scan sekarang" icon="camera-outline" variant="primary" onPress={onStartScan} />
      }
    />
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        renderSectionHeader={({ section }) => (
          <AppText variant="label" accessibilityRole="header" style={styles.groupTitle}>
            {section.title}
          </AppText>
        )}
        ItemSeparatorComponent={RowGap}
        renderItem={({ item }) => (
          <HistoryRow
            item={item}
            onPress={() => openHistoryItem(item)}
            onDelete={() => handleDeleteItem(item)}
          />
        )}
      />
    </SafeAreaView>
  );
}

function RowGap() {
  return <View style={styles.rowGap} />;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Space.screen,
    paddingBottom: TabBarClearance,
  },
  chipScroll: {
    marginHorizontal: -Space.screen,
  },
  chipRow: {
    paddingHorizontal: Space.screen,
    gap: Space.sm,
  },
  groupTitle: {
    marginTop: Space.xl,
    marginBottom: Space.sm,
  },
  rowGap: {
    height: Space.sm,
  },
  filterEmpty: {
    marginTop: Space.xl,
  },
});
