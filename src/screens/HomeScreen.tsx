import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  IconButton,
  LeafMark,
  PressableScale,
  SectionTitle,
  StatusPill,
} from '@/components/ui';
import type { IoniconName } from '@/components/ui/Chip';
import { Font, Palette, Radius, Space, TabBarClearance } from '@/constants/theme';
import {
  formatHistoryDate,
  getScanHistory,
  HistoryItem,
  historyItemToAnalysisResult,
  subscribeScanHistory,
} from '@/utils/historyStore';
import { pickLeafFromGallery } from '@/utils/imagePicker';
import { setActiveScanImageUri } from '@/utils/imageUri';
import {
  formatPredictionLabel,
  getHistorySummaryText,
  isHealthyLabel,
  parseKnowledgeGraph,
} from '@/utils/knowledgeGraph';
import {
  getGreeting,
  getHistoryStats,
  getItemTone,
  StatusTone,
  toneColors,
} from '@/utils/uiStatus';

interface HomeScreenProps {
  onSelectTab: (tab: 'beranda' | 'penyakit' | 'histori') => void;
  onStartScan: () => void;
}

/* ----------------------------- Entrance motion ---------------------------- */

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Staggered section entrances (built once, not per render). */
const ENTER = Array.from({ length: 6 }, (_, i) =>
  FadeInDown.duration(300).delay(i * 60).easing(EASE_OUT)
);

/* ------------------------------ Card labels ------------------------------- */

const PILL_LABEL: Record<StatusTone, string> = {
  healthy: 'Sehat',
  danger: 'Terdeteksi',
  warning: 'Kurang yakin',
  neutral: 'Tidak diketahui',
};

function getCardMeta(item: HistoryItem) {
  const tone = getItemTone(item);

  if (item.status === 'low_confidence') {
    const candidateDisplay = formatPredictionLabel(item.candidate_label);
    return {
      tone,
      title: candidateDisplay ? `Dugaan: ${candidateDisplay}` : 'Tidak Dikenali',
      plantName: null as string | null,
    };
  }

  const healthy = isHealthyLabel(item.predicted_label);
  const parsedKg = parseKnowledgeGraph(item.knowledge_graph);
  const labelDisplay = formatPredictionLabel(item.predicted_label);

  return {
    tone,
    title: labelDisplay || (healthy ? 'Sehat' : 'Penyakit Terdeteksi'),
    plantName: parsedKg.plantName as string | null,
  };
}

/* ------------------------------ Sub-components ---------------------------- */

interface StatCardProps {
  icon: IoniconName;
  value: number;
  label: string;
  fg: string;
  bg: string;
}

function StatCard({ icon, value, label, fg, bg }: Readonly<StatCardProps>) {
  return (
    <Card
      style={styles.statCard}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={16} color={fg} />
      </View>
      <AppText style={styles.statValue} color={fg} numberOfLines={1}>
        {value}
      </AppText>
      <AppText variant="caption" numberOfLines={1}>
        {label}
      </AppText>
    </Card>
  );
}

interface HistoryRowProps {
  item: HistoryItem;
  onPress: (item: HistoryItem) => void;
}

function HistoryRow({ item, onPress }: Readonly<HistoryRowProps>) {
  const meta = getCardMeta(item);
  const colors = toneColors(meta.tone);
  const pct = Math.round(Math.max(0, Math.min(1, item.confidence)) * 100);
  const date = formatHistoryDate(item.createdAt);
  const caption = meta.plantName ? `${meta.plantName} · ${date}` : date;
  const summary = getHistorySummaryText(item);

  return (
    <PressableScale
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${PILL_LABEL[meta.tone]}, ${meta.title}, keyakinan ${pct} persen, ${caption}`}
      accessibilityHint={summary || 'Buka detail hasil identifikasi'}
    >
      <Card style={styles.historyCard}>
        <View style={styles.thumbWrap}>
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
        </View>

        <View style={styles.historyBody}>
          <StatusPill tone={meta.tone} label={PILL_LABEL[meta.tone]} />
          <AppText variant="heading" numberOfLines={1} style={styles.historyTitle}>
            {meta.title}
          </AppText>
          <AppText variant="caption" numberOfLines={1}>
            {caption}
          </AppText>
        </View>

        <View style={styles.historyTrail}>
          <AppText style={styles.pct} color={colors.fg}>
            {pct}%
          </AppText>
          <Ionicons name="chevron-forward" size={18} color={Palette.muted} />
        </View>
      </Card>
    </PressableScale>
  );
}

/* --------------------------------- Screen --------------------------------- */

export function HomeScreen({
  onSelectTab,
  onStartScan,
}: Readonly<HomeScreenProps>) {
  const [historyList, setHistoryList] = useState<HistoryItem[]>(() =>
    getScanHistory()
  );

  useEffect(() => {
    const unsubscribe = subscribeScanHistory(() => {
      setHistoryList(getScanHistory());
    });
    return unsubscribe;
  }, []);

  const stats = useMemo(() => getHistoryStats(historyList), [historyList]);
  const greeting = getGreeting();

  const handlePickFromGallery = async () => {
    const picked = await pickLeafFromGallery();
    if (!picked) return;

    router.push({
      pathname: '/scanning',
      params: {
        imageUri: encodeURIComponent(picked.finalUri),
        originalUri: encodeURIComponent(picked.originalUri),
      },
    });
  };

  const handleOpenHistoryDetail = (item: HistoryItem) => {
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

  const healthyTone = toneColors('healthy');
  const dangerTone = toneColors('danger');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ================= Header ================= */}
        <Animated.View entering={ENTER[0]} style={styles.headerRow}>
          <View style={styles.brand}>
            <View style={styles.brandTile}>
              <LeafMark size={34} color={Palette.lime} veinColor={Palette.forest} />
            </View>
            <View style={styles.brandText}>
              <AppText variant="heading" accessibilityRole="header">
                DaunSehat
              </AppText>
              <AppText variant="caption">Deteksi penyakit tanaman</AppText>
            </View>
          </View>

          <IconButton
            icon="settings-outline"
            onPress={() => router.push('/settings')}
            accessibilityLabel="Pengaturan Aplikasi"
          />
        </Animated.View>

        {/* ================= Greeting ================= */}
        <Animated.View entering={ENTER[1]} style={styles.greeting}>
          <AppText variant="label" color={Palette.green}>
            {greeting}
          </AppText>
          <AppText variant="display" style={styles.greetingTitle}>
            Bagaimana kabar{'\n'}
            <AppText variant="display" color={Palette.green}>
              tanamanmu hari ini?
            </AppText>
          </AppText>
        </Animated.View>

        {/* ================= Hero scan card ================= */}
        <Animated.View entering={ENTER[2]}>
          <Card tone="forest" style={styles.hero}>
            <View
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <View style={[styles.ring, styles.ringLg]} />
              <View style={[styles.ring, styles.ringMd]} />
              <View style={[styles.ring, styles.ringSm]} />
              <LeafMark
                size={120}
                color={Palette.lime}
                veinColor={Palette.forest}
                style={styles.heroLeaf}
              />
            </View>

            <View style={styles.heroPill}>
              <Ionicons name="sparkles" size={12} color={Palette.lime} />
              <AppText style={styles.heroPillText} color={Palette.lime}>
                AI • Knowledge Graph
              </AppText>
            </View>

            <AppText variant="title" color={Palette.white} style={styles.heroTitle}>
              Scan daun sekarang
            </AppText>
            <AppText variant="body" color="rgba(255,255,255,0.7)" style={styles.heroBody}>
              Foto daun tanaman untuk mendeteksi penyakit dan dapatkan saran
              penanganan.
            </AppText>

            <View style={styles.heroActions}>
              <Button
                variant="lime"
                icon="camera"
                label="Buka Kamera"
                onPress={onStartScan}
                accessibilityLabel="Buka kamera untuk scan daun"
              />
              <Button
                variant="ghostDark"
                icon="image-outline"
                label="Galeri"
                onPress={handlePickFromGallery}
                accessibilityLabel="Pilih foto daun dari galeri"
              />
            </View>
          </Card>
        </Animated.View>

        {/* ================= Stats ================= */}
        <Animated.View entering={ENTER[3]} style={styles.statsRow}>
          <StatCard
            icon="scan-outline"
            value={stats.total}
            label="Total scan"
            fg={Palette.ink}
            bg={Palette.surfaceMuted}
          />
          <StatCard
            icon="checkmark-circle-outline"
            value={stats.healthy}
            label="Sehat"
            fg={healthyTone.fg}
            bg={healthyTone.bg}
          />
          <StatCard
            icon="alert-circle-outline"
            value={stats.detected}
            label="Terdeteksi"
            fg={dangerTone.fg}
            bg={dangerTone.bg}
          />
        </Animated.View>

        {/* ================= Recent identifications ================= */}
        <Animated.View entering={ENTER[4]}>
          <SectionTitle
            title="Identifikasi Terbaru"
            actionLabel={historyList.length > 0 ? 'Lihat semua' : undefined}
            onAction={historyList.length > 0 ? () => onSelectTab('histori') : undefined}
          />
        </Animated.View>

        <Animated.View entering={ENTER[5]}>
          {historyList.length === 0 ? (
            <EmptyState
              icon="scan-outline"
              title="Belum ada identifikasi"
              body="Hasil pemindaian daun Anda akan tersimpan otomatis di perangkat ini dan tampil di sini."
              actions={
                <>
                  <Button
                    variant="primary"
                    icon="camera"
                    label="Scan Kamera"
                    onPress={onStartScan}
                  />
                  <Button
                    variant="outline"
                    icon="image-outline"
                    label="Galeri"
                    onPress={handlePickFromGallery}
                    accessibilityLabel="Pilih foto dari galeri"
                  />
                </>
              }
            />
          ) : (
            <View style={styles.historyList}>
              {historyList.slice(0, 4).map((item) => (
                <HistoryRow
                  key={item.id}
                  item={item}
                  onPress={handleOpenHistoryDetail}
                />
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  scrollContent: {
    paddingHorizontal: Space.xl,
    paddingTop: Space.md,
    paddingBottom: TabBarClearance,
  },

  /* Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Space.xl,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    flexShrink: 1,
  },
  brandTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: Palette.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    flexShrink: 1,
  },

  /* Greeting */
  greeting: {
    marginBottom: Space.xl,
  },
  greetingTitle: {
    marginTop: 6,
  },

  /* Hero */
  hero: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    padding: Space.xl,
    marginBottom: Space.lg,
  },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(184, 224, 74, 0.14)',
    backgroundColor: 'rgba(184, 224, 74, 0.04)',
  },
  ringLg: {
    width: 300,
    height: 300,
    borderRadius: 150,
    right: -150,
    top: -70,
  },
  ringMd: {
    width: 220,
    height: 220,
    borderRadius: 110,
    right: -110,
    top: -30,
  },
  ringSm: {
    width: 140,
    height: 140,
    borderRadius: 70,
    right: -70,
    top: 10,
  },
  heroLeaf: {
    position: 'absolute',
    right: -26,
    top: 22,
    opacity: 0.95,
    transform: [{ rotate: '-14deg' }],
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(184, 224, 74, 0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(184, 224, 74, 0.4)',
    marginBottom: Space.md,
  },
  heroPillText: {
    fontFamily: Font.bold,
    fontSize: 11.5,
    letterSpacing: 0.2,
  },
  heroTitle: {
    maxWidth: '72%',
  },
  heroBody: {
    marginTop: 6,
    maxWidth: '70%',
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
    marginTop: Space.xl,
  },

  /* Stats */
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Space.xxl,
  },
  statCard: {
    flex: 1,
    padding: Space.md,
  },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.sm,
  },
  statValue: {
    fontFamily: Font.extrabold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },

  /* History */
  historyList: {
    gap: Space.md,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
  },
  thumbWrap: {
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: Radius.md,
    backgroundColor: Palette.greenSoft,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyBody: {
    flex: 1,
    gap: 3,
  },
  historyTitle: {
    marginTop: 2,
  },
  historyTrail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  pct: {
    fontFamily: Font.bold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
});
