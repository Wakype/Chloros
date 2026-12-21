## Pengunduhan Model Klasifikasi

File bobot model (`.keras`) tidak disimpan langsung di dalam repositori Git karena ukurannya yang besar. Sebelum menjalankan API klasifikasi (baik secara lokal maupun lewat Docker), unduh file model secara terpisah lalu letakkan di folder `model/`.

### Informasi Model

| Atribut                   | Detail                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------------- |
| **Arsitektur**            | MobileNetV3-Large (4 kelas)                                                                          |
| **Format file**           | TensorFlow / Keras (`.keras`)                                                                        |
| **Nama file**             | `chloros_mobilenetv3large_final.keras`                                                                            |
| **Versi / Tanggal rilis** | `v1.0.0`                                                                                             |
| **Ukuran file**           | `<UKURAN_FILE_MB>`                                                                                   |
| **Tautan unduhan**        | `https://drive.usercontent.google.com/download?id=1IZt5ZMG237sqgWD9OE2a9f2D5MyqOcaT&export=download` |
---

### 1. Struktur Folder yang Diharapkan

Pastikan hasil unduhan diletakkan tepat di dalam direktori `model/` seperti berikut:

```text
Klasifikasi_Service/
├── model/
│   ├── model_daun.keras       # File model hasil unduhan (diabaikan oleh Git)
│   └── <FILE_LABEL>.json      # File daftar label kelas (jika digunakan)
├── .env                       # Salinan lokal dari env.example
├── classifier_service.py
├── env.example
├── inspect_model.py
├── main.py
├── requirements.txt
└── schemas.py
```

---

### 2. Unduh File Model

#### Opsi A — Unduh Manual (Browser)

1. Buka tautan `https://drive.usercontent.google.com/download?id=1IZt5ZMG237sqgWD9OE2a9f2D5MyqOcaT&export=download`.
2. Unduh file `chloros_mobilenetv3large_final.keras`.
3. Jika folder `model/` belum ada di proyek Anda, buat terlebih dahulu lalu pindahkan file tersebut ke dalamnya.
4. Pastikan tidak ada akhiran ganda (seperti `.keras.zip` atau `.keras (1)`) dan nama filenya cocok dengan nilai `MODEL_PATH` di `.env`.

#### Opsi B — Unduh via Terminal

Buat folder `model/` terlebih dahulu jika belum tersedia:

```powershell
# Windows PowerShell
New-Item -ItemType Directory -Force -Path model
```

```bash
# Linux / macOS / WSL / Git Bash
mkdir -p model
```

Pilih salah satu perintah sesuai tempat penyimpanan model:

- **Dari tautan unduhan langsung (mis. GitHub Releases):**

  ```bash
  # Linux / macOS / WSL / Git Bash
  curl -L "https://drive.usercontent.google.com/download?id=1IZt5ZMG237sqgWD9OE2a9f2D5MyqOcaT&export=download&confirm=t" -o model/model_daun.keras
  ```

  ```powershell
  # Windows PowerShell
  Invoke-WebRequest -Uri "https://drive.usercontent.google.com/download?id=1IZt5ZMG237sqgWD9OE2a9f2D5MyqOcaT&export=download&confirm=t" -OutFile "model\model_daun.keras"
  ```

- **Dari Google Drive (menggunakan `gdown`):**
  ```bash
  pip install gdown
  gdown "1IZt5ZMG237sqgWD9OE2a9f2D5MyqOcaT" -O model/model_daun.keras
  ```
  _(Pastikan akses berbagi file di Google Drive sudah diset ke **Anyone with the link — Viewer**.)_

---

### 3. Verifikasi Integritas File (Opsional)

Cocokkan hash SHA-256 file hasil unduhan dengan nilai pada tabel **Informasi Model** untuk memastikan file tidak rusak atau terpotong saat diunduh:

```powershell
# Windows PowerShell / CMD
certutil -hashfile model\model_daun.keras SHA256
```

```bash
# Linux / WSL
sha256sum model/model_daun.keras

# macOS
shasum -a 256 model/model_daun.keras
```

---

### 4. Konfigurasi `.env`

Salin file contoh konfigurasi menjadi `.env` (lewati jika `.env` sudah ada):

```powershell
# Windows PowerShell
Copy-Item env.example .env
```

```bash
# Linux / macOS / WSL / Git Bash
cp env.example .env
```

Pastikan path model di dalam `.env` sesuai dengan lokasi dan nama file yang baru diunduh:

```env
MODEL_PATH=model/model_daun.keras
# Sesuaikan juga CLASS_PATH jika daftar label dibaca dari file .json
# CLASS_PATH=model/<FILE_LABEL>.json
```

---

### 5. Verifikasi Model Bisa Dimuat

#### Cara 1 — Inspeksi Langsung lewat Python (Lokal)

Dengan _virtual environment_ `.venv` aktif dan dependensi `requirements.txt` sudah terpasang:

```powershell
# Windows
py inspect_model.py
```

```bash
# Linux / macOS / WSL
python3 inspect_model.py
```

Pastikan skrip menampilkan `Input shape`, `Output shape`, daftar layer awal, dan aktivasi layer terakhir tanpa error. _(Jika nama file model bukan `model_daun.keras`, sesuaikan path di dalam `inspect_model.py`.)_

#### Cara 2 — Cek lewat Endpoint Health API

Jalankan server lokal (atau build ulang Docker jika memakai container):

```bash
# Jika dijalankan di Docker (dari folder root proyek Chloros/)
docker compose up -d --build classifier
```

Lalu akses endpoint health check (sesuaikan port dengan konfigurasi `.env` / `docker-compose.yml`):

```bash
curl [http://127.0.0.1](http://127.0.0.1):<API_PORT>/api/health
```

Jika model berhasil dimuat, respons akan menampilkan:

```json
{
  "status": "ok",
  "model_loaded": true
}
```

---

### Troubleshooting

- **`FileNotFoundError` atau `"model_loaded": false`:** Periksa apakah file tersimpan langsung di `model/` (bukan di subfolder ganda seperti `model/model/`) dan ejaan nama filenya sama persis dengan `MODEL_PATH`. Pada mode Docker, pastikan folder `model/` **tidak** tercantum di dalam `.dockerignore`.
- **Error saat memuat file `.keras` yang diunduh lewat `curl`:** Tautan _share_ Google Drive biasa mengembalikan halaman HTML, bukan file biner. Unduh lewat browser atau gunakan `gdown`.
- **`ValueError: Jumlah output model (...) tidak cocok dengan jumlah class_names (...)`:** Pastikan file model yang diunduh berasal dari versi rilis yang sama dengan daftar label kelas (`CLASS_PATH` / `class_names`) pada repositori ini.
