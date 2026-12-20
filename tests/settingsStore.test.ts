import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
  DEFAULT_APP_SETTINGS,
  getAppSettings,
  resetSettingsCacheForTesting,
  SETTINGS_STORAGE_KEY,
  subscribeAppSettings,
  updateAppSettings,
} from '../src/utils/settingsStore';
import {
  KeyValueStorage,
  resetStorageAdapter,
  setStorageAdapter,
} from '../src/utils/storage';

function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  data: Map<string, string>;
} {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe('settingsStore', () => {
  beforeEach(() => {
    resetStorageAdapter();
    resetSettingsCacheForTesting();
  });

  it('returns default settings when storage is empty', () => {
    const adapter = createMemoryStorage();
    setStorageAdapter(adapter);
    resetSettingsCacheForTesting();

    assert.deepEqual(getAppSettings(), DEFAULT_APP_SETTINGS);
    assert.deepEqual(getAppSettings(), {
      autoSaveHistory: true,
      optimizeImageQuality: true,
    });
  });

  it('persists updated settings and re-hydrates after cache reset', () => {
    const adapter = createMemoryStorage();
    setStorageAdapter(adapter);
    resetSettingsCacheForTesting();

    const updated = updateAppSettings({ autoSaveHistory: false });
    assert.deepEqual(updated, {
      autoSaveHistory: false,
      optimizeImageQuality: true,
    });

    const raw = adapter.data.get(SETTINGS_STORAGE_KEY);
    assert.ok(raw);

    resetSettingsCacheForTesting();
    assert.deepEqual(getAppSettings(), {
      autoSaveHistory: false,
      optimizeImageQuality: true,
    });
  });

  it('falls back to defaults when stored JSON is corrupted', () => {
    const adapter = createMemoryStorage({
      [SETTINGS_STORAGE_KEY]: '{not-valid-json',
    });
    setStorageAdapter(adapter);
    resetSettingsCacheForTesting();

    assert.deepEqual(getAppSettings(), DEFAULT_APP_SETTINGS);
  });

  it('falls back to defaults for invalid field types in stored JSON', () => {
    const adapter = createMemoryStorage({
      [SETTINGS_STORAGE_KEY]: JSON.stringify({
        autoSaveHistory: 'yes',
        optimizeImageQuality: false,
      }),
    });
    setStorageAdapter(adapter);
    resetSettingsCacheForTesting();

    assert.deepEqual(getAppSettings(), {
      autoSaveHistory: true,
      optimizeImageQuality: false,
    });
  });

  it('notifies subscribers on update and stops after unsubscribe', () => {
    const adapter = createMemoryStorage();
    setStorageAdapter(adapter);
    resetSettingsCacheForTesting();

    let count = 0;
    const unsubscribe = subscribeAppSettings(() => {
      count += 1;
    });

    updateAppSettings({ optimizeImageQuality: false });
    assert.equal(count, 1);

    unsubscribe();
    updateAppSettings({ optimizeImageQuality: true });
    assert.equal(count, 1);
  });
});
