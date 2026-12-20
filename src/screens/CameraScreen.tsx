import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FrameCorners } from '@/components/FrameCorners';
import { AppText, Button, IconButton, IconCircle } from '@/components/ui';
import { Font, Palette, Radius, Space } from '@/constants/theme';
import { pickLeafFromGallery, prepareLeafImage } from '@/utils/imagePicker';
import { goToScanning } from '@/utils/scanFlow';

/**
 * In-app camera: live preview with a leaf frame, plus gallery and torch
 * right next to the shutter so the user never has to choose up front.
 */
export function CameraScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [torch, setTorch] = useState(false);

  const frame = Math.min(width * 0.72, 320);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleCapture = async () => {
    if (!cameraRef.current || !ready || busy) return;
    setBusy(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (!photo?.uri) return;
      const picked = await prepareLeafImage(photo.uri);
      goToScanning(picked, 'replace');
    } finally {
      setBusy(false);
    }
  };

  const handleGallery = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const picked = await pickLeafFromGallery();
      if (picked) goToScanning(picked, 'replace');
    } finally {
      setBusy(false);
    }
  };

  // Permission still resolving
  if (!permission) {
    return <View style={styles.root} />;
  }

  // Permission denied / not yet asked: explain, and still offer the gallery.
  if (!permission.granted) {
    const canAsk = permission.canAskAgain !== false;
    return (
      <View style={[styles.root, styles.permission, { paddingTop: insets.top + Space.md }]}>
        <StatusBar style="light" />
        <View style={styles.topBar}>
          <IconButton icon="close" tone="glass" onPress={close} accessibilityLabel="Tutup kamera" />
        </View>
        <View style={styles.permissionBody}>
          <IconCircle icon="camera-outline" size={64} tone="lime" />
          <AppText variant="title" color={Palette.white} style={styles.center}>
            Izinkan akses kamera
          </AppText>
          <AppText variant="body" color="rgba(255,255,255,0.65)" style={styles.center}>
            Kamera dipakai untuk memotret daun yang ingin diperiksa. Anda juga bisa memilih foto dari galeri.
          </AppText>
          <View style={styles.permissionActions}>
            <Button
              label={canAsk ? 'Izinkan kamera' : 'Buka pengaturan'}
              variant="accent"
              size="lg"
              icon="camera-outline"
              onPress={() => (canAsk ? requestPermission() : Linking.openSettings())}
            />
            <Button label="Pilih dari galeri" variant="light" size="lg" icon="images-outline" onPress={handleGallery} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        animateShutter
        onCameraReady={() => setReady(true)}
      />

      {/* Dim outside the frame a little so the leaf area reads as the target */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim]} />

      {/* Top bar */}
      <View style={[styles.topBar, styles.topBarAbs, { top: insets.top + Space.md }]}>
        <IconButton icon="close" tone="glass" onPress={close} accessibilityLabel="Tutup kamera" />
        <View style={styles.pill}>
          <AppText variant="caption" color={Palette.white} style={styles.pillText}>
            Scan daun
          </AppText>
        </View>
        <IconButton
          icon={torch ? 'flashlight' : 'flashlight-outline'}
          tone={torch ? 'lime' : 'glass'}
          onPress={() => setTorch((t) => !t)}
          accessibilityLabel={torch ? 'Matikan senter' : 'Nyalakan senter'}
        />
      </View>

      {/* Frame + hint */}
      <View pointerEvents="none" style={styles.frameArea}>
        <FrameCorners size={frame} />
        <View style={styles.hint}>
          <AppText variant="caption" color={Palette.white}>
            Posisikan satu daun di dalam bingkai
          </AppText>
        </View>
      </View>

      {/* Controls: gallery · shutter · (spacer for balance) */}
      <View style={[styles.controls, { paddingBottom: Math.max(insets.bottom, Space.lg) + Space.lg }]}>
        <ControlButton icon="images-outline" label="Galeri" onPress={handleGallery} disabled={busy} />

        <Pressable
          onPress={handleCapture}
          disabled={!ready || busy}
          accessibilityRole="button"
          accessibilityLabel="Ambil foto daun"
          style={({ pressed }) => [styles.shutterOuter, pressed && styles.shutterPressed]}
        >
          <View style={styles.shutterInner}>
            {busy ? <ActivityIndicator color={Palette.ink} /> : null}
          </View>
        </Pressable>

        <ControlButton icon="bulb-outline" label="Tips" onPress={alertTips} />
      </View>

      {!ready ? (
        <Animated.View entering={FadeIn.duration(200)} pointerEvents="none" style={styles.loading}>
          <ActivityIndicator color={Palette.white} />
        </Animated.View>
      ) : null}
    </View>
  );
}

function ControlButton({
  icon,
  label,
  onPress,
  disabled,
}: Readonly<{ icon: 'images-outline' | 'bulb-outline'; label: string; onPress: () => void; disabled?: boolean }>) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.control, pressed && styles.controlPressed]}
    >
      <View style={styles.controlCircle}>
        <Ionicons name={icon} size={22} color={Palette.white} />
      </View>
      <AppText variant="caption" color="rgba(255,255,255,0.8)">
        {label}
      </AppText>
    </Pressable>
  );
}

function alertTips() {
  const msg =
    '• Foto satu daun, isi sebagian besar bingkai\n• Gunakan cahaya alami, hindari bayangan\n• Pastikan bagian yang bergejala terlihat jelas';
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`Tips foto daun\n\n${msg}`);
    return;
  }
  Alert.alert('Tips foto daun', msg);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.night,
  },
  dim: {
    backgroundColor: 'rgba(18,21,18,0.18)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.screen,
  },
  topBarAbs: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(18,21,18,0.45)',
  },
  pillText: {
    fontFamily: Font.medium,
  },
  frameArea: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  hint: {
    marginTop: Space.lg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(18,21,18,0.45)',
  },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: Space.xl,
    backgroundColor: 'rgba(18,21,18,0.35)',
  },
  control: {
    alignItems: 'center',
    gap: 6,
    width: 72,
  },
  controlPressed: {
    opacity: 0.7,
  },
  controlCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    padding: 5,
    borderWidth: 3,
    borderColor: Palette.white,
  },
  shutterPressed: {
    transform: [{ scale: 0.94 }],
  },
  shutterInner: {
    flex: 1,
    borderRadius: 34,
    backgroundColor: Palette.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permission: {
    paddingHorizontal: 0,
  },
  permissionBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Space.xxl,
    gap: Space.md,
  },
  permissionActions: {
    marginTop: Space.lg,
    alignSelf: 'stretch',
    gap: Space.sm,
  },
  center: {
    textAlign: 'center',
  },
});
