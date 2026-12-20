/**
 * Navigation helpers shared by every screen that starts a scan or opens a
 * saved result, so the route params stay identical everywhere.
 */
import { router } from 'expo-router';

import { HistoryItem, historyItemToAnalysisResult } from './historyStore';
import { PickedLeafImage, pickLeafFromGallery } from './imagePicker';
import { setActiveScanImageUri } from './imageUri';

/** Camera opens the in-app camera screen (which also offers the gallery). */
export async function startScan(source: 'camera' | 'gallery'): Promise<void> {
  if (source === 'camera') {
    router.push('/camera');
    return;
  }
  const picked = await pickLeafFromGallery();
  if (picked) goToScanning(picked);
}

/** Navigate to the analysis screen for a prepared image. */
export function goToScanning(picked: PickedLeafImage, mode: 'push' | 'replace' = 'push'): void {
  const target = {
    pathname: '/scanning' as const,
    params: {
      imageUri: encodeURIComponent(picked.finalUri),
      originalUri: encodeURIComponent(picked.originalUri),
    },
  };
  if (mode === 'replace') router.replace(target);
  else router.push(target);
}

export function openHistoryItem(item: HistoryItem): void {
  setActiveScanImageUri(item.imageUri, item.imageUri);
  router.push({
    pathname: '/result',
    params: {
      imageUri: encodeURIComponent(item.imageUri),
      originalUri: encodeURIComponent(item.imageUri),
      resultJson: JSON.stringify(historyItemToAnalysisResult(item)),
    },
  });
}
