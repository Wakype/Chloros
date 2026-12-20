import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { ReactNode, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  cubicBezier,
  FadeIn,
  FadeInDown,
  LinearTransition,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  Card,
  ConfidenceRing,
  IconButton,
  LeafMark,
  PressableScale,
  StatusPill,
  type IoniconName,
} from '@/components/ui';
import { Font, Palette, Radius, Shadow, Space } from '@/constants/theme';
import { ResultScreenProps } from '@/navigation/types';
import { AnalysisResult } from '@/services/api';
import { captureLeafFromCamera } from '@/utils/imagePicker';
import {
  getActiveOriginalImageUri,
  getActiveScanImageUri,
  sanitizeImageUri,
} from '@/utils/imageUri';
import {
  formatPredictionLabel,
  isHealthyLabel,
  KnowledgeGraphItem,
  parseKnowledgeGraph,
  ProbabilityEntry,
  sortProbabilities,
} from '@/utils/knowledgeGraph';
import { StatusTone, toneColors } from '@/utils/uiStatus';

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const HERO_HEIGHT = 340;
const HERO_OVERLAP = 56;
const BOTTOM_BAR_CONTENT = 54 + Space.md * 2;

const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);

/** Entrance builders are created once (module scope) — never per render. */
const SUMMARY_ENTER = FadeInDown.duration(320);
const SECTION_ENTER = Array.from({ length: 14 }, (_, i) =>
  FadeInDown.duration(300).delay(120 + i * 50)
);
const CONTENT_ENTER = FadeIn.duration(200);
const SECTION_LAYOUT = LinearTransition.duration(220);

function sectionEnter(index: number) {
  return SECTION_ENTER[Math.min(index, SECTION_ENTER.length - 1)];
}

interface Tint {
  fg: string;
  bg: string;
}

const TINT = {
  neutral: { fg: Palette.inkSoft, bg: Palette.surfaceMuted },
  green: { fg: Palette.green, bg: Palette.greenSoft },
  lime: { fg: Palette.forest, bg: Palette.limeSoft },
  warning: { fg: toneColors('warning').fg, bg: toneColors('warning').bg },
  danger: { fg: toneColors('danger').fg, bg: toneColors('danger').bg },
} satisfies Record<string, Tint>;

const PHOTO_TIPS: { icon: IoniconName; text: string }[] = [
  { icon: 'sunny-outline', text: 'Pastikan cahaya mencukupi dan hindari bayangan pekat.' },
  { icon: 'scan-outline', text: 'Fokuskan kamera langsung pada area daun yang bergejala.' },
  { icon: 'hand-left-outline', text: 'Tahan kamera stabil agar foto tajam dan tidak buram.' },
];

/* -------------------------------------------------------------------------- */
/*  Param parsing (logic unchanged)                                           */
/* -------------------------------------------------------------------------- */

function parseResultParam(rawParam?: string | string[]): AnalysisResult {
  if (!rawParam) {
    return {
      status: 'error',
      httpStatus: 0,
      detail: 'Data hasil analisis tidak ditemukan. Silakan lakukan pemindaian ulang.',
    };
  }

  try {
    const rawJson = Array.isArray(rawParam) ? rawParam[0] : rawParam;
    const parsed = JSON.parse(rawJson) as AnalysisResult;
    if (
      parsed &&
      (parsed.status === 'success' ||
        parsed.status === 'low_confidence' ||
        parsed.status === 'error')
    ) {
      return parsed;
    }
  } catch {
    // Fall through to error state
  }

  return {
    status: 'error',
    httpStatus: 0,
    detail: 'Data hasil analisis tidak dapat dibaca. Silakan foto ulang daun.',
  };
}

/* -------------------------------------------------------------------------- */
/*  Presentational helpers                                                    */
/* -------------------------------------------------------------------------- */

function IconTile({ icon, tint, size = 40 }: Readonly<{ icon: IoniconName; tint: Tint; size?: number }>) {
  return (
    <View
      style={[
        styles.iconTile,
        { width: size, height: size, borderRadius: size * 0.34, backgroundColor: tint.bg },
      ]}
    >
      <Ionicons name={icon} size={size * 0.5} color={tint.fg} />
    </View>
  );
}

function SectionCard({
  index,
  title,
  subtitle,
  icon,
  tint,
  defaultExpanded,
  children,
}: Readonly<{
  index: number;
  title: string;
  subtitle?: string;
  icon: IoniconName;
  tint: Tint;
  defaultExpanded: boolean;
  children: ReactNode;
}>) {
  const [open, setOpen] = useState(defaultExpanded);

  return (
    <Animated.View entering={sectionEnter(index)} layout={SECTION_LAYOUT}>
      <Card padded={false}>
        <PressableScale
          scaleTo={0.985}
          hitSlop={0}
          onPress={() => setOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={title}
          accessibilityHint={open ? 'Ketuk untuk menutup bagian' : 'Ketuk untuk membuka bagian'}
          style={styles.sectionHeader}
        >
          <IconTile icon={icon} tint={tint} />
          <View style={styles.flexText}>
            <AppText variant="heading">{title}</AppText>
            {subtitle ? (
              <AppText variant="caption" style={styles.sectionSubtitle}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
          <Animated.View
            style={[
              styles.chevron,
              {
                transitionProperty: 'transform',
                transitionDuration: 200,
                transitionTimingFunction: EASE_OUT_CSS,
              },
              { transform: [{ rotate: open ? '180deg' : '0deg' }] },
            ]}
          >
            <Ionicons name="chevron-down" size={18} color={Palette.inkSoft} />
          </Animated.View>
        </PressableScale>

        {open ? (
          <Animated.View entering={CONTENT_ENTER} style={styles.sectionBody}>
            {children}
          </Animated.View>
        ) : null}
      </Card>
    </Animated.View>
  );
}

function BulletList({
  items,
  numbered = false,
}: Readonly<{ items: KnowledgeGraphItem[]; numbered?: boolean }>) {
  return (
    <View style={styles.bulletList}>
      {items.map((item, index) => (
        <View key={`${index}-${item.text.slice(0, 16)}`} style={styles.bulletRow}>
          {numbered ? (
            <View style={styles.stepCircle}>
              <AppText style={styles.stepText} color={Palette.forestDeep}>
                {index + 1}
              </AppText>
            </View>
          ) : (
            <View style={styles.bulletDot} />
          )}
          <View style={styles.flexText}>
            <AppText variant="body" color={Palette.ink} selectable>
              {item.text}
            </AppText>
            {item.sources && item.sources.length > 0 ? (
              <AppText variant="caption" style={styles.sourceText} selectable>
                Sumber: {item.sources.join(' • ')}
              </AppText>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function ProbabilityBars({
  entries,
  highlightLabel,
  tone,
}: Readonly<{ entries: ProbabilityEntry[]; highlightLabel: string; tone: StatusTone }>) {
  const topColor = toneColors(tone).solid;
  return (
    <View style={styles.probList}>
      {entries.map((entry, idx) => {
        const isTop =
          entry.displayLabel.toLowerCase() ===
            formatPredictionLabel(highlightLabel).toLowerCase() ||
          (idx === 0 && !highlightLabel);
        const barWidth = Math.max(entry.percentage, entry.score > 0 ? 2 : 0);

        return (
          <View key={entry.label} style={styles.probRow}>
            <View style={styles.probLabelRow}>
              <AppText
                variant={isTop ? 'bodyStrong' : 'body'}
                style={styles.probLabel}
                numberOfLines={1}
              >
                {entry.displayLabel}
              </AppText>
              <AppText
                style={styles.probPercent}
                color={isTop ? topColor : Palette.inkSoft}
                selectable
              >
                {entry.percentage.toFixed(1)}%
              </AppText>
            </View>
            <View style={styles.probTrack}>
              <View
                style={[
                  styles.probFill,
                  {
                    width: `${barWidth}%`,
                    backgroundColor: isTop ? topColor : Palette.muted,
                    opacity: isTop ? 1 : 0.45,
                  },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function PlantChip({ name }: Readonly<{ name: string }>) {
  return (
    <View style={styles.plantChip}>
      <Ionicons name="leaf" size={12} color={Palette.green} />
      <AppText variant="caption" color={Palette.inkSoft} numberOfLines={1} style={styles.plantChipText}>
        {name}
      </AppText>
    </View>
  );
}

function SummaryCard({
  pill,
  plantName,
  eyebrow,
  title,
  summary,
  confidence,
  tone,
}: Readonly<{
  pill: { label: string; icon: IoniconName };
  plantName?: string | null;
  eyebrow?: string;
  title: string;
  summary?: string;
  confidence: number;
  tone: StatusTone;
}>) {
  return (
    <Animated.View entering={SUMMARY_ENTER} style={styles.overlap}>
      <Card style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={styles.summaryMain}>
            <View style={styles.pillRow}>
              <StatusPill tone={tone} label={pill.label} icon={pill.icon} size="md" />
              {plantName ? <PlantChip name={plantName} /> : null}
            </View>
            {eyebrow ? (
              <AppText variant="label" style={styles.eyebrow}>
                {eyebrow}
              </AppText>
            ) : null}
            <AppText variant="title" selectable accessibilityRole="header">
              {title}
            </AppText>
          </View>
          <View style={styles.ringWrap}>
            <ConfidenceRing value={confidence} tone={tone} size={88} />
          </View>
        </View>
        {summary ? (
          <AppText variant="body" style={styles.summaryText}>
            {summary}
          </AppText>
        ) : null}
      </Card>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen                                                                    */
/* -------------------------------------------------------------------------- */

interface SectionSpec {
  key: string;
  title: string;
  subtitle?: string;
  icon: IoniconName;
  tint: Tint;
  content: ReactNode;
}

function renderSections(sections: SectionSpec[], startIndex = 0) {
  return sections.map((s, i) => (
    <SectionCard
      key={s.key}
      index={startIndex + i}
      title={s.title}
      subtitle={s.subtitle}
      icon={s.icon}
      tint={s.tint}
      defaultExpanded={i < 2}
    >
      {s.content}
    </SectionCard>
  ));
}

export function ResultScreen({
  imageUri: propImageUri,
  result: propResult,
  onScanAgain,
}: Readonly<ResultScreenProps> = {}) {
  const insets = useSafeAreaInsets();
  const localParams = useLocalSearchParams<{
    imageUri?: string | string[];
    originalUri?: string | string[];
    resultJson?: string | string[];
  }>();

  const memoryScanUri = getActiveScanImageUri();
  const memoryOriginalUri = getActiveOriginalImageUri();

  const paramImageUri = localParams.imageUri
    ? sanitizeImageUri(localParams.imageUri)
    : '';
  const paramOriginalUri = localParams.originalUri
    ? sanitizeImageUri(localParams.originalUri)
    : '';

  const primaryUri = propImageUri || paramImageUri || memoryScanUri;
  const backupUri = paramOriginalUri || memoryOriginalUri || primaryUri;

  const [displayUri, setDisplayUri] = useState<string>(primaryUri || backupUri);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const result: AnalysisResult = propResult ?? parseResultParam(localParams.resultJson);

  const handleGoHome = () => {
    if (onScanAgain) {
      onScanAgain();
    } else {
      router.replace('/');
    }
  };

  const handleScanAgainCamera = async () => {
    const picked = await captureLeafFromCamera();
    if (!picked) return;

    router.replace({
      pathname: '/scanning',
      params: {
        imageUri: encodeURIComponent(picked.finalUri),
        originalUri: encodeURIComponent(picked.originalUri),
      },
    });
  };

  const handleRetryAnalysis = () => {
    const targetUri = primaryUri || backupUri;
    if (!targetUri) {
      void handleScanAgainCamera();
      return;
    }

    router.replace({
      pathname: '/scanning',
      params: {
        imageUri: encodeURIComponent(targetUri),
        originalUri: encodeURIComponent(backupUri || targetUri),
      },
    });
  };

  const handleReport = async () => {
    const email = 'laporan@daunsehat.id';
    const label =
      result.status === 'success'
        ? formatPredictionLabel(result.predicted_label)
        : result.status === 'low_confidence'
          ? `Keyakinan Rendah (${formatPredictionLabel(result.candidate_label)})`
          : 'Error Analisis';
    const confidenceText =
      result.status === 'error'
        ? 'N/A'
        : `${(result.confidence * 100).toFixed(1)}%`;
    const topProbs =
      result.status === 'error'
        ? '-'
        : sortProbabilities(result.probabilities)
            .slice(0, 4)
            .map((p) => `${p.displayLabel}: ${p.percentage.toFixed(1)}%`)
            .join(', ');

    const subject = encodeURIComponent(`Laporan Diagnosis: ${label}`);
    const body = encodeURIComponent(
      `Halo Tim DaunSehat,\n\nSaya ingin melaporkan hasil analisis berikut:\n` +
        `- Status: ${result.status}\n` +
        `- Label: ${label}\n` +
        `- Keyakinan: ${confidenceText}\n` +
        `- Probabilitas: ${topProbs}\n\n` +
        `Komentar / Koreksi Saya:\n[Mohon jelaskan kondisi daun sebenarnya]\n\nTerima kasih.`
    );

    const mailtoUrl = `mailto:${email}?subject=${subject}&body=${body}`;
    try {
      const supported = await Linking.canOpenURL(mailtoUrl);
      if (supported) {
        await Linking.openURL(mailtoUrl);
      } else {
        Alert.alert(
          'Laporkan Hasil Analisis',
          `Aplikasi email tidak tersedia. Silakan kirim laporan ke:\n${email}`
        );
      }
    } catch {
      Alert.alert(
        'Laporkan Hasil Analisis',
        `Silakan kirim laporan Anda ke:\n${email}`
      );
    }
  };

  const primaryActionLabel =
    result.status === 'success' ? 'Scan Ulang' : 'Foto Ulang';

  const bottomBarHeight = BOTTOM_BAR_CONTENT + Math.max(insets.bottom, Space.md);

  return (
    <View style={styles.screen}>
      {/* light icons over the hero photo */}
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomBarHeight + Space.xxl }}
        showsVerticalScrollIndicator={false}
      >
        {/* ================= HERO PHOTO ================= */}
        <View style={styles.hero}>
          {displayUri && !imageLoadFailed ? (
            <Image
              source={{ uri: displayUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200}
              accessibilityLabel="Foto daun yang dianalisis"
              onError={() => {
                if (backupUri && displayUri !== backupUri) {
                  setDisplayUri(backupUri);
                } else {
                  setImageLoadFailed(true);
                }
              }}
            />
          ) : (
            <View style={styles.heroFallback}>
              <LeafMark size={84} color={Palette.lime} veinColor={Palette.forest} />
              <AppText variant="caption" color="rgba(255,255,255,0.72)">
                Citra daun tidak tersedia
              </AppText>
            </View>
          )}
          <LinearGradient
            colors={['rgba(247,245,238,0)', 'rgba(247,245,238,0.55)', Palette.bg]}
            locations={[0, 0.55, 1]}
            style={styles.heroFade}
            pointerEvents="none"
          />
        </View>

        <View style={styles.content}>
          {/* ================= STATE 1: SUCCESS ================= */}
          {result.status === 'success' &&
            (() => {
              const healthy = isHealthyLabel(result.predicted_label);
              const tone: StatusTone = healthy ? 'healthy' : 'danger';
              const probabilities = sortProbabilities(result.probabilities);
              const kg = parseKnowledgeGraph(result.knowledge_graph);
              const title = formatPredictionLabel(result.predicted_label);

              const sections: SectionSpec[] = [];
              if (kg.hasData) {
                if (kg.description) {
                  sections.push({
                    key: 'desc',
                    title: 'Deskripsi',
                    icon: 'information-circle-outline',
                    tint: TINT.neutral,
                    content: (
                      <AppText variant="body" selectable>
                        {kg.description}
                      </AppText>
                    ),
                  });
                }
                if (kg.symptoms.length > 0) {
                  sections.push({
                    key: 'symptoms',
                    title: 'Gejala Khas',
                    icon: 'eye-outline',
                    tint: TINT.warning,
                    content: <BulletList items={kg.symptoms} />,
                  });
                }
                if (kg.causes.length > 0) {
                  sections.push({
                    key: 'causes',
                    title: 'Penyebab Penyakit',
                    icon: 'bug-outline',
                    tint: TINT.danger,
                    content: <BulletList items={kg.causes} />,
                  });
                }
                if (kg.treatments.length > 0) {
                  sections.push({
                    key: 'treatments',
                    title: healthy
                      ? 'Rekomendasi Perawatan & Pencegahan'
                      : 'Rekomendasi Penanganan',
                    icon: 'medkit-outline',
                    tint: TINT.green,
                    content: <BulletList items={kg.treatments} numbered />,
                  });
                }
                if (kg.preventions.length > 0) {
                  sections.push({
                    key: 'preventions',
                    title: 'Langkah Pencegahan',
                    icon: 'shield-checkmark-outline',
                    tint: TINT.lime,
                    content: <BulletList items={kg.preventions} />,
                  });
                }
                for (const section of kg.extraSections) {
                  sections.push({
                    key: `extra-${section.key}`,
                    title: section.title,
                    icon: 'git-network-outline',
                    tint: TINT.neutral,
                    content: <BulletList items={section.items} />,
                  });
                }
              }
              if (probabilities.length > 0) {
                sections.push({
                  key: 'probabilities',
                  title: 'Distribusi Probabilitas',
                  subtitle: `Skor keyakinan untuk ${probabilities.length} kelas klasifikasi`,
                  icon: 'bar-chart-outline',
                  tint: TINT.green,
                  content: (
                    <ProbabilityBars
                      entries={probabilities}
                      highlightLabel={result.predicted_label}
                      tone={tone}
                    />
                  ),
                });
              }

              return (
                <>
                  <SummaryCard
                    tone={tone}
                    pill={
                      healthy
                        ? { label: 'Daun Sehat', icon: 'checkmark-circle' }
                        : { label: 'Penyakit Terdeteksi', icon: 'alert-circle' }
                    }
                    plantName={kg.plantName}
                    title={title}
                    summary={
                      healthy
                        ? 'Tidak ditemukan gejala penyakit signifikan pada daun ini.'
                        : 'Gejala penyakit terdeteksi. Lihat penyebab dan penanganannya di bawah.'
                    }
                    confidence={result.confidence}
                  />

                  {!kg.hasData && healthy ? (
                    <Animated.View entering={sectionEnter(0)}>
                      <Card tone="muted" style={styles.healthyTip}>
                        <View style={styles.healthyTipIcon}>
                          <Ionicons name="leaf" size={20} color={Palette.forest} />
                        </View>
                        <View style={styles.flexText}>
                          <AppText variant="heading" color={Palette.forest}>
                            Daun Dalam Kondisi Sehat
                          </AppText>
                          <AppText variant="body" style={styles.tipBody}>
                            Tidak ditemukan gejala penyakit signifikan pada citra daun.
                            Lanjutkan perawatan rutin, jaga sirkulasi udara, dan pantau
                            tanaman secara berkala.
                          </AppText>
                        </View>
                      </Card>
                    </Animated.View>
                  ) : null}

                  {!kg.hasData && !healthy ? (
                    <Animated.View entering={sectionEnter(0)}>
                      <Card tone="muted" style={styles.infoRow}>
                        <IconTile icon="git-network-outline" tint={{ fg: Palette.inkSoft, bg: Palette.surface }} />
                        <View style={styles.flexText}>
                          <AppText variant="bodyStrong">
                            Detail Knowledge Graph Belum Tersedia
                          </AppText>
                          <AppText variant="body" style={styles.tipBody}>
                            Klasifikasi berhasil mendeteksi{' '}
                            <AppText variant="bodyStrong">{title}</AppText>, namun data
                            penyebab dan penanganan belum tersedia dari layanan Knowledge
                            Graph.
                          </AppText>
                        </View>
                      </Card>
                    </Animated.View>
                  ) : null}

                  {renderSections(sections, kg.hasData ? 0 : 1)}
                </>
              );
            })()}

          {/* ================= STATE 2: LOW CONFIDENCE ================= */}
          {result.status === 'low_confidence' &&
            (() => {
              const probabilities = sortProbabilities(result.probabilities);
              const warn = toneColors('warning');
              const sections: SectionSpec[] =
                probabilities.length > 0
                  ? [
                      {
                        key: 'probabilities',
                        title: 'Distribusi Probabilitas',
                        subtitle: `Skor keyakinan untuk ${probabilities.length} kelas klasifikasi`,
                        icon: 'bar-chart-outline',
                        tint: TINT.green,
                        content: (
                          <ProbabilityBars
                            entries={probabilities}
                            highlightLabel={result.candidate_label}
                            tone="warning"
                          />
                        ),
                      },
                    ]
                  : [];

              return (
                <>
                  <SummaryCard
                    tone="warning"
                    pill={{ label: 'Keyakinan Rendah', icon: 'help-circle' }}
                    eyebrow="Dugaan terdekat sistem"
                    title={formatPredictionLabel(result.candidate_label)}
                    confidence={result.confidence}
                  />

                  <Animated.View entering={sectionEnter(0)}>
                    <Card
                      style={[styles.toneCard, { backgroundColor: warn.bg, borderColor: '#F2DDB0' }]}
                    >
                      <View style={styles.toneCardHead}>
                        <IconTile icon="alert-circle-outline" tint={{ fg: warn.fg, bg: Palette.surface }} />
                        <AppText variant="heading" style={styles.flexText}>
                          Citra Belum Cukup Yakin
                        </AppText>
                      </View>
                      <AppText variant="body" color={Palette.ink} selectable>
                        {result.message}
                      </AppText>
                      <AppText variant="caption" color={warn.fg}>
                        Skor belum melewati ambang batas keyakinan minimum sehingga detail
                        Knowledge Graph dilewati.
                      </AppText>
                    </Card>
                  </Animated.View>

                  <Animated.View entering={sectionEnter(1)}>
                    <Card style={styles.tipsCard}>
                      <View style={styles.toneCardHead}>
                        <IconTile icon="camera-outline" tint={TINT.lime} />
                        <AppText variant="heading" style={styles.flexText}>
                          Panduan Foto Terbaik
                        </AppText>
                      </View>
                      {PHOTO_TIPS.map((tip) => (
                        <View key={tip.icon} style={styles.tipRow}>
                          <IconTile icon={tip.icon} tint={TINT.green} size={32} />
                          <AppText variant="body" style={styles.flexText}>
                            {tip.text}
                          </AppText>
                        </View>
                      ))}
                    </Card>
                  </Animated.View>

                  {renderSections(sections, 2)}
                </>
              );
            })()}

          {/* ================= STATE 3: ERROR ================= */}
          {result.status === 'error' && (
            <Animated.View entering={SUMMARY_ENTER} style={styles.overlap}>
              <Card
                style={[
                  styles.summaryCard,
                  styles.errorCard,
                  { borderColor: '#F3CBC5' },
                ]}
              >
                <View style={styles.errorIcon}>
                  <Ionicons name="cloud-offline-outline" size={34} color={Palette.danger} />
                </View>
                <StatusPill
                  tone="danger"
                  size="md"
                  icon="warning-outline"
                  label={result.httpStatus > 0 ? `HTTP ${result.httpStatus}` : 'Gangguan Koneksi'}
                />
                <AppText variant="title" style={styles.centerText} accessibilityRole="header">
                  Gagal menganalisis citra
                </AppText>
                <AppText variant="body" style={styles.centerText} selectable>
                  {result.detail}
                </AppText>
                <View style={styles.errorActions}>
                  <Button
                    label="Coba Analisis Lagi"
                    icon="refresh"
                    variant="primary"
                    onPress={handleRetryAnalysis}
                    style={styles.fullWidth}
                  />
                  <Button
                    label="Laporkan Masalah"
                    icon="flag-outline"
                    variant="danger"
                    onPress={handleReport}
                    style={styles.fullWidth}
                  />
                </View>
              </Card>
            </Animated.View>
          )}
        </View>
      </ScrollView>

      {/* ================= FLOATING TOP BAR ================= */}
      <View style={[styles.topBar, { top: insets.top + Space.sm }]} pointerEvents="box-none">
        <IconButton
          icon="chevron-back"
          tone="dark"
          onPress={handleGoHome}
          accessibilityLabel="Kembali ke Beranda"
        />
        <IconButton
          icon="flag-outline"
          tone="dark"
          onPress={handleReport}
          accessibilityLabel="Laporkan hasil diagnosis"
        />
      </View>

      {/* ================= BOTTOM ACTION BAR ================= */}
      <View
        style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, Space.md) }]}
      >
        <Button
          label={primaryActionLabel}
          icon="camera"
          variant="primary"
          size="lg"
          onPress={handleScanAgainCamera}
          accessibilityLabel="Buka kamera untuk foto ulang daun"
          style={styles.flexOne}
        />
        <Button
          label="Beranda"
          icon="home-outline"
          variant="outline"
          size="lg"
          onPress={handleGoHome}
          accessibilityLabel="Kembali ke Beranda"
        />
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Styles                                                                    */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  flexOne: {
    flex: 1,
  },
  flexText: {
    flex: 1,
    minWidth: 0,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  centerText: {
    textAlign: 'center',
  },

  /* Hero */
  hero: {
    height: HERO_HEIGHT,
    width: '100%',
    backgroundColor: Palette.forest,
    overflow: 'hidden',
  },
  heroFallback: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.md,
    paddingBottom: HERO_OVERLAP,
  },
  heroFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 150,
  },
  topBar: {
    position: 'absolute',
    left: Space.xl,
    right: Space.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  /* Content */
  content: {
    paddingHorizontal: Space.xl,
    gap: Space.md,
  },
  overlap: {
    marginTop: -HERO_OVERLAP,
    marginBottom: Space.xs,
  },
  summaryCard: {
    borderRadius: Radius.xl,
    padding: Space.xl,
    ...Shadow.float,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  summaryMain: {
    flex: 1,
    minWidth: 0,
    gap: Space.sm,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Space.sm,
    marginBottom: Space.xs,
  },
  eyebrow: {
    marginTop: Space.xs,
  },
  ringWrap: {
    flexShrink: 0,
  },
  summaryText: {
    marginTop: Space.md,
  },
  plantChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceMuted,
  },
  plantChipText: {
    flexShrink: 1,
    fontFamily: Font.semibold,
  },

  /* Collapsible sections */
  iconTile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    minHeight: 44,
    padding: Space.lg,
  },
  sectionSubtitle: {
    marginTop: 2,
  },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surfaceMuted,
  },
  sectionBody: {
    paddingHorizontal: Space.lg,
    paddingBottom: Space.lg,
  },

  /* Bullets */
  bulletList: {
    gap: Space.md,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  bulletDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 7,
    marginLeft: 4,
    backgroundColor: Palette.green,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.lime,
  },
  stepText: {
    fontFamily: Font.extrabold,
    fontSize: 12,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
  },
  sourceText: {
    marginTop: 3,
  },

  /* Probability */
  probList: {
    gap: Space.md,
  },
  probRow: {
    gap: 6,
  },
  probLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  probLabel: {
    flex: 1,
    minWidth: 0,
  },
  probPercent: {
    fontFamily: Font.bold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  probTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.surfaceMuted,
    overflow: 'hidden',
  },
  probFill: {
    height: '100%',
    borderRadius: 4,
  },

  /* Tip / info cards */
  healthyTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
    backgroundColor: Palette.limeSoft,
    borderLeftWidth: 4,
    borderLeftColor: Palette.lime,
  },
  healthyTipIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.lime,
  },
  tipBody: {
    marginTop: Space.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  toneCard: {
    gap: Space.sm,
    borderWidth: 1,
  },
  toneCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    marginBottom: Space.xs,
  },
  tipsCard: {
    gap: Space.md,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },

  /* Error */
  errorCard: {
    alignItems: 'center',
    gap: Space.md,
    borderWidth: 1,
  },
  errorIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.dangerSoft,
  },
  errorActions: {
    alignSelf: 'stretch',
    gap: Space.sm,
    marginTop: Space.xs,
  },

  /* Bottom bar */
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingHorizontal: Space.xl,
    paddingTop: Space.md,
    backgroundColor: Palette.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Palette.line,
  },
});
