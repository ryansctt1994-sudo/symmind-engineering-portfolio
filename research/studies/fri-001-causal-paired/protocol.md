# Protocol: does choosing interventions beat picking them at random?

Written and committed on 2027-01-01, before any of the new seeds below were run. The code is `tools/fri001_paired_study.py`, committed with this file. Nothing here may change after the run; corrections go in the report.

## Why

The FRI-001 causal benchmark found the right model in 37 of 40 episodes with chosen interventions and in 35 of 40 with random ones. On those published seeds the two methods disagreed in 8 episodes, 5 in favour of choosing and 3 against. That cannot settle the question.

## Design

- **Methods:** `active_causal` and `random_intervention`, exactly as in the published benchmark. Its code is not changed. A lookup cache makes it faster, and the study first confirms that the published 37 and 35 come out again.
- **Pairing:** both methods get the same seed, the same true model and therefore the same 40 passive observations. After that each makes its own interventions.
- **True models** are balanced across the four candidates.
- **Seeds** are new and do not overlap with the published ones.
- **Rehearsal:** before this commit the script was run once on the 40 published seeds, for all six parts, to check that it works. No new seed was run.

| Part | Noise (main, last link) | Interventions | Pairs | First seed |
| --- | --- | --- | --- | --- |
| A, published setting | 0.10, 0.05 | 12 | 1,000 | 100000 |
| B, more noise | 0.20, 0.10 | 12 | 600 | 200000 |
| C, half the budget | 0.10, 0.05 | 6 | 600 | 300000 |
| D, both | 0.20, 0.10 | 6 | 600 | 400000 |
| E, true model is an XOR outside the candidates | 0.10, 0.05 | 12 | 600 | 500000 |
| F, true model is a shortcut outside the candidates | 0.10, 0.05 | 12 | 600 | 600000 |

**Sample size:** if the methods disagree in 20% of episodes, as on the published seeds, 1,000 pairs detect a 5-point difference with about 94% power and 600 pairs with about 78%, each at the 5% level before correction.

## Questions and decision rules

For each comparison: the 2 × 2 table of paired outcomes, the difference in accuracy, a 95% interval (Agresti and Min's adjusted method for paired proportions) and a two-sided exact McNemar test.

1. **Primary, part A.** *Advantage shown* if p < 0.05 and the interval lies above zero. *Disadvantage shown* if p < 0.05 and it lies below. Otherwise *not shown*. Separately, the size is *at least 5 points* if the whole interval is at or above 0.05, *less than 5 points* if it is all below 0.05, and otherwise *undecided*. Five points is the smallest difference treated as useful here.
2. **Parts B, C and D.** The same rules, with Holm's correction across the three tests.
3. **Calibration of the active method, part A.** *Adequate* if the expected calibration error over ten equal-width confidence bins is at most 0.05.
4. **Noticing that no candidate is right, parts E and F.** *Adequate* for the active method only if it raises the benchmark's own alarm in at least 80% of episodes in both parts, and in at most 5% of part A, where a candidate is right.

Reported without a decision: Brier scores, how often each method reached 90% confidence in the true model, and alarm rates for the random method.

## What is expected

An advantage in part A of about 5 points. Question 4 should fail, because the published run missed the shortcut in at least 85% of episodes.

## What this cannot show

All settings use the same four candidate graphs, the same binary variables and exactly known noise. The settings differ in noise and budget, not in kind of problem. The study was designed and run on the author's side, and the date of this commit is not an outside timestamp.
