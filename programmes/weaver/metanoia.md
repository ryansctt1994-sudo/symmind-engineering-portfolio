# METANOIA (PHILOSOPHIA v0.7)

<!-- generated:status -->
WEAVER · Research result awaiting independent review · Stage: Research prototype
<!-- /generated -->

## Problem

Correcting one wrong fact is easy. Correcting everything that was concluded from it, and undoing a correction that turns out to be false, is harder. METANOIA measures each step separately in small worlds where the right answer is known.

## Architecture

```text
facts + evidence rank ─► dependency graph ─► conclusions (true / false / unknown)
        ▲                                         │
 reports, conflicts, withdrawals ─► hash-chained event log ─► replay
```

Four approaches are compared: never revise, patch the fact only, revise dependents, and revise by evidence with recovery.

## Implementation

Python standard library. An additive release on top of the v0.6 argument-mapping kit. Updates are checked against full recomputation, and a separately written exhaustive oracle scores the answers.

## Test results

The regenerated evaluation file is identical to the shipped one. The evidence-aware approach still accepted false reports from a trusted source; it recovered only after those reports were withdrawn.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-PHILOSOPHIA-METANOIA`](../../evidence/evaluations/CHK-PHILOSOPHIA-METANOIA.json) | Tests, then the revision benchmark regenerated and compared byte for byte | PASS | tests 118; benchmark identical 1 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-PHILOSOPHIA-METANOIA`**: `PHILOSOPHIA_v0.7_METANOIA.zip`, SHA-256 `0c030391be822cc3f774b9efd539d63792a022eaaa3e718aef5cc26d3288b4e6`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-PHILOSOPHIA-METANOIA --files DIR

# which runs:
# in PHILOSOPHIA_v0_7_METANOIA
python -m unittest discover -s tests
python -m philosophia metanoia-verify metanoia_evidence/EVALUATION_3692026.json
python scripts/check_trace_counts.py metanoia_evidence/EVALUATION_3692026.json
python -m philosophia metanoia-benchmark --out {work}/rerun.json --seed 3692026 --worlds-per-family 16 && cmp {work}/rerun.json metanoia_evidence/EVALUATION_3692026.json && echo BENCHMARK-IDENTICAL
```
<!-- /generated -->

## Limitations

- 96 synthetic worlds, same author, not blinded.
- Evidence ranks are given. Deciding how far to trust a source is not attempted.
- It says nothing about consciousness, understanding or language models.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own. The wider PHILOSOPHIA MAGNA programme is scholarly work and is listed in [PORTFOLIO.md](../../PORTFOLIO.md) as not yet evidenced here.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-META-01` | In 96 synthetic worlds, evidence-ranked revision updated every dependent belief and recovered from every withdrawn false report. Patching only the corrected fact updated none of the dependents. | 2, locally reproduced | `CHK-PHILOSOPHIA-METANOIA` | Small Boolean graphs by the same author, not blinded. Evidence ranks are supplied, not judged. Nothing is shown about language models or human understanding. |
<!-- /generated -->
