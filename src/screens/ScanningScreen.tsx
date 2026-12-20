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
  FadeIn,
  FadeInDown,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, LeafMark } from '@/components/ui';
import { Font, Palette, Radius, Space } from '@/constants/theme';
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
const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_PULSE = Easing.inOut(Easing.quad);
const EASE_BREATHE = Easing.inOut(Easing.sin);
const LIME_RGB = '184,224,74';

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
  const { width, height } = useWindowDimensions();
  const frameSize = Math.round(Math.max(200, Math.min(width - 64, height * 0.42, 340)));

  const activeStep = Math.min(statusIndex, STEP_LABELS.length - 1);
  const progress = (activeStep + 0.6) / STEP_LABELS.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <LinearGradient
        pointerEvents="none"
        colors={[`rgba(${LIME_RGB},0.10)`, `rgba(${LIME_RGB},0.02)`, 'rgba(18,61,42,0)']}
        locations={[0, 0.4, 1]}
        style={styles.topGlow}
      />

      <View style={styles.topBar}>
        <View style={styles.brand} accessible accessibilityLabel="DaunSehat">
          <LeafMark size={22} color={Palette.lime} veinColor={Palette.forest} />
          <AppText style={styles.brandText} color={Palette.white}>
            DaunSehat
          </AppText>
        </View>
        <LivePill reduced={reduced} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <ScanFrame
          size={frameSize}
          uri={imageUri ? displayUri || imageUri : ''}
          reduced={reduced}
          onImageError={() => {
            if (backupUri && displayUri !== backupUri) {
              setDisplayUri(backupUri);
            }
          }}
        />

        <View style={styles.textBlock}>
          <AppText variant="title" color={Palette.white} style={styles.title} accessibilityRole="header">
            Menganalisis daun…
          </AppText>
          <Animated.View key={activeStep} entering={FadeIn.duration(260)}>
            <AppText
              variant="body"
              color="rgba(255,255,255,0.65)"
              style={styles.subtitle}
              accessibilityLiveRegion="polite"
            >
              {STATUS_MESSAGES[activeStep]}
            </AppText>
          </Animated.View>
        </View>

        <View style={styles.stepsCard}>
          <View style={styles.progressHeader}>
            <AppText variant="label" color="rgba(255,255,255,0.55)">
              Langkah {activeStep + 1} dari {STEP_LABELS.length}
            </AppText>
            <AppText variant="label" color={Palette.lime}>
              AI Chloros
            </AppText>
          </View>
          <ProgressBar progress={progress} reduced={reduced} />

          <View style={styles.stepList} accessibilityRole="list">
            {STEP_LABELS.map((label, i) => {
              let state: StepState = 'pending';
              if (i < activeStep) state = 'done';
              else if (i === activeStep) state = 'active';
              return (
                <StepRow
                  key={label}
                  index={i}
                  label={label}
                  state={state}
                  isLast={i === STEP_LABELS.length - 1}
                  reduced={reduced}
                />
              );
            })}
          </View>
        </View>

        <View style={styles.footNote}>
          <Ionicons name="shield-checkmark-outline" size={14} color="rgba(255,255,255,0.5)" />
          <AppText variant="caption" color="rgba(255,255,255,0.5)" style={styles.footText}>
            Citra dikirim ke layanan klasifikasi Chloros secara in-memory.
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* --------------------------------- helpers -------------------------------- */

/** Infinite 0→1→0 loop on a shared value; static at `staticValue` when reduced. */
function useLoop(duration: number, reduced: boolean, easing = EASE_PULSE, staticValue = 0) {
  const v = useSharedValue(staticValue);
  useEffect(() => {
    if (reduced) {
      cancelAnimation(v);
      v.set(staticValue);
      return;
    }
    v.set(0);
    v.set(withRepeat(withTiming(1, { duration, easing }), -1, true));
    return () => cancelAnimation(v);
  }, [duration, easing, reduced, staticValue, v]);
  return v;
}

function LivePill({ reduced }: Readonly<{ reduced: boolean }>) {
  const pulse = useLoop(900, reduced);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: 1 - 0.55 * pulse.get(),
  }));
  const pingStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - pulse.get()),
    transform: [{ scale: 1 + 1.4 * pulse.get() }],
  }));

  return (
    <View style={styles.pill} accessible accessibilityLabel="Sedang menganalisis">
      <View style={styles.dotWrap}>
        {reduced ? null : <Animated.View style={[styles.dotPing, pingStyle]} />}
        <Animated.View style={[styles.dot, dotStyle]} />
      </View>
      <AppText style={styles.pillText} color={Palette.lime}>
        Menganalisis
      </AppText>
    </View>
  );
}

interface ScanFrameProps {
  size: number;
  uri: string;
  reduced: boolean;
  onImageError: () => void;
}

function ScanFrame({ size, uri, reduced, onImageError }: Readonly<ScanFrameProps>) {
  const scan = useLoop(1600, reduced, SCAN_EASING);
  const breathe = useLoop(1400, reduced, EASE_BREATHE);

  const scanStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scan.get() * size }],
  }));

  return (
    <View style={[styles.frameWrap, { width: size + 28, height: size + 28 }]}>
      <View
        pointerEvents="none"
        style={[styles.frameHalo, { width: size + 80, height: size + 80, borderRadius: (size + 80) / 2 }]}
      >
        <LinearGradient
          colors={[`rgba(${LIME_RGB},0.16)`, `rgba(${LIME_RGB},0.04)`, 'rgba(18,61,42,0)']}
          locations={[0, 0.5, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <View style={[styles.frame, { width: size, height: size }]}>
        {uri ? (
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            onError={onImageError}
            accessibilityLabel="Foto daun yang sedang dianalisis"
          />
        ) : (
          <View style={styles.placeholder}>
            <LeafMark size={64} color={Palette.lime} veinColor={Palette.forestDeep} />
            <AppText variant="caption" color="rgba(255,255,255,0.6)">
              Memindai daun...
            </AppText>
          </View>
        )}

        {/* dark tint + measurement grid */}
        <View pointerEvents="none" style={styles.tint} />
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {[0.25, 0.5, 0.75].map((p) => (
            <View key={`v${p}`} style={[styles.gridV, { left: `${p * 100}%` }]} />
          ))}
          {[0.25, 0.5, 0.75].map((p) => (
            <View key={`h${p}`} style={[styles.gridH, { top: `${p * 100}%` }]} />
          ))}
        </View>

        {reduced ? (
          <LinearGradient
            pointerEvents="none"
            colors={[`rgba(${LIME_RGB},0)`, `rgba(${LIME_RGB},0.10)`, `rgba(${LIME_RGB},0.22)`]}
            locations={[0, 0.6, 1]}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <Animated.View pointerEvents="none" style={[styles.scanBand, scanStyle]}>
            <LinearGradient
              colors={[`rgba(${LIME_RGB},0)`, `rgba(${LIME_RGB},0.32)`, `rgba(${LIME_RGB},0)`]}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={[`rgba(${LIME_RGB},0)`, `rgba(${LIME_RGB},1)`, `rgba(${LIME_RGB},0)`]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.scanLine}
            />
          </Animated.View>
        )}
      </View>

      <Bracket corner="tl" breathe={breathe} />
      <Bracket corner="tr" breathe={breathe} />
      <Bracket corner="bl" breathe={breathe} />
      <Bracket corner="br" breathe={breathe} />
    </View>
  );
}

const BRACKET = 30;
const BRACKET_RADIUS = Radius.xl + 4;

function Bracket({
  corner,
  breathe,
}: Readonly<{ corner: 'tl' | 'tr' | 'bl' | 'br'; breathe: SharedValue<number> }>) {
  const sx = corner === 'tl' || corner === 'bl' ? -1 : 1;
  const sy = corner === 'tl' || corner === 'tr' ? -1 : 1;

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: sx * 3 * breathe.get() }, { translateY: sy * 3 * breathe.get() }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.bracket,
        sy < 0 ? { top: 0, borderTopWidth: 3 } : { bottom: 0, borderBottomWidth: 3 },
        sx < 0 ? { left: 0, borderLeftWidth: 3 } : { right: 0, borderRightWidth: 3 },
        corner === 'tl' && { borderTopLeftRadius: BRACKET_RADIUS },
        corner === 'tr' && { borderTopRightRadius: BRACKET_RADIUS },
        corner === 'bl' && { borderBottomLeftRadius: BRACKET_RADIUS },
        corner === 'br' && { borderBottomRightRadius: BRACKET_RADIUS },
        style,
      ]}
    />
  );
}

function ProgressBar({ progress, reduced }: Readonly<{ progress: number; reduced: boolean }>) {
  const value = useSharedValue(reduced ? progress : 0);

  useEffect(() => {
    value.set(reduced ? progress : withTiming(progress, { duration: 700, easing: EASE_OUT }));
  }, [progress, reduced, value]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: value.get() }],
  }));

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel="Kemajuan analisis"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}

const STATE_LABEL: Record<StepState, string> = {
  done: 'selesai',
  active: 'sedang berjalan',
  pending: 'menunggu',
};

interface StepRowProps {
  index: number;
  label: string;
  state: StepState;
  isLast: boolean;
  reduced: boolean;
}

function StepRow({ index, label, state, isLast, reduced }: Readonly<StepRowProps>) {
  return (
    <Animated.View
      entering={FadeInDown.delay(120 + index * 90).duration(420).easing(EASE_OUT)}
      style={styles.stepRow}
      accessible
      accessibilityLabel={`${label}, ${STATE_LABEL[state]}`}
    >
      <View style={styles.stepRail}>
        <StepIndicator state={state} reduced={reduced} />
        {isLast ? null : (
          <View
            style={[
              styles.connector,
              { backgroundColor: state === 'done' ? `rgba(${LIME_RGB},0.55)` : 'rgba(255,255,255,0.12)' },
            ]}
          />
        )}
      </View>
      <AppText
        variant={state === 'active' ? 'bodyStrong' : 'body'}
        color={state === 'pending' ? 'rgba(255,255,255,0.55)' : Palette.white}
        style={styles.stepLabel}
      >
        {label}
      </AppText>
    </Animated.View>
  );
}

function StepIndicator({ state, reduced }: Readonly<{ state: StepState; reduced: boolean }>) {
  if (state === 'done') {
    return (
      <Animated.View entering={ZoomIn.duration(240).easing(EASE_OUT)} style={[styles.circle, styles.circleDone]}>
        <Ionicons name="checkmark" size={15} color={Palette.forest} />
      </Animated.View>
    );
  }
  if (state === 'active') {
    return <ActiveIndicator reduced={reduced} />;
  }
  return <View style={[styles.circle, styles.circlePending]} />;
}

function ActiveIndicator({ reduced }: Readonly<{ reduced: boolean }>) {
  const pulse = useLoop(700, reduced);
  const dotStyle = useAnimatedStyle(() => ({
    opacity: 1 - 0.5 * pulse.get(),
    transform: [{ scale: 1 - 0.3 * pulse.get() }],
  }));
  return (
    <View style={[styles.circle, styles.circleActive]}>
      <Animated.View style={[styles.activeDot, dotStyle]} />
    </View>
  );
}

/* --------------------------------- styles --------------------------------- */

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.forest,
  },
  topGlow: {
    ...FILL,
    bottom: '45%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: Space.xl,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  brandText: {
    fontFamily: Font.extrabold,
    fontSize: 16,
    letterSpacing: -0.3,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: `rgba(${LIME_RGB},0.14)`,
    borderWidth: 1,
    borderColor: `rgba(${LIME_RGB},0.35)`,
  },
  pillText: {
    fontFamily: Font.bold,
    fontSize: 12,
    letterSpacing: 0.3,
  },
  dotWrap: {
    width: 8,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.lime,
  },
  dotPing: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.lime,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Space.xxl,
    paddingTop: Space.md,
    paddingBottom: Space.xxl,
  },
  frameWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameHalo: {
    position: 'absolute',
    overflow: 'hidden',
  },
  frame: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Palette.forestDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  placeholder: {
    ...FILL,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.md,
  },
  tint: {
    ...FILL,
    backgroundColor: 'rgba(11,42,28,0.22)',
  },
  gridV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  gridH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  scanBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -20,
    height: 40,
    justifyContent: 'center',
  },
  scanLine: {
    height: 3,
    borderRadius: 2,
  },
  bracket: {
    position: 'absolute',
    width: BRACKET,
    height: BRACKET,
    borderColor: Palette.lime,
  },
  textBlock: {
    alignItems: 'center',
    marginTop: Space.xxl,
    paddingHorizontal: Space.sm,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    textAlign: 'center',
  },
  stepsCard: {
    alignSelf: 'stretch',
    maxWidth: 420,
    width: '100%',
    marginTop: Space.xl,
    padding: Space.lg,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Space.sm,
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  fill: {
    ...FILL,
    borderRadius: 2,
    backgroundColor: Palette.lime,
    transformOrigin: 'left',
  },
  stepList: {
    marginTop: Space.lg,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  stepRail: {
    width: 24,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  connector: {
    flex: 1,
    width: 2,
    minHeight: 12,
    marginVertical: 3,
    borderRadius: 1,
  },
  stepLabel: {
    flex: 1,
    paddingTop: 1,
    paddingBottom: Space.md,
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: {
    backgroundColor: Palette.lime,
  },
  circleActive: {
    borderWidth: 2,
    borderColor: Palette.lime,
  },
  circlePending: {
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  activeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Palette.lime,
  },
  footNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Space.lg,
    paddingHorizontal: Space.sm,
  },
  footText: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
