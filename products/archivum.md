# ARCHIVUM Research Console

<!-- generated:status -->
WEAVER · Flagship · Documented engineering output · Stage: Pilot
<!-- /generated -->

## Problem

Research conversations and documents pile up faster than anyone can check what they say. ARCHIVUM answers a question with the passage that supports it, the document it came from, and any passage that disagrees.

## Architecture

```text
documents ─► extract ─► store (by SHA-256) ─► hash-chained ledger
                            │
                            ├─► passages ─► BM25 search ─► cited answer
                            └─► claims ─► lineage and conflicts ─► review brief
```

Everything runs offline from one folder. Documents are addressed by their content, so a changed file is a new version.

## Implementation

Python with SQLite: `store.py` (objects and ledger), `ingest.py`, `extract.py`, `search.py` (BM25), `claims.py` (labels and conflicts), `graph.py` and `brief.py`, plus a browser console.

## Test results

The earlier record listed ARCHIVUM as "retrieval accuracy 0%, not qualified". The cause was packaging: the archive was shipped without its documents, so there was nothing to search. With the originals restored and matched by hash, the published scores reproduce.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-ARCHIVUM-RESTORED`](../evidence/evaluations/CHK-ARCHIVUM-RESTORED.json) | Rebuild the index from the hash-matched documents and rerun the evaluation | PASS | documents restored 16; objects verified 15; queries 15; hit at 1 0.933; hit at 3 1.0; mrr 0.967; label cases 40; label exact 0.4; label status 0.571 | 2027-01-01, Python 3.12.3 |
| [`CHK-ARCHIVUM-TESTS`](../evidence/evaluations/CHK-ARCHIVUM-TESTS.json) | Unit tests: tampering, revisions, lineage, conflicts, labels, search | PASS | tests 10 | 2027-01-01, Python 3.12.3 |
| [`CHK-ARCHIVUM-AS-SHIPPED`](../evidence/evaluations/CHK-ARCHIVUM-AS-SHIPPED.json) | The package as shipped, without its documents: records three defects | PASS | documents missing 1; objects verified 0; verify says ok 1; hit at 1 0.0 | 2027-01-01, Python 3.12.3 |
| [`CHK-ARCHIVUM-PATCHED`](../evidence/evaluations/CHK-ARCHIVUM-PATCHED.json) | With the proposed fix, without the documents: both commands must fail; then the unit tests | PASS | objects expected 15; objects verified 0; verify says ok 0; cannot evaluate 1; tests 27 | 2027-01-01, Python 3.12.3 |
| [`CHK-ARCHIVUM-PATCHED-RESTORED`](../evidence/evaluations/CHK-ARCHIVUM-PATCHED-RESTORED.json) | With the proposed fix and the documents restored: both commands must pass; then one document is removed and both must fail | PASS | documents restored 16; objects verified 15; texts verified 15; queries 15; hit at 1 0.933; criterion met 1; backup restored 1; objects after removal 14; missing after removal 1 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-ARCHIVUM-RESTORED`**: `ARCHIVUM research console.zip`, SHA-256 `4b4655da1837e462a4a56b5dfba4829ca08588be729f7dfbdc640ad2a33ce28a`. Needs Python 3.12, python-docx, openpyxl, pdftotext.

```sh
python tools/reproduce.py CHK-ARCHIVUM-RESTORED --files DIR

# which runs:
# in project
python {tools}/restore_archivum_corpus.py . "{files}"
python -m archivum build
python -m archivum verify
python tests/eval/evaluate.py
python -m archivum snapshot && python -m archivum restore-test
```

**`CHK-ARCHIVUM-TESTS`**: `ARCHIVUM research console.zip`, SHA-256 `4b4655da1837e462a4a56b5dfba4829ca08588be729f7dfbdc640ad2a33ce28a`. Needs Python 3.12, pdftotext.

```sh
python tools/reproduce.py CHK-ARCHIVUM-TESTS --files DIR

# which runs:
# in project
python -m unittest discover -s tests
```

**`CHK-ARCHIVUM-AS-SHIPPED`**: `ARCHIVUM research console.zip`, SHA-256 `4b4655da1837e462a4a56b5dfba4829ca08588be729f7dfbdc640ad2a33ce28a`. Needs Python 3.12, pdftotext.

```sh
python tools/reproduce.py CHK-ARCHIVUM-AS-SHIPPED --files DIR

# which runs:
# in project
python -m archivum build    # expected exit 1
python -m archivum verify
python tests/eval/evaluate.py
```

**`CHK-ARCHIVUM-PATCHED`**: `ARCHIVUM research console.zip`, SHA-256 `4b4655da1837e462a4a56b5dfba4829ca08588be729f7dfbdc640ad2a33ce28a` with [`archivum-verify-and-evaluate.patch`](../patches/archivum-verify-and-evaluate.patch). Needs Python 3.12, pdftotext.

```sh
python tools/reproduce.py CHK-ARCHIVUM-PATCHED --files DIR

# which runs:
# in project
python -m archivum verify    # expected exit 1
python -m archivum build    # expected exit 1
python -m archivum verify    # expected exit 1
python tests/eval/evaluate.py    # expected exit 2
python -m unittest discover -s tests
```

**`CHK-ARCHIVUM-PATCHED-RESTORED`**: `ARCHIVUM research console.zip`, SHA-256 `4b4655da1837e462a4a56b5dfba4829ca08588be729f7dfbdc640ad2a33ce28a` with [`archivum-verify-and-evaluate.patch`](../patches/archivum-verify-and-evaluate.patch). Needs Python 3.12, python-docx, openpyxl, pdftotext.

```sh
python tools/reproduce.py CHK-ARCHIVUM-PATCHED-RESTORED --files DIR

# which runs:
# in project
python {tools}/restore_archivum_corpus.py . "{files}"
python -m archivum build
python -m archivum verify
python tests/eval/evaluate.py
python -m archivum snapshot && python -m archivum restore-test
rm "store/objects/$(ls store/objects | head -n 1)" && python -m archivum verify    # expected exit 1
python tests/eval/evaluate.py    # expected exit 2
```
<!-- /generated -->

## Limitations

- The questions share words with their target passages, so real use will score lower.
- Conflict detection is a prompt to look, not a verdict.
- **Do not rely on the published `verify` or `evaluate`:** both report success on an empty store. The [proposed fix](../patches/README.md) corrects this (`CLM-ARCH-05`) and is not merged.
- Even with the fix, a ledger whose last entries were cut off looks complete unless one of their hashes was noted elsewhere.
- The portfolio description cites 19 documents, 1,327 passages and 23 of 26 questions. That version was not found; the one tested here has 16 documents and 15 questions.

## Evidence

Levels are defined in [GOVERNANCE.md](../GOVERNANCE.md). Each claim stands on its own. `tools/restore_archivum_corpus.py` puts the documents back, given any folder that contains them. The documents themselves are private and are not included.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-ARCH-01` | With its source documents restored, ARCHIVUM puts a right passage first for 14 of 15 test questions, and in the top three for all 15. | 2, locally reproduced | `CHK-ARCHIVUM-RESTORED` | The questions share words with the passages they look for, so treat this as an upper bound. Fifteen questions is a small sample. |
| `CLM-ARCH-02` | Every restored document matches the SHA-256 the ledger recorded for it, and the rebuilt store verifies. | 2, locally reproduced | `CHK-ARCHIVUM-RESTORED`, `CHK-ARCHIVUM-TESTS` | The documents are private and are not in the package or in this repository. |
| `CLM-ARCH-03` | Defects: as shipped, the package cannot rebuild because its documents are missing, yet its integrity check reports success on zero objects and its evaluation scores 0 without failing. | 2, locally reproduced | `CHK-ARCHIVUM-AS-SHIPPED` | These explain the earlier 'retrieval accuracy 0%' entry. Retrieval itself was not broken. |
| `CLM-ARCH-04` | Automatic claim labels are not reliable yet: on 40 held-out lines, 40% matched exactly and status was right for 57.1% of real claims. | 2, locally reproduced | `CHK-ARCHIVUM-RESTORED` | A person needs to confirm every label. |
| `CLM-ARCH-05` | Proposed fix: the integrity check compares the store with everything the ledger names, and the evaluation has a stated pass mark. Both fail without the documents, pass with all 16 restored, and fail again when one is removed. | 2, locally reproduced | `CHK-ARCHIVUM-PATCHED`, `CHK-ARCHIVUM-PATCHED-RESTORED` | The pass mark is the score this package already published, so it catches a drop and does not show the score is good. The ledger cannot show that its own last entries were cut off unless one of their hashes is kept elsewhere. Holds for the patched copy only. The published source is unchanged until the patch is merged there. |
<!-- /generated -->
