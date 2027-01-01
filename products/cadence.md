# CADENCE Gold Miner v0.2

<!-- generated:status -->
PRODUCTS · Documented engineering output · Stage: Prototype
<!-- /generated -->

## Problem

Artists often record several takes and lose the best moment among them. CADENCE listens for phrases, repeated motifs, timing and energy, and suggests where to listen first.

## Architecture

```text
Spark ─► Capture (three takes) ─► Shape ─► Select
              │
              └─► browser audio ─► phrases · pitch · onsets ─► scoring ─► suggestions ─► the artist decides
```

Audio stays on the local computer.

## Implementation

`take_analyzer.py` is the reference scorer: phrases split at silences over 350 ms, motif similarity independent of key, and timing steadiness reported separately from lead or drag. `studio/` is the browser recorder, which extracts features in JavaScript.

## Test results

The Python scorer behaves as specified on generated signals. The browser page was checked for syntax and required elements, not used with a microphone.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-CADENCE`](../evidence/evaluations/CHK-CADENCE.json) | Package verification: 21 Python tests plus profile, UI and syntax checks | PASS | tests 21; checks true 8; checks false 0 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-CADENCE`**: `cadence-brother-mentor-v0.2.zip`, SHA-256 `b06cf9e56c6add3bb66678b457caabcbc09a929b18aa166daf832158ddb37d49`. Needs Python 3.12, node.

```sh
python tools/reproduce.py CHK-CADENCE --files DIR

# which runs:
# in cadence-brother-mentor-v0.2
python verify.py
```
<!-- /generated -->

## Limitations

- Accuracy on real singing has not been measured.
- The browser uses a simpler pitch detector than the Python reference, and the two have not been compared on the same audio.
- No export to audio workstations has been tested.
- A high score means "listen here first". It does not measure quality.
- The mentor profile is an unofficial study inspired by a real artist. It clones no voice and implies no endorsement.

## Evidence

Levels are defined in [GOVERNANCE.md](../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-CAD-01` | The analyzer finds phrases, repeated motifs, timing and hook candidates deterministically on synthetic takes. | 2, locally reproduced | `CHK-CADENCE` | Synthetic signals only. |
| `CLM-CAD-02` | The browser studio records three takes and shows suggested sections. | 1, implemented | none | Not tested here with a microphone, a real voice or an audio workstation. Accuracy on real vocals is unknown. |
<!-- /generated -->
