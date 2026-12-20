# Design: Chloros API Integration, Persistent Local History & UI Redesign

**Date:** 2026-12-20
**Status:** Approved by user

## Intent & Why

Replace DaunSehat's dummy in-memory scan history and mock classification API with:
1. Persistent on-device local storage (`localStorage` + permanent photo storage) for both the **Home** ("Identifikasi Terbaru") and **Histori** screens, starting completely empty with zero dummy records.
2. Live integration with the **Chloros Orchestrator API** (`https://chloros.swakarsa.my.id`), specifically `POST /api/predict` and `GET /api/health`.
3. A redesigned UI across Home, Histori, Scanning, Result, and Settings aligned with the real API response schema (`success`, `low_confidence`, `error`, `probabilities`, and `knowledge_graph`).

## Goals

- Remove all dummy history data (`INITIAL_HISTORY`) and mock API (`src/services/mockApi.ts`).
- Persist scan history locally on the device using Expo SDK 58's recommended `expo-sqlite` (`expo-sqlite/localStorage/install`) + `expo-file-system` (Option A, approved by user).
- Save both `status: "success"` and `status: "low_confidence"` scan results to local history (approved by user), distinguishing `low_confidence` items with a clear amber `"Keyakinan Rendah"` label. Do not save HTTP/network error responses to history.
- Keep `src/utils/storage.ts`, `src/utils/settingsStore.ts`, `src/utils/knowledgeGraph.ts`, `src/utils/historyStore.ts`, and `src/services/api.ts` free of top-level `react-native`/`expo-*` imports so they can be unit-tested cleanly in Node via `tsx --test`.
- Render Knowledge Graph data flexibly: structured cards for known keys (`penyebab`, `penanganan`, `deskripsi`, `gejala`, `pencegahan`, `tanaman`) plus dynamic cards for any additional keys returned by the backend (`additionalProperties: true`).
- Gracefully handle `knowledge_graph: null` (healthy leaf card vs unavailable info card) and HTTP errors (`400`, `413`, `502`, `504`, network/timeout).
- Verify with automated unit tests, live API contract test, TypeScript/ESLint checks, and Web E2E browser testing.

## Non-Goals

- Backend/server changes or cloud sync of scan history.
- Redesigning the Encyclopedia (`PenyakitScreen.tsx`) beyond keeping existing navigation intact.
- Adding authentication or user accounts.

## Constraints

- Expo SDK `~58.1.4`, React Native `0.88.2`, React `19.3.0`, Expo Router `~58.1.1`.
- Managed workflow (no `ios/`/`android/` dirs); configure plugins in `app.json`.
- Install Expo dependencies with `pnpm expo install`.
- Do NOT manually set `Content-Type: multipart/form-data` header when sending `FormData` with `fetch` (so the multipart boundary is generated automatically).
- Use `expo-image`, `react-native-safe-area-context`, `selectable` on diagnostic text, and `tabular-nums` for percentages/scores.

## Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| --- | --- | --- | --- |
| **A (Selected)** | `expo-sqlite/localStorage/install` + `expo-file-system` permanent copy in `Paths.document/scan-history/` | Recommended by Expo SDK 58; works in Expo Go (iOS/Android) & Web; thumbnails survive OS cache cleanup | **Approved by user** |
| **B** | `@react-native-async-storage/async-storage` without copying image files | Legacy package; async API; cache URIs risk disappearing after OS cleanup | Rejected |

## Chloros API Contract

- **Base URL:** `process.env.EXPO_PUBLIC_API_URL || 'https://chloros.swakarsa.my.id'`
- **`GET /api/health`** → `{ "status": "ok" }`
- **`POST /api/predict`** → `multipart/form-data` with required field `leaf_img` (JPEG/JPG/PNG, max 10 MB)
  - **`200` `PredictionSuccessResponse`:**
    ```json
    {
      "status": "success",
      "predicted_label": "Bercak Daun",
      "confidence": 0.9412,
      "probabilities": { "Bercak Daun": 0.9412, "Hawar Daun": 0.0315, "Karat Daun": 0.0201, "Sehat": 0.0072 },
      "knowledge_graph": { "penyakit": "Bercak Daun", "penyebab": ["Cercospora"], "penanganan": ["Fungisida"] }
    }
    ```
  - **`200` `PredictionLowConfidenceResponse`:**
    ```json
    {
      "status": "low_confidence",
      "predicted_label": null,
      "candidate_label": "Bercak Daun",
      "confidence": 0.4218,
      "message": "Citra kurang jelas atau tidak dikenali. Silakan foto ulang.",
      "probabilities": { "Bercak Daun": 0.4218, "Hawar Daun": 0.3105, "Karat Daun": 0.162, "Sehat": 0.1057 },
      "knowledge_graph": null
    }
    ```
  - **`400` / `413` / `502` / `504` `ErrorResponse`:** `{ "detail": "..." }`

### Live API Contract Note (Verified 2026-12-20)

Live testing against `https://chloros.swakarsa.my.id/api/predict` returned:
- Numeric `"status": 200` instead of string `"status": "success"` (`normalizePredictionResponse` accepts both).
- Lowercase snake_case labels (`"bercak_daun"`, `"hawar_daun"`, `"karat_daun"`, `"sehat"`), formatted to Title Case for UI display via `formatPredictionLabel`.
- Structured `knowledge_graph.penanganan` items shaped as `{ "name": string, "sumber": string[] }`, parsed into `KnowledgeGraphItem` (`{ text, sources }`) and rendered with subtle source citations.

## UI Redesign Summary

- **Home (`HomeScreen.tsx`):** Clean empty state in "Identifikasi Terbaru" when history is empty (with Camera + Gallery CTAs). Hide "Lihat Semua" when empty. Cards display status pill (`Terdeteksi` / `Daun Sehat` / `Keyakinan Rendah`), label/candidate, summary, formatted local timestamp, confidence bar (`tabular-nums`), and thumbnail with fallback.
- **Histori (`HistoriScreen.tsx`):** Dynamic count, `"Hapus Semua"` button with cross-platform confirm helper, filter pills (`Semua`, `Terdeteksi`, `Sehat`, `Keyakinan Rendah`), per-item delete button, empty state and empty-filter state.
- **Scanning (`ScanningScreen.tsx`):** Calls real `analyzeLeafImage`. Persists `success` and `low_confidence` if `autoSaveHistory` is enabled. Passes `PredictionErrorResult` on error without saving to history.
- **Result (`ResultScreen.tsx`):** Dedicated polished states for:
  1. `success` (Hero diagnosis card + `ConfidenceBadge` + **Distribusi Probabilitas** card + dynamic **Knowledge Graph** cards or healthy/unavailable card).
  2. `low_confidence` (Amber hero card + API `message` + **Dugaan Terdekat** box + **Distribusi Probabilitas** card + **Panduan Foto Ulang**).
  3. `error` (Red error card with HTTP status badge + `detail` + **Coba Analisis Lagi** retry button).
- **Settings (`SettingsScreen.tsx`):** Live Chloros API health badge (`GET /api/health`, tappable to refresh), persisted switches for `Simpan Riwayat Otomatis` and `Optimasi Kualitas Citra` (dummy haptics switch removed), `Hapus Semua Riwayat` with live count, and `Bersihkan Cache Gambar`.

## Decisions Left to Builder

- Exact color tokens/spacing refinements within the existing emerald-botanical palette.
- Max history cap (`100` items, evicting oldest and deleting evicted persisted image files).
- Web `blob:` → JPEG `data:` URI conversion with `QuotaExceededError` fallback (keeps metadata even if image storage quota is exceeded).
