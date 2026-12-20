import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '@/components/ui/AppText';
import { LeafMark } from '@/components/ui/LeafMark';
import { Font, Palette } from '@/constants/theme';

/** Must match app.json → expo-splash-screen.imageWidth so the handoff is invisible. */
export const SPLASH_LEAF_SIZE = 120;

const TOTAL = 2150;
const EXIT_START = 1750;
const TITLE = 'DaunSehat';
const TITLE_START = 820;
const LETTER_STAGGER = 38;
/** Stacked translucent discs approximate a soft radial glow without SVG. */
const GLOW_RINGS = Array.from({ length: 16 }, (_, i) => 600 - i * 32);

export interface AnimatedSplashProps {
  onFinish: () => void;
  /** Called once the overlay is on screen (safe to hide the native splash). */
  onReady?: () => void;
}

/** progress of the timeline window [start, start+dur], eased (ease-out cubic). */
function seg(t: number, start: number, dur: number): number {
  'worklet';
  const p = Math.min(1, Math.max(0, (t - start) / dur));
  return 1 - Math.pow(1 - p, 3);
}

/** ease-in-out cubic variant for on-screen movement. */
function segInOut(t: number, start: number, dur: number): number {
  'worklet';
  const p = Math.min(1, Math.max(0, (t - start) / dur));
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

function Ripple({ t, delay }: { t: SharedValue<number>; delay: number }) {
  const style = useAnimatedStyle(() => {
    const p = seg(t.get(), delay, 900);
    return {
      opacity: p === 0 || p === 1 ? 0 : 0.45 * (1 - p),
      transform: [{ scale: 0.9 + p * 1.9 }],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.ripple, style]} />;
}

function Letter({ t, char, index, accent }: { t: SharedValue<number>; char: string; index: number; accent: boolean }) {
  const style = useAnimatedStyle(() => {
    const p = seg(t.get(), TITLE_START + index * LETTER_STAGGER, 420);
    return {
      opacity: p,
      transform: [{ translateY: (1 - p) * 14 }],
    };
  });
  return (
    <Animated.Text style={[styles.letter, accent && styles.letterAccent, style]}>{char}</Animated.Text>
  );
}

export function AnimatedSplash({ onFinish, onReady }: Readonly<AnimatedSplashProps>) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(onFinish);
    };
    if (reduced) {
      // Fewer & gentler: everything already in place, short hold, then fade.
      t.set(1500);
      t.set(withDelay(700, withTiming(TOTAL, { duration: 400, easing: Easing.linear }, done)));
    } else {
      t.set(withTiming(TOTAL, { duration: TOTAL, easing: Easing.linear }, done));
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const skip = () => {
    if (t.get() >= EXIT_START) return;
    t.set(EXIT_START);
    t.set(
      withTiming(TOTAL, { duration: TOTAL - EXIT_START, easing: Easing.linear }, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(onFinish);
      })
    );
  };

  const rootStyle = useAnimatedStyle(() => ({
    opacity: 1 - seg(t.get(), EXIT_START, TOTAL - EXIT_START),
  }));

  const leafStyle = useAnimatedStyle(() => {
    const v = t.get();
    const lift = segInOut(v, 650, 520);
    // small "breath" with a twist while the scan runs
    const breath = Math.sin(Math.min(1, v / 650) * Math.PI);
    const exit = reduced ? 0 : seg(v, EXIT_START, TOTAL - EXIT_START);
    return {
      transform: [
        { translateY: -46 * lift },
        { scale: (1 + 0.06 * breath) * (1 - 0.18 * lift) * (1 + 0.12 * exit) },
        { rotate: `${-8 * breath}deg` },
      ],
    };
  });

  const scanStyle = useAnimatedStyle(() => {
    const p = segInOut(t.get(), 100, 820);
    return {
      opacity: p === 0 || p === 1 ? 0 : Math.min(1, Math.sin(p * Math.PI) * 1.6),
      transform: [{ translateY: -SPLASH_LEAF_SIZE * 0.62 + p * SPLASH_LEAF_SIZE * 1.18 }],
    };
  });

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + 0.45 * seg(t.get(), 0, 700),
  }));

  const taglineStyle = useAnimatedStyle(() => {
    const p = seg(t.get(), 1220, 420);
    return { opacity: p, transform: [{ translateY: (1 - p) * 8 }] };
  });

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, rootStyle]}
      onLayout={onReady}
      accessibilityLabel="DaunSehat sedang dimuat"
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityHint="Lewati animasi pembuka">
        <Animated.View style={[styles.glowLayer, glowStyle]} pointerEvents="none">
          {GLOW_RINGS.map((r) => (
            <View
              key={r}
              style={[
                styles.glowRing,
                { width: r, height: r, borderRadius: r / 2, marginLeft: -r / 2, marginTop: -r / 2 },
              ]}
            />
          ))}
        </Animated.View>

        <View style={styles.center} pointerEvents="none">
          <Ripple t={t} delay={60} />
          <Ripple t={t} delay={360} />

          <Animated.View style={leafStyle}>
            <LeafMark size={SPLASH_LEAF_SIZE} color={Palette.lime} veinColor={Palette.forest} />
            <Animated.View style={[styles.scan, scanStyle]} pointerEvents="none">
              <LinearGradient
                colors={['rgba(184,224,74,0)', 'rgba(184,224,74,0.28)']}
                style={styles.scanTrail}
              />
              <LinearGradient
                colors={['rgba(255,255,255,0)', '#F4FFD6', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.scanLine}
              />
            </Animated.View>
          </Animated.View>

          <View style={styles.textBlock}>
            <View style={styles.titleRow} accessibilityRole="header" accessibilityLabel={TITLE}>
              {TITLE.split('').map((char, i) => (
                <Letter key={`${char}${i}`} t={t} char={char} index={i} accent={i >= 4} />
              ))}
            </View>
            <Animated.View style={taglineStyle}>
              <AppText style={styles.tagline}>Deteksi penyakit daun dengan AI</AppText>
            </Animated.View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: Palette.forest,
    zIndex: 100,
    overflow: 'hidden',
  },
  glowLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  glowRing: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    backgroundColor: 'rgba(184,224,74,0.022)',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: SPLASH_LEAF_SIZE * 1.3,
    height: SPLASH_LEAF_SIZE * 1.3,
    borderRadius: SPLASH_LEAF_SIZE,
    borderWidth: 1.5,
    borderColor: Palette.lime,
  },
  scan: {
    position: 'absolute',
    left: -22,
    right: -22,
    top: SPLASH_LEAF_SIZE / 2 - 34,
    height: 37,
  },
  scanTrail: {
    height: 34,
    marginHorizontal: 22,
  },
  scanLine: {
    height: 3,
    borderRadius: 2,
  },
  textBlock: {
    position: 'absolute',
    top: '50%',
    marginTop: 34,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
  },
  letter: {
    fontFamily: Font.extrabold,
    fontSize: 34,
    letterSpacing: -0.6,
    color: Palette.white,
  },
  letterAccent: {
    color: Palette.lime,
  },
  tagline: {
    marginTop: 6,
    fontFamily: Font.medium,
    fontSize: 14,
    color: 'rgba(255,255,255,0.68)',
    letterSpacing: 0.2,
  },
});
