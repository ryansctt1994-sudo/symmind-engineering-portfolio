# GIE Kernel

<!-- generated:status -->
CATHEDRAL · Documented engineering output · Stage: Research prototype
<!-- /generated -->

## Problem

An approval that was valid once can be replayed later if the system forgets it was used, for example after a restore from backup. The kernel asks what outside help is needed to notice that, and what still goes wrong when that help fails.

## Architecture

```text
intent ─► kernel (policy, sequence, state digest) ─► signed checkpoint batch (Merkle root)
                                                          │
                                   monitor A ◄────────────┼────────────► monitor B
                                                          ▼
                                                  release only if continuous
```

The kernel trusts its own key and at least one honest monitor.

## Implementation

Python package `gie/`: `kernel.py` and `hardened.py` for the local rules, `continuity.py` and `distributed.py` for checkpoints and monitors, `transparency.py` and `rekor.py` for a Sigstore-style log, and `model_v04.py` for an exhaustive finite model.

## Test results

Two results matter more than the pass count. With one honest monitor the model has no double release. With both compromised it has 16, and a test confirms that rolling back every freshness store lets an approval be used twice. The project reports both as known limits.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-GIE-KERNEL`](../../evidence/evaluations/CHK-GIE-KERNEL.json) | Governed intelligence kernel tests and the finite distributed model | PASS | tests passed 148; model states one honest 1,032; double release one honest 0; double release none honest 16 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-GIE-KERNEL`**: [V.-G.-I-](https://github.com/ryansctt1994-sudo/V.-G.-I-), commit `6df387ccfd7dcc924b37353c2895bd0c1fdd6abb`. Needs Python 3.12, pytest, cryptography==46.0.4.

```sh
python tools/reproduce.py CHK-GIE-KERNEL

# which runs:
python -m pytest -q -W ignore::ResourceWarning
python -m gie.model_v04
```
<!-- /generated -->

## Limitations

- Transparency-log tests use a synthetic log. An attempt to reach the public one failed, and nothing was published.
- The model covers a small finite abstraction, not the code.
- The repository has no licence file, so others have no stated right to reuse it.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-GIE-01` | The kernel's tests pass, covering signed checkpoints, witness continuity, replay refusal and recovery. | 2, locally reproduced | `CHK-GIE-KERNEL` | Same-author tests against synthetic logs. One of the 148 tests runs only as root and is skipped otherwise. Nothing has been published to a live transparency log. |
| `CLM-GIE-02` | Known limit, tested on purpose: if every freshness store is rolled back together, an approval can be used twice. In the finite model, two compromised monitors also allow a double release; with one honest monitor there are none. | 2, locally reproduced | `CHK-GIE-KERNEL` | Protection depends on at least one honest monitor, which the software cannot provide by itself. |
<!-- /generated -->
