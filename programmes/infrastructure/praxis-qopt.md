# PRAXIS-QOPT

<!-- generated:status -->
INFRASTRUCTURE · Research result awaiting independent review · Stage: Research experiment
<!-- /generated -->

## Problem

Quantum optimization is often compared with weak baselines. PRAXIS-QOPT compares a simulated quantum method with uniform sampling and exact search, and has every answer checked against the original constraints.

## Architecture

```text
trusted problem ─► exact · greedy · annealing ──────────────┐
      └─► QUBO ─► Ising ─► QAOA (simulated, one layer) ─────┴─► separate feasibility verifier
```

"Feasible" means the constraints hold. It grants no permission to act.

## Implementation

Python standard library: `qopt.py`, `qubo.py`, `qaoa.py` (exact amplitudes for up to 12 bits) and `verifier.py`. The verification script also checks that the exact expected set of tests ran.

## Test results

QAOA raised the probability of the lowest-energy state but lowered the probability of the best decision, because several states decode to the same decision.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-PRAXIS-QOPT`](../../evidence/evaluations/CHK-PRAXIS-QOPT.json) | Repository verification: exact test identities, syntax and archive checks | PASS | tests 78; cases 9; feasible cases 8; uniform optimal probability 0.171875; qaoa optimal probability 0.15304137659434267; qaoa better cases 2 | 2027-01-01, Python 3.13.18 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-PRAXIS-QOPT`**: `PRAXIS_QOPT_Repository_R002.bundle`, SHA-256 `7374c6a81b3318f26a51eb38952487d1260913be856635d23067c51f96973b60`. Needs Python 3.13.

```sh
python tools/reproduce.py CHK-PRAXIS-QOPT --files DIR

# which runs:
python scripts/verify.py
PYTHONPATH=src:tests python scripts/quantum_benchmark.py
```
<!-- /generated -->

## Limitations

- Nine tiny problems. Exact search solves them in microseconds.
- Simulated on a classical computer with an idealized setup that real hardware does not offer.
- The package's exact historical replay needs Python 3.13.5. On 3.13.18 it refuses, so the experiment was rerun through the original script instead.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-PRAXIS-01` | Negative result: simulated one-layer QAOA found the best decision less often than uniform random sampling, averaged over the 8 feasible cases, and did better in only 2 of them. | 2, locally reproduced | `CHK-PRAXIS-QOPT` | Nine tiny synthetic problems on a classical simulator. No hardware, and no case for a quantum advantage. |
<!-- /generated -->
