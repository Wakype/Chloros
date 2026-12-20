// No-op on web: browsers provide native window.localStorage.
// Avoids bundling expo-sqlite's wa-sqlite.wasm during Expo Router web/SSR builds.
export {};
