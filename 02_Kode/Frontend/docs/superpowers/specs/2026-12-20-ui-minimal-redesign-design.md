# DaunSehat — Redesign UI v2 "Modern Minimalis"

Tanggal: 2026-12-20 · Status: disetujui ("lanjut saja") · Menggantikan: 2026-12-20-ui-redesign-design.md

## Intent
Redesign v1 terasa berantakan dan tidak konsisten di HP: pola header berbeda per tab, kartu bergaris+bayangan, kotak ikon berwarna-warni, status dengan 3 gaya, judul extrabold. Tujuan v2: bersih, minimalis, dan satu bahasa visual di semua layar.

Referensi: leafscan.app, Dribbble "Racemo – Leaf Disease Scanner", "LeafSnap", "AI Powered Agriculture App", "Leaf Scanner App Concept".

## Goals
- Satu set token + komponen bersama; semua layar hanya memakai komponen itu.
- Satu pola header (judul besar 2 baris: hitam + abu) di semua tab dan Pengaturan.
- Status selalu "titik berwarna + teks".
- Tab bar: satu pil, ikon saja, tombol scan lime di tengah, Pengaturan jadi ikon ke-4.
- Splash, ikon app ikut palet baru.

## Non-goals
Tidak mengubah logika data/API/navigasi rute (Pengaturan tetap rute stack; ikon tab bar hanya `router.push('/settings')`).

## Anti-goals
Kartu bergaris+bayangan, kotak ikon warna-warni, lebih dari satu kartu gelap per layar, teks extrabold, warna hijau hutan berat.

## Approaches
1. **Minimal ala Racemo (dipilih):** abu hangat + kartu putih tanpa garis, aksen lime, tombol hitam.
2. Tetap v1 lalu dirapikan: tidak menyelesaikan masalah "berat".
3. Full putih ala LeafSnap: kurang kontras antar kartu.

## Sistem desain
- Warna: bg `#F3F4EF`, surface `#FFFFFF`, surfaceMuted `#ECEDE7`, ink `#121512`, inkSoft `#4A4F49`, muted `#8A8F88`, line `#E4E5DF`, lime `#D4F36B`, limeSoft `#F1F9D2`; healthy `#2E8B57`, danger `#D64F45`, warning `#D18B1F` (+ soft).
- Tipografi Plus Jakarta Sans, bobot maks semibold untuk teks; display 32 medium, angka besar medium.
- Radius 12/18/24/32; tanpa border; bayangan hanya tab bar & tombol mengambang.

## Layar
Beranda (header sapaan, kartu scan lime, statistik 3 kolom, riwayat terbaru), Penyakit (cari, chip, daftar artikel, detail), Histori (chip filter, grup per hari, baris riwayat bersama + hapus), Memindai (foto penuh + lembar putih langkah), Hasil (foto + lembar: "Kemungkinan", nama, angka % besar, status, akordeon, probabilitas), Pengaturan (grup list), Splash (latar ink, daun lime).
