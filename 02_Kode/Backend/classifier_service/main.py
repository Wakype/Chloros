import json
import os
import traceback
from contextlib import asynccontextmanager
from typing import Optional, Union

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from classifier_service import LeafClassifierService
from sharpness import DEFAULT_SHARPNESS_THRESHOLD
from schemas import (
    ErrorResponse,
    HealthResponse,
    PredictionLowConfidenceResponse,
    PredictionSuccessResponse,
)

load_dotenv()

MODEL_PATH = os.getenv("MODEL_PATH")
if not MODEL_PATH:
    raise ValueError("Variabel MODEL_PATH belum diatur di .env")

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def convert_class_name_to_list(raw_classes) -> list:
    if isinstance(raw_classes, dict):
        if all(str(k).isdigit() for k in raw_classes.keys()):
            # Kasus {"0": "Nama A", "1": "Nama B", ...}
            sorted_items = sorted(raw_classes.items(), key=lambda x: int(x[0]))
            class_names = [name for _, name in sorted_items]
        elif all(isinstance(v, int) for v in raw_classes.values()):
            # Kasus {"Nama A": 0, "Nama B": 1, ...}
            sorted_items = sorted(raw_classes.items(), key=lambda x: x[1])
            class_names = [name for name, _ in sorted_items]
        else:
            raise ValueError(f"Format dict CLASS_PATH tidak valid: {raw_classes}")
    elif isinstance(raw_classes, list):
        class_names = raw_classes
    else:
        raise ValueError(
            f"Tipe CLASS_PATH harus list atau dict, bukan {type(raw_classes).__name__}"
        )

    print("CLASS_NAMES siap dipakai:", class_names)
    return class_names


class_path = os.getenv("CLASS_PATH")
if not class_path:
    raise ValueError("Variabel CLASS_PATH belum diatur di .env")

with open(class_path, "r", encoding="utf-8") as f:
    CLASS_NAMES = convert_class_name_to_list(json.load(f))

classifier: Optional[LeafClassifierService] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global classifier
    classifier = LeafClassifierService(
        model_path=MODEL_PATH,
        class_names=CLASS_NAMES,
        confidence_threshold=0.6,
        rescale_mode="none",  # Ubah sesuai hasil inspect_model.py & kode training
        sharpness_threshold=float(
            os.getenv("SHARPNESS_THRESHOLD") or DEFAULT_SHARPNESS_THRESHOLD
        ),
    )
    yield
    classifier = None


OPENAPI_TAGS = [
    {
        "name": "Health",
        "description": "Pemeriksaan status server dan kesiapan model `.keras`.",
    },
    {
        "name": "Classification",
        "description": "Endpoint inferensi untuk klasifikasi citra penyakit daun (4 kelas).",
    },
]

app = FastAPI(
    title="Leaf Disease Classification API",
    description=(
        "Microservice klasifikasi citra penyakit daun berbasis **TensorFlow/Keras (`.keras`)**.\n\n"
        "Alur integrasi: `Aplikasi Mobile → Backend → Klasifikasi Service → Backend → Knowledge Graph`."
    ),
    version="1.0.0",
    openapi_tags=OPENAPI_TAGS,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)


@app.get(
    "/api/health",
    tags=["Health"],
    summary="Cek kesiapan server dan model",
    description="Digunakan oleh backend atau Docker healthcheck untuk memastikan model sudah dimuat di memori.",
    response_model=HealthResponse,
)
def health_check():
    return {"status": "ok", "model_loaded": classifier is not None}


@app.post(
    "/api/predict",
    tags=["Classification"],
    summary="Klasifikasi citra daun",
    description=(
        "Menerima satu file gambar daun (`JPEG`, `JPG`, atau `PNG`, maksimal `10 MB`), "
        "menjalankan preprocessing inferensi, lalu mengembalikan label prediksi beserta skor probabilitas.\n\n"
        '- Jika `status == "success"`: lanjutkan `predicted_label` sebagai parameter query ke **Knowledge Graph**.\n'
        '- Jika `status == "low_confidence"`: lewati query KG dan tampilkan `message` ke pengguna untuk foto ulang. '
        '`reason == "blurry"` berarti foto terlalu buram dan `confidence` tidak perlu ditampilkan.'
    ),
    response_model=Union[PredictionSuccessResponse, PredictionLowConfidenceResponse],
    responses={
        200: {
            "description": "Klasifikasi selesai. Periksa field `status` untuk membedakan hasil yakin atau tidak yakin.",
            "content": {
                "application/json": {
                    "examples": {
                        "success": {
                            "summary": "Prediksi yakin (>= threshold)",
                            "value": {
                                "status": "success",
                                "predicted_label": "Bercak Daun",
                                "confidence": 0.9412,
                                "probabilities": {
                                    "Bercak Daun": 0.9412,
                                    "Hawar Daun": 0.0315,
                                    "Karat Daun": 0.0201,
                                    "Sehat": 0.0072,
                                },
                            },
                        },
                        "low_confidence": {
                            "summary": "Keyakinan rendah (< threshold)",
                            "value": {
                                "status": "low_confidence",
                                "predicted_label": None,
                                "candidate_label": "Bercak Daun",
                                "confidence": 0.4218,
                                "message": "Citra kurang jelas atau tidak dikenali. Silakan foto ulang.",
                                "probabilities": {
                                    "Bercak Daun": 0.4218,
                                    "Hawar Daun": 0.3105,
                                    "Karat Daun": 0.1620,
                                    "Sehat": 0.1057,
                                },
                            },
                        },
                    }
                }
            },
        },
        400: {
            "model": ErrorResponse,
            "description": "Format file tidak didukung, file kosong, atau gambar rusak.",
        },
        413: {
            "model": ErrorResponse,
            "description": "Ukuran file melebihi batas 10 MB.",
        },
        500: {
            "model": ErrorResponse,
            "description": "Terjadi kesalahan internal saat proses inferensi.",
        },
        503: {
            "model": ErrorResponse,
            "description": "Model belum selesai dimuat / belum siap.",
        },
    },
)
def predict_leaf(
    file: UploadFile = File(
        ...,
        description="File gambar daun berformat JPEG, JPG, atau PNG (maks. 10 MB).",
    ),
):
    if classifier is None:
        raise HTTPException(status_code=503, detail="Model belum siap.")

    content_type = (file.content_type or "").split(";")[0].strip().lower()
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Format file tidak didukung. Kirim file gambar (JPEG, JPG, atau PNG).",
        )

    image_bytes = file.file.read(MAX_FILE_SIZE + 1)
    if not image_bytes:
        raise HTTPException(status_code=400, detail="File gambar kosong.")
    if len(image_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="Ukuran file melebihi batas 10 MB.")

    try:
        result = classifier.predict(image_bytes)
        return JSONResponse(status_code=200, content=result)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception:
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat inferensi.",
        )


if __name__ == "__main__":
    import uvicorn

    settings = {
        "host": os.getenv("API_HOST", "127.0.0.1"),
        "port": int(os.getenv("API_PORT", "8084")),
    }

    uvicorn.run("main:app", host=settings["host"], port=settings["port"])