<p align="center">
  <img src="assets/images/icon.png" width="96" alt="Logo DaunSehat" />
</p>

<h1 align="center">DaunSehat</h1>

<p align="center">
  Aplikasi mobile untuk mendeteksi penyakit daun tanaman dari foto,<br/>
  lengkap dengan penjelasan gejala, penyebab, dan penanganan dari <i>Knowledge Graph</i>.
</p>

<p align="center">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" />
  <img alt="React Native 0.88" src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" />
  <img alt="Lisensi MIT" src="https://img.shields.io/badge/Lisensi-MIT-D4F36B" />
</p>

---

## Fitur

- **Scan daun:** ambil foto dengan kamera atau pilih dari galeri. Gambar dioptimasi lalu dikirim ke **Chloros API** untuk diklasifikasi.
- **Hasil analisis:** status (sehat, terdeteksi penyakit, atau kurang yakin), tingkat keyakinan, distribusi probabilitas tiap kelas, serta deskripsi, gejala, penyebab, penanganan, dan pencegahan dari Knowledge Graph.
- **Histori lokal:** setiap hasil tersimpan di perangkat (tanpa akun), bisa difilter per status dan dikelompokkan per hari.
- **Katalog penyakit:** artikel panduan penyakit tanaman dengan pencarian dan filter kategori.
- **Pengaturan:** status server analisis, simpan otomatis, optimasi kualitas gambar, dan pembersihan data.
- **Desain "Modern Minimalis":** satu sistem desain untuk semua layar, splash screen beranimasi, mendukung *Reduce Motion*, dengan teks seluruhnya berbahasa Indonesia.

## Teknologi

| Bagian | Yang dipakai |
| --- | --- |
| Framework | [Expo](https://expo.dev) SDK 58, React Native 0.88, React 19 |
| Navigasi | [Expo Router](https://docs.expo.dev/router/introduction/) (rute berbasis file di `src/app/`) |
| Animasi | React Native Reanimated 4 |
| Penyimpanan | `expo-sqlite` (localStorage) dan `expo-file-system` untuk gambar |
| Kamera & gambar | `expo-image-picker`, `expo-image-manipulator`, `expo-image` |
| Font | Plus Jakarta Sans (`@expo-google-fonts/plus-jakarta-sans`) |
| Tes | `node:test` lewat `tsx` |

## Memulai

Prasyarat: Node.js versi LTS, [pnpm](https://pnpm.io), dan aplikasi **Expo Go** atau development build di HP.

```bash
pnpm install
pnpm start          # jalankan dev server, lalu scan QR code
```

Perintah lain:

```bash
pnpm android        # buka di emulator / perangkat Android
pnpm ios            # buka di simulator iOS (macOS)
pnpm web            # buka versi web
pnpm test           # jalankan unit test
pnpm lint           # lint
pnpm exec tsc --noEmit   # typecheck
```

> Ikon aplikasi dan splash screen bawaan baru terlihat di development build atau build rilis, tidak di Expo Go.

### Konfigurasi API

Secara bawaan aplikasi memakai server Chloros publik. Untuk server lain, buat file `.env.local`:

```bash
EXPO_PUBLIC_API_URL=https://server-anda.example.com
```

Endpoint yang dipakai: `POST /api/predict` (field `leaf_img`) dan `GET /api/health`.

> Versi web membutuhkan server yang mengizinkan CORS dari origin aplikasi. Aplikasi Android/iOS tidak terkena batasan ini.

## Struktur Proyek

```text
src/
├── app/            # rute Expo Router (_layout, index, scanning, result, settings)
├── screens/        # layar: Home, Penyakit, Histori, Scanning, Result, Settings
├── components/
│   ├── ui/         # komponen desain: AppText, Button, Card, Chip, PageHeader, ListRow, StatusLabel, …
│   ├── HistoryRow.tsx
│   ├── AnimatedSplash.tsx
│   └── FloatingTabBar.tsx
├── constants/      # token desain (palette.ts, theme.ts)
├── services/       # klien Chloros API
└── utils/          # histori, pengaturan, Knowledge Graph, pemilih gambar
tests/              # unit test
scripts/            # generate-brand-assets.py (ikon & splash dari logo daun)
docs/               # spesifikasi desain & rencana implementasi
```

## Desain

Token warna, font, radius, dan bayangan ada di [`src/constants/theme.ts`](src/constants/theme.ts) dan [`src/constants/palette.ts`](src/constants/palette.ts). Warna utama: hitam `#121512` untuk teks dan tombol utama, aksen lime `#D4F36B`, dan latar abu hangat `#F3F4EF`. Semua layar memakai komponen yang sama di [`src/components/ui/`](src/components/ui/): `PageHeader`, `ListGroup` + `ListRow`, `StatusLabel`, `Chip`, `Button`, dan [`HistoryRow`](src/components/HistoryRow.tsx).

Logo daun dibuat dari geometri yang sama di kode ([`LeafMark`](src/components/ui/LeafMark.tsx)) dan di gambar. Untuk membuat ulang ikon dan splash:

```bash
python scripts/generate-brand-assets.py   # butuh Pillow
```

## Build

Build dan rilis memakai [EAS](https://docs.expo.dev/eas/):

```bash
pnpm dlx eas-cli build --profile development --platform android
pnpm dlx eas-cli build --platform all
```

Folder `android/` dan `ios/` dibuat otomatis (Continuous Native Generation). Jangan diedit manual; atur lewat `app.json`.

## Lisensi

Dirilis di bawah [Lisensi MIT](LICENSE).
