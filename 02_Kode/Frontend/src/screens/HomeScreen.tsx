import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArticleCarousel } from '@/components/ArticleCarousel';
import { ArticleDetailModal } from '@/components/ArticleDetail';
import { HistoryRow } from '@/components/HistoryRow';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  IconButton,
  LeafMark,
  PageHeader,
  SectionHeader,
} from '@/components/ui';
import { ARTICLES, DiseaseArticle } from '@/constants/articles';
import { Palette, Radius, Space, TabBarClearance } from '@/constants/theme';
import { getScanHistory, HistoryItem, subscribeScanHistory } from '@/utils/historyStore';
import { openHistoryItem, startScan } from '@/utils/scanFlow';
import { getGreeting, getHistoryStats, StatusTone, toneColors } from '@/utils/uiStatus';

interface HomeScreenProps {
  onSelectTab: (tab: 'beranda' | 'penyakit' | 'histori') => void;
  onStartScan: () => void;
  /** Whether the Beranda tab is the visible one (drives the carousel autoplay). */
  isActive?: boolean;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const ENTER = [0, 1, 2, 3, 4].map((i) => FadeInDown.duration(320).delay(i * 60).easing(EASE_OUT));

export function HomeScreen({ onSelectTab, onStartScan, isActive = true }: Readonly<HomeScreenProps>) {
  const [history, setHistory] = useState<HistoryItem[]>(() => getScanHistory());
  const [openArticle, setOpenArticle] = useState<DiseaseArticle | null>(null);

  useEffect(() => subscribeScanHistory(() => setHistory(getScanHistory())), []);

  const stats = getHistoryStats(history);
  const recent = history.slice(0, 4);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={ENTER[0]}>
          <PageHeader title={getGreeting()} subtitle="Periksa daunmu hari ini" />
        </Animated.View>

        {/* Scan card — the one accent surface on this screen */}
        <Animated.View entering={ENTER[1]}>
          <Card tone="lime" padded={false} style={styles.scanCard}>
            <View pointerEvents="none" style={styles.scanArt} importantForAccessibility="no-hide-descendants">
              <LeafMark size={150} color="rgba(18,21,18,0.07)" veinColor={Palette.lime} />
            </View>
            <AppText variant="label" color="rgba(18,21,18,0.6)">
              Deteksi penyakit dengan AI
            </AppText>
            <AppText variant="title" style={styles.scanTitle}>
              Foto daun, ketahui{'\n'}penyakitnya.
            </AppText>
            <View style={styles.scanActions}>
              <Button label="Buka kamera" icon="camera-outline" onPress={onStartScan} />
              <IconButton
                icon="images-outline"
                tone="surface"
                size={48}
                onPress={() => startScan('gallery')}
                accessibilityLabel="Pilih foto daun dari galeri"
              />
            </View>
          </Card>
        </Animated.View>

        {/* Stats: three numbers, one card, thin dividers */}
        <Animated.View entering={ENTER[2]}>
          <Card style={styles.stats}>
            <Stat label="Total" value={stats.total} />
            <View style={styles.statDivider} />
            <Stat label="Sehat" value={stats.healthy} tone="healthy" />
            <View style={styles.statDivider} />
            <Stat label="Terdeteksi" value={stats.detected} tone="danger" />
          </Card>
        </Animated.View>

        <Animated.View entering={ENTER[3]}>
          <SectionHeader
            title="Terbaru"
            actionLabel={history.length > 0 ? 'Lihat semua' : undefined}
            onAction={() => onSelectTab('histori')}
          />
          {recent.length === 0 ? (
            <EmptyState
              icon="scan-outline"
              title="Belum ada pemindaian"
              body="Hasil scan daun akan tersimpan di perangkat ini dan muncul di sini."
              actions={<Button label="Scan sekarang" icon="camera-outline" onPress={onStartScan} />}
            />
          ) : (
            <View style={styles.list}>
              {recent.map((item) => (
                <HistoryRow key={item.id} item={item} onPress={() => openHistoryItem(item)} />
              ))}
            </View>
          )}
        </Animated.View>

        {/* Articles — autoplaying carousel, last section on the screen */}
        <Animated.View entering={ENTER[4]}>
          <SectionHeader
            title="Artikel pilihan"
            actionLabel="Lihat semua"
            onAction={() => onSelectTab('penyakit')}
          />
          <ArticleCarousel
            articles={ARTICLES}
            onOpenArticle={setOpenArticle}
            active={isActive && openArticle === null}
          />
        </Animated.View>
      </ScrollView>

      <ArticleDetailModal article={openArticle} onClose={() => setOpenArticle(null)} />
    </SafeAreaView>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: StatusTone }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.statLabel}>
        <View style={[styles.dot, { backgroundColor: tone ? toneColors(tone).solid : Palette.ink }]} />
        <AppText variant="caption">{label}</AppText>
      </View>
      <AppText variant="title" style={styles.statValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  content: {
    paddingHorizontal: Space.screen,
    paddingBottom: TabBarClearance,
  },
  scanCard: {
    padding: Space.xl,
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  scanArt: {
    position: 'absolute',
    right: -28,
    top: -18,
    transform: [{ rotate: '8deg' }],
  },
  scanTitle: {
    marginTop: 6,
  },
  scanActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    marginTop: Space.xl,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: Space.md,
    paddingVertical: Space.lg,
  },
  stat: {
    flex: 1,
    gap: 6,
    paddingHorizontal: 4,
  },
  statLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontSize: 26,
    lineHeight: 30,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: Palette.line,
    marginHorizontal: Space.md,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  list: {
    gap: Space.sm,
  },
});
