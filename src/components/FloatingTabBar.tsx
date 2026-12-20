import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/ui/PressableScale';
import { Palette, Shadow } from '@/constants/theme';

export type TabKey = 'beranda' | 'penyakit' | 'histori';

interface FloatingTabBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onPressScan: () => void;
}

type IconName = keyof typeof Ionicons.glyphMap;

interface TabItem {
  key: TabKey;
  label: string;
  icon: IconName;
  iconActive: IconName;
}

const LEFT: TabItem[] = [
  { key: 'beranda', label: 'Beranda', icon: 'home-outline', iconActive: 'home' },
  { key: 'penyakit', label: 'Penyakit', icon: 'leaf-outline', iconActive: 'leaf' },
];
const RIGHT: TabItem[] = [{ key: 'histori', label: 'Histori', icon: 'time-outline', iconActive: 'time' }];

const ITEM = 48;
const PAD = 8;
/** On-screen movement → ease-in-out (expo-animation skill, tab indicator recipe). */
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const SLIDE_MS = 280;

/**
 * One white pill: icon-only tabs, lime scan button in the middle, settings at the end.
 * The black "active" circle is a single element that slides between tabs; each tab's
 * white icon fades in as the circle arrives, so colour and position move together.
 */
export function FloatingTabBar({ activeTab, onSelectTab, onPressScan }: Readonly<FloatingTabBarProps>) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [positions, setPositions] = useState<Partial<Record<TabKey, number>>>({});
  const x = useSharedValue(-1);

  const target = positions[activeTab];

  useEffect(() => {
    if (target === undefined) return;
    // First placement (or reduced motion) jumps; later changes slide.
    if (x.get() < 0 || reduced) x.set(target);
    else x.set(withTiming(target, { duration: SLIDE_MS, easing: EASE_IN_OUT }));
  }, [target, reduced, x]);

  const onTabLayout = (key: TabKey) => (e: LayoutChangeEvent) => {
    const tabX = e.nativeEvent.layout.x;
    setPositions((prev) => (prev[key] === tabX ? prev : { ...prev, [key]: tabX }));
  };

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: x.get() < 0 ? 0 : 1,
    transform: [{ translateX: Math.max(0, x.get()) }],
  }));

  const renderTab = (tab: TabItem) => {
    const active = tab.key === activeTab;
    return (
      <Pressable
        key={tab.key}
        onLayout={onTabLayout(tab.key)}
        onPress={() => onSelectTab(tab.key)}
        style={styles.item}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: active }}
        hitSlop={4}
      >
        <TabIcon tab={tab} x={x} tabX={positions[tab.key]} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { bottom: Math.max(insets.bottom + 10, 18) }]} pointerEvents="box-none">
      <View style={styles.bar} accessibilityRole="tablist">
        <Animated.View pointerEvents="none" style={[styles.indicator, indicatorStyle]} />

        {LEFT.map(renderTab)}

        <PressableScale
          onPress={onPressScan}
          scaleTo={0.92}
          style={styles.scan}
          accessibilityRole="button"
          accessibilityLabel="Scan daun dengan kamera"
        >
          <Ionicons name="scan" size={24} color={Palette.ink} />
        </PressableScale>

        {RIGHT.map(renderTab)}

        <Pressable
          onPress={() => router.push('/settings')}
          style={styles.item}
          accessibilityRole="button"
          accessibilityLabel="Pengaturan"
          hitSlop={4}
        >
          <Ionicons name="settings-outline" size={21} color={Palette.muted} />
        </Pressable>
      </View>
    </View>
  );
}

/** Muted outline icon underneath, white filled icon on top whose opacity follows the indicator. */
function TabIcon({ tab, x, tabX }: { tab: TabItem; x: SharedValue<number>; tabX?: number }) {
  const activeStyle = useAnimatedStyle(() => {
    if (tabX === undefined || x.get() < 0) return { opacity: 0 };
    const d = Math.abs(x.get() - tabX) / ITEM;
    return { opacity: Math.max(0, 1 - d) };
  });
  const idleStyle = useAnimatedStyle(() => {
    if (tabX === undefined || x.get() < 0) return { opacity: 1 };
    const d = Math.abs(x.get() - tabX) / ITEM;
    return { opacity: Math.min(1, d) };
  });

  return (
    <View style={styles.iconBox}>
      <Animated.View style={[styles.iconLayer, idleStyle]}>
        <Ionicons name={tab.icon} size={21} color={Palette.muted} />
      </Animated.View>
      <Animated.View style={[styles.iconLayer, activeStyle]}>
        <Ionicons name={tab.iconActive} size={21} color={Palette.white} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: PAD,
    borderRadius: 40,
    backgroundColor: Palette.surface,
    ...Shadow.float,
  },
  indicator: {
    position: 'absolute',
    top: PAD,
    left: 0,
    width: ITEM,
    height: ITEM,
    borderRadius: ITEM / 2,
    backgroundColor: Palette.ink,
  },
  item: {
    width: ITEM,
    height: ITEM,
    borderRadius: ITEM / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    width: 24,
    height: 24,
  },
  iconLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scan: {
    width: 60,
    height: ITEM + 4,
    marginHorizontal: 2,
    borderRadius: 26,
    backgroundColor: Palette.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
