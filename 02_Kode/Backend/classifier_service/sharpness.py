"""Ukuran ketajaman foto, dipakai untuk menolak foto buram sebelum hasilnya dipercaya."""
import numpy as np
from PIL import Image

# Semua foto dikecilkan ke lebar yang sama supaya nilainya sebanding antar-resolusi.
# Sengaja kecil: derau kamera ikut hilang, sedangkan pada lebar 512 foto buram yang
# berderau terbaca sebagai foto tajam.
MEASURE_WIDTH = 128

# Kalibrasi awal (Des 2026) pada 15 foto daun: foto asli >= 78, versi buramnya
# (radius 2-5% lebar foto, dengan dan tanpa derau) <= 7,7.
# Buramnya buatan, jadi cek lagi dengan foto HP asli. Atur lewat env SHARPNESS_THRESHOLD.
DEFAULT_SHARPNESS_THRESHOLD = 15.0


def measure_sharpness(image: Image.Image) -> float:
    """Varians Laplacian pada citra abu-abu. Makin kecil nilainya, makin buram fotonya."""
    gray = image.convert("L")
    if gray.width > MEASURE_WIDTH:
        height = max(3, round(gray.height * MEASURE_WIDTH / gray.width))
        gray = gray.resize((MEASURE_WIDTH, height), Image.Resampling.BILINEAR)
    if gray.width < 3 or gray.height < 3:
        return 0.0

    a = np.asarray(gray, dtype=np.float32)
    laplacian = (
        a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:] - 4 * a[1:-1, 1:-1]
    )
    return float(laplacian.var())
