/**
 * Helper utilitas untuk penanganan URI citra daun
 * antar layar pada Expo Router & React Native.
 */

// Cache memori internal untuk sesi pemindaian daun aktif
let currentScanImageUri: string = '';
let currentOriginalImageUri: string = '';

export function setActiveScanImageUri(uri: string, originalUri?: string): void {
  if (uri) {
    currentScanImageUri = uri;
  }
  if (originalUri) {
    currentOriginalImageUri = originalUri;
  } else if (!currentOriginalImageUri && uri) {
    currentOriginalImageUri = uri;
  }
}

export function getActiveScanImageUri(): string {
  return currentScanImageUri || currentOriginalImageUri;
}

export function getActiveOriginalImageUri(): string {
  return currentOriginalImageUri || currentScanImageUri;
}

/**
 * Membersihkan URI gambar tanpa merusak karakter khusus pada path cache Android
 * (seperti %2F atau %2540 pada nama folder ExperienceData Expo Go).
 */
export function sanitizeImageUri(uri?: string | string[] | null): string {
  const memoryScan = getActiveScanImageUri();
  const memoryOriginal = getActiveOriginalImageUri();

  if (!uri) {
    return memoryScan || memoryOriginal;
  }

  let cleanUri = Array.isArray(uri) ? uri[0] : uri;
  if (!cleanUri || typeof cleanUri !== 'string' || cleanUri.trim() === '') {
    return memoryScan || memoryOriginal;
  }

  // Jika URI di-encode menggunakan encodeURIComponent pada navigasi router
  try {
    if (
      cleanUri.startsWith('file%3A') ||
      cleanUri.startsWith('file%3a') ||
      cleanUri.startsWith('content%3A') ||
      cleanUri.startsWith('content%3a')
    ) {
      cleanUri = decodeURIComponent(cleanUri);
    }
  } catch {
    // Abaikan error decoding
  }

  // Tangani issue khusus cache Android Expo Go:
  // Folder scoped ExperienceData memiliki nama direktori literal '%2540' dan '%252F'.
  // Jika URL query parser dari Expo Router mendekode '%2540' menjadi '%40' atau '@',
  // kita kembalikan karakter encoding agar sesuai dengan nama direktori pada filesystem Android.
  if (cleanUri.includes('/ExperienceData/')) {
    if (!cleanUri.includes('%2540')) {
      cleanUri = cleanUri
        .replace('/ExperienceData/%40', '/ExperienceData/%2540')
        .replace('/ExperienceData/@', '/ExperienceData/%2540')
        .replace('%2F', '%252F');
    }
  }

  if (!currentScanImageUri && cleanUri) {
    currentScanImageUri = cleanUri;
  }

  return cleanUri;
}
