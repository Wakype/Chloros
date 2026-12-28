# 02_Kode

Kode sumber Chloros, dibagi per komponen:

| Folder | Isi | Status |
| --- | --- | --- |
| [`Frontend/`](Frontend/) | Aplikasi mobile Chloros (Expo SDK 58, React Native 0.88, TypeScript). | Tersedia |
| [`Backend/`](Backend/) | Layanan API klasifikasi dan Knowledge Graph. | Tersedia |
| [`Backend/kg_service/src/`](Backend/kg_service/src/) | Skrip ekstraksi pengetahuan dari jurnal dengan LLM. | Tersedia |

Aplikasi mobile terhubung ke API Chloros lewat `EXPO_PUBLIC_API_URL` (bawaan: server Chloros publik). Detail endpoint ada di [`Frontend/README.md`](Frontend/README.md#konfigurasi-api).

## Daftar Dependensi

### Frontend

Daftar lengkap dan versi pasti ada di [`Frontend/package.json`](Frontend/package.json) dan [`Frontend/pnpm-lock.yaml`](Frontend/pnpm-lock.yaml). Pasang dengan `pnpm install` dari folder `Frontend/`.

**Kerangka utama**

| Paket | Versi | Kegunaan |
| --- | --- | --- |
| `expo` | ~58.1.4 | SDK Expo |
| `react` | 19.3.0 | Pustaka UI |
| `react-native` | 0.88.2 | Runtime aplikasi mobile |
| `react-native-web` / `react-dom` | ~0.21.4 / 19.3.0 | Versi web |
| `expo-router` | ~58.1.1 | Navigasi berbasis file |
| `typescript` | ~6.0.3 | Bahasa (dev) |

**Kamera, gambar, dan penyimpanan**

| Paket | Versi | Kegunaan |
| --- | --- | --- |
| `expo-camera` | ~58.0.15 | Kamera dalam aplikasi |
| `expo-image-picker` | ~58.0.10 | Memilih foto dari galeri |
| `expo-image-manipulator` | ~58.0.16 | Mengecilkan/kompres foto sebelum diunggah |
| `expo-image` | ~58.0.19 | Menampilkan gambar |
| `expo-file-system` | ~58.0.18 | Menyimpan foto riwayat |
| `expo-sqlite` | ~58.0.19 | Penyimpanan lokal (localStorage) |

**Tampilan dan animasi**

| Paket | Versi | Kegunaan |
| --- | --- | --- |
| `react-native-reanimated` / `react-native-worklets` | 4.7.1 / 0.13.3 | Animasi |
| `react-native-gesture-handler` | ~3.3.0 | Gestur |
| `react-native-safe-area-context` / `react-native-screens` | ~5.11.1 / ~4.31.0 | Tata letak & layar native |
| `expo-linear-gradient` | ~58.0.4 | Gradien |
| `@expo/vector-icons` | ^15.0.2 | Ikon |
| `@expo-google-fonts/plus-jakarta-sans` | ^0.4.2 | Font |
| `expo-splash-screen`, `expo-status-bar`, `expo-system-ui`, `expo-font` | ~58.0.x | Splash, status bar, font |

**Lainnya**

| Paket | Versi | Kegunaan |
| --- | --- | --- |
| `axios` | ^1.20.0 | HTTP client |
| `expo-constants`, `expo-device`, `expo-linking`, `expo-web-browser`, `expo-glass-effect`, `expo-symbols`, `@expo/ui` | ~58.x | Utilitas Expo |
| `eslint`, `eslint-config-expo` | ^9 / ~58.0.4 | Lint (dev) |
| `tsx`, `@types/node`, `@types/react` | dev | Menjalankan unit test & tipe |

Prasyarat alat: Node.js versi LTS dan pnpm 11 (tercantum di `packageManager` pada `package.json`).

### Backend dan LLM

Dependensi dan cara menjalankan tiap layanan ada di [`Backend/README.md`](Backend/README.md).
