/**
 * Navigation helpers shared by every screen that starts a scan or opens a
 * saved result, so the route params stay identical everywhere.
 */
import { router } from 'expo-router';

import { HistoryItem, historyItemToAnalysisResult } from './historyStore';
import { captureLeafFromCamera, pickLeafFromGallery } from './imagePicker';
import { setActiveScanImageUri } from './imageUri';

export async function startScan(source: 'camera' | 'gallery'): Promise<void> {
  const picked = source === 'camera' ? await captureLeafFromCamera() : await pickLeafFromGallery();
  if (!picked) return;
  router.push({
    pathname: '/scanning',
    params: {
      imageUri: encodeURIComponent(picked.finalUri),
      originalUri: encodeURIComponent(picked.originalUri),
    },
  });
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
