# FLUMEN R002

<!-- generated:status -->
LABYRINTH · Flagship · Research result awaiting independent review · Stage: Research experiment
<!-- /generated -->

## Problem

A learner that adapts to feedback can be led steadily wrong if the feedback itself flips. It cannot see this from the feedback alone. FLUMEN asks how well a small budget of trustworthy audits lets it notice, correct itself, and stop correcting once the problem ends.

## Architecture

```text
world ─► feedback (may be silently inverted) ─► learner ─► decision
              audit, 1 in every 20 steps ─► polarity detector ─► corrects later steps only
```

Five arms: no intervention, detection only, fixed rule with long memory, short memory with random audits, and short memory with doubt-timed audits. Every audited arm spends the same budget.

## Implementation

Python and NumPy. `flumen3.py` is the unchanged learner from the earlier round, `worlds3.py` generates the worlds and `r002.py` runs the experiment: 32 seeds, two lengths, five contexts, two audit error rates and five arms. `audit_results.py` recomputes every table from the stored records.

## Test results

The protocol fixed four criteria before the run. Two passed and two failed:

- **Passed:** correction beats detection alone under silent inversion, and stays within the harm limit in stable worlds.
- **Failed:** shorter memory reduces wrong corrections by the required margin, and doubt-timed audits beat random ones.

The rerun matched every stored value except the Python version string.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-FLUMEN-R002`](../../evidence/evaluations/CHK-FLUMEN-R002.json) | Full rerun of 3,200 episodes, compared field by field with the shipped results | PASS | episodes 3,200; tests 6; gate a passed 2; gate a total 4; gate b passed 8; gate b total 8; gate c passed 8; gate c total 8; gate d passed 5; gate d total 8; values compared 19,511; values different 0 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-FLUMEN-R002`**: `FLUMEN_R002_ADAPTIVE_CORRECTION_STANDALONE_2026-12-30.zip`, SHA-256 `f750b4835eb38e9b5bb37150d28dce511b37859d86eeeccbd2c0b52a8512fbe4`. Needs Python 3.12, numpy==2.3.5.

```sh
python tools/reproduce.py CHK-FLUMEN-R002 --files DIR

# which runs:
sha256sum -c --quiet MANIFEST.sha256
python r002.py
python audit_results.py
python -m unittest test_r002
```
<!-- /generated -->

## Limitations

- All worlds are constructed, and inversion is an exact flip. Real feedback fails in messier ways.
- The protocol was frozen locally, not registered with anyone else.
- The audit oracle is assumed to exist and to be mostly right. Finding one is the hard part in practice.
- Intervals are descriptive, without correction for multiple comparisons.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-FLUMEN-01` | Under silently inverted feedback, learners that audit and correct polarity beat a learner that only detects the problem, in all 8 prespecified comparisons, and stayed within the prespecified harm limit in stable conditions (8 of 8). | 2, locally reproduced | `CHK-FLUMEN-R002` | Synthetic worlds. Audits are a fixed 5% budget from a simulated oracle that is wrong at most 10% of the time. |
| `CLM-FLUMEN-02` | Negative result: two prespecified criteria failed. Shorter memory cut wrong corrections by the required margin in only 2 of 4 conditions, and timing audits by the learner's own doubt beat random timing in only 5 of 8. | 2, locally reproduced | `CHK-FLUMEN-R002` | The criteria were fixed locally before the run, not registered with a third party. |
<!-- /generated -->
