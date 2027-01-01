# Authority Spine and Protected Commit

<!-- generated:status -->
CATHEDRAL · Flagship · Documented engineering output · Stage: Research prototype
<!-- /generated -->

## Problem

Software agents propose actions, and something has to decide which ones happen. Checking permission first and acting afterwards leaves a gap in which the permission can expire, be reused, or be applied to a different action. This component closes that gap for one resource: the check and the effect happen in the same transaction.

## Architecture

```text
proposal ─► canonical JSON ─► digest ─┐
issuer ──► signed grant (Ed25519) ────┤
                                      ▼
                     owner, in one SQLite transaction
                     check grant · apply change · use up grant · journal · outbox
                                      │
                                      ▼
                     PREPARED ─► DISPATCHED ─► CONFIRMED
                                      └──────► UNKNOWN_EFFECT ─► observed later
```

The trust boundary is the process that owns the database. Callers can propose anything; only a grant signed by a known issuer changes state. A local commit is never treated as proof that something happened outside.

## Implementation

Python, in `core/authority/`:

- `protected_commit.py` holds the owner, grant checks, transaction and external-effect states.
- `gate.py` is the uncertainty gate. Every path that is not an explicit pass is a veto, including a failure to record the decision.
- `replay.py` keeps used nonces across restarts and between processes.
- `canonical.py` and `receipts.py` implement RFC 8785 canonical JSON and receipts.
- `runtime/claude_code_gate/` applies the same gate to coding-agent tool calls.

## Test results

The tests cover forged, altered, expired and replayed grants, transaction failure, concurrent processes competing for one nonce, and overrides moved to another request. Each demonstration writes evidence files that its own separate script then checks.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-AUTHORITY-SPINE`](../../evidence/evaluations/CHK-AUTHORITY-SPINE.json) | Authority, grant, replay, gate and protected-commit tests | PASS | tests passed 390 | 2027-01-01, Python 3.12.3 |
| [`CHK-AUTHORITY-DEMOS`](../../evidence/evaluations/CHK-AUTHORITY-DEMOS.json) | Three demonstrations, each run and then checked by its own verifier | PASS | demos verified 3 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-AUTHORITY-SPINE`**: [Weaver--Cathedral-](https://github.com/ryansctt1994-sudo/Weaver--Cathedral-), commit `8e420395c1d19e4e3e421efb4f403a16c2dafb0f`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-AUTHORITY-SPINE

# which runs:
pip install -q -e '.[dev]'
pytest -q
```

**`CHK-AUTHORITY-DEMOS`**: [Weaver--Cathedral-](https://github.com/ryansctt1994-sudo/Weaver--Cathedral-), commit `8e420395c1d19e4e3e421efb4f403a16c2dafb0f`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-AUTHORITY-DEMOS

# which runs:
pip install -q -e '.[dev]'
python forge/demos/authority_spine_001/scripts/bundle.py {work}/a && python forge/demos/authority_spine_001/scripts/verify_bundle.py {work}/a && echo DEMO-VERIFIED
python forge/demos/protected_effect_001/run.py {work}/protected_effect_001 && python forge/demos/protected_effect_001/verify.py {work}/protected_effect_001 && echo DEMO-VERIFIED
python forge/demos/external_effect_001/run.py {work}/external_effect_001 && python forge/demos/external_effect_001/verify.py {work}/external_effect_001 && echo DEMO-VERIFIED
```
<!-- /generated -->

## Limitations

- One counter on one host. There is no operating-system isolation between the caller and the owner.
- The demonstration keys are public fixtures.
- The repository gives itself no production authority and names `Weaver_Os` as the primary repository.
- The uncertainty figure is supplied from outside and is trusted as given.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-SPINE-01` | The protected counter changes only with a valid, unexpired, single-use grant bound to that exact proposal. The state change, the used grant, the journal entry and the stored result commit in one SQLite transaction. | 2, locally reproduced | `CHK-AUTHORITY-SPINE`, `CHK-AUTHORITY-DEMOS` | One counter, one process, one host. Anyone who can write the database file or read the keys is outside the model. |
| `CLM-SPINE-02` | Retrying an operation does not repeat its effect, and a lost acknowledgement is recorded as unknown until an observation settles it. | 2, locally reproduced | `CHK-AUTHORITY-DEMOS` | The remote service is simulated. Nothing is shown about a real provider. |
| `CLM-SPINE-03` | The uncertainty gate has no disabled mode: missing, malformed or excessive uncertainty is vetoed, and an operator override works once, for one request. | 2, locally reproduced | `CHK-AUTHORITY-SPINE` | The caller supplies the uncertainty figure; the gate cannot tell whether it is honest. |
<!-- /generated -->
