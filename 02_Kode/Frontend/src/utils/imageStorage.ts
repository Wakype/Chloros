/**
 * Platform adapter for persisting scanned leaf images locally.
 *
 * - Native (Android/iOS): copies image into `Paths.document/scan-history/<id>.jpg`
 *   using `expo-file-system` so thumbnails survive OS cache cleanup.
 * - Web: converts `blob:` URIs to JPEG `data:` URLs so thumbnails persist across
 *   browser reloads (falls back gracefully if quota is hit in historyStore).
 */

import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { setUploadFileResolver } from '@/services/api';
import {
  ImageStorageAdapter,
  setImageStorageAdapter,
} from '@/utils/historyStore';

const HISTORY_DIR_NAME = 'scan-history';

function getHistoryDirectory(): Directory {
  return new Directory(Paths.document, HISTORY_DIR_NAME);
}

function ensureHistoryDirectory(): Directory {
  const dir = getHistoryDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

async function blobUriToDataUrl(blobUri: string): Promise<string> {
  const response = await fetch(blobUri);
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert image blob to data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function createNativeImageAdapter(): ImageStorageAdapter {
  return {
    async persistImage(sourceUri: string, id: string): Promise<string> {
      if (!sourceUri) return '';
      if (sourceUri.startsWith('http://') || sourceUri.startsWith('https://')) {
        return sourceUri;
      }

      try {
        const dir = ensureHistoryDirectory();
        const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '_');
        const ext = sourceUri.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
        const destination = new File(dir, `${safeId}.${ext}`);
        const source = new File(sourceUri);

        if (destination.exists) {
          destination.delete();
        }
        source.copy(destination);
        return destination.uri;
      } catch {
        // Fallback to original URI if filesystem copy fails
        return sourceUri;
      }
    },

    async deleteImage(uri: string): Promise<void> {
      if (!uri || !uri.includes(`/${HISTORY_DIR_NAME}/`)) return;
      try {
        const file = new File(uri);
        if (file.exists) {
          file.delete();
        }
      } catch {
        // Ignore deletion errors
      }
    },

    async clearAllImages(): Promise<void> {
      try {
        const dir = getHistoryDirectory();
        if (dir.exists) {
          dir.delete();
        }
      } catch {
        // Ignore directory cleanup errors
      }
    },
  };
}

function createWebImageAdapter(): ImageStorageAdapter {
  return {
    async persistImage(sourceUri: string): Promise<string> {
      if (!sourceUri) return '';
      if (
        sourceUri.startsWith('data:') ||
        sourceUri.startsWith('http://') ||
        sourceUri.startsWith('https://')
      ) {
        return sourceUri;
      }
      if (sourceUri.startsWith('blob:')) {
        try {
          return await blobUriToDataUrl(sourceUri);
        } catch {
          return sourceUri;
        }
      }
      return sourceUri;
    },

    async deleteImage(): Promise<void> {
      // Data URLs are stored inline inside localStorage JSON on web
    },

    async clearAllImages(): Promise<void> {
      // Nothing separate to clear on web
    },
  };
}

let isInstalled = false;

export function installImageStorageAdapter(): void {
  if (isInstalled) return;
  isInstalled = true;
  if (Platform.OS === 'web') {
    setImageStorageAdapter(createWebImageAdapter());
    setUploadFileResolver(async (imageUri, meta) => {
      const blobResponse = await fetch(imageUri);
      const blob = await blobResponse.blob();
      if (blob.type && blob.type.startsWith('image/')) {
        return blob;
      }
      return new Blob([blob], { type: meta.mimeType });
    });
  } else {
    setImageStorageAdapter(createNativeImageAdapter());
    // Expo SDK 58 `expo/fetch` requires `{ name, type, bytes() }` instead of legacy `{ uri, name, type }`.
    setUploadFileResolver(async (imageUri, meta) => {
      const file = new File(imageUri);
      const mimeType =
        file.type && file.type.startsWith('image/') ? file.type : meta.mimeType;
      return {
        name: meta.filename,
        type: mimeType,
        bytes: () => file.bytes(),
      };
    });
  }
}

/**
 * Clears temporary image cache files created by ImagePicker / ImageManipulator
 * without touching saved history photos in `Paths.document/scan-history/`.
 */
export async function clearTempImageCache(): Promise<number> {
  if (Platform.OS === 'web') return 0;

  let deletedCount = 0;
  try {
    const cacheDir = new Directory(Paths.cache);
    if (!cacheDir.exists) return 0;

    const entries = cacheDir.list();
    for (const entry of entries) {
      try {
        const name = entry.name.toLowerCase();
        if (
          name.includes('imagepicker') ||
          name.includes('imagemanipulator') ||
          name.endsWith('.jpg') ||
          name.endsWith('.jpeg') ||
          name.endsWith('.png')
        ) {
          entry.delete();
          deletedCount += 1;
        }
      } catch {
        // Skip locked/system cache entries
      }
    }
  } catch {
    // Ignore errors when reading cache directory
  }
  return deletedCount;
}
