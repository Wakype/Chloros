import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { Font, Palette, Shadow } from '@/constants/theme';

export type TabKey = 'beranda' | 'penyakit' | 'histori';

interface FloatingTabBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onPressScan: () => void;
}

const TABS: {
  key: TabKey;
  label: string;
  iconActive: keyof typeof Ionicons.glyphMap;
  iconInactive: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'beranda', label: 'Beranda', iconActive: 'home', iconInactive: 'home-outline' },
  { key: 'penyakit', label: 'Penyakit', iconActive: 'leaf', iconInactive: 'leaf-outline' },
  { key: 'histori', label: 'Histori', iconActive: 'time', iconInactive: 'time-outline' },
];

const BAR_PADDING = 6;
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

export function FloatingTabBar({ activeTab, onSelectTab, onPressScan }: Readonly<FloatingTabBarProps>) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [barWidth, setBarWidth] = useState(0);
  const x = useSharedValue(0);

  const tabWidth = barWidth > 0 ? (barWidth - BAR_PADDING * 2) / TABS.length : 0;
  const activeIndex = TABS.findIndex((t) => t.key === activeTab);

  useEffect(() => {
    if (tabWidth <= 0) return;
    const target = activeIndex * tabWidth;
    x.set(reduced ? target : withTiming(target, { duration: 260, easing: EASE_IN_OUT }));
  }, [activeIndex, tabWidth, reduced, x]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width > 0 && width !== barWidth) {
      setBarWidth(width);
      x.set(activeIndex * ((width - BAR_PADDING * 2) / TABS.length));
    }
  };

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }],
  }));

  return (
    <View
      style={[styles.container, { bottom: Math.max(insets.bottom + 8, 16) }]}
      pointerEvents="box-none"
    >
      <View style={styles.bar} onLayout={handleLayout} accessibilityRole="tablist">
        {tabWidth > 0 ? (
          <Animated.View style={[styles.indicator, { width: tabWidth }, indicatorStyle]} />
        ) : null}

        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
              style={styles.tab}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
            >
              <Ionicons
                name={isActive ? tab.iconActive : tab.iconInactive}
                size={20}
                color={isActive ? Palette.lime : Palette.muted}
              />
              <AppText
                style={[styles.label, isActive && styles.labelActive]}
                color={isActive ? Palette.white : Palette.muted}
                numberOfLines={1}
              >
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <PressableScale
        onPress={onPressScan}
        scaleTo={0.93}
        style={styles.scanButton}
        accessibilityRole="button"
        accessibilityLabel="Buka kamera untuk scan daun"
      >
        <View style={styles.scanInner}>
          <Ionicons name="scan" size={26} color={Palette.forestDeep} />
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 50,
  },
  bar: {
    flex: 1,
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    padding: BAR_PADDING,
    borderRadius: 33,
    backgroundColor: Palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Palette.line,
    ...Shadow.float,
  },
  indicator: {
    position: 'absolute',
    top: BAR_PADDING,
    bottom: BAR_PADDING,
    left: BAR_PADDING,
    borderRadius: 27,
    backgroundColor: Palette.forest,
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: {
    fontFamily: Font.semibold,
    fontSize: 11,
  },
  labelActive: {
    fontFamily: Font.bold,
  },
  scanButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    padding: 5,
    backgroundColor: Palette.forest,
    ...Shadow.float,
  },
  scanInner: {
    flex: 1,
    borderRadius: 28,
    backgroundColor: Palette.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
