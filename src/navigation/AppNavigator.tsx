/**
 * AppNavigator DaunSehat
 *
 * Catatan Arsitektur:
 * Pada Expo SDK 56+, navigasi diatur secara deklaratif melalui file-based routing
 * Expo Router di dalam direktori `src/app/` (_layout.tsx, index.tsx, scanning.tsx, result.tsx).
 * File ini mengekspor rute dan konstanta navigasi untuk referensi komponen dan layar.
 */

export const AppRoutes = {
  ScanInput: '/',
  Scanning: '/scanning',
  Result: '/result',
} as const;

export type AppRouteKey = keyof typeof AppRoutes;

export default AppRoutes;
