# Golay octad colouring (CP006)

<!-- generated:status -->
MATHEMATICA · Research result awaiting independent review · Stage: Research result
<!-- /generated -->

## Problem

The extended Golay code has 759 octads (codewords with eight ones). Join two octads when they are disjoint. How many colours does this graph need? The answer is known here to be 5 or 6, and the structure of its pieces may decide which.

## Architecture

```text
759 octads (built two ways, compared)
   └─ remove octads through two points ─► 330 vertices ─► no 3-colouring (RUP certificate) + explicit 4-colouring
        └─ remove those through a third ─► 21 separate Petersen graphs ─► enumerated exactly
```

## Implementation

Standard-library Python builds and audits the graphs. Two C++ programs check the certificate by reverse unit propagation, which confirms each step follows from the earlier ones. Both must also reject a deliberately invalid proof.

## Test results

The replay takes a few seconds. SAT searches on the full graph timed out, and the package reports them as unknown, not as evidence for six colours.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-GOLAY-CP006`](../../evidence/evaluations/CHK-GOLAY-CP006.json) | Check the two-star certificate with two checkers, both with a negative control | PASS | certificate steps 14,740; second checker steps 14,740; replay pass 1 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-GOLAY-CP006`**: `GOLAY_CP006_Star_Obstruction_and_Petersen_Certificates.zip`, SHA-256 `84363145eadf0efa1b070c549de87ba2ff778ea856e4dcefcfd21e9329073746`. Needs Python 3.12, g++.

```sh
python tools/reproduce.py CHK-GOLAY-CP006 --files DIR

# which runs:
# in GOLAY_CP006
sh reproduce.sh
```
<!-- /generated -->

## Limitations

- The full question (5 or 6) is still open.
- Both checkers have the same author. An established external proof checker would be stronger evidence.
- Literature checking was limited, so originality is not claimed.
- CP007, the next step, was too large to fetch.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Type of result | Level | Checks | Limits |
| --- | --- | --- | --- | --- | --- |
| `CLM-GOLAY-01` | The 330 octads that avoid two fixed points cannot be 3-coloured so that disjoint octads differ; with an explicit 4-colouring, their chromatic number is 4. | certified finite statement | 2, locally reproduced | `CHK-GOLAY-CP006` | Two checkers accept the 14,740-step certificate, but both were written by the same author. |
| `CLM-GOLAY-02` | The chromatic number of the full 759-octad graph is 5 or 6. | conditional argument | 1, implemented | none | Comes from the earlier CP005 package, which was not rerun here. CP006 does not close the gap. |
<!-- /generated -->
