import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  EasingFunction,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, LeafMark, ProgressBar } from '@/components/ui';
import { Palette, Radius, Space } from '@/constants/theme';
import { ScanningScreenProps } from '@/navigation/types';
import {
  analyzeLeafImage,
  AnalysisResult,
  ChlorosApiError,
  PredictionErrorResult,
} from '@/services/api';
import { addScanHistoryItem } from '@/utils/historyStore';
import {
  getActiveOriginalImageUri,
  getActiveScanImageUri,
  sanitizeImageUri,
  setActiveScanImageUri,
} from '@/utils/imageUri';
import { getAppSettings } from '@/utils/settingsStore';

const STATUS_MESSAGES = [
  'Mengunggah citra daun ke Chloros API...',
  'Mengekstraksi pola warna & tekstur bercak...',
  'Menghitung probabilitas klasifikasi penyakit...',
  'Mengambil informasi Knowledge Graph...',
];

const STEP_LABELS = [
  'Mengunggah citra daun',
  'Mengekstraksi warna & tekstur bercak',
  'Menghitung probabilitas penyakit',
  'Mengambil informasi Knowledge Graph',
];

const SCAN_EASING = Easing.bezierFn(0.77, 0, 0.175, 1);
const EASE_PULSE = Easing.inOut(Easing.quad);
/** Palette.lime (#D4F36B) as RGB for translucent glows. */
const LIME_RGB = '212,243,107';
const SHEET_OVERLAP = 28;
const SCAN_LINE = 2;
const SCAN_GLOW = 36;
const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;

type StepState = 'done' | 'active' | 'pending';

export function ScanningScreen({
  imageUri: propImageUri,
  onNavigateToResult,
}: Readonly<ScanningScreenProps> = {}) {
  const localParams = useLocalSearchParams<{
    imageUri?: string | string[];
    originalUri?: string | string[];
  }>();
  const memoryScanUri = getActiveScanImageUri();
  const memoryOriginalUri = getActiveOriginalImageUri();

  const paramImageUri = localParams.imageUri
    ? sanitizeImageUri(localParams.imageUri)
    : '';
  const paramOriginalUri = localParams.originalUri
    ? sanitizeImageUri(localParams.originalUri)
    : '';

  const primaryUri = propImageUri || memoryScanUri || paramImageUri;
  const backupUri = memoryOriginalUri || paramOriginalUri || primaryUri;

  const [displayUri, setDisplayUri] = useState<string>(primaryUri || backupUri);
  const imageUri = displayUri || primaryUri || backupUri;
  const [statusIndex, setStatusIndex] = useState(0);

  const hasAnalyzedRef = useRef(false);

  useEffect(() => {
    // Presentation-only progress: steps advance and settle on the last one
    // until the API responds (navigation happens as soon as it does).
    const intervalId = setInterval(() => {
      setStatusIndex((prev) => Math.min(prev + 1, STATUS_MESSAGES.length - 1));
    }, 900);

    let isMounted = true;

    async function navigateResult(uriToPass: string, result: AnalysisResult) {
      if (onNavigateToResult) {
        onNavigateToResult(uriToPass, result);
        return;
      }
      router.replace({
        pathname: '/result',
        params: {
          imageUri: encodeURIComponent(uriToPass),
          originalUri: encodeURIComponent(backupUri),
          resultJson: JSON.stringify(result),
        },
      });
    }

    async function performAnalysis() {
      const targetUri = primaryUri || backupUri;
      try {
        const result = await analyzeLeafImage(targetUri);
        if (!isMounted) return;

        let uriToPass = targetUri;
        if (getAppSettings().autoSaveHistory) {
          const saved = await addScanHistoryItem(targetUri, result);
          if (saved.imageUri) {
            uriToPass = saved.imageUri;
          }
        }

        if (!isMounted) return;
        setActiveScanImageUri(uriToPass, backupUri);
        await navigateResult(uriToPass, result);
      } catch (error) {
        if (!isMounted) return;

        const errorResult: PredictionErrorResult =
          error instanceof ChlorosApiError
            ? {
                status: 'error',
                httpStatus: error.httpStatus,
                detail: error.detail,
              }
            : {
                status: 'error',
                httpStatus: 0,
                detail:
                  'Terjadi gangguan jaringan saat menganalisis citra. Periksa koneksi Anda lalu coba lagi.',
              };

        setActiveScanImageUri(targetUri, backupUri);
        await navigateResult(targetUri, errorResult);
      }
    }

    if (!hasAnalyzedRef.current) {
      hasAnalyzedRef.current = true;
      void performAnalysis();
    }

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [backupUri, onNavigateToResult, primaryUri]);

  /* ------------------------------ presentation ----------------------------- */

  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const photoHeight = Math.round(height * 0.58);
  // Visible photo area sits between the status bar and the sheet overlap.
  const visibleTop = insets.top + 56;
  const visibleHeight = Math.max(160, photoHeight - SHEET_OVERLAP - visibleTop - Space.lg);
  const frameSize = Math.round(Math.max(160, Math.min(width * 0.7, visibleHeight, 360)));
  const frameTop = Math.round(visibleTop + (visibleHeight - frameSize) / 2);

  const activeStep = Math.min(statusIndex, STEP_LABELS.length - 1);
  const shownUri = imageUri ? displayUri || imageUri : '';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Photo area */}
      <View style={[styles.photo, { height: photoHeight }]}>
        {shownUri ? (
          <Image
            source={{ uri: shownUri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            onError={() => {
              if (backupUri && displayUri !== backupUri) {
                setDisplayUri(backupUri);
              }
            }}
            accessibilityLabel="Foto daun yang sedang dianalisis"
          />
        ) : (
          <View style={styles.placeholder}>
            <LeafMark size={64} color={Palette.lime} veinColor={Palette.night} />
          </View>
        )}

        <LinearGradient
          pointerEvents="none"
          colors={['rgba(18,21,18,0)', 'rgba(18,21,18,0.6)']}
          style={styles.photoFade}
        />

        <ScanFrame size={frameSize} top={frameTop} left={Math.round((width - frameSize) / 2)} reduced={reduced} />

        <LivePill reduced={reduced} top={insets.top + Space.md} />
      </View>

      {/* Sheet */}
      <View style={styles.sheet}>
        <ScrollView
          contentContainerStyle={[styles.sheetContent, { paddingBottom: Space.xl + insets.bottom }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <AppText variant="label">
            Langkah {activeStep + 1} dari {STEP_LABELS.length}
          </AppText>
          <AppText variant="title" style={styles.title} accessibilityRole="header">
            Menganalisis daun…
          </AppText>
          <Animated.View key={activeStep} entering={reduced ? undefined : FadeIn.duration(220)}>
            <AppText variant="caption" accessibilityLiveRegion="polite">
              {STATUS_MESSAGES[activeStep]}
            </AppText>
          </Animated.View>

          <View
            style={styles.progress}
            accessibilityRole="progressbar"
            accessibilityLabel="Kemajuan analisis"
            accessibilityValue={{ min: 0, max: STEP_LABELS.length, now: activeStep + 1 }}
          >
            <ProgressBar value={(activeStep + 1) / STEP_LABELS.length} color={Palette.ink} height={4} />
          </View>

          <View style={styles.stepList} accessibilityRole="list">
            {STEP_LABELS.map((label, i) => {
              let state: StepState = 'pending';
              if (i < activeStep) state = 'done';
              else if (i === activeStep) state = 'active';
              return <StepRow key={label} label={label} state={state} reduced={reduced} />;
            })}
          </View>

          <View style={styles.footNote}>
            <Ionicons name="shield-checkmark-outline" size={14} color={Palette.muted} />
            <AppText variant="caption" style={styles.footText}>
              Citra dikirim ke layanan Chloros secara in-memory.
            </AppText>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

/* --------------------------------- helpers -------------------------------- */

/** Infinite 0→1→0 loop on a shared value; static at 0 when reduced. Cancelled on unmount. */
function useLoop(duration: number, reduced: boolean, easing: EasingFunction = EASE_PULSE) {
  const v = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(v);
    v.set(0);
    if (reduced) return;
    v.set(withRepeat(withTiming(1, { duration, easing }), -1, true));
    return () => cancelAnimation(v);
  }, [duration, easing, reduced, v]);
  return v;
}

function LivePill({ reduced, top }: Readonly<{ reduced: boolean; top: number }>) {
  const pulse = useLoop(900, reduced);
  const dotStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.6 * pulse.get() }));

  return (
    <View style={[styles.pill, { top }]} accessible accessibilityLabel="Sedang menganalisis">
      <Animated.View style={[styles.pillDot, dotStyle]} />
      <AppText variant="caption" color={Palette.white}>
        Menganalisis
      </AppText>
    </View>
  );
}

interface ScanFrameProps {
  size: number;
  top: number;
  left: number;
  reduced: boolean;
}

function ScanFrame({ size, top, left, reduced }: Readonly<ScanFrameProps>) {
  const scan = useLoop(1600, reduced, SCAN_EASING);
  const travel = size - SCAN_LINE;

  const scanStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scan.get() * travel }],
  }));

  return (
    <View
      pointerEvents="none"
      style={[styles.frame, { width: size, height: size, top, left }]}
      importantForAccessibility="no-hide-descendants"
    >
      {reduced ? (
        <View style={styles.staticTint} />
      ) : (
        <Animated.View style={[styles.scanBand, scanStyle]}>
          <LinearGradient
            colors={[`rgba(${LIME_RGB},0)`, `rgba(${LIME_RGB},0.22)`, `rgba(${LIME_RGB},0)`]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={[`rgba(${LIME_RGB},0)`, Palette.lime, `rgba(${LIME_RGB},0)`]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.scanLine}
          />
        </Animated.View>
      )}

      <View style={[styles.bracket, styles.bracketTL]} />
      <View style={[styles.bracket, styles.bracketTR]} />
      <View style={[styles.bracket, styles.bracketBL]} />
      <View style={[styles.bracket, styles.bracketBR]} />
    </View>
  );
}

const STATE_LABEL: Record<StepState, string> = {
  done: 'selesai',
  active: 'sedang berjalan',
  pending: 'menunggu',
};

function StepRow({ label, state, reduced }: Readonly<{ label: string; state: StepState; reduced: boolean }>) {
  return (
    <View style={styles.stepRow} accessible accessibilityLabel={`${label}, ${STATE_LABEL[state]}`}>
      <StepIndicator state={state} reduced={reduced} />
      <AppText
        variant={state === 'pending' ? 'body' : 'bodyStrong'}
        color={state === 'pending' ? Palette.muted : Palette.ink}
        style={styles.stepLabel}
      >
        {label}
      </AppText>
    </View>
  );
}

function StepIndicator({ state, reduced }: Readonly<{ state: StepState; reduced: boolean }>) {
  if (state === 'done') {
    // Plain view, no entering/scale animation: the check icon must always render.
    return (
      <View style={[styles.circle, styles.circleDone]}>
        <Ionicons name="checkmark" size={14} color={Palette.white} />
      </View>
    );
  }
  if (state === 'active') {
    return <ActiveIndicator reduced={reduced} />;
  }
  return <View style={[styles.circle, styles.circlePending]} />;
}

function ActiveIndicator({ reduced }: Readonly<{ reduced: boolean }>) {
  const pulse = useLoop(700, reduced);
  const dotStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.55 * pulse.get() }));
  return (
    <View style={[styles.circle, styles.circleActive]}>
      <Animated.View style={[styles.activeDot, dotStyle]} />
    </View>
  );
}

/* --------------------------------- styles --------------------------------- */

const BRACKET = 28;
const BRACKET_W = 2;
const BRACKET_R = 6;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.night,
  },
  photo: {
    width: '100%',
    backgroundColor: Palette.night,
    overflow: 'hidden',
  },
  placeholder: {
    ...FILL,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.night,
  },
  photoFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '45%',
  },
  pill: {
    position: 'absolute',
    left: Space.screen,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(18,21,18,0.45)',
  },
  pillDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.lime,
  },
  frame: {
    position: 'absolute',
  },
  staticTint: {
    ...FILL,
    borderRadius: BRACKET_R,
    backgroundColor: `rgba(${LIME_RGB},0.08)`,
  },
  scanBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -(SCAN_GLOW - SCAN_LINE) / 2,
    height: SCAN_GLOW,
    justifyContent: 'center',
  },
  scanLine: {
    height: SCAN_LINE,
    borderRadius: 1,
  },
  bracket: {
    position: 'absolute',
    width: BRACKET,
    height: BRACKET,
    borderColor: Palette.white,
  },
  bracketTL: {
    top: 0,
    left: 0,
    borderTopWidth: BRACKET_W,
    borderLeftWidth: BRACKET_W,
    borderTopLeftRadius: BRACKET_R,
  },
  bracketTR: {
    top: 0,
    right: 0,
    borderTopWidth: BRACKET_W,
    borderRightWidth: BRACKET_W,
    borderTopRightRadius: BRACKET_R,
  },
  bracketBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: BRACKET_W,
    borderLeftWidth: BRACKET_W,
    borderBottomLeftRadius: BRACKET_R,
  },
  bracketBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: BRACKET_W,
    borderRightWidth: BRACKET_W,
    borderBottomRightRadius: BRACKET_R,
  },
  sheet: {
    flex: 1,
    marginTop: -SHEET_OVERLAP,
    backgroundColor: Palette.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: 'hidden',
  },
  sheetContent: {
    padding: Space.xl,
  },
  title: {
    marginTop: Space.xs,
    marginBottom: Space.xs,
  },
  progress: {
    marginVertical: Space.lg,
  },
  stepList: {
    gap: Space.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  stepLabel: {
    flex: 1,
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: {
    backgroundColor: Palette.ink,
  },
  circleActive: {
    backgroundColor: Palette.lime,
  },
  circlePending: {
    backgroundColor: Palette.surfaceMuted,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.ink,
  },
  footNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Space.xl,
  },
  footText: {
    flexShrink: 1,
  },
});
