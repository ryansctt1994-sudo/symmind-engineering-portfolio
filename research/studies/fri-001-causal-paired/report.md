# Report: choosing interventions beats picking them at random

Run once on 2027-01-01, after the [protocol](protocol.md) was committed. All planned pairs were run and none was left out. Raw outcomes, one line per pair, are in [outcomes.csv](outcomes.csv).

## Answers

1. **Advantage shown, at least 5 points.** At the published setting the chosen interventions found the right model in 93.4% of 1,000 episodes, against 83.3% for random ones.
2. **Also shown in the three harder settings.** With both more noise and half the budget, the size is undecided: the interval starts at 3.4 points.
3. **Calibration is adequate.** The active method's confidence was off by 1.1 points on average. The limit was 5.
4. **Noticing that no candidate is right is not adequate.** The alarm caught every XOR mechanism but only 10.2% of shortcuts. The protocol needed 80% in both.

## Accuracy

| Part | Pairs | Active | Random | Only active right | Only random right | Difference, 95% interval | Adjusted p | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A, published setting | 1,000 | 93.4% | 83.3% | 154 | 53 | 10.1 points, 7.3 to 12.8 | 1.3e-12 | Shown, at least 5 points |
| B, more noise | 600 | 80.7% | 71.0% | 123 | 65 | 9.7 points, 5.2 to 14.0 | 5.6e-05 | Shown, at least 5 points |
| C, half the budget | 600 | 81.7% | 65.8% | 158 | 63 | 15.8 points, 11.1 to 20.5 | 4.0e-10 | Shown, at least 5 points |
| D, both | 600 | 68.5% | 59.7% | 165 | 112 | 8.8 points, 3.4 to 14.2 | 0.0017 | Shown, size undecided |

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

The published 40 episodes showed a 5-point gap that could have been chance. The gap at that setting is about twice as large and is not chance. On those 40 seeds the random method was lucky: 87.5% correct, against 83.3% over 1,000.

The fourth answer matters more for use. When the true mechanism was a shortcut the method had no candidate for, it stayed silent nine times in ten. A confident answer means "best of these candidates", not "correct".

## Limits

- One family of four graphs, binary variables and exactly known noise. Nothing here shows the same advantage on other problems.
- The code under test is the published benchmark. An error in it would affect both methods and would not be seen here.
- Designed, run and analysed on the author's side. An independent person still needs to repeat it.

## Changes from the protocol

None.

## Added after review

[ChatGPT's review](../../../collaboration/reviews/002-fri001-reanalysis-chatgpt.md) reached the same decisions from the raw data. Answering it turned up three things the protocol did not plan for. Details are in the [reply](../../../collaboration/reviews/002-fri001-reanalysis-claude-reply.md).

- **Part B's size is fragile.** Some episodes end in an exact tie between models. If ties go to the last model in the list, or if the intervals are widened for three tests, *at least 5 points* becomes *undecided*. The advantage is still shown.
- **The advantage is uneven.** It ranges from 22.7 points (H3 in part C) to 6.0 points behind (H1 in part D, p = 0.39). These groups are small and were not planned.
- **The pairing holds.** Both methods saw the same passive data in all 4,000 pairs.
