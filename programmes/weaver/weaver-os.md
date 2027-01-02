# WEAVER OS

<!-- generated:status -->
WEAVER · Documented engineering output · Stage: Research prototype
<!-- /generated -->

## Problem

Across many experiments and repositories, researchers need a record of source versions and rules for approving changes. `Weaver_Os` provides a portfolio reference, plus verifier and runtime components for the paths that integrate them.

## Architecture

```text
contracts (JSON schemas) ─► verifier (signatures, roles, quorum, scope, expiry, registry rollback)
                                   │
runtime (gate, ledger, replay) ◄───┤
                                   └─► release guard · mutation check · signed receipts
```

Two rules shape the design: architecture is not authority, and capability is not authorization.

## Implementation

Python packages in `packages/contracts`, `packages/runtime` and `packages/verifier`, with a release guard in `src/`. `docs/ENFORCED_VS_METADATA.md` lists, field by field, what the code enforces and what is only recorded. `tools/check_verifier_mutations.py` weakens the verifier in known ways and confirms the tests notice.

## Test results

Each of the 55 listed verifier mutations made its designated test fail. The demonstration accepts an ordinary commit, rejects an invalid authority example and a record with a self-hash mismatch, and defers a promotion that lacks steward authorization. Replay rejection is exercised separately by the replay tests.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-WEAVER-OS`](../../evidence/evaluations/CHK-WEAVER-OS.json) | Verifier, policy, replay and release tests, then the verifier mutation check and demo | PASS | tests passed 828; mutations 55; mutations detected 55 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-WEAVER-OS`**: [Weaver_Os](https://github.com/ryansctt1994-sudo/Weaver_Os), commit `7b939a740c09a57938400bb340f02ce540fb5b3c`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-WEAVER-OS

# which runs:
pip install -q -c requirements-ci.lock -e '.[dev]'
pytest -q
python -m tools.check_verifier_mutations
bash demo/run_demo.sh
```
<!-- /generated -->

## Limitations

- `policy/policy_gate.py` and the signed-verifier adapter are stubs.
- The SHA-256 list in `audit-package/` is a placeholder.
- Its repository registry was last updated on 2026-10-06 and lists 73 repositories. There are now more.
- Passing its own CI is not independent reproduction, as its status page also says.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own. `Weaver_Os` remains the portfolio's anchor. This index defers to it.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-WOS-01` | At the pinned revision, the recorded local suite passed 828 tests, including verifier, policy and replay checks. All 55 listed verifier mutations were detected by their designated tests. | 2, locally reproduced | `CHK-WEAVER-OS` | The author selected the mutations and tests. The policy gate and signed-verifier adapter under policy/ are stubs. Registry rollback checks require a configured sequence store and root key. In-memory replay protection is local to that cache and does not survive restart. These checks do not qualify a deployed enforcement boundary. |
<!-- /generated -->
