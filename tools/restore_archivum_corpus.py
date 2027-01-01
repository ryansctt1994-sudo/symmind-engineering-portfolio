#!/usr/bin/env python3
"""Put ARCHIVUM's source documents back where its `build` command expects them.

    python restore_archivum_corpus.py PACKAGE_DIR FILES_DIR

The shipped console package has the ledger but not the documents. The ledger
pins each document's SHA-256, so any folder holding the originals will do: files
are matched by content, and names are ignored. Nothing is copied unless every
document is found.
"""
import csv
import hashlib
import json
import shutil
import sys
from pathlib import Path

package, folder = Path(sys.argv[1]), Path(sys.argv[2])
events = [json.loads(line) for line in (package / "store/ledger.jsonl").read_text(encoding="utf-8").splitlines()]
pins = {e["data"]["source_id"]: e["data"]["object_sha"] for e in events if e["event"] == "source.ingested"}
with (package / "sources/_drive_manifest.tsv").open(encoding="utf-8") as f:
    suffix = {row["drive_id"]: Path(row["blob"]).suffix for row in csv.DictReader(f, delimiter="\t")}

found = {}
for path in folder.rglob("*"):
    if path.is_file():
        found.setdefault(hashlib.sha256(path.read_bytes()).hexdigest(), path)
missing = [sha for sha in pins.values() if sha not in found]
if missing:
    sys.exit(f"{len(missing)} of {len(pins)} documents not found; first missing SHA-256 {missing[0]}")

raw = package / "sources/raw"
raw.mkdir(parents=True, exist_ok=True)
for source_id, sha in pins.items():
    shutil.copy(found[sha], raw / (source_id + suffix[source_id]))
print(f"restored {len(pins)} of {len(pins)} documents, all matching the ledger")
