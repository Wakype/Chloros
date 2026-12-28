"""Jalankan dari folder kg_service: python -m unittest discover -s tests"""
import glob
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "src"))

from Helper.GraphHelper import ALLOWED_RELATIONS, GraphHelper  # noqa: E402
from Services.Neo4jLoader import REL_MAP  # noqa: E402

FINAL = os.path.join(ROOT, "JsonOutput", "KnowledgeGraphFinal.json")
JOURNALS = os.path.join(ROOT, "JsonOutput", "journals", "*.json")


class NormalizeNameTest(unittest.TestCase):
    def test_sinonim_menjadi_satu_kunci(self):
        for alias, baku in [
            ("Karat", "Karat Daun"),
            ("A. brassicola", "Alternaria brassicicola"),
            ("Alternaria brassicola", "Alternaria brassicicola"),
            ("Myscosphaerella brassicicola", "Mycosphaerella brassicicola"),
            ("P. infestans", "Phytophthora infestans"),
        ]:
            with self.subTest(alias=alias):
                self.assertEqual(GraphHelper.normalizeName(alias), GraphHelper.normalizeName(baku))

    def test_nama_tampil_memakai_bentuk_baku(self):
        graph = {
            "entities": [
                {"id": "1", "type": "Penyakit", "name": "Karat"},
                {"id": "2", "type": "Penyebab", "name": "P. infestans"},
            ],
            "relations": [{"subject": "1", "predicate": "Disebabkan oleh", "object": "2"}],
        }
        names = {e["name"] for e in GraphHelper.mergeGraphs([graph], source="x")["entities"]}
        self.assertEqual(names, {"Karat Daun", "Phytophthora infestans"})


class FinalGraphTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = GraphHelper.loadGraphFile(FINAL)
        cls.byId = {e["id"]: e for e in cls.graph["entities"]}

    def objek(self, penyakit, predikat):
        return {
            self.byId[r["object"]]["name"]
            for r in self.graph["relations"]
            if r["predicate"] == predikat and self.byId[r["subject"]]["key"] == penyakit
        }

    def test_sama_dengan_hasil_merge_checkpoint(self):
        graphs = [GraphHelper.loadGraphFile(p) for p in sorted(glob.glob(JOURNALS))]
        self.assertEqual(self.graph, GraphHelper.mergeGraphs(graphs))

    def test_tiap_penyakit_punya_penyebab_dan_penanganan(self):
        for penyakit in ("bercak daun", "hawar daun", "karat daun"):
            with self.subTest(penyakit=penyakit):
                self.assertTrue(self.objek(penyakit, "Disebabkan oleh"))
                self.assertTrue(self.objek(penyakit, "Ditangani dengan"))

    def test_sehat_hanya_punya_pencegahan(self):
        self.assertEqual(
            self.objek("sehat", "Dicegah dengan"),
            {"Rotasi Tanaman", "Sanitasi Lahan", "Varietas Tahan"},
        )
        self.assertFalse(self.objek("sehat", "Ditangani dengan"))
        self.assertFalse(self.objek("sehat", "Disebabkan oleh"))

    def test_tiap_predikat_dikenal_validator_dan_loader(self):
        predikat = {r["predicate"] for r in self.graph["relations"]}
        self.assertLessEqual(predikat, set(ALLOWED_RELATIONS))
        self.assertEqual(set(ALLOWED_RELATIONS), set(REL_MAP))

    def test_bahan_penanganan_dan_patogen_tidak_salah_tipe(self):
        nama = {t: {e["key"] for e in self.graph["entities"] if e["type"] == t}
                for t in ("Penyakit", "Penyebab", "Penanganan")}
        self.assertFalse(nama["Penyebab"] & nama["Penanganan"])
        self.assertFalse(nama["Penyebab"] & nama["Penyakit"])

    def test_isi_jurnal_hawar_masuk_ke_hawar_daun(self):
        for r in self.graph["relations"]:
            if any("Phytophthora infestans" in s for s in r["sources"]):
                self.assertEqual(self.byId[r["subject"]]["key"], "hawar daun")
        self.assertIn("Phytophthora infestans", self.objek("hawar daun", "Disebabkan oleh"))

    def test_fungisida_yang_kurang_mempan_tidak_disarankan(self):
        # Widiantini dkk. (2022): sensitivitas P. infestans terhadap oxathiapiprolin menurun
        self.assertNotIn("Oxathiapiprolin", self.objek("hawar daun", "Ditangani dengan"))

    def test_tiap_relasi_kelas_cnn_punya_rujukan_literatur(self):
        for r in self.graph["relations"]:
            if self.byId[r["subject"]]["key"] in ("bercak daun", "hawar daun", "karat daun", "sehat"):
                rujukan = [s for s in r["sources"] if not s.startswith(("Rancangan", "Kurasi")) and not s.endswith(".pdf")]
                self.assertTrue(rujukan, r)


if __name__ == "__main__":
    unittest.main()
