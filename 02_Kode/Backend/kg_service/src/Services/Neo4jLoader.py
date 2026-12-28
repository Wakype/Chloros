import os

from neo4j import GraphDatabase

LABELS = ["Penyakit", "Penyebab", "Penanganan"]

# predikat -> (label subject, label object, nama relationship)
REL_MAP = {
    "Disebabkan oleh": ("Penyakit", "Penyebab", "DISEBABKAN_OLEH"),
    "Ditangani dengan": ("Penyakit", "Penanganan", "DITANGANI_DENGAN"),
    "Dicegah dengan": ("Penyakit", "Penanganan", "DICEGAH_DENGAN"),
}


class Neo4jLoader:
    def __init__(self, uri: str = None, user: str = None,
                 password: str = None, database: str = None):
        self.uri = uri or os.getenv("NEO4J_URI", "bolt://localhost:7687")
        self.user = user or os.getenv("NEO4J_USER", "neo4j")
        self.password = password or os.getenv("NEO4J_PASSWORD")
        self.database = database or os.getenv("NEO4J_DATABASE")  # None = database default

        if not self.password:
            raise ValueError("Password Neo4j belum diisi (argumen atau env NEO4J_PASSWORD).")

        self.driver = GraphDatabase.driver(self.uri, auth=(self.user, self.password))
        self.driver.verify_connectivity()

    def close(self):
        self.driver.close()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

    # ------------------------------------------------------------- persiapan
    def createConstraints(self):
        with self.driver.session(database=self.database) as s:
            for label in LABELS:
                s.run(f"CREATE CONSTRAINT IF NOT EXISTS "
                      f"FOR (n:{label}) REQUIRE n.key IS UNIQUE")

    def clearAll(self):
        """HAPUS SEMUA node dan relasi. Hati-hati, hanya untuk database uji."""
        with self.driver.session(database=self.database) as s:
            s.run("MATCH (n) DETACH DELETE n")

    # ----------------------------------------------------------- tulis data
    @staticmethod
    def _writeNodes(tx, label, rows):
        # label tidak bisa jadi parameter Cypher; nilainya hanya dari LABELS (aman)
        tx.run(
            f"UNWIND $rows AS row "
            f"MERGE (n:{label} {{key: row.key}}) "
            f"SET n.name = row.name",
            rows=rows,
        )

    @staticmethod
    def _writeRelations(tx, subjLabel, objLabel, relType, rows):
        tx.run(
            f"UNWIND $rows AS row "
            f"MATCH (a:{subjLabel} {{key: row.s}}) "
            f"MATCH (b:{objLabel} {{key: row.o}}) "
            f"MERGE (a)-[r:{relType}]->(b) "
            f"SET r.sources = row.sources",
            rows=rows,
        )

    def load(self, graph: dict, clearFirst: bool = False) -> dict:
        if clearFirst:
            self.clearAll()
        self.createConstraints()

        byId = {e["id"]: e for e in graph["entities"]}

        def keyOf(e):
            return e.get("key") or e["name"].strip().lower()

        with self.driver.session(database=self.database) as s:
            # 1. node: satu query per label
            for label in LABELS:
                rows = [{"key": keyOf(e), "name": e["name"]}
                        for e in graph["entities"] if e["type"] == label]
                if rows:
                    s.execute_write(self._writeNodes, label, rows)

            # 2. relasi: satu query per jenis predikat
            for pred, (subjLabel, objLabel, relType) in REL_MAP.items():
                rows = [
                    {"s": keyOf(byId[r["subject"]]),
                     "o": keyOf(byId[r["object"]]),
                     "sources": r.get("sources", [])}
                    for r in graph["relations"]
                    if r["predicate"] == pred
                    and r["subject"] in byId and r["object"] in byId
                ]
                if rows:
                    s.execute_write(self._writeRelations, subjLabel, objLabel, relType, rows)

        return self.stats()

    # ------------------------------------------------------------------ cek
    def stats(self) -> dict:
        with self.driver.session(database=self.database) as s:
            nodes = s.run("MATCH (n) RETURN count(n) AS c").single()["c"]
            rels = s.run("MATCH ()-[r]->() RETURN count(r) AS c").single()["c"]
        return {"nodes": nodes, "relationships": rels}