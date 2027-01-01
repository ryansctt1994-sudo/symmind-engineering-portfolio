# LUDUS 012 and 014 (MathOS)

<!-- generated:status -->
MATHEMATICA · Research result awaiting independent review · Stage: Research result
<!-- /generated -->

## Problem

Take a relation on n elements in which any four elements always share a common target, but no single element is a target for all. How small can n be? Call the answer m(4). The work brackets it and narrows what a smallest example could look like.

## Architecture

```text
reduction to tournaments (written argument)
      ├─► lower bound: exhaustive enumeration + integer incidence certificates ─► 39 ≤ m(4)
      └─► upper bound: explicit 59-vertex example, checked on all 455,126 four-subsets
LUDUS 014: assume order 39 ─► restrict symmetry ─► exclude local types by exact Farkas certificates
```

## Implementation

C++17 enumerators and standard-library Python checkers. Floating-point optimization was used to find certificates, never to verify them: every check uses exact integers. `reproduce.py` and `reproduce.sh` verify the original archive's hash first.

## Test results

Both packages replay exactly. LUDUS 014 keeps a rejected first draft and its correction in `rejected_draft/`.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-LUDUS-012`](../../evidence/evaluations/CHK-LUDUS-012.json) | Exact replay of the 39 <= m(4) <= 59 computations | PASS | certificates 40; orientations 1,551,360; four subsets 455,126; byte identical 1 | 2027-01-01, Python 3.12.3 |
| [`CHK-LUDUS-014`](../../evidence/evaluations/CHK-LUDUS-014.json) | Exact replay of the order-39 symmetry and incidence exclusions | PASS | excluded types 655; open types 7,486; negative controls 1,310; replay pass 1 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-LUDUS-012`**: `LUDUS_012_STANDALONE_REPRODUCTION_KIT_2026-12-30.zip`, SHA-256 `4ccb2fd7ea14039f3b685d6c0cf0c220bbb3306549ab2fb4eea07b9090652bfa`. Needs Python 3.12, g++.

```sh
python tools/reproduce.py CHK-LUDUS-012 --files DIR

# which runs:
python reproduce.py
```

**`CHK-LUDUS-014`**: `MATHOS_PRIME_R005_LUDUS_014_ORBITA_ET_INCIDENCIA.zip`, SHA-256 `f92be47b2a481799c021e75876781f54f86852016a343e4a02aa216716a37f55`. Needs Python 3.12, g++.

```sh
python tools/reproduce.py CHK-LUDUS-014 --files DIR

# which runs:
# in LUDUS_014
sh reproduce.sh
```
<!-- /generated -->

## Limitations

- The bound needs the written reduction as well as the computation, and no outside mathematician has reviewed it. That is why the bound itself sits at Level 1.
- Novelty has not been established.
- There is no Lean proof.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Type of result | Level | Checks | Limits |
| --- | --- | --- | --- | --- | --- |
| `CLM-LUDUS-01` | The finite computations behind the bound 39 ≤ m(4) ≤ 59 replay exactly: 40 incidence certificates, 1,551,360 eight-vertex orientations and 455,126 four-subsets. | certified finite statement | 2, locally reproduced | `CHK-LUDUS-012` | The computation is checked. The written argument that turns it into the bound has not been reviewed by another mathematician. |
| `CLM-LUDUS-02` | m(4), the least order of an antisymmetric relation where every four or fewer elements share a target but no target is shared by all, lies between 39 and 59. | conditional argument | 1, implemented | `CHK-LUDUS-012` | Rests on the manuscript's reduction to tournaments as well as the computation. Novelty has not been established. |
| `CLM-LUDUS-03` | For a possible example of order 39, 655 of 8,141 local types are excluded by exact certificates. The other 7,486 remain open. | certified finite statement | 2, locally reproduced | `CHK-LUDUS-014` | The linear programs are relaxations, so 'open' does not mean possible. |
| `CLM-LUDUS-04` | Any example of order 39 has a symmetry group whose order is a power of 3. | conditional argument | 1, implemented | `CHK-LUDUS-014` | Conditional on the earlier reduction and on checks by the same author. Whether an example exists is unresolved. |
<!-- /generated -->
