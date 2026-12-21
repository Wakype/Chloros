import gc
import json
import os
import re
from textwrap import dedent

from dotenv import load_dotenv

from Helper.ChunkJournalHelper import ChunkJournalHelper
from Helper.GraphHelper import GraphHelper
from Lib.ModelConn import ModelConn
from Services.GoogleDriveService import GoogleDriveService
from Services.Neo4jLoader import Neo4jLoader
from utils.LoggerTrait import LoggerTrait

load_dotenv()


class KnowledgeGraphPipline(LoggerTrait):
    CONNECTION: ModelConn
    pathOutput: str
    fileOutput: str
    GDRIVEFOLDERID: str = os.getenv("GDRIVE_FOLDER_ID")

    FINAL_FILE = "KnowledgeGraphFinal.json"   # graph final (merge level 2)
    MAX_NEW_TOKENS = 1024                      # 512 berisiko memotong JSON chunk yang kaya entitas

    INSTRUKSI = dedent("""\
        Anda adalah AI spesialis ekstraksi Knowledge Graph pertanian.
        Ekstrak informasi dari teks jurnal menjadi JSON murni.

        ATURAN:
        1. Tipe entitas yang diizinkan hanya: "Penyakit", "Penyebab" (jamur/bakteri/virus/hama), "Penanganan" (fungisida, tindakan budidaya, dll).
        2. Predikat yang diizinkan hanya: "Disebabkan oleh" (Penyakit -> Penyebab) dan "Ditangani dengan" (Penyakit -> Penanganan).
        3. Output wajib punya array "entities" dan "relations".
        4. "subject" dan "object" pada relations HARUS berisi id entitas, BUKAN nama.
        5. Setiap entitas unik ditulis SEKALI. Jika entitas yang sama muncul lagi, gunakan id yang sama.
        6. Gunakan nama singkat dan baku (contoh: "Cercospora", "Fungisida"), tanpa kalimat deskriptif.
        7. Hanya ekstrak yang tertulis eksplisit di teks. Jangan menebak. Tidak semua penyakit punya Penyebab atau Penanganan, dan itu boleh.
        8. Abaikan prosedur laboratorium, bahan, alat, tabel, caption gambar, statistik, dan daftar pustaka.
        9. Jika tidak ada informasi relevan, kembalikan {"entities": [], "relations": []}.
        10. Keluarkan HANYA JSON, tanpa penjelasan atau markdown.
        11. "Penanganan" hanya tindakan atau bahan untuk MENGENDALIKAN penyakit (fungisida, sanitasi, pemangkasan, varietas tahan). Metode penelitian (isolasi, inokulasi), toksin, dan gejala BUKAN Penanganan.
        12. Jangan tulis entitas yang tidak punya relasi.
        13. Tulis nama ilmiah lengkap, bukan singkatan ("Alternaria brassicola", bukan "A. brassicola").
        14. Untuk penyakit bercak pada daun, selalu gunakan nama "Bercak Daun".""")

    CONTOH = [
        # 1. relasi sederhana
        (
            "Bercak daun pada singkong disebabkan oleh jamur Cercospora. "
            "Penyakit ini dapat dikendalikan dengan penyemprotan fungisida.",
            {
                "entities": [
                    {"id": "1", "type": "Penyakit", "name": "Bercak Daun"},
                    {"id": "2", "type": "Penyebab", "name": "Cercospora"},
                    {"id": "3", "type": "Penanganan", "name": "Fungisida"},
                ],
                "relations": [
                    {"id": "r1", "subject": "1", "predicate": "Disebabkan oleh", "object": "2"},
                    {"id": "r2", "subject": "1", "predicate": "Ditangani dengan", "object": "3"},
                ],
            },
        ),
        # 2. penanganan dipakai bersama + satu penyakit tanpa penanganan
        (
            "Hawar daun disebabkan oleh bakteri Xanthomonas dan ditangani dengan fungisida "
            "serta pemangkasan daun terinfeksi. Karat daun disebabkan oleh Puccinia dan "
            "juga ditangani dengan pemangkasan. Busuk akar disebabkan oleh Fusarium.",
            {
                "entities": [
                    {"id": "1", "type": "Penyakit", "name": "Hawar Daun"},
                    {"id": "2", "type": "Penyebab", "name": "Xanthomonas"},
                    {"id": "3", "type": "Penanganan", "name": "Fungisida"},
                    {"id": "4", "type": "Penanganan", "name": "Pemangkasan"},
                    {"id": "5", "type": "Penyakit", "name": "Karat Daun"},
                    {"id": "6", "type": "Penyebab", "name": "Puccinia"},
                    {"id": "7", "type": "Penyakit", "name": "Busuk Akar"},
                    {"id": "8", "type": "Penyebab", "name": "Fusarium"},
                ],
                "relations": [
                    {"id": "r1", "subject": "1", "predicate": "Disebabkan oleh", "object": "2"},
                    {"id": "r2", "subject": "1", "predicate": "Ditangani dengan", "object": "3"},
                    {"id": "r3", "subject": "1", "predicate": "Ditangani dengan", "object": "4"},
                    {"id": "r4", "subject": "5", "predicate": "Disebabkan oleh", "object": "6"},
                    {"id": "r5", "subject": "5", "predicate": "Ditangani dengan", "object": "4"},
                    {"id": "r6", "subject": "7", "predicate": "Disebabkan oleh", "object": "8"},
                ],
            },
        ),
        # 3. bagian metode -> kosong
        (
            "Sampel daun dicuci dengan akuades steril, dicelupkan ke alkohol 70%, lalu "
            "ditanam pada media Potato Dextrose Agar dan diinkubasi pada suhu kamar selama "
            "tujuh hari. Suspensi disemprotkan dengan tambahan 2 tetes Tween 80.",
            {"entities": [], "relations": []},
        ),
    ]

    def __init__(self, model: str, path: str, file: str):
        if model == "":
            self.logger.error("Model tidak boleh kosong!")
            raise Exception("Model tidak boleh kosong!")

        self.CONNECTION = ModelConn(model)
        self.pathOutput = path
        self.fileOutput = file

    # ------------------------------------------------------------------
    # Prompt few-shot
    # ------------------------------------------------------------------
    def generateBotInstruction(self, textJurnal: str):
        msgs = []
        for i, (teks, hasil) in enumerate(self.CONTOH):
            prefix = self.INSTRUKSI + "\n\nTEKS JURNAL:\n" if i == 0 else "TEKS JURNAL:\n"
            msgs.append({"role": "user", "content": prefix + teks})
            msgs.append({"role": "assistant", "content": json.dumps(hasil, ensure_ascii=False)})
        msgs.append({"role": "user", "content": "TEKS JURNAL:\n" + textJurnal})
        return msgs

    # ------------------------------------------------------------------
    # Generate dengan LLM (mengembalikan token jawaban saja, tanpa prompt)
    # ------------------------------------------------------------------
    def generateBotProccess(self, msgs: list):
        inpts = self.CONNECTION.tokenizer.apply_chat_template(
            msgs,
            add_generation_prompt=True,
            tokenize=True,
            return_dict=True,
            return_tensors="pt"
        ).to(self.CONNECTION.model.device)

        self.logger.info("Memulai proses extraksi dengan LLM...")
        outputs = self.CONNECTION.model.generate(
            **inpts,
            max_new_tokens=self.MAX_NEW_TOKENS,
            do_sample=False          # greedy; parameter temperature tidak diperlukan
        )

        inputLen = inpts["input_ids"].shape[-1]
        return outputs[0][inputLen:]

    # ------------------------------------------------------------------
    # Log output mentah (untuk debugging), ditambahkan ke file, tidak menimpa
    # ------------------------------------------------------------------
    def saveRawOutput(self, label: str, raw: str):
        os.makedirs(self.pathOutput, exist_ok=True)
        with open(os.path.join(self.pathOutput, self.fileOutput), "a", encoding="utf-8") as f:
            f.write(f"### {label}\n{raw}\n\n")

    # ------------------------------------------------------------------
    # Parse + validasi output 1 chunk (tidak menyimpan graph, hanya mengembalikan)
    # ------------------------------------------------------------------
    def parseChunkOutput(self, generateTokens, label: str):
        raw = self.CONNECTION.tokenizer.decode(generateTokens, skip_special_tokens=True)
        self.saveRawOutput(label, raw)

        data = GraphHelper.parseJsonSafe(raw)
        data = GraphHelper.validateGraph(data) if data else None

        if data is None:
            self.logger.warning(f"{label}: JSON gagal diparse/divalidasi")
        return data

    # ------------------------------------------------------------------
    # Proses 1 jurnal: chunk -> LLM -> merge level 1
    # Mengembalikan (graph jurnal, jumlah chunk gagal)
    # ------------------------------------------------------------------
    def processJournal(self, gDriveService, chunkHelper, file: dict):
        name = file.get("name", file["id"])
        paragraphs = gDriveService.extractTxtToRamDevice(file["id"])
        chunks = chunkHelper.chunkParagraphs(paragraphs)
        self.logger.info(f"{name}: {len(paragraphs)} paragraf, {len(chunks)} chunk")

        hasilChunks, failed = [], 0
        for i, chunk in enumerate(chunks):
            label = f"{name} | chunk {i + 1}/{len(chunks)}"
            try:
                msgs = self.generateBotInstruction(chunk)
                generateTokens = self.generateBotProccess(msgs)
                data = self.parseChunkOutput(generateTokens, label)
                if data is None:
                    failed += 1
                else:
                    self.logger.info(f"{label}: {GraphHelper.summary(data)}")
                    hasilChunks.append(data)
            except Exception as e:
                failed += 1
                self.logger.error(f"{label} gagal: {e}")

        graphJurnal = GraphHelper.mergeGraphs(hasilChunks, source=name)
        return graphJurnal, failed, len(chunks)

    # ------------------------------------------------------------------
    # Alur utama
    # ------------------------------------------------------------------
    def extractJournal(self, loadToNeo4j: bool = None):
        # default: muat ke Neo4j hanya jika NEO4J_PASSWORD sudah diisi di .env
        if loadToNeo4j is None:
            loadToNeo4j = bool(os.getenv("NEO4J_PASSWORD"))

        gDriveService = GoogleDriveService()
        chunkHelper = ChunkJournalHelper()                 # objek, bukan nama class
        listFiles = gDriveService.listFilesInFolder(self.GDRIVEFOLDERID)

        journalDir = os.path.join(self.pathOutput, "journals")
        hasilPerJurnal = []

        for file in listFiles:
            name = file.get("name", file["id"])
            stem = re.sub(r"[^\w\-]+", "_", os.path.splitext(name)[0])
            journalPath = os.path.join(journalDir, f"{stem}.json")

            try:
                if os.path.exists(journalPath):
                    # resume: checkpoint ada -> LLM tidak dijalankan ulang
                    self.logger.info(f"{name}: memakai checkpoint {journalPath}")
                    graphJurnal = GraphHelper.loadGraphFile(journalPath)
                else:
                    graphJurnal, failed, total = self.processJournal(gDriveService, chunkHelper, file)

                    if failed == 0:
                        GraphHelper.saveGraphFile(journalPath, graphJurnal)   # checkpoint
                    else:
                        # tidak disimpan agar dicoba lagi pada run berikutnya
                        self.logger.warning(
                            f"{name}: {failed}/{total} chunk gagal, checkpoint tidak disimpan")

                self.logger.info(f"{name}: {GraphHelper.summary(graphJurnal)}")
                hasilPerJurnal.append(graphJurnal)

            except Exception as e:
                self.logger.error(f"Jurnal {name} gagal: {e}")
            finally:
                gc.collect()

        if not hasilPerJurnal:
            self.logger.error("Tidak ada jurnal yang berhasil diproses.")
            return None

        # merge level 2: semua jurnal -> 1 graph final (Python saja, tanpa LLM)
        kgFinal = GraphHelper.mergeGraphs(hasilPerJurnal)
        GraphHelper.saveGraphFile(os.path.join(self.pathOutput, self.FINAL_FILE), kgFinal)
        self.logger.info(f"Graph final: {GraphHelper.summary(kgFinal)}")

        if loadToNeo4j:
            self.loadToNeo4j(kgFinal)
        else:
            self.logger.info("Injeksi Neo4j dilewati (NEO4J_PASSWORD belum diisi).")
        return kgFinal

    # ------------------------------------------------------------------
    # Injeksi ke Neo4j (kredensial dari .env)
    # ------------------------------------------------------------------
    def loadToNeo4j(self, kgFinal: dict, clearFirst: bool = False):
        try:
            with Neo4jLoader() as loader:
                stats = loader.load(kgFinal, clearFirst=clearFirst)
            self.logger.info(f"Neo4j terisi: {stats['nodes']} node, {stats['relationships']} relasi")
        except Exception as e:
            # graph final sudah tersimpan di file, jadi bisa dimuat ulang tanpa LLM
            self.logger.error(f"Injeksi Neo4j gagal: {e}")

    def run(self):
        self.extractJournal()