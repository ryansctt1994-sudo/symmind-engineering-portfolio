# FRI-001 Protected Counter

<!-- generated:status -->
CATHEDRAL · Documented engineering output · Stage: Reference fixture
<!-- /generated -->

## Problem

Two projects that both claim to enforce authorization need a small, exact case to compare. This package defines one: a counter that may move only under a valid grant, with a receipt another program can check.

## Architecture

```text
issuer key ─► grant ─┐
request ─────────────┴─► counter.py ─► SQLite: counter + effect + signed receipt (one transaction)
                                            │
                        verify_state.py ◄───┘  public keys only, no shared code
```

Issuer and resource use different keys. Revocation takes the same writer lock as the effect, so one of them is always first.

## Implementation

Python with SQLite and `cryptography`: `counter.py` is the resource, `verify_state.py` the separate verifier, and `worker.py` the process that is killed in the crash tests. Requests are strict closed JSON; the amount is an integer from 1 to 10, and booleans are refused.

## Test results

The suite passes normally and with Python's `-O` flag, which matters because `-O` removes assertions. It includes a crash just before commit, a crash just after, a revocation race, and edited or deleted receipts.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-FRI001-COUNTER`](../../evidence/evaluations/CHK-FRI001-COUNTER.json) | Protected counter: tests in normal and optimized mode, demo, separate verifier | PASS | tests 23; tests optimized 23; counter 3; effects 1; verified 2 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-FRI001-COUNTER`**: `FRI-001_Protected_Counter_v0.1.0.zip`, SHA-256 `7a329c554b57a766f66892cc90c81561a0f464e6ae75cdbffcecad8a4c1b5f38`. Needs Python 3.12, cryptography==50.0.0.

```sh
python tools/reproduce.py CHK-FRI001-COUNTER --files DIR

# which runs:
# in FRI-001
sha256sum -c --quiet SHA256SUMS
python run.py
python -O -m unittest
python demo.py fresh && python verify_state.py fresh/counter.db fresh/issuer.pub fresh/resource.pub
```
<!-- /generated -->

## Limitations

- It is a proposal to another project, ForgeWorld. That project has not accepted it, and no joint result exists.
- The six ForgeWorld probes the package mentions were not rerun here.
- Restoring an old copy of the whole database goes unnoticed without an outside record.
- **The ID is used twice.** The LABYRINTH causal benchmark is also called FRI-001. They are unrelated, and one should be renamed.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own. The other FRI-001 is the [causal benchmark](../labyrinth/fri-001-causal.md).

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-FRI001C-01` | A revoked, expired, altered or reused grant cannot move the counter, including when revocation races the request. | 2, locally reproduced | `CHK-FRI001-COUNTER` | Revocation and the effect share one SQLite writer lock on one machine. Distributed revocation is not covered. |
| `CLM-FRI001C-02` | Effect and receipt commit together, and a separate verifier that shares no code with the counter confirms the state from the receipts. | 2, locally reproduced | `CHK-FRI001-COUNTER` | A consistent rollback of the whole database is not detected without an outside record of the latest state. |
<!-- /generated -->
