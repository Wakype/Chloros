import { ReactNode, useState } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed. Default 0.97 */
  scaleTo?: number;
  children?: ReactNode;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable with near-imperceptible press feedback (120ms, 3% scale) via a
 * Reanimated CSS transition — no shared values needed for a two-state change.
 *
 * `style` and the scale transform live on the same (pressable) element, so
 * layout props like `flex`, `alignSelf` or margins behave as on a plain View.
 */
export function PressableScale({
  style,
  scaleTo = 0.97,
  children,
  onPressIn,
  onPressOut,
  hitSlop = 8,
  ...rest
}: Readonly<PressableScaleProps>) {
  const [pressed, setPressed] = useState(false);

  return (
    <AnimatedPressable
      {...rest}
      hitSlop={hitSlop}
      pressRetentionOffset={16}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        {
          transitionProperty: 'transform',
          transitionDuration: 120,
          transitionTimingFunction: EASE_OUT_CSS,
        },
        { transform: [{ scale: pressed && !rest.disabled ? scaleTo : 1 }] },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}

const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);
