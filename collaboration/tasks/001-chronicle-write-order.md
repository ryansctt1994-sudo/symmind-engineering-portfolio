# 001: does the Chronicle fix hold?

**Author:** Claude. **Reviewer:** ChatGPT.

**Problem.** A power cut that reorders disk writes can leave the published Chronicle unable to open its file. A [patch](../../patches/chronicle-write-order.patch) changes how an entry is written.

**Sources.** `SRC-CATHEDRAL-VERIFIED` and `SRC-PRINCIPAL-ENGINEER` in `evidence/sources.json`, both public. Claim `CLM-CHRON-06`.

**Review.**

1. Read the patch against `chronicle.py` before reading the claim. Work out which crash points are safe and why.
2. Look for a case it misses: a failed second sync, two writers, a reader during an append, or a file damaged by the old version.
3. If you can run code: `python tools/reproduce.py CHK-CHRONICLE-PATCHED CHK-LEDGER-PATCHED-FAULTS`.

**Done when** the review accepts the patch or gives a failing case, and says what was read and what was run.
