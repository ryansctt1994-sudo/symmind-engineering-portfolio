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

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-FRI001-CAUSAL`](../../evidence/evaluations/CHK-FRI001-CAUSAL.json) | Extract the benchmark source from the published page and run it | PASS | episodes 40; active 0.925; random 0.875; passive 0.25; shortcut missed min 0.85; shortcut missed max 0.975; factorized recovered pct 75; reset recovered pct 0 | 2027-01-01, Python 3.12.3 |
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
<!-- /generated -->

## Limitations

- 40 synthetic episodes. The gap between 92.5% and 87.5% should not be presented as established.
- It misses a true mechanism that is not among its candidates in most episodes.
- The script crashes at the end unless a hard-coded output folder exists. The reproduction step creates it.
- **The ID is used twice.** The CATHEDRAL protected counter is also called FRI-001.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own. The other FRI-001 is the [protected counter](../cathedral/fri-001-protected-counter.md).

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-CAUSAL-01` | Active intervention selection identified the right causal model in 92.5% of 40 episodes, against 87.5% for random interventions and 25% for passive observation. | 2, locally reproduced | `CHK-FRI001-CAUSAL` | 37 against 35 correct is a two-episode gap, too small to separate active from random on accuracy. The clear result is that intervening beats watching. Synthetic models, one seed range. |
| `CLM-CAUSAL-02` | Negative result: when the true mechanism was a shortcut outside the candidate set, the methods failed to notice in 85% to 97.5% of episodes. | 2, locally reproduced | `CHK-FRI001-CAUSAL` | So a confident answer from this benchmark does not show that the right model was among the candidates. |
| `CLM-CAUSAL-03` | After a mechanism changed, revising only the affected part recovered within 10 steps in 75% of episodes; discarding everything never did. | 2, locally reproduced | `CHK-FRI001-CAUSAL` | One designed change in one model family. |
<!-- /generated -->
