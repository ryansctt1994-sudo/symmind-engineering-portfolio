# Assurance Lab

<!-- generated:status -->
CATHEDRAL · Research result awaiting independent review · Stage: Research prototype
<!-- /generated -->

## Problem

Systems that collect evidence tend to let it turn into permission by accident: one weak record gets counted twice, or an old approval outlives its basis. The lab models those paths exhaustively, on a small scale, and checks that none of them leads to authority.

## Architecture

```text
records + principals + lineages ─► transition rules ─► every reachable state
                                                           │
                  invariant (11 clauses) · safety · mutants with one guard removed
                                                           ▼
                                             PASS / FAIL / UNKNOWN, bound to a commit
```

## Implementation

Pure Python. `core/` holds the rules, `checker/` the search and the inductive check, and `provenance.py` ties a report to the exact commit by running from a `git archive` snapshot and re-hashing the source afterwards. A dirty source tree is refused.

## Test results

The tests were run in full. The large campaign, which takes about six minutes on four cores, was not rerun; its figures are cited at Level 1 in `CLM-ALAB-02`.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-ASSURANCE-LAB`](../../evidence/evaluations/CHK-ASSURANCE-LAB.json) | Evidence-to-authority model checker tests | PASS | tests passed 126 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-ASSURANCE-LAB`**: [Assurance-Lab](https://github.com/ryansctt1994-sudo/Assurance-Lab), commit `01ccc917e6fe9184e06ea1488983b4a0092d5812`. Needs Python 3.12, pytest.

```sh
python tools/reproduce.py CHK-ASSURANCE-LAB

# which runs:
pytest -q
```
<!-- /generated -->

## Limitations

- At most 3 records, 2 principals and 2 lineages. Nothing is shown for larger systems.
- No proof-assistant or TLA+ version exists.
- The model is not connected to any deployed system.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-ALAB-01` | The model-checker tests pass, including mutants that each remove one guard and must be caught. | 2, locally reproduced | `CHK-ASSURANCE-LAB` | Small finite domains only. This is not a proof about unbounded systems or deployed code. |
| `CLM-ALAB-02` | The repository reports an exhaustive check of 1,314,526 reachable states with no safety violation. | 1, implemented | none | Reported from the author's own earlier run. The full campaign was not rerun here. |
<!-- /generated -->
