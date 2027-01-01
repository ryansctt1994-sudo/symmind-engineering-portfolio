# WEAVER OS

<!-- generated:status -->
WEAVER · Documented engineering output · Stage: Research prototype
<!-- /generated -->

## Problem

Across many experiments and repositories, something has to say which version counts and who may approve a change. `Weaver_Os` does this for the whole portfolio, and it treats its own documents as claims that need evidence too.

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

The mutation result carries more weight than the test count: each of 55 deliberate weakenings made at least one test fail. The demonstration accepts a valid request and refuses a forged and a replayed one.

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
| `CLM-WOS-01` | The signed-authority verifier, policy, replay and release tests pass, and every one of 55 deliberate weakenings of the verifier was caught. | 2, locally reproduced | `CHK-WEAVER-OS` | Mutations were written by the same author. The policy gate and signed-verifier adapter in the policy folder are still stubs. |
<!-- /generated -->
