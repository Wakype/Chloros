# Backend

Layanan API Chloros. Terdiri atas tiga layanan yang berjalan terpisah:

| Folder | Layanan | Teknologi | Port contoh |
| --- | --- | --- | --- |
| [`orchestrator_service/`](orchestrator_service/) | Satu-satunya pintu masuk untuk aplikasi. Meneruskan foto ke layanan klasifikasi, lalu mengambil informasi dari Knowledge Graph. | Node.js, Express 5 | 3000 |
| [`classifier_service/`](classifier_service/) | Klasifikasi foto daun dengan MobileNetV3-Large (4 kelas) dan pengecekan foto buram. | Python, FastAPI, TensorFlow/Keras | 8084 |
| [`kg_service/`](kg_service/) | API Knowledge Graph (`API/`) dan skrip ekstraksi jurnal dengan LLM (`src/`). | Python, FastAPI, Neo4j | 8085 |

```text
Aplikasi → orchestrator → classifier
                        → kg_service → Neo4j
```

Jika hasil klasifikasi berstatus `low_confidence` (skor di bawah 0,6 atau foto buram), Knowledge Graph tidak dipanggil.

## Endpoint untuk aplikasi

- `POST /api/predict`: klasifikasi foto daun. Kirim sebagai `multipart/form-data` dengan field `leaf_img` (JPEG/PNG, maksimal 10 MB). Dibatasi 20 permintaan per menit untuk tiap IP.
- `GET /api/health`: status layanan orchestrator.
- `GET /docs`: dokumentasi Swagger. Spesifikasinya ada di `/openapi.json`.

Contoh hasil yang berhasil (dipersingkat):

```json
{
  "status": 200,
  "data": {
    "status": "success",
    "predicted_label": "karat_daun",
    "confidence": 0.99,
    "probabilities": { "karat_daun": 0.99 },
    "knowledge_graph": {
      "penyakit": "Karat Daun",
      "penyebab": [{ "name": "Puccinia", "sumber": ["..."] }],
      "penanganan": [{ "name": "Fungisida Tembaga", "sumber": ["..."] }],
      "pencegahan": []
    }
  }
}
```

Respons `low_confidence` dikirim langsung tanpa pembungkus `data`, dengan `knowledge_graph: null`. Jika foto buram, respons juga memuat `"reason": "blurry"`.

## Menjalankan secara lokal

Yang dibutuhkan: Python 3.12, Node.js, dan Neo4j 5 yang sudah berjalan. Setiap layanan dijalankan di terminal sendiri, mulai dari folder `02_Kode/Backend`. Sebaiknya pakai virtual environment terpisah untuk `classifier_service` dan `kg_service`.

### 1. Layanan klasifikasi

Unduh model `.keras` ke `classifier_service/model/` dengan mengikuti [`Instalation-Model.md`](classifier_service/Instalation-Model.md). Lalu salin `env.example` menjadi `.env` dan isi:

```ini
MODEL_PATH=model/chloros_mobilenetv3large_final.keras
CLASS_PATH=model/labels.json
API_PORT=8084
SHARPNESS_THRESHOLD=15
```

```bash
cd classifier_service
pip install -r requirements.txt
python main.py
```

`RESCALE_MODE`, `CONFIDENCE_THRESHOLD`, dan `MAX_FILE_SIZE_MB` di `env.example` belum dibaca oleh kode. Nilainya masih ditulis langsung di `main.py`.

### 2. Knowledge Graph

Buat `kg_service/src/.env`:

```ini
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=isi_password_neo4j
```

Pasang paketnya, muat isi graf ke Neo4j (cukup sekali), lalu jalankan API:

```bash
cd kg_service/src
pip install fastapi uvicorn neo4j python-dotenv
python -c "import json; from dotenv import load_dotenv; load_dotenv('.env'); from Services.Neo4jLoader import Neo4jLoader; print(Neo4jLoader().load(json.load(open('../JsonOutput/KnowledgeGraphFinal.json', encoding='utf-8'))))"
cd ../API
python -m uvicorn app:app --port 8085
```

Graf yang termuat berisi 27 simpul dan 27 relasi. Jika database masih berisi graf versi lama, ganti `encoding='utf-8')))` di akhir perintah menjadi `encoding='utf-8')), clearFirst=True)`. **Pilihan ini menghapus seluruh isi database Neo4j tersebut.**

`requirements.txt` di folder ini hanya untuk skrip ekstraksi jurnal dengan LLM, yang memerlukan GPU NVIDIA. API tidak membutuhkannya.

### 3. Orchestrator

Buat `orchestrator_service/.env`:

```ini
PORT=3000
CLASIFIER_URI=http://127.0.0.1:8084
KG_URI=http://127.0.0.1:8085
```

```bash
cd orchestrator_service
npm install
node app.js
```

### 4. Coba kirim foto

```bash
curl -F "leaf_img=@daun.jpg;type=image/jpeg" http://127.0.0.1:3000/api/predict
```

Agar aplikasi memakai backend ini, atur `EXPO_PUBLIC_API_URL`. Caranya ada di [`Frontend/README.md`](../Frontend/README.md#konfigurasi-api).

## Pengujian

Jalankan dari folder layanan masing-masing (`classifier_service` atau `kg_service`):

```bash
python -m unittest discover -s tests
```

## Yang belum tersedia

- Berkas Docker Compose untuk menjalankan semua layanan sekaligus.
- Pengujian otomatis untuk orchestrator.
- `kg_service/src/main.py` dan `build_kg.py` masih memakai folder keluaran yang ditulis langsung di kode (`D:/Kuliah/...`). Sesuaikan sebelum menjalankannya di komputer lain.
