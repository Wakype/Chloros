import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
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

/** One white pill: icon-only tabs, lime scan button in the middle, settings at the end. */
export function FloatingTabBar({ activeTab, onSelectTab, onPressScan }: Readonly<FloatingTabBarProps>) {
  const insets = useSafeAreaInsets();

  const renderTab = (tab: TabItem) => {
    const active = tab.key === activeTab;
    return (
      <Pressable
        key={tab.key}
        onPress={() => onSelectTab(tab.key)}
        style={[styles.item, active && styles.itemActive]}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: active }}
        hitSlop={4}
      >
        <Ionicons name={active ? tab.iconActive : tab.icon} size={21} color={active ? Palette.white : Palette.muted} />
      </Pressable>
    );
  };

  return (
    <View
      style={[styles.container, { bottom: Math.max(insets.bottom + 10, 18) }]}
      pointerEvents="box-none"
    >
      <View style={styles.bar} accessibilityRole="tablist">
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
    padding: 8,
    borderRadius: 40,
    backgroundColor: Palette.surface,
    ...Shadow.float,
  },
  item: {
    width: ITEM,
    height: ITEM,
    borderRadius: ITEM / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemActive: {
    backgroundColor: Palette.ink,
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
