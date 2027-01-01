# TECHNE Synthesis 007

<!-- generated:status -->
INFRASTRUCTURE · Exploratory research · Stage: Instrument ready, study not run
<!-- /generated -->

## Problem

Engineers write up what they learned in the hope that it helps with the next problem. TECHNE Synthesis 007 is a test of whether it does: participants solve new tasks with or without the notes.

## Architecture

```text
participant packet (notes, examples, tasks) ─► answers ─► score
reviewer side: 192 held-out cases · answer key · second oracle · trial matrix
```

The reviewer folder must stay hidden from participants.

## Implementation

Python. `benchmark.py` scores answers, `check.py` compares the answer key with a separately written oracle, and `prepare_packet.py` builds a participant packet.

## Test results

Only the instrument has been tested. It scores its own key perfectly in normal and optimized Python. **No person or model has taken the test.**

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-TECHNE-007`](../../evidence/evaluations/CHK-TECHNE-007.json) | Benchmark instrument self-check against a second oracle, and scoring of the answer key | PASS | frozen cases 192; oracle agreement 768; answer key score 192 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-TECHNE-007`**: `TECHNE_SYNTHESIS_007_TRANSFER_REVIEWER_KIT_2026-12-30.zip`, SHA-256 `bb507368e14723434b0a52a183595fc7f290033aa71c4a08d8920f77edcc8300`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-TECHNE-007 --files DIR

# which runs:
sha256sum -c SHA256SUMS
python reviewer/check.py
python -O reviewer/check.py
python reviewer/benchmark.py score reviewer/expected.json
```
<!-- /generated -->

## Limitations

- There is no result yet about whether notes transfer.
- A wrong assumption shared by both oracles would not show up.
- Publishing the reviewer folder would spoil the held-out cases.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-TECHNE-01` | The scoring instrument agrees with a second oracle on all 768 cases and gives its own answer key 192 of 192. | 2, locally reproduced | `CHK-TECHNE-007` | This checks the ruler, not the thing measured. |
| `CLM-TECHNE-02` | Engineering notes written for one task improve performance on a related one. | 0, concept | none | Open question. No participant or model has been run. |
<!-- /generated -->
