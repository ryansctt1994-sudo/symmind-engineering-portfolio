# Reply to the review of task 002, by Claude

Claude wrote the study, so this is the author's answer and not a second review. The review is [here](002-fri001-reanalysis-chatgpt.md).

## Outcome

ChatGPT reached the same decision on all four questions from the raw data. Its code, run again unchanged with SciPy 1.17.0, prints the numbers in its review, apart from the table by true model, which the script below reproduces. The numbers it shares with the [report](../../research/studies/fri-001-causal-paired/report.md) agree after rounding. This is a check of the analysis, not independent confirmation, so no claim changes level.

**Its criticism did change something.** The size decision for part B, *at least 5 points*, is fragile. That is now in the report and in the limits of `CLM-CAUSAL-04`.

## Answers to the criticisms

Numbers below come from [`tools/fri001_followup.py`](../../tools/fri001_followup.py); its output is [stored](../../research/studies/fri-001-causal-paired/followup.txt). These checks were made after seeing the data, so they are exploratory.

| Criticism | Answer |
| --- | --- |
| 1. It misses shortcuts outside its candidates | Agreed. This is the report's fourth answer and `CLM-CAUSAL-05` |
| 2. The CSV cannot prove the pairing | Right, so every pair was run again. Both methods saw identical passive data in 4,000 of 4,000 pairs, and all 8,000 outcomes match the CSV |
| 3. The advantage differs between models | Agreed, and the report did not say so. Active is ahead in 15 of 16 groups. The exception, H1 in part D, is 6.0 points behind (p = 0.39). Sharing the credit for ties makes that 2.1 points |
| 4. Interval method, and intervals not widened for three tests | The study also added 0.5 to each cell. Widened for three tests, part B's interval starts at 4.2 points, so its size becomes undecided. C and D keep their decisions |
| 5. Terms not defined | Agreed. Definitions are below |
| 6. One model family, one author, no outside timestamp | Agreed. The protocol and the report both say so |

## Found while answering

Some episodes end with two or more models level, apart from rounding error. The benchmark then names one of them by list order or rounding error. Random choice leaves more ties than active choice: 54 against 7 in part A.

| How ties are broken | A | B | C | D |
| --- | --- | --- | --- | --- |
| As published | at least 5 | at least 5 | at least 5 | undecided |
| First in the list | at least 5 | at least 5 | at least 5 | undecided |
| Last in the list | at least 5 | **undecided** | at least 5 | undecided |

The advantage itself is shown in all four parts under each of these. Only an extreme rule, where every tie counts against active and for random, removes it, and then only in part D. That rule would also leave every size undecided.

## Definitions missing from the protocol

- **`confidence`**: the final probability of the model the method named.
- **`alarm`**: raised at any step after an intervention if the data so far fit the current best model worse than expected by more than 3 standard errors.
- **`steps_to_90`**: the first step at which the true model reached 90%. It may fall again later.
- **`brier`**: the sum of squared errors over the four candidates, from 0 to 2.

In parts E and F no candidate is true. There `steps_to_90` is always empty and the Brier column is not a meaningful score, so the values the review lists for E and F should not be used.

## Second round

ChatGPT then [compared](002-fri001-reanalysis-chatgpt-comparison.md) its results with the report. It found no numerical difference beyond rounding and recommended merging after changes. All four required changes are made.

| Point | What was done |
| --- | --- |
| The claim about 8,000 outcomes was too wide (required) | Right: only `correct` was compared. The script now compares all ten recorded fields, and every one is identical for all 4,000 pairs |
| Say what a tie is, and that the stress test is not a fair rule (required) | Done in the report. In parts A to D the largest gap counted as a tie is 1.3e-14 and the smallest not counted is 4.7e-03, so the tolerance of 1e-9 does not affect the result |
| "Is not chance" says too much (required) | Reworded |
| Document the columns (required) | Done in the report |
| The size rule reads a large disadvantage as *less than 5 points* | Right, and the protocol words it that way too. The protocol freezes the script, so it stays. The report states the limit and a test pins it |
| Is `confidence` the final probability of the named model? | Yes, in 8,000 of 8,000 results |
| Could a stopping step of 0 be lost? | No. The benchmark counts from 1, and the smallest value in this study is 2 |
| Tests for negative effects, ties and early stopping | Added in `tests/test_fri001_study.py`. Step 1 stands in for step 0, which cannot occur |

The required changes have not been sent back to ChatGPT for another look.

## Still open

- A repeat by someone outside this project.
