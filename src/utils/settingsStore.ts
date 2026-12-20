/**
 * Persistent application preferences backed by localStorage.
 * Pure TypeScript (no react-native/expo imports) for Node testability.
 */

import { storage } from './storage';

export const SETTINGS_STORAGE_KEY = 'daunsehat:settings:v1';

export interface AppSettings {
  autoSaveHistory: boolean;
  optimizeImageQuality: boolean;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  autoSaveHistory: true,
  optimizeImageQuality: true,
};

let settingsCache: AppSettings | null = null;
const listeners = new Set<() => void>();

function normalizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APP_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    autoSaveHistory:
      typeof obj.autoSaveHistory === 'boolean'
        ? obj.autoSaveHistory
        : DEFAULT_APP_SETTINGS.autoSaveHistory,
    optimizeImageQuality:
      typeof obj.optimizeImageQuality === 'boolean'
        ? obj.optimizeImageQuality
        : DEFAULT_APP_SETTINGS.optimizeImageQuality,
  };
}

function loadSettings(): AppSettings {
  if (settingsCache) return settingsCache;
  const parsed = storage.getJson<unknown>(SETTINGS_STORAGE_KEY, null);
  settingsCache = normalizeSettings(parsed);
  return settingsCache;
}

export function getAppSettings(): AppSettings {
  return { ...loadSettings() };
}

export function updateAppSettings(partial: Partial<AppSettings>): AppSettings {
  const current = loadSettings();
  const next: AppSettings = {
    ...current,
    ...partial,
  };
  settingsCache = next;
  try {
    storage.setJson(SETTINGS_STORAGE_KEY, next);
  } catch {
    // Keep in-memory state updated even if storage write fails
  }
  listeners.forEach((listener) => listener());
  return { ...next };
}

export function subscribeAppSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetSettingsCacheForTesting(): void {
  settingsCache = null;
  listeners.clear();
}
