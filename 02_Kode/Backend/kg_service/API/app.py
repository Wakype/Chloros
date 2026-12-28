import os
import re
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional, Union

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Path as ApiPath, Query
from neo4j import GraphDatabase
from pydantic import BaseModel, ConfigDict, Field

ENV_PATH = Path(__file__).resolve().parent.parent / "src" / ".env"
print(ENV_PATH)
load_dotenv(dotenv_path=ENV_PATH)

driver = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global driver
    password = os.getenv("NEO4J_PASSWORD")
    if not password:
        raise RuntimeError("NEO4J_PASSWORD belum diisi di .env")
    driver = GraphDatabase.driver(
        os.getenv("NEO4J_URI", "bolt://localhost:7687"),
        auth=(os.getenv("NEO4J_USER", "neo4j"), password),
    )
    driver.verify_connectivity()
    yield
    driver.close()


# ---------------------------------------------------------------------------
# Metadata Swagger / OpenAPI
# ---------------------------------------------------------------------------
API_DESCRIPTION = """
API untuk mengakses **Knowledge Graph Penyakit Daun** berbasis Neo4j.

### Struktur Graph
* **Node labels:** `Penyakit`, `Penyebab`, `Penanganan`
* **Relasi:**
  * `(:Penyakit)-[:DISEBABKAN_OLEH {sources}]->(:Penyebab)`
  * `(:Penyakit)-[:DITANGANI_DENGAN {sources}]->(:Penanganan)`
  * `(:Penyakit)-[:DICEGAH_DENGAN {sources}]->(:Penanganan)`

### Normalisasi Input (`toKey`)
Semua parameter `{nama}` dan query `q` dinormalisasi sebelum dicocokkan ke properti `key` di Neo4j:
spasi, underscore (`_`), dan strip (`-`) diubah menjadi satu spasi, lalu di-*trim* dan diubah ke huruf kecil.
Contoh: `Bercak_Daun`, `bercak-daun`, dan ` Bercak  Daun ` → `bercak daun`.
"""

tags_metadata = [
    {
        "name": "Sistem",
        "description": "Pemeriksaan status API dan koneksi database Neo4j.",
    },
    {
        "name": "Penyakit",
        "description": "Daftar penyakit serta detail penyebab dan penanganannya (cocok dipanggil dari output klasifikasi gambar).",
    },
    {
        "name": "Penanganan",
        "description": "Pencarian kebalikan (*reverse lookup*) dari tindakan penanganan ke daftar penyakit.",
    },
    {
        "name": "Pencarian & Graph",
        "description": "Pencarian node lintas tipe dan ekspor seluruh graph untuk visualisasi frontend.",
    },
]

app = FastAPI(
    title="KG Penyakit Daun",
    version="1.0",
    summary="REST API Knowledge Graph penyakit daun berbasis Neo4j",
    description=API_DESCRIPTION,
    openapi_tags=tags_metadata,
    docs_url="/docs",       # Swagger UI
    redoc_url="/redoc",     # ReDoc (alternatif docs)
    openapi_url="/openapi.json",
    lifespan=lifespan,
)


# ---------------------------------------------------------------------------
# Pydantic Models (untuk schema & contoh di Swagger UI)
# ---------------------------------------------------------------------------
class HealthResponse(BaseModel):
    model_config = ConfigDict(json_schema_extra={"example": {"ok": 1}})

    ok: int = Field(..., description="Bernilai 1 jika koneksi Neo4j aktif.")


class ErrorResponse(BaseModel):
    detail: str = Field(..., description="Pesan error dari server.")


class RelasiItem(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {"name": "Jamur Cercospora", "sumber": ["Sumber A"]}
        }
    )

    name: str = Field(..., description="Nama node terkait.")
    sumber: Optional[Union[list[str], str]] = Field(
        default=None,
        description="Nilai properti `sources` pada relasi di Neo4j (bisa list, string, atau null).",
    )


class DetailPenyakitResponse(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "penyakit": "Bercak Daun",
                "penyebab": [{"name": "Jamur Cercospora", "sumber": ["Sumber A"]}],
                "penanganan": [{"name": "Fungisida", "sumber": ["Sumber B"]}],
                "pencegahan": [{"name": "Rotasi Tanaman", "sumber": ["Sumber C"]}],
            }
        }
    )

    penyakit: str = Field(..., description="Nama penyakit di graph.")
    penyebab: list[RelasiItem] = Field(default_factory=list, description="Daftar penyebab.")
    penanganan: list[RelasiItem] = Field(default_factory=list, description="Daftar penanganan.")
    pencegahan: list[RelasiItem] = Field(default_factory=list, description="Daftar tindakan pencegahan.")


class SearchItem(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={"example": {"tipe": "Penyakit", "name": "Bercak Daun"}}
    )

    tipe: str = Field(..., description="Label utama node di Neo4j (mis. Penyakit, Penyebab, Penanganan).")
    name: str = Field(..., description="Nama node.")


class GraphNode(BaseModel):
    id: str = Field(..., description="ID node (menggunakan nilai `name`).")
    tipe: str = Field(..., description="Label utama node di Neo4j.")


class GraphEdge(BaseModel):
    dari: str = Field(..., description="Nama node asal.")
    ke: str = Field(..., description="Nama node tujuan.")
    relasi: str = Field(..., description="Tipe relasi di Neo4j.")
    sumber: Optional[Union[list[str], str]] = Field(
        default=None,
        description="Nilai properti `sources` pada relasi.",
    )


class GraphResponse(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "nodes": [
                    {"id": "Bercak Daun", "tipe": "Penyakit"},
                    {"id": "Jamur Cercospora", "tipe": "Penyebab"},
                    {"id": "Fungisida", "tipe": "Penanganan"},
                ],
                "edges": [
                    {
                        "dari": "Bercak Daun",
                        "ke": "Jamur Cercospora",
                        "relasi": "DISEBABKAN_OLEH",
                        "sumber": ["Sumber A"],
                    },
                    {
                        "dari": "Bercak Daun",
                        "ke": "Fungisida",
                        "relasi": "DITANGANI_DENGAN",
                        "sumber": ["Sumber B"],
                    },
                ],
            }
        }
    )

    nodes: list[GraphNode]
    edges: list[GraphEdge]


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------
def toKey(name: str) -> str:
    """'Bercak_Daun', 'bercak-daun', ' Bercak  Daun ' -> 'bercak daun' (sama dengan key di Neo4j)."""
    return re.sub(r"[\s_\-]+", " ", name).strip().lower()


def runRead(cypher: str, **params) -> list[dict]:
    """Jalankan query dalam transaksi baca-saja, kembalikan list of dict."""
    with driver.session(database=os.getenv("NEO4J_DATABASE")) as session:
        return session.execute_read(lambda tx: tx.run(cypher, **params).data())


def cleanList(items: list[dict]) -> list[dict]:
    """Buang entri kosong akibat OPTIONAL MATCH tanpa hasil."""
    return [i for i in items if i.get("name")]


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------
@app.get(
    "/api/health",
    tags=["Sistem"],
    summary="Cek koneksi Neo4j",
    description="Menjalankan query baca-saja sederhana (`RETURN 1 AS ok`) untuk memastikan API dan database terhubung.",
    response_model=HealthResponse,
)
def health():
    return runRead("RETURN 1 AS ok")[0]


@app.get(
    "/api/penyakit",
    tags=["Penyakit"],
    summary="Daftar semua penyakit",
    description="Mengembalikan seluruh nama node berlabel `Penyakit`, diurutkan secara alfabetis (A–Z).",
    response_model=list[str],
    responses={
        200: {
            "content": {
                "application/json": {
                    "example": ["Bercak Daun", "Karat Daun", "Sehat"]
                }
            }
        }
    },
)
def listPenyakit():
    rows = runRead("MATCH (p:Penyakit) RETURN p.name AS name ORDER BY name")
    return [r["name"] for r in rows]


@app.get(
    "/api/penyakit/{nama}",
    tags=["Penyakit"],
    summary="Detail penyakit (penyebab, penanganan & pencegahan)",
    description=(
        "Mengambil penyebab, penanganan, dan pencegahan untuk satu penyakit. "
        "Cocok dipanggil langsung dari hasil klasifikasi gambar, misalnya "
        "`/penyakit/bercak_daun`, `/penyakit/karat-daun`, atau `/penyakit/sehat`."
    ),
    response_model=DetailPenyakitResponse,
    responses={
        404: {
            "model": ErrorResponse,
            "description": "Penyakit tidak ditemukan di graph.",
            "content": {
                "application/json": {
                    "example": {"detail": "Penyakit 'tidak_ada' tidak ditemukan"}
                }
            },
        }
    },
)
def detailPenyakit(
    nama: str = ApiPath(
        ...,
        description="Nama penyakit (dinormalisasi otomatis oleh `toKey`).",
        examples=["bercak_daun", "karat-daun", "sehat"],
    ),
):
    rows = runRead(
        """
        MATCH (p:Penyakit {key: $key})
        OPTIONAL MATCH (p)-[c:DISEBABKAN_OLEH]->(s:Penyebab)
        WITH p, collect(DISTINCT {name: s.name, sumber: c.sources}) AS penyebab
        OPTIONAL MATCH (p)-[t:DITANGANI_DENGAN]->(n:Penanganan)
        WITH p, penyebab, collect(DISTINCT {name: n.name, sumber: t.sources}) AS penanganan
        OPTIONAL MATCH (p)-[d:DICEGAH_DENGAN]->(m:Penanganan)
        RETURN p.name AS penyakit,
               penyebab,
               penanganan,
               collect(DISTINCT {name: m.name, sumber: d.sources}) AS pencegahan
        """,
        key=toKey(nama),
    )
    if not rows:
        raise HTTPException(404, f"Penyakit '{nama}' tidak ditemukan")
    r = rows[0]
    return {
        "penyakit": r["penyakit"],
        "penyebab": cleanList(r["penyebab"]),
        "penanganan": cleanList(r["penanganan"]),
        "pencegahan": cleanList(r["pencegahan"]),
    }


@app.get(
    "/api/penyakit/{nama}/penyebab",
    tags=["Penyakit"],
    summary="Daftar penyebab suatu penyakit",
    description="Mengembalikan hanya array `penyebab` dari penyakit yang dipilih. Mengembalikan `[]` jika belum memiliki relasi penyebab.",
    response_model=list[RelasiItem],
    responses={
        404: {
            "model": ErrorResponse,
            "description": "Penyakit tidak ditemukan di graph.",
        }
    },
)
def penyebabPenyakit(
    nama: str = ApiPath(
        ...,
        description="Nama penyakit (dinormalisasi otomatis oleh `toKey`).",
        examples=["bercak_daun"],
    ),
):
    return detailPenyakit(nama)["penyebab"]


@app.get(
    "/api/penyakit/{nama}/penanganan",
    tags=["Penyakit"],
    summary="Daftar penanganan suatu penyakit",
    description="Mengembalikan hanya array `penanganan` dari penyakit yang dipilih. Mengembalikan `[]` jika belum memiliki relasi penanganan.",
    response_model=list[RelasiItem],
    responses={
        404: {
            "model": ErrorResponse,
            "description": "Penyakit tidak ditemukan di graph.",
        }
    },
)
def penangananPenyakit(
    nama: str = ApiPath(
        ...,
        description="Nama penyakit (dinormalisasi otomatis oleh `toKey`).",
        examples=["bercak_daun"],
    ),
):
    return detailPenyakit(nama)["penanganan"]


@app.get(
    "/api/penanganan/{nama}/penyakit",
    tags=["Penanganan"],
    summary="Cari penyakit berdasarkan penanganan",
    description="Reverse lookup: menampilkan daftar penyakit yang memiliki relasi `DITANGANI_DENGAN` ke tindakan penanganan tersebut.",
    response_model=list[str],
    responses={
        200: {
            "content": {
                "application/json": {
                    "example": ["Bercak Daun", "Karat Daun"]
                }
            }
        },
        404: {
            "model": ErrorResponse,
            "description": "Penanganan tidak ditemukan atau tidak terhubung ke penyakit mana pun.",
            "content": {
                "application/json": {
                    "example": {
                        "detail": "Penanganan 'xyz' tidak ditemukan atau tidak terhubung"
                    }
                }
            },
        },
    },
)
def penyakitDenganPenanganan(
    nama: str = ApiPath(
        ...,
        description="Nama tindakan penanganan (dinormalisasi otomatis oleh `toKey`).",
        examples=["fungisida"],
    ),
):
    rows = runRead(
        """
        MATCH (p:Penyakit)-[:DITANGANI_DENGAN]->(n:Penanganan {key: $key})
        RETURN p.name AS name ORDER BY name
        """,
        key=toKey(nama),
    )
    if not rows:
        raise HTTPException(
            404, f"Penanganan '{nama}' tidak ditemukan atau tidak terhubung"
        )
    return [r["name"] for r in rows]


@app.get(
    "/api/search",
    tags=["Pencarian & Graph"],
    summary="Cari node lintas tipe",
    description="Mencari semua node yang properti `key`-nya memuat kata kunci (`CONTAINS`), diurutkan berdasarkan `tipe` dan `name` (maksimal 50 hasil).",
    response_model=list[SearchItem],
)
def search(
    q: str = Query(
        ...,
        min_length=2,
        description="Kata kunci pencarian (minimal 2 karakter, dinormalisasi oleh `toKey`).",
        examples=["daun"],
    ),
):
    return runRead(
        """
        MATCH (n)
        WHERE n.key CONTAINS $q
        RETURN labels(n)[0] AS tipe, n.name AS name
        ORDER BY tipe, name LIMIT 50
        """,
        q=toKey(q),
    )


@app.get(
    "/api/graph",
    tags=["Pencarian & Graph"],
    summary="Ambil seluruh graph (nodes & edges)",
    description=(
        "Mengembalikan seluruh relasi graph dalam format `nodes` dan `edges` untuk kebutuhan visualisasi di frontend. "
        "Catatan: hanya node yang memiliki minimal satu relasi yang muncul."
    ),
    response_model=GraphResponse,
)
def graph():
    rows = runRead(
        """
        MATCH (a)-[r]->(b)
        RETURN a.name AS dari, labels(a)[0] AS tipeDari,
               type(r) AS relasi,
               b.name AS ke, labels(b)[0] AS tipeKe,
               r.sources AS sumber
        """
    )
    nodes, edges = {}, []
    for r in rows:
        nodes[r["dari"]] = {"id": r["dari"], "tipe": r["tipeDari"]}
        nodes[r["ke"]] = {"id": r["ke"], "tipe": r["tipeKe"]}
        edges.append(
            {
                "dari": r["dari"],
                "ke": r["ke"],
                "relasi": r["relasi"],
                "sumber": r["sumber"],
            }
        )
    return {"nodes": list(nodes.values()), "edges": edges}