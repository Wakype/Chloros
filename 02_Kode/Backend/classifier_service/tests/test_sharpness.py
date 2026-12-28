"""Jalankan dari folder classifier_service: python -m unittest discover -s tests"""
import os
import sys
import unittest

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sharpness import DEFAULT_SHARPNESS_THRESHOLD, measure_sharpness  # noqa: E402


def foto_bertekstur(width=1024, height=768):
    """Pola kotak acak dengan tepi tegas, pengganti foto daun yang fokus."""
    kecil = np.random.default_rng(0).integers(60, 200, (height // 16, width // 16, 3), dtype=np.uint8)
    return Image.fromarray(kecil).resize((width, height), Image.Resampling.NEAREST)


class SharpnessTest(unittest.TestCase):
    def test_foto_tajam_lolos_dan_foto_buram_ditolak(self):
        foto = foto_bertekstur()
        self.assertGreater(measure_sharpness(foto), DEFAULT_SHARPNESS_THRESHOLD)
        buram = foto.filter(ImageFilter.GaussianBlur(0.05 * foto.width))
        self.assertLess(measure_sharpness(buram), DEFAULT_SHARPNESS_THRESHOLD)

    def test_foto_buram_yang_berderau_tetap_ditolak(self):
        foto = foto_bertekstur()
        buram = np.asarray(foto.filter(ImageFilter.GaussianBlur(0.05 * foto.width)), dtype=np.float32)
        derau = np.random.default_rng(1).normal(0, 6, buram.shape)
        berderau = Image.fromarray(np.clip(buram + derau, 0, 255).astype(np.uint8))
        self.assertLess(measure_sharpness(berderau), DEFAULT_SHARPNESS_THRESHOLD)

    def test_makin_buram_makin_kecil(self):
        foto = foto_bertekstur()
        nilai = [measure_sharpness(foto.filter(ImageFilter.GaussianBlur(r))) for r in (0, 4, 12, 40)]
        self.assertEqual(nilai, sorted(nilai, reverse=True))

    def test_foto_polos_dan_foto_sangat_kecil_tidak_error(self):
        self.assertEqual(measure_sharpness(Image.new("RGB", (800, 600), "green")), 0.0)
        self.assertEqual(measure_sharpness(Image.new("RGB", (2, 2), "green")), 0.0)


if __name__ == "__main__":
    unittest.main()
