# Mathematical Discovery Engine v0.6

<!-- generated:status -->
MATHEMATICA · Documented engineering output · Stage: Research tool
<!-- /generated -->

## Problem

Computer algebra systems give answers but rarely a reason to trust them. This engine computes exactly and writes a certificate that a different program can check.

## Architecture

```text
number fields Q[a]/(f) ─► sparse polynomials ─► matrices, resultants, minimal polynomials
                                   │
                         campaign ─► certificate (JSON) ─► separate checker built on SymPy
```

## Implementation

Pure Python core. A field is called a field only with a witness prime that proves its modulus irreducible. Bridges rebuild two earlier results: a golden-ratio frame and the Albert-algebra product table.

## Test results

Both paths ran: the core replay, and the separate SymPy checker, which recomputes the claims with different code.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-DISCOVERY-ENGINE`](../../evidence/evaluations/CHK-DISCOVERY-ENGINE.json) | Full reproduction, including the separate SymPy checker | PASS | certificates identical 2; claims rechecked 32 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-DISCOVERY-ENGINE`**: `SYMMIND_MATHEMATICAL_DISCOVERY_ENGINE_v0.6.zip`, SHA-256 `7c4c39706ab9c84eb07ab56a9d3f830b107f60c5f571c5bacea42c59f7ffa84e`. Needs Python 3.12, sympy==1.14.0.

```sh
python tools/reproduce.py CHK-DISCOVERY-ENGINE --files DIR

# which runs:
# in symmind_math_discovery_v0_6
python reproduce.py
```
<!-- /generated -->

## Limitations

- The results are standard mathematics. The contribution is the exact, checkable workflow.
- Polynomials with variables in a denominator are not supported.
- Irreducibility uses a bounded list of primes, so some true fields go unrecognized.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Type of result | Level | Checks | Limits |
| --- | --- | --- | --- | --- | --- |
| `CLM-ENGINE-01` | The engine's exact claims replay, and its certificates match the shipped ones byte for byte. | certified finite statement | 2, locally reproduced | `CHK-DISCOVERY-ENGINE` | Standard algebra computed exactly. Passing shows correct calculation, not new mathematics. |
<!-- /generated -->
