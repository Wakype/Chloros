# Chloros API Integration, Persistent Local History & UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate the live Chloros Orchestrator API (`POST /api/predict`, `GET /api/health`), replace dummy history with persistent on-device storage (`expo-sqlite/localStorage/install` + `expo-file-system`), and redesign related screens to match the real API contract.

**Architecture:** Pure TypeScript core modules (`storage.ts`, `settingsStore.ts`, `knowledgeGraph.ts`, `historyStore.ts`, `api.ts`) decoupled from React Native/Expo imports for fast Node TDD via `tsx --test`. Platform adapters (`installLocalStorage.ts`/`.web.ts` and `expo-file-system` / Web data URL) are wired in `src/app/_layout.tsx`.

**Tech Stack:** Expo SDK 58, React Native 0.88, Expo Router 58, `expo-sqlite`, `expo-file-system`, `expo-image`, `expo-image-manipulator`, `expo-image-picker`, `tsx` + `node:test`, Playwright MCP for E2E verification.

**Spec:** [docs/superpowers/specs/2026-12-20-chloros-api-local-history-design.md](../specs/2026-12-20-chloros-api-local-history-design.md)

## Tasks

- [x] **Step 1:** Write spec and plan docs.
- [x] **Step 2:** Install `expo-sqlite`, `expo-file-system`, `@types/node`, and devDependency `tsx`; update `app.json`, `tsconfig.json`, and `package.json`.
- [x] **Step 3 (TDD):** Implement `src/utils/storage.ts` and `src/utils/settingsStore.ts` with `tests/settingsStore.test.ts`.
- [x] **Step 4 (TDD):** Implement `src/utils/knowledgeGraph.ts` (including `formatPredictionLabel`, `displayLabel`, and structured `{ name, sumber }` `KnowledgeGraphItem[]` parsing) with `tests/knowledgeGraph.test.ts`.
- [x] **Step 5 (TDD):** Rewrite `src/services/api.ts` for Chloros API (normalizing both OpenAPI `status: "success"` and live `status: 200`), delete `src/services/mockApi.ts`, verify with `tests/api.test.ts`.
- [x] **Step 6 (TDD):** Rewrite `src/utils/historyStore.ts` (zero dummy data, persists `success` + `low_confidence`, cap 100, quota fallback), create `src/utils/imageStorage.ts` and `src/utils/imagePicker.ts`, verify with `tests/historyStore.test.ts`.
- [x] **Step 7:** Wire `src/app/_layout.tsx` (with platform-split `src/utils/installLocalStorage.ts` / `.web.ts`), `src/navigation/types.ts`, and `src/app/index.tsx`.
- [x] **Step 8:** Redesign `HomeScreen.tsx`, `HistoriScreen.tsx`, `ScanningScreen.tsx`, `ResultScreen.tsx`, and `SettingsScreen.tsx` (formatted labels, structured KG citations, probability distribution bars, live API health indicator, cross-platform `confirmAction`).
- [x] **Step 9:** Add `tests/liveApi.test.ts`, run `pnpm test`, `pnpm test:live-api`, `pnpm exec tsc --noEmit`, `pnpm expo lint`, and execute full Web E2E browser testing with Playwright MCP.
