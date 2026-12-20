import { router } from 'expo-router';
import React, { ReactNode, useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Switch } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  LeafMark,
  ListGroup,
  ListRow,
  PageHeader,
  StatusLabel,
} from '@/components/ui';
import { Palette, Space } from '@/constants/theme';
import { checkApiHealth, getChlorosBaseUrl } from '@/services/api';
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

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const ENTER = [0, 1, 2, 3, 4, 5].map((i) =>
  FadeInDown.duration(320).delay(i * 60).easing(EASE_OUT)
);

/** Rows have a 40px icon circle + 16px padding + 12px gap. */
const DIVIDER_INSET = 68;

const HEALTH_META: Record<HealthState, { tone: StatusTone; label: string }> = {
  ok: { tone: 'healthy', label: 'Aktif' },
  checking: { tone: 'warning', label: 'Memeriksa…' },
  down: { tone: 'danger', label: 'Tidak terjangkau' },
};

const API_HOST = getChlorosBaseUrl()
  .replace(/^[a-z]+:\/\//i, '')
  .replace(/\/.*$/, '');

function showInfo(title: string, message: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

function Section({
  title,
  index,
  children,
}: Readonly<{ title: string; index: number; children: ReactNode }>) {
  return (
    <Animated.View entering={ENTER[index]}>
      <AppText
        variant="label"
        accessibilityRole="header"
        // PageHeader already ends with generous bottom padding
        style={[styles.sectionTitle, index === 1 && styles.firstSectionTitle]}
      >
        {title}
      </AppText>
      <ListGroup dividerInset={DIVIDER_INSET}>{children}</ListGroup>
    </Animated.View>
  );
}

function SettingSwitch({
  value,
  onValueChange,
  label,
}: Readonly<{ value: boolean; onValueChange: (value: boolean) => void; label: string }>) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: Palette.line, true: Palette.ink }}
      thumbColor={Palette.white}
      ios_backgroundColor={Palette.line}
      // react-native-web colours the "on" thumb separately
      {...({ activeThumbColor: Palette.white } as object)}
      accessibilityLabel={label}
    />
  );
}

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
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={ENTER[0]}>
          <PageHeader onBack={() => router.back()} title="Pengaturan" subtitle="Aplikasi & data" />
        </Animated.View>

        <Section title="Layanan" index={1}>
          <ListRow
            icon="pulse-outline"
            title="Server analisis"
            subtitle={API_HOST}
            accessibilityLabel={`Server analisis: ${health.label}. Ketuk untuk memeriksa ulang`}
            onPress={() => void refreshHealth()}
            trailing={<StatusLabel tone={health.tone} label={health.label} />}
          />
        </Section>

        <Section title="Pemindaian" index={2}>
          <ListRow
            icon="bookmark-outline"
            title="Simpan riwayat otomatis"
            subtitle="Simpan hasil scan di perangkat ini"
            trailing={
              <SettingSwitch
                value={settings.autoSaveHistory}
                onValueChange={handleToggleAutoSave}
                label="Simpan riwayat otomatis"
              />
            }
          />
          <ListRow
            icon="camera-outline"
            title="Optimasi kualitas citra"
            subtitle="Kompres ke 1024px (JPEG) sebelum diunggah"
            trailing={
              <SettingSwitch
                value={settings.optimizeImageQuality}
                onValueChange={handleToggleOptimizeQuality}
                label="Optimasi kualitas citra"
              />
            }
          />
        </Section>

        <Section title="Data" index={3}>
          <ListRow
            icon="trash-outline"
            destructive
            title="Hapus semua riwayat"
            subtitle={`${historyCount} riwayat tersimpan`}
            onPress={handleClearHistory}
          />
          <ListRow
            icon="sparkles-outline"
            title="Bersihkan cache gambar"
            subtitle="Hapus file sementara kamera"
            onPress={handleClearCache}
          />
        </Section>

        <Section title="Bantuan" index={4}>
          <ListRow
            icon="mail-outline"
            title="Hubungi tim bantuan"
            subtitle="Kirim masukan atau laporkan diagnosis keliru"
            onPress={() => void handleSendFeedback()}
          />
          <ListRow
            icon="help-circle-outline"
            title="Panduan foto terbaik"
            subtitle="Tips meningkatkan akurasi deteksi"
            onPress={handleShowPhotoGuide}
          />
          <ListRow
            icon="information-circle-outline"
            title="Tentang aplikasi"
            subtitle="Cara kerja & privasi data"
            onPress={handleShowAbout}
          />
        </Section>

        <Animated.View entering={ENTER[5]} style={styles.footer}>
          <LeafMark size={28} />
          <AppText variant="caption">DaunSehat · versi 1.0.0</AppText>
          <AppText variant="caption">Riwayat tersimpan lokal di perangkat</AppText>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  content: {
    paddingHorizontal: Space.screen,
    paddingBottom: 48,
  },
  sectionTitle: {
    marginTop: Space.xl,
    marginBottom: Space.sm,
    marginLeft: 4,
  },
  firstSectionTitle: {
    marginTop: 0,
  },
  footer: {
    marginTop: Space.xxl,
    alignItems: 'center',
    gap: 6,
  },
});
