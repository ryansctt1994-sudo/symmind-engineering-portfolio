# Task 003 — WEAVER OS claim audit

**Disposition:** CLM-WOS-01 is supported for the pinned local suite and listed mutations, with deployment limits and a correction to the demo description. The dossier has one registered WEAVER OS claim.

Portfolio base `7d02c0ff53231ee4ab8d723b7a7291134be7a5d0f0686d7addebd40e501767cd`; Weaver_Os source `7b939a740c09a57938400bb340f02ce540fb5b3c` per `SRC-WEAVER-OS`. The proposal changes the portfolio only.

| Statement | Evidence at the source pin | Finding |
| --- | --- | --- |
| Signed authority, policy and replay checks | `packages/verifier/weaver_verifier/crypto.py:310` and `:599`; `tests/triadic_controls/test_crypto_verifier.py:140`, `:209`, `:227`, `:337`, `:405`; `tests/triadic_controls/test_sqlite_replay.py:16` | Supported for the tested verifier paths. |
| Registry rollback and replay boundaries | `docs/ENFORCED_VS_METADATA.md:102–111`; `tests/triadic_controls/test_registry_rollback.py:80`; `packages/runtime/weaver_runtime/replay_cache.py:79` and `:106` | Missing limits. The sequence store and root key are configuration dependencies. An in-memory cache does not survive restart. Revocation timestamps are metadata. |
| Policy gate and release scope | `policy/policy_gate.py:2`; `policy/signed_verifier_adapter.py:2`; `src/weaver_release_guard/provenance.py:83`; `tests/test_witness_rc1_state_adapter.py:24` | The policy files are stubs. A release manifest check and the presence of a release guard do not establish end-to-end deployment enforcement. The revised claim avoids implying that coverage. |
| Mutation detection | `tools/check_verifier_mutations.py:424–506` and `evidence/evaluations/CHK-WEAVER-OS.json` in the portfolio | The harness targets named mutations and requires assertion-level test failures. Collection errors and crashes are excluded. The result is specific to that list. |
| Demo rejects a replay | `demo/run_demo.sh:9–12` | Unsupported by this demo. It exercises an ordinary proposal, an authority failure, a record self-hash mismatch and a deferred promotion. The replay suite supplies separate rejection evidence. |
| Whole-portfolio enforcement | Repository registry and the component boundaries above | The repository is a portfolio reference. No inspected evidence establishes that every listed project routes protected effects through this verifier. |

Installed the locked development dependencies in an isolated Python 3.12.14 environment. Ran `python -m pytest -q` (828 passed) `python -m tools.check_verifier_mutations` (55/55 detected, exit 0), and `bash demo/run_demo.sh` (exit 0, ACCEPT / REJECT / REJECT / DEFER). This is a same-owner review.

The Jan 1 handoff documents that the 76-entry Library export is missing from the public portfolio. I found no R002 crosswalk or R003 qualification matrix by name in the pinned portfolio tree. The reported preexisting R002 crosswalk should be reconciled against that revision before import. This review had no access to its bytes and made no claim about the accuracy of its mapping counts.
