<p align="center">
  <img src="02_Kode/Frontend/assets/images/icon.png" width="88" alt="Logo Chloros" />
</p>

<h1 align="center">Chloros</h1>

<p align="center">
  Deteksi penyakit daun tanaman dari foto, dilengkapi penjelasan gejala, penyebab,<br/>
  dan penanganan dari <i>Knowledge Graph</i>.
</p>

---

## Struktur Repositori

```text
.
├── 01_Artikel/              # laporan (.docx dan .pdf)
├── 02_Kode/                 # kode sumber, README, daftar dependensi
│   ├── Frontend/            # aplikasi mobile (Expo / React Native)
│   ├── Backend/             # layanan API Chloros
│   └── LLM/                 # komponen model bahasa
├── 03_Pengetahuan-Data/     # basis aturan, dataset, atau tautan sumber
├── 04_Presentasi/           # salindia dan formulir kontribusi
└── LICENSE
```

| Folder | Isi |
| --- | --- |
| [`01_Artikel`](01_Artikel/) | Laporan akhir dalam format `.docx` dan `.pdf`. |
| [`02_Kode`](02_Kode/) | Seluruh kode sumber beserta README dan daftar dependensinya. |
| [`02_Kode/Frontend`](02_Kode/Frontend/) | Aplikasi mobile Chloros: kamera, analisis daun, hasil, histori, dan katalog penyakit. |
| [`02_Kode/Backend`](02_Kode/Backend/) | API klasifikasi (`/api/predict`, `/api/health`) dan Knowledge Graph. |
| [`02_Kode/LLM`](02_Kode/LLM/) | Komponen model bahasa. |
| [`03_Pengetahuan-Data`](03_Pengetahuan-Data/) | Basis aturan, dataset, atau tautan sumber data. |
| [`04_Presentasi`](04_Presentasi/) | Salindia presentasi dan formulir kontribusi anggota. |

## Menjalankan Aplikasi Mobile

```bash
cd 02_Kode/Frontend
pnpm install
pnpm start        # scan QR code dengan Expo Go
```

Panduan lengkap (konfigurasi API, build APK, struktur kode, desain) ada di [`02_Kode/Frontend/README.md`](02_Kode/Frontend/README.md).

## Lisensi

Dirilis di bawah [Lisensi MIT](LICENSE).
