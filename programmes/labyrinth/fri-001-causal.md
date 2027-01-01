# FRI-001 Causal Discovery Benchmark

<!-- generated:status -->
LABYRINTH · Research result awaiting independent review · Stage: Research experiment
<!-- /generated -->

## Problem

Several causal models can explain the same observations. Choosing the right experiment tells them apart; watching longer does not. This benchmark measures how much a deliberate choice of intervention helps over a random one.

## Architecture

```text
candidate causal models ─► posterior ─► choose the intervention with most expected information
          ▲                                             │
          └──────── update ◄──── simulated outcome ◄────┘
```

Arms: pattern matching, passive Bayesian updating, random interventions, and active choice.

## Implementation

One Python file with NumPy, recovered from the published HTML page by `tools/extract_fri001_source.py`. It runs 40 episodes (seeds 201 to 240), then separate tests for mechanisms outside the candidate set and for a changed mechanism.

## Test results

Every printed number matches the published page. The two active-choice results worth quoting are smaller effect-estimation error (0.009 against 0.072) and reaching 90% confidence more often (80% of episodes against 52%). The headline accuracy gap over random choice is only two episodes.

A [paired study](../../research/studies/fri-001-causal-paired/report.md) on new seeds, with its [protocol](../../research/studies/fri-001-causal-paired/protocol.md) committed first, settles that gap. Choosing wins by 10.1 points at the published setting. It also confirms the blind spot: nine shortcuts in ten go unnoticed.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-FRI001-CAUSAL`](../../evidence/evaluations/CHK-FRI001-CAUSAL.json) | Extract the benchmark source from the published page and run it | PASS | episodes 40; active 0.925; random 0.875; passive 0.25; shortcut missed min 0.85; shortcut missed max 0.975; factorized recovered pct 75; reset recovered pct 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-FRI001-PAIRED`](../../evidence/evaluations/CHK-FRI001-PAIRED.json) | Paired study on new seeds, following a protocol committed before the run; outcomes compared with the stored file | PASS | pairs 1,000; active 0.934; random 0.833; only active 154; only random 53; difference 0.101; interval low 0.0733; interval high 0.1283; settings with advantage 4; settings at least 5 points 3; calibration error 0.0113; false alarms 0.006; xor noticed 1.0; shortcut noticed 0.1017; outcomes identical 1 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-FRI001-CAUSAL`**: `FRI-001 (v1)_ Causal Discovery Benchmark.html`, SHA-256 `822b32ae0da0fe3cda70bc6807f0c1416618419da8a753575cac1349a10ac1f3`. Needs Python 3.12, numpy==2.3.5.

```sh
python tools/reproduce.py CHK-FRI001-CAUSAL --files DIR

# which runs:
python {tools}/extract_fri001_source.py source fri001_benchmark.py
mkdir -p 'artifacts/file_generation/ttl=63d/intermediate'
python fri001_benchmark.py
```

**`CHK-FRI001-PAIRED`**: `FRI-001 (v1)_ Causal Discovery Benchmark.html`, SHA-256 `822b32ae0da0fe3cda70bc6807f0c1416618419da8a753575cac1349a10ac1f3`. Needs Python 3.12, numpy==2.3.5.

```sh
python tools/reproduce.py CHK-FRI001-PAIRED --files DIR

# which runs:
python {tools}/extract_fri001_source.py source fri001_benchmark.py
python {tools}/fri001_paired_study.py fri001_benchmark.py out
cmp out/outcomes.csv {tools}/../research/studies/fri-001-causal-paired/outcomes.csv && echo OUTCOMES-IDENTICAL
```
<!-- /generated -->

## Limitations

- All episodes are synthetic: one family of four graphs, binary variables, known noise. Quote the paired study for the advantage, not the 40 published episodes.
- It misses a true mechanism that is not among its candidates in most episodes.
- The script crashes at the end unless a hard-coded output folder exists. The reproduction step creates it.
- **The ID is used twice.** The CATHEDRAL protected counter is also called FRI-001. This portfolio tells them apart by name.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own. The other FRI-001 is the [protected counter](../cathedral/fri-001-protected-counter.md).

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-CAUSAL-01` | Active intervention selection identified the right causal model in 92.5% of 40 episodes, against 87.5% for random interventions and 25% for passive observation. | 2, locally reproduced | `CHK-FRI001-CAUSAL` | 37 against 35 correct is a two-episode gap, too small on its own to separate active from random. CLM-CAUSAL-04 settles that with 1,000 new pairs. Synthetic models, one seed range. |
| `CLM-CAUSAL-02` | Negative result: when the true mechanism was a shortcut outside the candidate set, the methods failed to notice in 85% to 97.5% of episodes. | 2, locally reproduced | `CHK-FRI001-CAUSAL` | So a confident answer from this benchmark does not show that the right model was among the candidates. |
| `CLM-CAUSAL-03` | After a mechanism changed, revising only the affected part recovered within 10 steps in 75% of episodes; discarding everything never did. | 2, locally reproduced | `CHK-FRI001-CAUSAL` | One designed change in one model family. |
| `CLM-CAUSAL-04` | Choosing interventions beats picking them at random: 93.4% against 83.3% correct on 1,000 new paired episodes, a difference of 10.1 points (95% interval 7.3 to 12.8). The advantage also held in three harder settings. | 2, locally reproduced | `CHK-FRI001-PAIRED` | One family of four graphs with binary variables and exactly known noise. With more noise, an advantage below 5 points is not ruled out. The size differs between the four graphs. The protocol was committed before the run, but only the author's side saw that. |
| `CLM-CAUSAL-05` | Negative result: on 600 new episodes whose true mechanism was a shortcut outside the candidate set, the active method raised the alarm in only 10.2%. The protocol needed 80%. | 2, locally reproduced | `CHK-FRI001-PAIRED` | The same alarm caught every XOR mechanism, so it misses subtle departures, not all of them. |
| `CLM-CAUSAL-06` | When the true model is among the candidates, the active method's confidence is well calibrated: an expected calibration error of 1.1 points at the published setting. | 2, locally reproduced | `CHK-FRI001-PAIRED` | The method knows the exact noise level, which a real problem would not give it. |
<!-- /generated -->
