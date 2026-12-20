import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Palette } from '@/constants/theme';

export interface LeafMarkProps {
  size: number;
  color?: string;
  veinColor?: string;
  /** Hide the veins (e.g. very small sizes). Default: shown when size >= 18 */
  showVeins?: boolean;
  style?: StyleProp<ViewStyle>;
}

interface Segment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  w: number;
}

const R2 = Math.SQRT1_2;
const VEIN_TS = [0.42, 0.64];

/** Same geometry as scripts/generate-brand-assets.py (unit square, y down). */
function unitSegments(): Segment[] {
  const a = 0.083;
  const segs: Segment[] = [{ x0: a, y0: 1 - a, x1: 1 - a, y1: a, w: 1 }];
  for (const t of VEIN_TS) {
    for (const perp of [
      [-R2, -R2],
      [R2, R2],
    ]) {
      let dx = perp[0] + 0.9 * R2;
      let dy = perp[1] - 0.9 * R2;
      const n = Math.hypot(dx, dy);
      dx /= n;
      dy /= n;
      segs.push({ x0: t, y0: 1 - t, x1: t + dx * 0.22, y1: 1 - t + dy * 0.22, w: 0.8 });
    }
  }
  return segs;
}

const SEGMENTS = unitSegments();

/**
 * DaunSehat brand mark: a lens-shaped leaf (square with two fully rounded
 * opposite corners) with a midrib and two vein pairs. Pure Views, no SVG.
 */
export function LeafMark({
  size,
  color = Palette.lime,
  veinColor = Palette.forest,
  showVeins,
  style,
}: Readonly<LeafMarkProps>) {
  const veins = showVeins ?? size >= 18;
  const stroke = Math.max(1.2, size * 0.045);

  return (
    <View
      style={[{ width: size, height: size }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Logo DaunSehat"
    >
      <View
        style={[
          styles.abs,
          {
            width: size,
            height: size,
            backgroundColor: color,
            borderTopLeftRadius: size,
            borderBottomRightRadius: size,
          },
        ]}
      />
      {veins
        ? SEGMENTS.map((seg, i) => {
            const x0 = seg.x0 * size;
            const y0 = seg.y0 * size;
            const x1 = seg.x1 * size;
            const y1 = seg.y1 * size;
            const len = Math.hypot(x1 - x0, y1 - y0);
            const h = stroke * seg.w;
            const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
            return (
              <View
                key={i}
                style={[
                  styles.abs,
                  {
                    width: len + h,
                    height: h,
                    borderRadius: h / 2,
                    backgroundColor: veinColor,
                    left: (x0 + x1) / 2 - (len + h) / 2,
                    top: (y0 + y1) / 2 - h / 2,
                    transform: [{ rotate: `${angle}deg` }],
                  },
                ]}
              />
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  abs: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
