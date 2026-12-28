import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ReactNode, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, Easing, FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  Card,
  ConfidenceMeter,
  IconButton,
  IconCircle,
  LeafMark,
  ListGroup,
  ListRow,
  PressableScale,
  ProgressBar,
  StatusLabel,
  type IoniconName,
} from '@/components/ui';
import { Font, Palette, Radius, Space } from '@/constants/theme';
import { ResultScreenProps } from '@/navigation/types';
import { AnalysisResult } from '@/services/api';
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

const PHOTO_HEIGHT = 360;
const SHEET_OVERLAP = 32;
/** Large button (56) + top padding of the bar */
const BOTTOM_BAR_CONTENT = 56 + Space.md;
/** Height of the fade above the bottom action bar */
const BOTTOM_FADE = 24;
/** Palette.bg (#F3F4EF) at 0 alpha, so the fade stays the same hue */
const BG_TRANSPARENT = 'rgba(243, 244, 239, 0)';
/** Accordion content aligns with row text: row padding 16 + icon 40 + gap 12 */
const ROW_TEXT_INSET = 68;

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);

/** Entrance builders are created once (module scope) — never per render. */
const ENTER = [0, 1].map((i) => FadeInDown.duration(320).delay(i * 60).easing(EASE_OUT));
const CONTENT_ENTER = FadeIn.duration(200);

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

function AccordionItem({
  title,
  subtitle,
  icon,
  defaultExpanded,
  children,
}: Readonly<{
  title: string;
  subtitle?: string;
  icon: IoniconName;
  defaultExpanded: boolean;
  children: ReactNode;
}>) {
  const [open, setOpen] = useState(defaultExpanded);

  return (
    <View>
      <PressableScale
        scaleTo={0.985}
        hitSlop={0}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        accessibilityHint={open ? 'Ketuk untuk menutup bagian' : 'Ketuk untuk membuka bagian'}
      >
        <ListRow
          title={title}
          subtitle={subtitle}
          icon={icon}
          trailing={
            <Animated.View
              style={[
                {
                  transitionProperty: 'transform',
                  transitionDuration: 200,
                  transitionTimingFunction: EASE_OUT_CSS,
                },
                { transform: [{ rotate: open ? '180deg' : '0deg' }] },
              ]}
            >
              <Ionicons name="chevron-down" size={18} color={Palette.muted} />
            </Animated.View>
          }
        />
      </PressableScale>

      {open ? (
        <Animated.View entering={CONTENT_ENTER} style={styles.accordionBody}>
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

function BulletList({
  items,
  numbered = false,
}: Readonly<{ items: KnowledgeGraphItem[]; numbered?: boolean }>) {
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View key={`${index}-${item.text.slice(0, 16)}`} style={styles.bulletRow}>
          {numbered ? (
            <View style={styles.stepCircle}>
              <AppText style={styles.stepText} color={Palette.ink}>
                {index + 1}
              </AppText>
            </View>
          ) : (
            <View style={styles.bulletDot} />
          )}
          <View style={styles.flexText}>
            <AppText variant="body" selectable>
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

function ProbabilityList({
  entries,
  highlightLabel,
  tone,
}: Readonly<{ entries: ProbabilityEntry[]; highlightLabel: string; tone: StatusTone }>) {
  const topColors = toneColors(tone);
  return (
    <View style={styles.list}>
      {entries.map((entry, idx) => {
        const isTop =
          entry.displayLabel.toLowerCase() ===
            formatPredictionLabel(highlightLabel).toLowerCase() ||
          (idx === 0 && !highlightLabel);
        const barWidth = Math.max(entry.percentage, entry.score > 0 ? 2 : 0);

        return (
          <View key={entry.label} style={styles.probRow}>
            <View style={styles.probLabelRow}>
              <AppText variant="bodyStrong" style={styles.flexText} numberOfLines={1}>
                {entry.displayLabel}
              </AppText>
              <AppText
                style={styles.probPercent}
                color={isTop ? topColors.fg : Palette.inkSoft}
                selectable
              >
                {entry.percentage.toFixed(1)}%
              </AppText>
            </View>
            <ProgressBar
              value={barWidth / 100}
              color={isTop ? topColors.solid : Palette.muted}
              height={4}
            />
          </View>
        );
      })}
    </View>
  );
}

function SummaryCard({
  eyebrow,
  title,
  statusLabel,
  plantName,
  summary,
  confidence,
  tone,
}: Readonly<{
  eyebrow: string;
  title: string;
  statusLabel: string;
  plantName?: string | null;
  summary: string;
  /** Omitted when the score is not meaningful (blurry photo). */
  confidence?: number;
  tone: StatusTone;
}>) {
  return (
    <Animated.View entering={ENTER[0]}>
      <Card style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={styles.summaryMain}>
            <AppText variant="label">{eyebrow}</AppText>
            <AppText variant="title" selectable accessibilityRole="header">
              {title}
            </AppText>
            <View style={styles.statusWrap}>
              <StatusLabel tone={tone} label={statusLabel} meta={plantName ?? undefined} />
            </View>
          </View>
          {confidence === undefined ? null : <ConfidenceMeter value={confidence} tone={tone} />}
        </View>
        {confidence === undefined ? null : (
          <View style={styles.summaryBar}>
            <ProgressBar value={confidence} color={toneColors(tone).solid} height={4} />
          </View>
        )}
        <AppText variant="body" style={styles.summaryText}>
          {summary}
        </AppText>
      </Card>
    </Animated.View>
  );
}

function InfoCard({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <Card tone="muted" style={styles.infoCard}>
      <AppText variant="heading">{title}</AppText>
      {children}
    </Card>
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
  content: ReactNode;
}

function SectionGroup({ sections }: Readonly<{ sections: SectionSpec[] }>) {
  if (sections.length === 0) return null;
  return (
    <ListGroup dividerInset={ROW_TEXT_INSET}>
      {sections.map((s, i) => (
        <AccordionItem
          key={s.key}
          title={s.title}
          subtitle={s.subtitle}
          icon={s.icon}
          defaultExpanded={i === 0}
        >
          {s.content}
        </AccordionItem>
      ))}
    </ListGroup>
  );
}

function probabilitySection(
  probabilities: ProbabilityEntry[],
  highlightLabel: string,
  tone: StatusTone
): SectionSpec {
  return {
    key: 'probabilities',
    title: 'Probabilitas',
    subtitle: `Skor keyakinan untuk ${probabilities.length} kelas klasifikasi`,
    icon: 'bar-chart-outline',
    content: (
      <ProbabilityList entries={probabilities} highlightLabel={highlightLabel} tone={tone} />
    ),
  };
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

  // Opens the in-app camera (which also offers the gallery).
  const handleScanAgainCamera = () => {
    router.replace('/camera');
  };

  const handleRetryAnalysis = () => {
    const targetUri = primaryUri || backupUri;
    if (!targetUri) {
      handleScanAgainCamera();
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
      `Halo Tim Chloros,\n\nSaya ingin melaporkan hasil analisis berikut:\n` +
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

  const primaryActionLabel = result.status === 'success' ? 'Scan ulang' : 'Foto ulang';

  const bottomBarHeight = BOTTOM_BAR_CONTENT + Math.max(insets.bottom, Space.md);

  return (
    <View style={styles.screen}>
      {/* light icons over the photo */}
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomBarHeight + Space.xl }}
        showsVerticalScrollIndicator={false}
      >
        {/* ================= PHOTO ================= */}
        <View style={styles.photo}>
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
            <View style={styles.photoFallback}>
              <LeafMark size={64} />
              <AppText variant="caption" color="rgba(255,255,255,0.64)">
                Citra daun tidak tersedia
              </AppText>
            </View>
          )}

          <View style={[styles.topBar, { top: insets.top + Space.sm }]} pointerEvents="box-none">
            <IconButton
              icon="chevron-back"
              tone="glass"
              onPress={handleGoHome}
              accessibilityLabel="Kembali ke Beranda"
            />
            <IconButton
              icon="flag-outline"
              tone="glass"
              onPress={handleReport}
              accessibilityLabel="Laporkan hasil diagnosis"
            />
          </View>
        </View>

        {/* ================= SHEET ================= */}
        <View style={styles.sheet}>
          {/* ----- STATE 1: SUCCESS ----- */}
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
                    title: 'Gejala',
                    icon: 'eye-outline',
                    content: <BulletList items={kg.symptoms} />,
                  });
                }
                if (kg.causes.length > 0) {
                  sections.push({
                    key: 'causes',
                    title: 'Penyebab',
                    icon: 'bug-outline',
                    content: <BulletList items={kg.causes} />,
                  });
                }
                if (kg.treatments.length > 0) {
                  sections.push({
                    key: 'treatments',
                    title: healthy ? 'Perawatan' : 'Penanganan',
                    icon: 'medkit-outline',
                    content: <BulletList items={kg.treatments} numbered />,
                  });
                }
                if (kg.preventions.length > 0) {
                  sections.push({
                    key: 'preventions',
                    title: 'Pencegahan',
                    icon: 'shield-checkmark-outline',
                    content: <BulletList items={kg.preventions} />,
                  });
                }
                for (const section of kg.extraSections) {
                  sections.push({
                    key: `extra-${section.key}`,
                    title: section.title,
                    icon: 'git-network-outline',
                    content: <BulletList items={section.items} />,
                  });
                }
              }
              if (probabilities.length > 0) {
                sections.push(probabilitySection(probabilities, result.predicted_label, tone));
              }

              return (
                <>
                  <SummaryCard
                    tone={tone}
                    eyebrow="Kemungkinan"
                    title={title}
                    statusLabel={healthy ? 'Daun sehat' : 'Penyakit terdeteksi'}
                    plantName={kg.plantName}
                    summary={
                      healthy
                        ? 'Tidak ditemukan gejala penyakit signifikan pada daun ini.'
                        : 'Gejala penyakit terdeteksi. Lihat penyebab dan penanganannya di bawah.'
                    }
                    confidence={result.confidence}
                  />

                  <Animated.View entering={ENTER[1]} style={styles.stack}>
                    {!kg.hasData && healthy ? (
                      <InfoCard title="Daun dalam kondisi sehat">
                        <AppText variant="body">
                          Tidak ditemukan gejala penyakit signifikan pada citra daun. Lanjutkan
                          perawatan rutin, jaga sirkulasi udara, dan pantau tanaman secara
                          berkala.
                        </AppText>
                      </InfoCard>
                    ) : null}

                    {!kg.hasData && !healthy ? (
                      <InfoCard title="Detail penyakit belum tersedia">
                        <AppText variant="body">
                          Klasifikasi berhasil mendeteksi{' '}
                          <AppText variant="bodyStrong">{title}</AppText>, namun data penyebab
                          dan penanganan belum tersedia dari layanan Knowledge Graph.
                        </AppText>
                      </InfoCard>
                    ) : null}

                    <SectionGroup sections={sections} />
                  </Animated.View>
                </>
              );
            })()}

          {/* ----- STATE 2: LOW CONFIDENCE ----- */}
          {result.status === 'low_confidence' &&
            (() => {
              const blurry = result.reason === 'blurry';
              const probabilities = sortProbabilities(result.probabilities);
              const sections: SectionSpec[] =
                !blurry && probabilities.length > 0
                  ? [probabilitySection(probabilities, result.candidate_label, 'warning')]
                  : [];

              return (
                <>
                  <SummaryCard
                    tone="warning"
                    eyebrow={blurry ? 'Belum bisa dinilai' : 'Dugaan terdekat'}
                    title={blurry ? 'Foto buram' : formatPredictionLabel(result.candidate_label)}
                    statusLabel={blurry ? 'Perlu foto ulang' : 'Keyakinan rendah'}
                    summary={
                      blurry
                        ? 'Foto kurang tajam, jadi kondisi daun belum dapat dinilai.'
                        : 'Skor belum melewati ambang keyakinan minimum, jadi detail penyakit dilewati.'
                    }
                    confidence={blurry ? undefined : result.confidence}
                  />

                  <Animated.View entering={ENTER[1]} style={styles.stack}>
                    <InfoCard title="Foto belum cukup jelas">
                      <AppText variant="body" selectable>
                        {result.message}
                      </AppText>
                      <View style={styles.tips}>
                        {PHOTO_TIPS.map((tip) => (
                          <View key={tip.icon} style={styles.tipRow}>
                            <IconCircle icon={tip.icon} size={32} tone="onSurfaceMuted" />
                            <AppText variant="body" style={styles.flexText}>
                              {tip.text}
                            </AppText>
                          </View>
                        ))}
                      </View>
                    </InfoCard>

                    <SectionGroup sections={sections} />
                  </Animated.View>
                </>
              );
            })()}

          {/* ----- STATE 3: ERROR ----- */}
          {result.status === 'error' && (
            <Animated.View entering={ENTER[0]}>
              <Card style={styles.errorCard}>
                <IconCircle icon="cloud-offline-outline" tone="danger" size={56} />
                <AppText
                  variant="heading"
                  style={[styles.centerText, styles.errorTitle]}
                  accessibilityRole="header"
                >
                  Gagal menganalisis
                </AppText>
                <AppText variant="body" style={[styles.centerText, styles.errorBody]} selectable>
                  {result.detail}
                </AppText>
                <View style={styles.errorStatus}>
                  <StatusLabel
                    tone="danger"
                    label={result.httpStatus > 0 ? `HTTP ${result.httpStatus}` : 'Gangguan koneksi'}
                  />
                </View>
                <View style={styles.errorActions}>
                  <Button
                    label="Coba lagi"
                    icon="refresh"
                    variant="primary"
                    onPress={handleRetryAnalysis}
                  />
                  <Button
                    label="Laporkan masalah"
                    icon="flag-outline"
                    variant="ghost"
                    onPress={handleReport}
                  />
                </View>
              </Card>
            </Animated.View>
          )}
        </View>
      </ScrollView>

      {/* ================= BOTTOM ACTION BAR ================= */}
      <View
        style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, Space.md) }]}
        pointerEvents="box-none"
      >
        {/* soft fade so scrolled content doesn't end in a hard edge */}
        <LinearGradient
          colors={[BG_TRANSPARENT, Palette.bg]}
          style={styles.bottomFade}
          pointerEvents="none"
        />
        <View style={styles.bottomActions}>
          <Button
            label="Beranda"
            icon="home-outline"
            variant="light"
            size="lg"
            onPress={handleGoHome}
            accessibilityLabel="Kembali ke Beranda"
            style={styles.homeAction}
          />
          <Button
            label={primaryActionLabel}
            icon="scan-outline"
            variant="accent"
            size="lg"
            onPress={handleScanAgainCamera}
            accessibilityLabel="Buka kamera untuk foto ulang daun"
            style={styles.scanAction}
          />
        </View>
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
  flexText: {
    flex: 1,
    minWidth: 0,
  },
  centerText: {
    textAlign: 'center',
  },

  /* Photo */
  photo: {
    height: PHOTO_HEIGHT,
    width: '100%',
    backgroundColor: Palette.night,
    overflow: 'hidden',
  },
  photoFallback: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.md,
    paddingBottom: SHEET_OVERLAP,
  },
  topBar: {
    position: 'absolute',
    left: Space.screen,
    right: Space.screen,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  /* Sheet */
  sheet: {
    marginTop: -SHEET_OVERLAP,
    paddingHorizontal: Space.screen,
    paddingTop: Space.xl,
    gap: Space.md,
    backgroundColor: Palette.bg,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderCurve: 'continuous',
  },
  stack: {
    gap: Space.md,
  },

  /* Summary */
  summaryCard: {
    padding: Space.xl,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.lg,
  },
  summaryMain: {
    flex: 1,
    minWidth: 0,
    gap: Space.xs,
  },
  statusWrap: {
    marginTop: Space.xs,
  },
  summaryBar: {
    marginTop: Space.lg,
  },
  summaryText: {
    marginTop: Space.md,
  },

  /* Accordion */
  accordionBody: {
    paddingLeft: ROW_TEXT_INSET,
    paddingRight: Space.lg,
    paddingBottom: Space.lg,
  },
  list: {
    gap: Space.md,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7.5,
    backgroundColor: Palette.ink,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.lime,
  },
  stepText: {
    fontFamily: Font.semibold,
    fontSize: 11.5,
    lineHeight: 14,
    fontVariant: ['tabular-nums'],
  },
  sourceText: {
    marginTop: 2,
  },

  /* Probability */
  probRow: {
    gap: 6,
  },
  probLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  probPercent: {
    fontFamily: Font.medium,
    fontSize: 14,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },

  /* Info cards */
  infoCard: {
    gap: Space.xs,
    padding: Space.xl,
  },
  tips: {
    marginTop: Space.md,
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
    paddingVertical: Space.xxl + 4,
    paddingHorizontal: Space.xl,
  },
  errorTitle: {
    marginTop: Space.lg,
  },
  errorBody: {
    marginTop: Space.xs,
    maxWidth: 300,
  },
  errorStatus: {
    marginTop: Space.md,
  },
  errorActions: {
    alignSelf: 'stretch',
    marginTop: Space.xl,
    gap: Space.xs,
  },

  /* Bottom bar */
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Space.screen,
    paddingTop: Space.md,
    backgroundColor: Palette.bg,
  },
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -BOTTOM_FADE,
    height: BOTTOM_FADE,
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  homeAction: {
    flex: 1,
  },
  scanAction: {
    flex: 1.6,
  },
});
