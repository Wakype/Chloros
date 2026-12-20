/**
 * Gallery picker + image preparation helpers respecting `optimizeImageQuality` setting.
 * The camera itself is the in-app screen at src/app/camera.tsx.
 */

import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

import { setActiveScanImageUri } from '@/utils/imageUri';
import { getAppSettings } from '@/utils/settingsStore';

export interface PickedLeafImage {
  finalUri: string;
  originalUri: string;
}

function showMessage(title: string, message: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

/**
 * Cross-platform confirmation dialog (works on native AND web browsers).
 */
export function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void | Promise<void>
): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const accepted = window.confirm(`${title}\n\n${message}`);
    if (accepted) {
      void onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    {
      text: confirmLabel,
      style: 'destructive',
      onPress: () => {
        void onConfirm();
      },
    },
  ]);
}

async function optimizeLeafImage(rawUri: string): Promise<string> {
  const { optimizeImageQuality } = getAppSettings();
  if (!optimizeImageQuality) {
    return rawUri;
  }

  try {
    const manipulated = await manipulateAsync(
      rawUri,
      [{ resize: { width: 1024 } }],
      { compress: 0.8, format: SaveFormat.JPEG }
    );
    return manipulated.uri || rawUri;
  } catch {
    return rawUri;
  }
}

/**
 * Optimises a freshly captured/picked photo (per settings) and registers it as
 * the active scan image. Used by the in-app camera and the gallery picker.
 */
export async function prepareLeafImage(rawUri: string): Promise<PickedLeafImage> {
  const finalUri = await optimizeLeafImage(rawUri);
  setActiveScanImageUri(finalUri, rawUri);
  return { finalUri, originalUri: rawUri };
}

export async function pickLeafFromGallery(): Promise<PickedLeafImage | null> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showMessage(
        'Izin Galeri Diperlukan',
        'Mohon izinkan akses galeri untuk memilih foto daun tanaman.'
      );
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return await prepareLeafImage(result.assets[0].uri);
  } catch {
    showMessage(
      'Gagal Membuka Galeri',
      'Terjadi kendala saat memilih foto dari galeri. Silakan coba lagi.'
    );
    return null;
  }
}
