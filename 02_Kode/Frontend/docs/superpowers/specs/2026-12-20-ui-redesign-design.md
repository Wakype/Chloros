# DaunSehat — Redesign UI "Terang & Organik"

Tanggal: 2026-12-20 · Status: disetujui

## Intent
Aplikasi terlihat seperti template (splash & ikon bawaan Expo, warna hardcode per layar, banner foto dari internet). Tujuan: tampilan produk jadi yang modern dan meyakinkan, termasuk splash screen beranimasi.

## Goals
- Redesign semua layar: Splash, Beranda, Penyakit, Histori, Memindai, Hasil Analisis, Pengaturan, tab bar.
- Satu design system (token warna, tipografi, spacing, radius, shadow) dipakai semua layar.
- Splash beranimasi ±2 dtk yang menyambung mulus dari splash native.
- Identitas brand: logo daun DaunSehat untuk splash native & ikon app.

## Non-goals
- Tidak mengubah logika: API, historyStore, settingsStore, knowledgeGraph, imagePicker tetap.
- Tidak mendesain ulang kode mati (ScanInputScreen, PermissionModal, PrimaryButton, ResultCard, template leftovers).
- Mode gelap penuh tidak termasuk (UI terang; momen gelap hanya di splash & layar memindai).

## Anti-goals
- Animasi yang memperlambat alur (splash > 2,5 dtk, tidak bisa dilewati).
- Tes yang ada (`pnpm test`) rusak, atau lint/typecheck gagal.
- Ketergantungan jaringan untuk elemen dekoratif.

## Approaches
1. **Terang & organik (dipilih)** — krem hangat, hijau hutan + aksen lime, kartu membulat besar. Terbaca di luar ruangan.
2. Gelap & teknologi — kesan AI, tapi kurang terbaca di bawah matahari.
3. Bersih & klinis — aman tapi generik.

Implementasi: animasi dengan Reanimated 4 (sudah terpasang); style dengan StyleSheet + token di `src/constants/theme.ts`; tidak ada library UI baru kecuali yang dibutuhkan untuk ilustrasi vektor (react-native-svg via `expo install`) bila perlu.

## Desain per layar
- **Palet:** latar krem `#F7F5EE`, kartu putih, hijau hutan `#123D2A`/`#1F6B45`, aksen lime `#B8E04A`, teks `#14231B`; status sehat hijau, terdeteksi merah-koral, keyakinan rendah amber.
- **Splash:** latar hijau hutan gelap; logo daun tumbuh (scale+rotate), garis pindai lime menyapu, "DaunSehat" muncul per huruf, tagline fade; logo mengecil & overlay memudar menampilkan Beranda. Reduce Motion → fade sederhana. Splash native: warna & logo sama.
- **Beranda:** sapaan sesuai waktu, kartu hero "Scan Daun" gelap dengan ilustrasi daun (tanpa foto internet) + tombol kamera & galeri, ringkasan statistik (total/sehat/terdeteksi), riwayat terbaru dengan animasi masuk berurutan.
- **Memindai:** layar penuh gelap, foto daun dalam bingkai, garis pindai beranimasi, langkah analisis tercentang berurutan.
- **Hasil:** foto hero besar, status jelas, cincin keyakinan, bagian detail yang bisa dibuka-tutup.
- **Penyakit / Histori / Pengaturan:** header konsisten, chip filter, kartu seragam.
- **Tab bar:** mengambang, indikator geser, tombol scan menonjol di tengah.

## Diserahkan ke builder
Detail tata letak, ukuran, kurva animasi, dan pembuatan aset logo (PNG untuk splash native & ikon).
