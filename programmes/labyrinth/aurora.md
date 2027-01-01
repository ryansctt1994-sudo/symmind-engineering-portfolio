# AURORA R009 and EGAR

<!-- generated:status -->
LABYRINTH · Research result awaiting independent review · Stage: Research experiment
<!-- /generated -->

## Problem

When several information sources agree, that can mean they are right or that they share a mistake. AURORA studies when to pay for an independent audit, and how much each policy gains after its cost.

## Architecture

```text
channels ─► estimate ─► act
   │            │
   └ disagree? ─┴─► audit policy (never · on disagreement · fixed rate · both · adaptive) ─► correct
```

Nine regimes, including bias shared by every channel and a case that cannot be detected from observations at all.

## Implementation

`experiment.py` runs 40 seeds, nine regimes and eleven policies under a hashed, locked protocol, and `verify.py` checks the stored results against it. The EGAR continuation adds an equal-information comparison (9,216 rows) with three negative controls, and an adapter with its own tests.

## Test results

The practical finding is negative: agreement-based triggers are nearly blind to shared bias, and the best policy's advantage over the next is under 0.001. The two earlier gates raised false alarms in 62.2% of cases and lost to having no gate.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-AURORA-R009`](../../evidence/evaluations/CHK-AURORA-R009.json) | Full rerun compared with shipped results, then the package verifier and tests | PASS | tests 4; sample identical 1; silent bias recall hybrid 0.0597; silent bias recall disagreement 0.0208; net value hybrid 0.69898; net value disagreement 0.69827; values compared 429; values different 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-EGAR-AURORA-003`](../../evidence/evaluations/CHK-EGAR-AURORA-003.json) | Equal-information comparison rerun, output hashes, negative controls and adapter tests | PASS | integration tests 37; rows 9,216; outputs identical 3 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-AURORA-R009`**: `AURORA_R009_research_package.zip`, SHA-256 `e629cc97a50c61aa12f7a4011d2df1ffac0844a36f22ad253a4bcd3546e7b22a`. Needs Python 3.12, numpy==2.3.5.

```sh
python tools/reproduce.py CHK-AURORA-R009 --files DIR

# which runs:
# in AURORA_R009
sha256sum -c --quiet MANIFEST.sha256
cp runs_sample.csv {work}/shipped.csv
python experiment.py
cmp runs_sample.csv {work}/shipped.csv && echo SAMPLE-IDENTICAL
python verify.py
python -W ignore -m unittest discover -s tests
python -c "import json;r=json.load(open('results.json'));s=r['silent_correlated_bias'];o=r['overall'];print('RECALL hybrid',s['hybrid_eps_plus_disagreement']['bias_recall']);print('RECALL disagreement',s['disagreement_probe']['bias_recall']);print('NET hybrid',o['hybrid_eps_plus_disagreement']['mean_net_value']);print('NET disagreement',o['disagreement_probe']['mean_net_value'])"
```

**`CHK-EGAR-AURORA-003`**: `LABYRINTH_EGAR_AURORA_CONTINUATION_003.zip`, SHA-256 `f598d79b652812fefb963057a5b4c1a5bd19ac6605ea49c36668caf768a38b10`. Needs Python 3.12, numpy==2.3.5.

```sh
python tools/reproduce.py CHK-EGAR-AURORA-003 --files DIR

# which runs:
# in integration
PYTHONPATH=src:. python -B -m unittest discover -s tests
# in benchmark
python -B study.py
python -B check.py
python -B test_negative.py
sha256sum -c ../evidence/AURORA_OUTPUTS.sha256
```
<!-- /generated -->

## Limitations

- Everything is simulated, including the audit and its price.
- The best policy depends on that price. A different cost could reorder the results.
- The reruns matched the stored results except for running time.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-AURORA-01` | When all channels shared a silent bias, audits triggered only by disagreement caught 2.1% of it. Adding a small rate of random audits raised that to 6.0%. | 2, locally reproduced | `CHK-AURORA-R009` | Simulated channels and bias. Nothing agrees or disagrees when every source is wrong together, so some outside evidence is always needed. |
| `CLM-AURORA-02` | Negative result: the hybrid rule led on net value by less than 0.001, and an ungated baseline beat both earlier gates. | 2, locally reproduced | `CHK-AURORA-R009` | A difference this small has no practical weight. It depends on the chosen audit cost. |
| `CLM-AURORA-03` | In the equal-information comparison, no method recovered a hidden shift when every channel carried the same bias. | 2, locally reproduced | `CHK-EGAR-AURORA-003` | Synthetic study written by the same author. |
<!-- /generated -->
