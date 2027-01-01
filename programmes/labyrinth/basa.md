# BASA R007

<!-- generated:status -->
LABYRINTH · Research result awaiting independent review · Stage: Research experiment
<!-- /generated -->

## Problem

Experience should make new tasks easier when they share parts with old ones. It can also make them harder when they do not. BASA measures both with the same learner and the same evidence.

## Architecture

```text
noisy training tasks ─► posterior over 16 basic rules ─► prior over combined rules (AND, OR, XOR)
                                                             │
                     new task ─► choose a query ─► observe ──┴─► updated answer
```

Controls: uniform priors, shuffled priors, tempered priors, and an even blend of learned and uniform.

## Implementation

Python standard library only. `transfer.py` builds the combined-task pool, `mixture.py` the blend, `durable.py` a transactional evidence store, and `replay_transfer.py` rebuilds every learned prior from the recorded observations alone.

## Test results

At 10% noise and 8 observations, learned priors helped on related tasks and hurt badly on shifted ones. The blend reached 79 of 144 on related tasks and 54 on shifted ones, which is a hedge against bad transfer, not a cure.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-BASA-R007`](../../evidence/evaluations/CHK-BASA-R007.json) | Tests, full benchmark rerun compared with shipped results, transcript replay | PASS | related uniform 59; related learned 78; shifted uniform 59; shifted learned 32; of 144; tests 110; priors reconstructed 48; values compared 33,069; values different 0 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-BASA-R007`**: `BASA_R007_Compositional_Transfer.zip`, SHA-256 `697c7ca63fa33bdab80df1c6d770fdcb69010bae105b55e19169b6521b59da5d`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-BASA-R007 --files DIR

# which runs:
# in BASA_R007
python -m unittest
python benchmark_r007.py
python replay_transfer.py
python -c "import json;r=json.load(open('r007_results.json'))['results'];[print('CORRECT',a,d,r[f'0.1/{a}/{d}/8']['correct'],'of',r[f'0.1/{a}/{d}/8']['n']) for a in ('uniform','learned') for d in ('related','shifted')]"
```
<!-- /generated -->

## Limitations

- The set of possible rules is fixed by hand. Nothing new is invented.
- Tasks are clustered in 24 worlds, so 144 tasks are not 144 independent trials.
- The cost of training is not counted in the observation budget.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-BASA-01` | On new tasks built from familiar parts, learned priors gave 78 of 144 correct after 8 noisy observations, against 59 for uniform priors. | 2, locally reproduced | `CHK-BASA-R007` | A fixed, hand-written grammar over 32 integers. No invention of new primitives. |
| `CLM-BASA-02` | Negative result: on tasks built from unfamiliar parts, the same learned priors did worse than uniform, 32 against 59 of 144. | 2, locally reproduced | `CHK-BASA-R007` | The method has no reliable way to notice that its past experience does not apply. |
<!-- /generated -->
