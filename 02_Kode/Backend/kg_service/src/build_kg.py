import argparse
import glob
import os

from Helper.GraphHelper import GraphHelper
from Services.Neo4jLoader import Neo4jLoader

try:
    from dotenv import load_dotenv      # opsional: pip install python-dotenv
    load_dotenv()
except ImportError:
    pass

OUTPUT_DIR = "D:/Kuliah/Semester5/IS/Kelompok/LLM/JsonOutput"
FINAL_FILE = "KnowledgeGraphFinal.json"

# Build KG from checkpoint
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--clear", action="store_true", help="hapus isi Neo4j sebelum memuat")
    parser.add_argument("--no-neo4j", action="store_true", help="hanya merge ke file, tanpa Neo4j")
    args = parser.parse_args()

    files = sorted(glob.glob(os.path.join(OUTPUT_DIR, "journals", "*.json")))
    if not files:
        raise SystemExit(f"Tidak ada checkpoint di {OUTPUT_DIR}/journals/")

    graphs = []
    for path in files:
        g = GraphHelper.loadGraphFile(path)
        print(f"{os.path.basename(path)}: {GraphHelper.summary(g)}")
        graphs.append(g)

    kgFinal = GraphHelper.mergeGraphs(graphs)       # merge level 2 (sumber sudah ada di relasi)
    GraphHelper.saveGraphFile(os.path.join(OUTPUT_DIR, FINAL_FILE), kgFinal)
    print(f"\nGraph final: {GraphHelper.summary(kgFinal)}")

    if args.no_neo4j:
        return

    with Neo4jLoader() as loader:
        stats = loader.load(kgFinal, clearFirst=args.clear)
    print(f"Neo4j terisi: {stats['nodes']} node, {stats['relationships']} relasi")


if __name__ == "__main__":
    main()