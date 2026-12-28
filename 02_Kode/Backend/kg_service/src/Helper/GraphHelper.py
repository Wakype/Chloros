import json
import os
import re

ALLOWED_TYPES = {"Penyakit", "Penyebab", "Penanganan"}

# predikat -> (tipe subject, tipe object)
ALLOWED_RELATIONS = {
    "Disebabkan oleh": ("Penyakit", "Penyebab"),
    "Ditangani dengan": ("Penyakit", "Penanganan"),
    "Dicegah dengan": ("Penyakit", "Penanganan"),
}

# Daftar sinonim manual (kunci: nama ternormalisasi -> bentuk baku).
SYNONYMS: dict[str, str] = {
    "bercak": "bercak daun",
    "karat": "karat daun",
    "a. brassicola": "alternaria brassicicola",
    "alternaria brassicola": "alternaria brassicicola",
    "myscosphaerella brassicicola": "mycosphaerella brassicicola",
    "p. infestans": "phytophthora infestans",
}

# Nama tampil untuk bentuk baku di atas, supaya singkatan/salah ketik tidak ikut tampil.
CANONICAL_NAMES: dict[str, str] = {
    "bercak daun": "Bercak Daun",
    "karat daun": "Karat Daun",
    "alternaria brassicicola": "Alternaria brassicicola",
    "mycosphaerella brassicicola": "Mycosphaerella brassicicola",
    "phytophthora infestans": "Phytophthora infestans",
}

MAX_NAME_LEN = 80

_ENTITIES_START_RE = re.compile(r'\{\s*"entities"')


class GraphHelper:

    # ------------------------------------------------------------------ nama
    @staticmethod
    def normalizeName(name: str) -> str:
        """Kunci dedup: lowercase, spasi dirapikan, tanda baca ujung dan 'sp.' dibuang."""
        n = re.sub(r"\s+", " ", str(name)).strip().lower()
        n = n.strip(".,;:()[]\"' ")
        n = re.sub(r"\s+(sp|spp)\.?$", "", n)          # "curvularia sp." -> "curvularia"
        return SYNONYMS.get(n, n)

    # ----------------------------------------------------------------- parse
    @staticmethod
    def parseJsonSafe(raw: str):
        """Kembalikan dict atau None. Mengambil objek JSON TERAKHIR yang diawali {"entities"."""
        if not raw:
            return None

        # Jika hasil decode ikut memuat prompt (few-shot), jawaban model adalah yang terakhir.
        starts = [m.start() for m in _ENTITIES_START_RE.finditer(raw)]
        candidates = []
        if starts:
            candidates.append(raw[starts[-1]:])
        candidates.append(raw)

        for text in candidates:
            try:
                return json.loads(text)
            except json.JSONDecodeError:
                pass
            start, end = text.find("{"), text.rfind("}")
            if start != -1 and end > start:
                try:
                    return json.loads(text[start:end + 1])
                except json.JSONDecodeError:
                    pass
        return None

    # -------------------------------------------------------------- validasi
    @staticmethod
    def validateGraph(data):
        """Bersihkan output 1 chunk. Kembalikan {entities, relations} atau None."""
        if not isinstance(data, dict):
            return None

        entities, byId = [], {}
        for e in data.get("entities", []) or []:
            if not isinstance(e, dict):
                continue
            eid = str(e.get("id", "")).strip()
            etype = e.get("type")
            name = str(e.get("name", "")).strip()
            if not eid or eid in byId:
                continue
            if etype not in ALLOWED_TYPES:
                continue
            if not name or len(name) > MAX_NAME_LEN:       # kosong / bukan nama (kalimat)
                continue
            ent = {"id": eid, "type": etype, "name": name}
            byId[eid] = ent
            entities.append(ent)

        relations = []
        for r in data.get("relations", []) or []:
            if not isinstance(r, dict):
                continue
            pred = r.get("predicate")
            s = byId.get(str(r.get("subject", "")).strip())
            o = byId.get(str(r.get("object", "")).strip())
            if pred not in ALLOWED_RELATIONS or not s or not o:
                continue
            subjType, objType = ALLOWED_RELATIONS[pred]
            if s["type"] != subjType or o["type"] != objType:   # arah/tipe salah
                continue
            rel = {"subject": s["id"], "predicate": pred, "object": o["id"]}
            if r.get("sources"):
                rel["sources"] = list(r["sources"])
            relations.append(rel)

        return {"entities": entities, "relations": relations}

    # ----------------------------------------------------------------- merge
    @staticmethod
    def mergeGraphs(graphs: list, source: str = None) -> dict:
        entityIds = {}          # (type, key) -> id global
        entities = []
        relMap = {}             # (subj, pred, obj) -> set sumber

        for g in graphs:
            localToGlobal = {}
            for e in g.get("entities", []):
                key = (e["type"], GraphHelper.normalizeName(e["name"]))
                if key not in entityIds:
                    gid = str(len(entityIds) + 1)
                    entityIds[key] = gid
                    entities.append({
                        "id": gid,
                        "type": e["type"],
                        "name": CANONICAL_NAMES.get(key[1], e["name"].strip()),
                        "key": key[1],
                    })
                localToGlobal[e["id"]] = entityIds[key]

            for r in g.get("relations", []):
                s = localToGlobal.get(r["subject"])
                o = localToGlobal.get(r["object"])
                if not s or not o:
                    continue
                srcs = r.get("sources") or ([source] if source else [])
                relMap.setdefault((s, r["predicate"], o), set()).update(srcs)

        relations = [
            {"id": f"r{i}", "subject": s, "predicate": p, "object": o, "sources": sorted(srcs)}
            for i, ((s, p, o), srcs) in enumerate(relMap.items(), start=1)
        ]
        used = {r["subject"] for r in relations} | {r["object"] for r in relations}
        entities = [e for e in entities if e["id"] in used]

        return {"entities": entities, "relations": relations}

    # ------------------------------------------------------------------ file
    @staticmethod
    def saveGraphFile(path: str, graph: dict) -> None:
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(graph, f, ensure_ascii=False, indent=2)

    @staticmethod
    def loadGraphFile(path: str) -> dict:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)

    @staticmethod
    def summary(graph: dict) -> str:
        counts = {}
        for e in graph["entities"]:
            counts[e["type"]] = counts.get(e["type"], 0) + 1
        parts = ", ".join(f"{k}: {v}" for k, v in sorted(counts.items())) or "kosong"
        return f"{len(graph['entities'])} entitas ({parts}), {len(graph['relations'])} relasi"