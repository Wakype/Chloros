import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { ReactNode, useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Card,
  LeafMark,
  PressableScale,
  ScreenHeader,
  StatusPill,
} from '@/components/ui';
import type { IoniconName } from '@/components/ui/Chip';
import { Palette, Radius, Space } from '@/constants/theme';
import { checkApiHealth } from '@/services/api';
import {
  clearScanHistory,
  getScanHistory,
  subscribeScanHistory,
} from '@/utils/historyStore';
import { confirmAction } from '@/utils/imagePicker';
import { clearTempImageCache } from '@/utils/imageStorage';
import {
  AppSettings,
  getAppSettings,
  subscribeAppSettings,
  updateAppSettings,
} from '@/utils/settingsStore';
import type { StatusTone } from '@/utils/uiStatus';

type HealthState = 'checking' | 'ok' | 'down';
type RowTone = 'green' | 'lime' | 'danger';

const SECTION_COUNT = 5;
const SECTION_ENTER = Array.from({ length: SECTION_COUNT }, (_, i) =>
  FadeInDown.duration(300).delay(i * 50)
);

const TILE_SIZE = 40;
const ROW_PAD_H = Space.lg;
const SEPARATOR_INSET = ROW_PAD_H + TILE_SIZE + Space.md;

const TILE_COLORS: Record<RowTone, { bg: string; fg: string }> = {
  green: { bg: Palette.greenSoft, fg: Palette.green },
  lime: { bg: Palette.limeSoft, fg: Palette.green },
  danger: { bg: Palette.dangerSoft, fg: Palette.danger },
};

const HEALTH_META: Record<HealthState, { tone: StatusTone; label: string }> = {
  ok: { tone: 'healthy', label: 'API Chloros Aktif' },
  checking: { tone: 'warning', label: 'Memeriksa API...' },
  down: { tone: 'danger', label: 'API Tidak Terjangkau' },
};

function showInfo(title: string, message: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

/* ------------------------------------------------------------------ */
/* Presentational helpers                                              */
/* ------------------------------------------------------------------ */

function IconTile({ icon, tone }: Readonly<{ icon: IoniconName; tone: RowTone }>) {
  const c = TILE_COLORS[tone];
  return (
    <View style={[styles.tile, { backgroundColor: c.bg }]}>
      <Ionicons name={icon} size={20} color={c.fg} />
    </View>
  );
}

function RowText({
  title,
  caption,
  destructive,
  below,
}: Readonly<{ title: string; caption?: string; destructive?: boolean; below?: ReactNode }>) {
  return (
    <View style={styles.rowText}>
      <AppText
        variant="bodyStrong"
        color={destructive ? Palette.danger : undefined}
        numberOfLines={2}
      >
        {title}
      </AppText>
      {caption ? (
        <AppText variant="caption" style={styles.rowCaption}>
          {caption}
        </AppText>
      ) : null}
      {below ? <View style={styles.rowBelow}>{below}</View> : null}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

interface SwitchRowProps {
  icon: IoniconName;
  tone?: RowTone;
  title: string;
  caption?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

function SwitchRow({
  icon,
  tone = 'green',
  title,
  caption,
  value,
  onValueChange,
}: Readonly<SwitchRowProps>) {
  return (
    <View style={styles.row}>
      <IconTile icon={icon} tone={tone} />
      <RowText title={title} caption={caption} />
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: Palette.line, true: Palette.green }}
        thumbColor={Palette.white}
        // react-native-web colours the "on" thumb separately
        {...({ activeThumbColor: Palette.white } as object)}
        ios_backgroundColor={Palette.line}
        accessibilityLabel={title}
      />
    </View>
  );
}

interface ActionRowProps {
  icon: IoniconName;
  tone?: RowTone;
  title: string;
  caption?: string;
  destructive?: boolean;
  trailing?: ReactNode;
  below?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  onPress: () => void;
}

function ActionRow({
  icon,
  tone = 'green',
  title,
  caption,
  destructive,
  trailing,
  below,
  accessibilityLabel,
  accessibilityHint,
  onPress,
}: Readonly<ActionRowProps>) {
  return (
    <PressableScale
      scaleTo={0.985}
      hitSlop={0}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      style={styles.row}
    >
      <IconTile icon={icon} tone={destructive ? 'danger' : tone} />
      <RowText title={title} caption={caption} destructive={destructive} below={below} />
      {trailing ?? (
        <Ionicons name="chevron-forward" size={18} color={Palette.muted} />
      )}
    </PressableScale>
  );
}

function Section({
  label,
  index,
  children,
}: Readonly<{ label: string; index: number; children: ReactNode }>) {
  return (
    <Animated.View entering={SECTION_ENTER[index]} style={styles.section}>
      <AppText variant="label" style={styles.sectionLabel} accessibilityRole="header">
        {label}
      </AppText>
      <Card padded={false} style={styles.groupCard}>
        {children}
      </Card>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export function SettingsScreen() {
  const [settings, setSettings] = useState<AppSettings>(() => getAppSettings());
  const [historyCount, setHistoryCount] = useState<number>(
    () => getScanHistory().length
  );
  const [healthState, setHealthState] = useState<HealthState>('checking');

  const refreshHealth = useCallback(async () => {
    setHealthState('checking');
    const result = await checkApiHealth();
    setHealthState(result.ok ? 'ok' : 'down');
  }, []);

  useEffect(() => {
    let active = true;
    const unsubSettings = subscribeAppSettings(() => {
      setSettings(getAppSettings());
    });
    const unsubHistory = subscribeScanHistory(() => {
      setHistoryCount(getScanHistory().length);
    });

    void checkApiHealth().then((result) => {
      if (active) {
        setHealthState(result.ok ? 'ok' : 'down');
      }
    });

    return () => {
      active = false;
      unsubSettings();
      unsubHistory();
    };
  }, []);

  const handleToggleAutoSave = (value: boolean) => {
    updateAppSettings({ autoSaveHistory: value });
  };

  const handleToggleOptimizeQuality = (value: boolean) => {
    updateAppSettings({ optimizeImageQuality: value });
  };

  const handleClearHistory = () => {
    if (historyCount === 0) {
      showInfo('Riwayat Kosong', 'Belum ada riwayat pemindaian untuk dihapus.');
      return;
    }

    confirmAction(
      'Hapus Semua Riwayat',
      `Hapus ${historyCount} riwayat pemindaian beserta foto tersimpan dari perangkat ini?`,
      'Hapus Semua',
      async () => {
        await clearScanHistory();
        showInfo('Berhasil', 'Semua riwayat pemindaian telah dihapus.');
      }
    );
  };

  const handleClearCache = () => {
    confirmAction(
      'Bersihkan Cache Gambar',
      'Hapus file sementara hasil kompresi kamera? Riwayat pemindaian yang tersimpan tidak akan ikut terhapus.',
      'Bersihkan',
      async () => {
        const deleted = await clearTempImageCache();
        showInfo(
          'Berhasil',
          deleted > 0
            ? `${deleted} file cache sementara berhasil dibersihkan.`
            : 'Cache gambar sudah bersih.'
        );
      }
    );
  };

  const handleSendFeedback = async () => {
    const email = 'support@daunsehat.id';
    const subject = encodeURIComponent('Masukan & Laporan Pengguna DaunSehat');
    const body = encodeURIComponent(
      'Halo Tim DaunSehat,\n\nSaya ingin menyampaikan masukan / kendala terkait aplikasi:\n\n'
    );
    const mailtoUrl = `mailto:${email}?subject=${subject}&body=${body}`;

    try {
      const supported = await Linking.canOpenURL(mailtoUrl);
      if (supported) {
        await Linking.openURL(mailtoUrl);
      } else {
        showInfo('Email Bantuan', `Silakan kirim masukan Anda ke:\n${email}`);
      }
    } catch {
      showInfo('Email Bantuan', `Silakan kirim masukan Anda ke:\n${email}`);
    }
  };

  const handleShowPhotoGuide = () =>
    showInfo(
      'Panduan Pengambilan Foto',
      'Tips untuk hasil akurat:\n1. Gunakan foto berformat JPG, JPEG, atau PNG (maks. 10 MB).\n2. Dekatkan kamera ke area bercak daun.\n3. Pastikan pencahayaan cukup & gambar tidak buram.'
    );

  const handleShowAbout = () =>
    showInfo(
      'Tentang DaunSehat',
      'Aplikasi deteksi penyakit daun tanaman berbasis Chloros Orchestrator API. Citra diproses in-memory di server (tidak disimpan permanen) dan riwayat disimpan lokal di perangkat Anda.'
    );

  const health = HEALTH_META[healthState];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          onBack={() => router.back()}
          eyebrow="Preferensi"
          title="Pengaturan"
        />

        <Section label="Status Layanan" index={0}>
          <ActionRow
            icon="pulse-outline"
            title="Server Analisis"
            caption="Chloros Orchestrator API"
            accessibilityLabel={`Status server analisis: ${health.label}`}
            accessibilityHint="Periksa ulang status API Chloros"
            onPress={() => void refreshHealth()}
            below={<StatusPill tone={health.tone} label={health.label} />}
            trailing={
              <View style={styles.refreshButton}>
                <Ionicons name="refresh" size={18} color={Palette.green} />
              </View>
            }
          />
        </Section>

        <Section label="Pemindaian & Analisis" index={1}>
          <SwitchRow
            icon="bookmark-outline"
            title="Simpan Riwayat Otomatis"
            caption="Simpan hasil scan ke penyimpanan lokal perangkat"
            value={settings.autoSaveHistory}
            onValueChange={handleToggleAutoSave}
          />
          <Separator />
          <SwitchRow
            icon="camera-outline"
            tone="lime"
            title="Optimasi Kualitas Citra"
            caption="Kompres ke lebar 1024px (JPEG) sebelum diunggah"
            value={settings.optimizeImageQuality}
            onValueChange={handleToggleOptimizeQuality}
          />
        </Section>

        <Section label="Data & Penyimpanan" index={2}>
          <ActionRow
            icon="trash-outline"
            destructive
            title="Hapus Semua Riwayat"
            caption={`${historyCount} riwayat tersimpan lokal di perangkat`}
            onPress={handleClearHistory}
          />
          <Separator />
          <ActionRow
            icon="sparkles-outline"
            tone="lime"
            title="Bersihkan Cache Gambar"
            caption="Hapus file sementara kamera tanpa menghapus riwayat"
            onPress={handleClearCache}
          />
        </Section>

        <Section label="Bantuan & Informasi" index={3}>
          <ActionRow
            icon="mail-outline"
            title="Hubungi Tim Bantuan"
            caption="Kirim masukan atau laporkan diagnosis keliru"
            onPress={() => void handleSendFeedback()}
          />
          <Separator />
          <ActionRow
            icon="help-circle-outline"
            tone="lime"
            title="Panduan Foto Terbaik"
            caption="Tips meningkatkan akurasi deteksi AI"
            onPress={handleShowPhotoGuide}
          />
          <Separator />
          <ActionRow
            icon="information-circle-outline"
            title="Tentang Aplikasi"
            caption="Alur klasifikasi Chloros & privasi lokal"
            onPress={handleShowAbout}
          />
        </Section>

        <Animated.View entering={SECTION_ENTER[4]}>
          <Card tone="forest" style={styles.appCard}>
            <View style={styles.appCardTop}>
              <View style={styles.leafHalo}>
                <LeafMark size={40} color={Palette.lime} veinColor={Palette.forest} />
              </View>
              <View style={styles.appCardText}>
                <AppText variant="heading" color={Palette.white}>
                  DaunSehat
                </AppText>
                <AppText variant="caption" color="rgba(255,255,255,0.6)">
                  Versi 1.0.0 • Riwayat tersimpan lokal
                </AppText>
              </View>
            </View>
            <AppText variant="body" color="rgba(255,255,255,0.82)" style={styles.appCardBody}>
              Dibuat untuk membantu petani menjaga tanaman tetap sehat.
            </AppText>
          </Card>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  scrollContent: {
    padding: Space.xl,
    paddingBottom: 40,
  },
  section: {
    marginBottom: Space.xl + 2,
  },
  sectionLabel: {
    marginBottom: Space.sm + 2,
    marginLeft: Space.xs,
  },
  groupCard: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    minHeight: 68,
    paddingHorizontal: ROW_PAD_H,
    paddingVertical: Space.md + 2,
    backgroundColor: Palette.surface,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: Radius.sm + 2,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowCaption: {
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Palette.line,
    marginLeft: SEPARATOR_INSET,
  },
  rowBelow: {
    marginTop: Space.sm,
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Palette.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appCard: {
    padding: Space.xl,
    marginTop: Space.xs,
  },
  appCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md + 2,
  },
  leafHalo: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appCardText: {
    flex: 1,
    gap: 2,
  },
  appCardBody: {
    marginTop: Space.md + 2,
  },
});
