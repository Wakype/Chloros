/**
 * Pure TypeScript key-value storage wrapper.
 *
 * Uses `globalThis.localStorage` by default (populated by
 * `expo-sqlite/localStorage/install` on iOS/Android and native on Web).
 * Falls back to an in-memory Map when `localStorage` is unavailable
 * (for example, during Node tests or static SSR).
 */

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryFallback = new Map<string, string>();

function createDefaultStorage(): KeyValueStorage {
  return {
    getItem(key: string): string | null {
      try {
        if (typeof globalThis.localStorage !== 'undefined' && globalThis.localStorage) {
          return globalThis.localStorage.getItem(key);
        }
      } catch {
        // Ignore storage access errors and use in-memory fallback
      }
      return memoryFallback.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      try {
        if (typeof globalThis.localStorage !== 'undefined' && globalThis.localStorage) {
          globalThis.localStorage.setItem(key, value);
          return;
        }
      } catch (error) {
        // Propagate quota errors so callers can degrade gracefully
        if (isQuotaExceededError(error)) {
          throw error;
        }
      }
      memoryFallback.set(key, value);
    },
    removeItem(key: string): void {
      try {
        if (typeof globalThis.localStorage !== 'undefined' && globalThis.localStorage) {
          globalThis.localStorage.removeItem(key);
          return;
        }
      } catch {
        // Ignore storage access errors
      }
      memoryFallback.delete(key);
    },
  };
}

let activeAdapter: KeyValueStorage = createDefaultStorage();

export function isQuotaExceededError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; code?: number; message?: string };
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    err.code === 22 ||
    err.code === 1014 ||
    (typeof err.message === 'string' && /quota/i.test(err.message))
  );
}

export function setStorageAdapter(adapter: KeyValueStorage): void {
  activeAdapter = adapter;
}

export function resetStorageAdapter(): void {
  activeAdapter = createDefaultStorage();
  memoryFallback.clear();
}

export const storage = {
  getItem(key: string): string | null {
    return activeAdapter.getItem(key);
  },

  setItem(key: string, value: string): void {
    activeAdapter.setItem(key, value);
  },

  removeItem(key: string): void {
    activeAdapter.removeItem(key);
  },

  getJson<T>(key: string, fallback: T): T {
    const raw = activeAdapter.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  setJson<T>(key: string, value: T): void {
    activeAdapter.setItem(key, JSON.stringify(value));
  },
};
