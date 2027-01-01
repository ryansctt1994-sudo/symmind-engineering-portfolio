# Exceptional algebra and formalization

<!-- generated:status -->
MATHEMATICA · Research result awaiting independent review · Stage: Research prototype
<!-- /generated -->

## Problem

E8, the Albert algebra and related structures attract loose claims. This programme separates what can be computed exactly from what is interpretation, and has a second program recompute each result.

## Architecture

```text
smc/ exact kernel ─► receipts ─► witness/ second implementation ─► compare
        └─► claim firewall: mathematics | empirical question | interpretation
Math_Build1994: Lean √2 (Mathlib) · CMA receipt checker
```

## Implementation

Exact rational and integer arithmetic in Python (`SacredGeoCore`), covering geometry, E8 and the 27-dimensional Albert algebra. `Math_Build1994` has a first Lean project and the CMA receipt contract with an adversarial test set.

## Test results

The derivation count of 52 comes from exact linear algebra and matches the known dimension of f4. The suite also contains deliberate failures that must be refused.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-SACREDGEO`](../../evidence/evaluations/CHK-SACREDGEO.json) | Exact kernel, witness and research test suite | PASS | tests 250 | 2027-01-01, Python 3.12.3 |
| [`CHK-CMA-KERNEL`](../../evidence/evaluations/CHK-CMA-KERNEL.json) | CMA receipt contract and adversarial conformance tests | PASS | tests 10; adversarial tests 5 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-SACREDGEO`**: [SacredGeoCore](https://github.com/ryansctt1994-sudo/SacredGeoCore), commit `8c292be8b5eae48553e4f441312881e007ebd34b`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-SACREDGEO

# which runs:
python -m unittest discover -s tests -t .
```

**`CHK-CMA-KERNEL`**: [Math_Build1994](https://github.com/ryansctt1994-sudo/Math_Build1994), commit `7508f8e11bc5c3890114f112151d11a8b84a5068`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-CMA-KERNEL

# which runs:
# in CMA
python -m unittest discover -s tests
# in CMA/adversarial
python -m unittest discover -s tests
```
<!-- /generated -->

## Limitations

- These recompute known facts; none is a new theorem.
- Matching dimensions do not prove two algebras are isomorphic.
- Neither Lean project was built here.
- Much of the research, including formal verification work, is still in draft pull requests.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Type of result | Level | Checks | Limits |
| --- | --- | --- | --- | --- | --- |
| `CLM-ALG-01` | The exact kernel and a second implementation agree on the committed geometric and algebraic objects. | certified finite statement | 2, locally reproduced | `CHK-SACREDGEO` | Two implementations by the same author can share a mistaken definition. |
| `CLM-ALG-02` | The derivation algebra of the 27-dimensional Albert algebra has dimension 52, by exact computation. | certified finite statement | 2, locally reproduced | `CHK-SACREDGEO` | Known mathematics, recomputed. It equals the dimension of f4, but equal dimension alone does not prove the two are isomorphic. |
| `CLM-ALG-03` | The square root of 2 is irrational, stated in Lean. | proven theorem | 1, implemented | none | Applies Mathlib's existing theorem. The Lean project was not built here. |
| `CLM-ALG-04` | The CMA receipt checker rejects malformed, resealed and forged receipts in its tests. | software | 2, locally reproduced | `CHK-CMA-KERNEL` | Same-author tests of a small contract. |
<!-- /generated -->
