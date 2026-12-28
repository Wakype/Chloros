import io
from typing import Dict, List, Tuple

import numpy as np
import tensorflow as tf
from PIL import Image, ImageOps, UnidentifiedImageError
from tensorflow import keras

from sharpness import DEFAULT_SHARPNESS_THRESHOLD, measure_sharpness

ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG"}
VALID_RESCALE_MODES = {"none", "0_1", "neg1_1"}
MAX_IMAGE_WIDTH = 6000
MAX_IMAGE_HEIGHT = 6000
MAX_IMAGE_PIXELS = 25_000_000  # ~25 MP

# Tolak file decompression bomb sejak pembacaan header oleh Pillow
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS


class LeafClassifierService:
    def __init__(
        self,
        model_path: str,
        class_names: List[str],
        confidence_threshold: float = 0.6,
        rescale_mode: str = "none",  # Pilihan: "none" | "0_1" | "neg1_1"
        warm_up: bool = True,
        sharpness_threshold: float = DEFAULT_SHARPNESS_THRESHOLD,  # 0 = cek buram dimatikan
    ) -> None:
        if not isinstance(class_names, (list, tuple)) or not class_names:
            raise ValueError("class_names harus berupa list atau tuple yang tidak kosong.")
        if not 0.0 <= confidence_threshold <= 1.0:
            raise ValueError("confidence_threshold harus berada di antara 0.0 dan 1.0.")
        if rescale_mode not in VALID_RESCALE_MODES:
            raise ValueError(
                f"rescale_mode '{rescale_mode}' tidak valid. "
                "Pilih: 'none', '0_1', atau 'neg1_1'."
            )

        self.class_names: List[str] = list(class_names)
        self.confidence_threshold: float = confidence_threshold
        self.rescale_mode: str = rescale_mode
        self.sharpness_threshold: float = sharpness_threshold

        # Aman di CPU-only (loop dilewati) maupun GPU passthrough (cegah alokasi VRAM penuh)
        try:
            for gpu in tf.config.list_physical_devices("GPU"):
                tf.config.experimental.set_memory_growth(gpu, True)
        except RuntimeError:
            pass

        # compile=False mempercepat loading & mencegah error custom loss/optimizer
        self.model = keras.models.load_model(model_path, compile=False)

        # Keras memakai (None, H, W, C), sedangkan PIL.resize memakai (W, H)
        input_shape = self.model.input_shape
        height, width, channels = (
            int(input_shape[1]),
            int(input_shape[2]),
            int(input_shape[3]),
        )
        if channels != 3:
            raise ValueError(
                f"Model mengharapkan {channels} kanal input, sedangkan preprocessing menghasilkan 3 kanal RGB."
            )
        self.input_size: Tuple[int, int] = (width, height)

        # Validasi kecocokan jumlah kelas (untuk model multi-class softmax)
        output_units = self.model.output_shape[-1]
        if output_units != len(self.class_names):
            raise ValueError(
                f"Jumlah output model ({output_units}) tidak cocok dengan "
                f"jumlah class_names ({len(self.class_names)})."
            )

        # Warm-up sekali saat startup agar request pertama tidak lambat
        if warm_up:
            dummy = np.zeros((1, height, width, channels), dtype=np.float32)
            _ = self.model(dummy, training=False)

    def preprocess(self, image_bytes: bytes) -> Tuple[np.ndarray, float]:
        """Memvalidasi gambar mentah, lalu mengembalikan batch tensor siap inferensi dan ketajamannya."""
        try:
            with io.BytesIO(image_bytes) as bio, Image.open(bio) as image:
                # Cek format asli dari isi file (bukan hanya header Content-Type)
                # Wajib dilakukan sebelum exif_transpose/convert yang mereset image.format ke None
                if image.format not in ALLOWED_IMAGE_FORMATS:
                    raise ValueError(
                        "Format gambar tidak didukung. Gunakan JPEG, JPG, atau PNG."
                    )

                # Cegah lonjakan RAM akibat gambar beresolusi terlalu besar
                if (
                    image.width > MAX_IMAGE_WIDTH
                    or image.height > MAX_IMAGE_HEIGHT
                    or (image.width * image.height) > MAX_IMAGE_PIXELS
                ):
                    raise ValueError("Resolusi gambar terlalu besar untuk diproses.")

                # Koreksi rotasi otomatis dari metadata EXIF kamera HP
                transposed = ImageOps.exif_transpose(image)
                # Paksa 3 kanal RGB (atasi PNG RGBA / grayscale & sekaligus lepas metadata EXIF)
                rgb_image = transposed.convert("RGB")
                # Ukur sebelum resize ke input model, karena resize menghilangkan perbedaannya
                sharpness = measure_sharpness(rgb_image)
                resized = rgb_image.resize(self.input_size, Image.Resampling.BILINEAR)
                img_array = np.asarray(resized, dtype=np.float32).copy()
        except Image.DecompressionBombError as exc:
            raise ValueError("Resolusi gambar tidak aman untuk diproses.") from exc
        except (UnidentifiedImageError, OSError) as exc:
            raise ValueError("File bukan gambar yang valid atau rusak.") from exc

        # Samakan PERSIS dengan metode normalisasi saat training
        if self.rescale_mode == "0_1":
            img_array = img_array / np.float32(255.0)
        elif self.rescale_mode == "neg1_1":
            img_array = (img_array / np.float32(127.5)) - np.float32(1.0)
        # Jika "none", biarkan [0, 255]

        # Tambah dimensi batch: (H, W, 3) -> (1, H, W, 3)
        return np.expand_dims(img_array, axis=0), sharpness

    def predict(self, image_bytes: bytes) -> Dict:
        """Menjalankan preprocessing lalu inferensi satu citra."""
        img_batch, sharpness = self.preprocess(image_bytes)

        # Panggilan langsung jauh lebih ringan dibanding model.predict() untuk batch size = 1
        preds = np.asarray(self.model(img_batch, training=False), dtype=np.float32)[0]

        # Jika aktivasi layer terakhir di hasil inspeksi adalah 'linear' (raw logits),
        # aktifkan 2 baris berikut:
        # exp_p = np.exp(preds - np.max(preds))
        # preds = exp_p / np.sum(exp_p)

        top_idx = int(np.argmax(preds))
        confidence = float(preds[top_idx])
        label = self.class_names[top_idx]

        all_probs = {
            name: round(float(prob), 4)
            for name, prob in zip(self.class_names, preds)
        }

        # Model bisa sangat yakin pada foto buram, jadi skornya tidak dipakai di sini
        if sharpness < self.sharpness_threshold:
            return {
                "status": "low_confidence",
                "reason": "blurry",
                "predicted_label": None,
                "candidate_label": label,
                "confidence": round(confidence, 4),
                "message": "Foto terlalu buram. Silakan foto ulang dengan kamera yang stabil dan fokus pada daun.",
                "probabilities": all_probs,
            }

        if confidence < self.confidence_threshold:
            return {
                "status": "low_confidence",
                "predicted_label": None,
                "candidate_label": label,
                "confidence": round(confidence, 4),
                "message": "Citra kurang jelas atau tidak dikenali. Silakan foto ulang.",
                "probabilities": all_probs,
            }

        return {
            "status": "success",
            "predicted_label": label,
            "confidence": round(confidence, 4),
            "probabilities": all_probs,
        }