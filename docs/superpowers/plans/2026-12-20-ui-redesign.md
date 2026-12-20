# DaunSehat UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign every screen of DaunSehat in a light & organic style, with an animated splash and real brand assets.

**Architecture:** One token module (`src/constants/theme.ts`) + a small kit of shared UI primitives in `src/components/ui/`. Screens in `src/screens/` are rewritten visually on top of the kit; all data/logic imports (historyStore, settingsStore, knowledgeGraph, api, imagePicker) stay untouched. A JS animated splash overlays the root layout after the native splash hides.

**Tech Stack:** Expo SDK 58, Expo Router, Reanimated 4.7 (CSS transitions + layout animations + shared values), expo-linear-gradient, @expo/vector-icons (Ionicons), @expo-google-fonts/plus-jakarta-sans, Python PIL (asset generation only).

**Spec:** `docs/superpowers/specs/2026-12-20-ui-redesign-design.md`

## Global Constraints

- Palette: cream bg `#F7F5EE`, card `#FFFFFF`, forest `#123D2A`, green `#1F6B45`, lime accent `#B8E04A`, ink text `#14231B`. Healthy = green, detected = coral red, low confidence = amber.
- Font: Plus Jakarta Sans (400/500/600/700/800) loaded in root layout before the native splash hides.
- Animations: Reanimated only (no core `Animated`), `.get()/.set()`, ease-out `Easing.bezier(0.23, 1, 0.32, 1)`, no tab-switch slide, reduced motion respected (`useReducedMotion`).
- Splash total ≤ 2.2 s, tap to skip; Reduce Motion → simple fade.
- No network-loaded decorative images.
- All UI copy stays Indonesian.
- No changes to `src/services`, `src/utils` logic (new pure helper file allowed), or `tests/` existing files.
- Done = `pnpm test` (48+ pass), `pnpm exec tsc --noEmit` and `pnpm exec expo lint` exit 0, web screenshots of every screen look right.
- Commits: user has not asked for commits — leave changes uncommitted.

## Review Focus

- Empty history (fresh install): Home stats show 0s and an inviting empty state; Histori shows empty state with scan CTA.
- Long disease / plant names: titles wrap or truncate with `numberOfLines`, never overflow cards.
- Result screen in all three states (success healthy, success disease, low_confidence) and error state renders without crash.
- Large system font scale: no fixed-height text containers that clip.
- Splash must never block forever: if fonts fail to load, app still shows (useFonts error → proceed).

---

### Task 1: Design tokens, fonts, UI kit, status helper

**Files:**
- Modify: `src/constants/theme.ts` (keep existing `Colors`, `Fonts`, `Spacing`, `BottomTabInset`, `MaxContentWidth` exports for template files; add new tokens)
- Create: `src/components/ui/PressableScale.tsx`, `AppText.tsx`, `Card.tsx`, `Chip.tsx`, `IconButton.tsx`, `ScreenHeader.tsx`, `StatusPill.tsx`, `ConfidenceRing.tsx`, `LeafMark.tsx`, `EmptyState.tsx`, `SectionTitle.tsx`
- Create: `src/utils/uiStatus.ts`, Test: `tests/uiStatus.test.ts` (add to `test` script)
- Modify: `package.json` via `pnpm exec expo install @expo-google-fonts/plus-jakarta-sans`

**Interfaces (Produces):**
- `theme.ts`: `Palette` (bg, surface, surfaceMuted, forest, forestDeep, green, greenSoft, lime, limeSoft, ink, inkSoft, muted, line, healthy, healthySoft, danger, dangerSoft, warning, warningSoft, white), `Font` ({regular, medium, semibold, bold, extrabold} family names), `Radius` ({sm:10, md:16, lg:22, xl:28, pill:999}), `Space` ({xs:4, sm:8, md:12, lg:16, xl:20, xxl:28}), `Shadow` ({card, float} cross-platform style objects), `EASE_OUT`.
- `AppText` props: `variant: 'display'|'title'|'heading'|'body'|'bodyStrong'|'caption'|'label'`, `color?: string`, plus `TextProps`.
- `PressableScale` props: `PressableProps & { style?, scaleTo?: number }` — Reanimated CSS transition scale 0.97 / 120 ms.
- `Card` props: `ViewProps & { tone?: 'default'|'muted'|'forest', padded?: boolean }`.
- `Chip` props: `{ label: string; active?: boolean; icon?: IoniconName; onPress?: () => void }`.
- `IconButton` props: `{ icon: IoniconName; onPress: () => void; accessibilityLabel: string; tone?: 'light'|'dark' }`.
- `ScreenHeader` props: `{ eyebrow?: string; title: string; subtitle?: string; onBack?: () => void; right?: ReactNode }`.
- `StatusPill` props: `{ tone: StatusTone; label: string; icon?: IoniconName }`.
- `ConfidenceRing` props: `{ value: number /*0..1*/; size?: number; tone: StatusTone }` (built from two half-circle views, no SVG).
- `LeafMark` props: `{ size: number; color?: string; veinColor?: string }` — leaf = square with `borderTopLeftRadius`/`borderBottomRightRadius` = size, rotated -45°, with midrib.
- `EmptyState` props: `{ icon: IoniconName; title: string; body: string; actions?: ReactNode }`.
- `SectionTitle` props: `{ title: string; actionLabel?: string; onAction?: () => void }`.
- `uiStatus.ts`: `type StatusTone = 'healthy'|'danger'|'warning'|'neutral'`; `toneColors(tone): { fg: string; bg: string; solid: string }`; `getGreeting(date: Date): string` (04–10 "Selamat pagi", 11–14 "Selamat siang", 15–17 "Selamat sore", else "Selamat malam"); `getHistoryStats(items: HistoryItem[]): { total: number; healthy: number; detected: number; uncertain: number }`; `getItemTone(item: HistoryItem): StatusTone`.

- [ ] Step 1: Write `tests/uiStatus.test.ts`: greeting at 06:00 → "Selamat pagi", 12:00 → "Selamat siang", 16:00 → "Selamat sore", 21:00 and 02:00 → "Selamat malam"; stats for `[]` → all 0; stats counts low_confidence as uncertain, healthy label (per `isHealthyLabel`) as healthy, rest detected; `getItemTone` low_confidence → 'warning'.
- [ ] Step 2: Run `pnpm exec tsx --test tests/uiStatus.test.ts` → FAIL (module missing).
- [ ] Step 3: Implement `src/utils/uiStatus.ts` (must not import react-native — tests run in node; colors therefore live in uiStatus as plain hex consts mirrored from Palette, or Palette lives in a RN-free file `src/constants/palette.ts` re-exported by theme.ts — choose the latter).
- [ ] Step 4: Run test → PASS; add file to `test` script.
- [ ] Step 5: Install font, add tokens and kit components. `pnpm exec tsc --noEmit` exit 0.

### Task 2: Brand assets, root layout, animated splash

**Files:**
- Create: `scripts/generate-brand-assets.py` (PIL) → writes `assets/images/icon.png` (1024, forest bg + lime/white leaf), `splash-icon.png` (1024 transparent, cream leaf), `android-icon-foreground.png`, `android-icon-monochrome.png`, `favicon.png` (48).
- Modify: `app.json` — splash `backgroundColor: "#123D2A"`, `imageWidth: 120`; android adaptive `backgroundColor: "#123D2A"`, drop `backgroundImage`; drop `ios.icon` (falls back to icon.png); `name: "DaunSehat"`.
- Create: `src/components/AnimatedSplash.tsx` — props `{ onFinish: () => void }`.
- Modify: `src/app/_layout.tsx` — `useFonts` (Plus Jakarta Sans weights); hide native splash once fonts loaded or errored; render `<AnimatedSplash>` overlay until `onFinish`; StatusBar dark; Stack contentStyle bg `Palette.bg`; `result` screen `animation: 'fade_from_bottom'`, `scanning` `animation: 'fade'`.

Splash sequence (forest bg, matches native splash so the handoff is invisible): 0–500 ms leaf scales 0.9→1 + rotate -12°→0 + opacity; 450–1100 ms lime scan line sweeps top→bottom across the leaf with glow; 900–1500 ms "DaunSehat" letters fade/translate up staggered 35 ms, tagline "Deteksi penyakit daun dengan AI" fades in; 1700–2100 ms whole overlay fades out while leaf scales to 1.08; then `onFinish`. Tap anywhere → jump to exit. Reduced motion: static logo + text, 900 ms hold, 250 ms fade.

- [ ] Step 1: Run asset script; view icon.png and splash-icon.png to check.
- [ ] Step 2: Implement splash + layout; tsc + lint exit 0.

### Task 3: Floating tab bar + main route

**Files:** Modify `src/components/FloatingTabBar.tsx`, `src/app/index.tsx`.

Tab bar: white pill (Radius.pill, Shadow.float) with three tabs (Beranda/Penyakit/Histori, Ionicons), active tab = forest pill behind icon + label, indicator moves with Reanimated `withTiming` 250 ms EASE_IN_OUT (indicator only; screens swap instantly). Separate round forest scan button (56) with lime camera icon to the right. Keep `TabKey`, props unchanged.

- [ ] Step 1: Rewrite; tsc + lint exit 0.

### Tasks 4–8: Screens (independent, parallelizable)

Each task rewrites the JSX + styles of one screen using only Task 1 kit and tokens; keeps every existing data hook, handler and navigation call (same `router.push` params). Remove `AmbientBackground`/`Header`/`ConfidenceBadge` usage (delete those components once unused). Entrance: `FadeInDown.duration(300).delay(i*50)` on non-virtualized sections; nothing else animates except press scale. Bottom padding 120 on tab screens for the tab bar.

- **Task 4 — HomeScreen:** header row (LeafMark 36 + "DaunSehat", settings IconButton); greeting (`getGreeting`) + display title "Bagaimana kabar tanamanmu?"; hero Card tone forest with LeafMark illustration (large, lime, decorative rings), title "Scan daun sekarang", body, primary lime button "Buka Kamera" + secondary glass button "Galeri"; stats row of 3 mini cards (`getHistoryStats`); SectionTitle "Identifikasi Terbaru" + up to 4 history rows (thumbnail 64, StatusPill, title, date, confidence %); EmptyState when empty.
- **Task 5 — PenyakitScreen:** ScreenHeader eyebrow "Ensiklopedia"; search field (existing logic if present) + horizontal Chip filters; disease cards with tone-colored icon tile, name, plant, short description, chevron; detail/expand behaviour kept as-is.
- **Task 6 — HistoriScreen:** ScreenHeader "Histori Pemindaian" with count; Chip filter (Semua/Sehat/Terdeteksi/Kurang yakin) if filtering exists, else just list; rows grouped as cards like Home; delete/clear actions kept; EmptyState.
- **Task 7 — ScanningScreen + ResultScreen:** Scanning: full-screen forest bg, photo in rounded frame (Radius.xl) with corner brackets and looping lime scan line (`withRepeat`), title "Menganalisis daun…", step list with check icons appearing as steps progress (reuse existing progress/step state). Result: hero photo 340 tall with gradient fade into cream, back IconButton (dark tone) floating; overlap card with StatusPill, plant chip, disease title, ConfidenceRing; collapsible sections (Deskripsi, Gejala, Penanganan, Pencegahan, Probabilitas) as Cards with icon tiles; low_confidence and error states with warning/danger tones and photo tips; bottom bar "Scan Ulang" (forest) + "Beranda" (outline).
- **Task 8 — SettingsScreen:** ScreenHeader with back; grouped Cards per section (eyebrow labels), rows with icon tile + label + value/Switch/chevron; app card at bottom with LeafMark + version.

Per screen task:
- [ ] Rewrite screen; `pnpm exec tsc --noEmit` and `pnpm exec expo lint` exit 0.

### Task 9: Verification

- [ ] `pnpm test`, tsc, lint all exit 0.
- [ ] `pnpm exec expo start --web`, open in Playwright at 390×844, screenshot: splash mid-animation, Home (empty + with seeded history via localStorage), Penyakit, Histori, Settings, Result (seed via history item tap). Fix visual defects.
- [ ] Delete now-unused components (`AmbientBackground`, `Header`, `ConfidenceBadge`) only if no imports remain.
