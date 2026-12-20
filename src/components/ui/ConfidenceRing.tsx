import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Font, Palette } from '@/constants/theme';
import { StatusTone, toneColors } from '@/utils/uiStatus';

import { AppText } from './AppText';

export interface ConfidenceRingProps {
  /** 0..1 */
  value: number;
  tone: StatusTone;
  size?: number;
  stroke?: number;
  caption?: string;
}

/**
 * Progress ring built from two clipped half-rings (no SVG dependency).
 * The right clip reveals the 12→6 o'clock arc, the left clip the 6→12 arc.
 */
export function ConfidenceRing({
  value,
  tone,
  size = 92,
  stroke = 9,
  caption = 'yakin',
}: Readonly<ConfidenceRingProps>) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const pct = Math.round(clamped * 100);
  const color = toneColors(tone).solid;
  const reduced = useReducedMotion();
  const deg = useSharedValue(reduced ? clamped * 360 : 0);

  useEffect(() => {
    deg.set(
      reduced
        ? clamped * 360
        : withTiming(clamped * 360, { duration: 900, easing: Easing.bezier(0.23, 1, 0.32, 1) })
    );
  }, [clamped, deg, reduced]);

  const rightStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-45 + Math.min(deg.get(), 180)}deg` }],
  }));
  const leftStyle = useAnimatedStyle(() => ({
    opacity: deg.get() > 180 ? 1 : 0,
    transform: [{ rotate: `${135 + Math.max(deg.get() - 180, 0)}deg` }],
  }));

  const ring = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: stroke,
  };
  const halfRing = {
    ...ring,
    borderTopColor: color,
    borderLeftColor: color,
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
  };

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityRole="progressbar"
      accessibilityLabel={`Tingkat keyakinan ${pct} persen`}
    >
      <View style={[styles.abs, ring, { borderColor: toneColors(tone).bg }]} />
      <View style={[styles.clip, { left: size / 2, width: size / 2, height: size }]}>
        <Animated.View style={[styles.abs, halfRing, { left: -size / 2 }, rightStyle]} />
      </View>
      <View style={[styles.clip, { left: 0, width: size / 2, height: size }]}>
        <Animated.View style={[styles.abs, halfRing, leftStyle]} />
      </View>
      <View style={[styles.abs, styles.center, { width: size, height: size }]}>
        <AppText style={[styles.value, { fontSize: size * 0.24 }]}>
          {pct}
          <AppText style={[styles.unit, { fontSize: size * 0.13 }]}>%</AppText>
        </AppText>
        <AppText variant="caption" style={styles.caption}>
          {caption}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  clip: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontFamily: Font.extrabold,
    color: Palette.ink,
    letterSpacing: -0.5,
  },
  unit: {
    fontFamily: Font.bold,
    color: Palette.inkSoft,
  },
  caption: {
    marginTop: -2,
    fontSize: 11,
  },
});
