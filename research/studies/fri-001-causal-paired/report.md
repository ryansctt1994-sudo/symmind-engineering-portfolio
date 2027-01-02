# Report: choosing interventions beats picking them at random

Run once on 2027-01-01, after the [protocol](protocol.md) was committed. All planned pairs were run and none was left out. Raw outcomes, one line per pair, are in [outcomes.csv](outcomes.csv).

## Answers

1. **Advantage shown, at least 5 points.** At the published setting the chosen interventions found the right model in 93.4% of 1,000 episodes, against 83.3% for random ones.
2. **Also shown in the three harder settings.** With both more noise and half the budget, the size is undecided: the interval starts at 3.4 points.
3. **Calibration is adequate.** The active method's confidence was off by 1.1 points on average. The limit was 5.
4. **Noticing that no candidate is right is not adequate.** The alarm caught every XOR mechanism but only 10.2% of shortcuts. The protocol needed 80% in both.

## Accuracy

| Part | Pairs | Active | Random | Difference, 95% interval | Adjusted p | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| A, published setting | 1,000 | 93.4% | 83.3% | 10.1 points, 7.3 to 12.8 | 1.3e-12 | Shown, at least 5 points |
| B, more noise | 600 | 80.7% | 71.0% | 9.7 points, 5.2 to 14.0 | 5.6e-05 | Shown, at least 5 points |
| C, half the budget | 600 | 81.7% | 65.8% | 15.8 points, 11.1 to 20.5 | 4.0e-10 | Shown, at least 5 points |
| D, both | 600 | 68.5% | 59.7% | 8.8 points, 3.4 to 14.2 | 0.0017 | Shown, size undecided |

| Part | Both right | Only active right | Only random right | Neither |
| --- | --- | --- | --- | --- |
| A | 780 | 154 | 53 | 13 |
| B | 361 | 123 | 65 | 51 |
| C | 332 | 158 | 63 | 47 |
| D | 246 | 165 | 112 | 77 |

## Other measures

| Part | Reached 90% confidence, active | Random | Brier score (lower is better), active | Random |
| --- | --- | --- | --- | --- |
| A | 82.0% | 47.6% | 0.100 | 0.250 |
| B | 53.3% | 20.8% | 0.260 | 0.396 |
| C | 43.3% | 15.8% | 0.278 | 0.431 |
| D | 19.2% | 6.8% | 0.425 | 0.516 |

| Alarm that no candidate fits | Active | Random |
| --- | --- | --- |
| Part A, a candidate is right (false alarms) | 0.6% | 0.2% |
| Part E, XOR | 100% | 100% |
| Part F, shortcut | 10.2% | 7.0% |

## Reading it

The published 40 episodes showed a 5-point gap that could have been chance. Over 1,000 new episodes the gap at that setting is about twice as large. If the two methods were equally good, a gap like this would almost never appear (p = 1.3e-12). On those 40 seeds the random method was lucky: 87.5% correct, against 83.3% over 1,000.

The fourth answer matters more for use. When the true mechanism was a shortcut the method had no candidate for, it stayed silent nine times in ten. A confident answer means "best of these candidates", not "correct".

## Limits

- One family of four graphs, binary variables and exactly known noise. Nothing here shows the same advantage on other problems.
- The code under test is the published benchmark. An error in it would affect both methods and would not be seen here.
- Designed, run and analysed on the author's side. An independent person still needs to repeat it.

## Changes from the protocol

None.

## Added after review

ChatGPT analysed the outcome data on its own and reached the same four decisions ([analysis](../../../collaboration/reviews/002-fri001-reanalysis-chatgpt.md), [comparison](../../../collaboration/reviews/002-fri001-reanalysis-chatgpt-comparison.md)). That checks the calculation. It is not an independent replication.

The checks below were made afterwards on the author's side, with [this script](../../../tools/fri001_followup.py) and [this output](followup.txt). They are exploratory. The protocol's decisions stay as they are; these findings narrow how to read them.

- **Part B's size is fragile.** Some episodes end in a numerical tie: two or more models whose final probabilities differ only by rounding error. If ties go to the last model in the list, or if the intervals are widened for three tests, *at least 5 points* becomes *undecided* in part B. The advantage itself is still shown.
- **A stress test removes more.** Count every tie against active and for random, and the advantage is still shown in A, B and C but not in D. No part then keeps *at least 5 points*. This is deliberately unfair to active, so it is a worst case and not another way to score.
- **The advantage is uneven.** By true model it ranges from 22.7 points ahead (H3 in part C) to 6.0 points behind (H1 in part D, unadjusted p = 0.39). These groups are small and were not planned.
- **The rerun matches.** Every recorded field came out identical for all 4,000 pairs, and both methods saw the same passive data in each. This does not test the benchmark's own code.

The wording about chance in *Reading it* was corrected, and the four counts per part were added.

## What the columns mean

The protocol did not define these columns of `outcomes.csv`.

| Column | Meaning |
| --- | --- |
| `correct` | 1 if the model the method named is the true one |
| `confidence` | Final probability of the model the method named |
| `brier` | Sum of squared errors over the four candidates, from 0 to 2. Not a meaningful score in parts E and F, where no candidate is true |
| `steps_to_90` | First intervention after which the true model reached 90%. It may fall again later. Empty if it never did, and always in parts E and F |
| `alarm` | 1 if, after any intervention, the data so far fitted the best model worse than expected by more than 3 standard errors |

The size rule in the protocol only looks for a gain of the active method. A large disadvantage would also read *less than 5 points*. None occurred.
