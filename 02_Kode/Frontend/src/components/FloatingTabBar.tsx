import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cubicBezier,
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { Font, Palette, Shadow, Space } from '@/constants/theme';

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

const ITEM = 44;
const PAD = 8;
const SCAN = 52;
const BAR_HEIGHT = SCAN + PAD * 2;
const ICON = 20;

/** On-screen movement → ease-in-out; the system "Reduce Motion" setting skips it. */
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);
const RESIZE = LinearTransition.duration(260).easing(EASE_IN_OUT).reduceMotion(ReduceMotion.System);
const LABEL_IN = FadeIn.duration(180).delay(80).reduceMotion(ReduceMotion.System);
const LABEL_OUT = FadeOut.duration(90).reduceMotion(ReduceMotion.System);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Full-width floating white pill. Inactive tabs are icon-only; the active tab grows into a
 * black pill with its label beside the icon, so the current page is always named. The lime
 * scan button sits between the tabs, settings at the end (it opens a screen, never active).
 */
export function FloatingTabBar({ activeTab, onSelectTab, onPressScan }: Readonly<FloatingTabBarProps>) {
  const insets = useSafeAreaInsets();

  const renderTab = (tab: TabItem) => {
    const active = tab.key === activeTab;
    return (
      <AnimatedPressable
        key={tab.key}
        layout={RESIZE}
        onPress={() => onSelectTab(tab.key)}
        style={[
          styles.tab,
          { transitionProperty: 'backgroundColor', transitionDuration: 200, transitionTimingFunction: EASE_OUT_CSS },
          active && styles.tabActive,
        ]}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: active }}
        hitSlop={4}
      >
        <Ionicons
          name={active ? tab.iconActive : tab.icon}
          size={ICON}
          color={active ? Palette.white : Palette.muted}
        />
        {active ? (
          <Animated.View entering={LABEL_IN} exiting={LABEL_OUT} style={styles.labelBox}>
            <AppText style={styles.label} color={Palette.white} numberOfLines={1}>
              {tab.label}
            </AppText>
          </Animated.View>
        ) : null}
      </AnimatedPressable>
    );
  };

  return (
    <View
      style={[styles.container, { bottom: Math.max(insets.bottom + 10, 18) }]}
      pointerEvents="box-none"
    >
      <View style={styles.bar} accessibilityRole="tablist">
        {LEFT.map(renderTab)}

        {/* animated slot so the scan button glides (not jumps) when the active pill resizes */}
        <Animated.View layout={RESIZE} style={styles.scanSlot}>
          <PressableScale
            onPress={onPressScan}
            scaleTo={0.92}
            style={styles.scan}
            accessibilityRole="button"
            accessibilityLabel="Scan daun dengan kamera"
          >
            <Ionicons name="scan" size={24} color={Palette.ink} />
          </PressableScale>
        </Animated.View>

        {RIGHT.map(renderTab)}

        <AnimatedPressable
          layout={RESIZE}
          onPress={() => router.push('/settings')}
          style={styles.tab}
          accessibilityRole="button"
          accessibilityLabel="Pengaturan"
          hitSlop={4}
        >
          <Ionicons name="settings-outline" size={ICON} color={Palette.muted} />
        </AnimatedPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: Space.screen,
    right: Space.screen,
    zIndex: 50,
  },
  bar: {
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PAD,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: Palette.surface,
    ...Shadow.float,
  },
  tab: {
    height: ITEM,
    minWidth: ITEM,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ITEM / 2,
    backgroundColor: 'transparent',
  },
  tabActive: {
    paddingLeft: 14,
    paddingRight: 16,
    backgroundColor: Palette.ink,
  },
  labelBox: {
    flexShrink: 1,
    minWidth: 0,
    marginLeft: 6,
  },
  label: {
    fontFamily: Font.semibold,
    fontSize: 13,
  },
  scanSlot: {
    width: SCAN,
    height: SCAN,
  },
  scan: {
    width: SCAN,
    height: SCAN,
    borderRadius: SCAN / 2,
    backgroundColor: Palette.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
