import { StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';

const ARM = 28;
const STROKE = 2;
const RADIUS = 6;

export interface FrameCornersProps {
  size: number;
  color?: string;
}

/** Four thin corner brackets framing the leaf (same geometry as the Scanning screen). */
export function FrameCorners({ size, color = Palette.white }: Readonly<FrameCornersProps>) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <View style={[styles.corner, styles.tl, { borderColor: color }]} />
      <View style={[styles.corner, styles.tr, { borderColor: color }]} />
      <View style={[styles.corner, styles.bl, { borderColor: color }]} />
      <View style={[styles.corner, styles.br, { borderColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    width: ARM,
    height: ARM,
  },
  tl: { top: 0, left: 0, borderTopWidth: STROKE, borderLeftWidth: STROKE, borderTopLeftRadius: RADIUS },
  tr: { top: 0, right: 0, borderTopWidth: STROKE, borderRightWidth: STROKE, borderTopRightRadius: RADIUS },
  bl: { bottom: 0, left: 0, borderBottomWidth: STROKE, borderLeftWidth: STROKE, borderBottomLeftRadius: RADIUS },
  br: { bottom: 0, right: 0, borderBottomWidth: STROKE, borderRightWidth: STROKE, borderBottomRightRadius: RADIUS },
});
