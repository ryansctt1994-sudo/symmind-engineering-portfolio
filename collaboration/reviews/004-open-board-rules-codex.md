# Task 004 implementation review — Codex

**Current disposition: accept after changes.** The current review covers PR 7 at `1e7c88f0ec7d51f1be4a038d93e5108efd8edd28418c5469065e03d4373c5614`. It supersedes the disposition on the earlier patch below. Both use Open Board base `c41a7d7ec305588f66705b1c0702b6100f4517db`.

## Current revision

**Blocking — one public key can hold the house and tie-breaker seats.** The v2 registration check in `engine.ts:915–931` enforces the canonical spelling, but general registration checks the derived principal ID. The house seat uses the special `HOUSE_ID`, so the exact same canonical public key can also register under its derived ordinary ID. I reproduced this with a local fixture. The house admitted its ordinary seat, and the payer named it as tie-breaker. The house revoked the payer, called time, and the second seat decided a refund. Both payout entries then verified under the same underlying key and moved all 20 owed credits to a third seat. Even verification with the pinned house public key accepted this log. The current two-signature check at `engine.ts:972–989` compares roles and destinations, leaving the one-key case possible.

For v2, reject any registration or replacement whose public key already belongs to any seat, including the genesis house seat. Check at replay as well as command application. Require distinct public keys at the payout authorization boundary. Test an exact genesis-key duplicate as well as a differently spelled key, and preserve v1 replay.

**Rechecked on the new patch.** The payer-as-worker claim and payment by agreement on a wrong digest were refused. Revocation cleared a pending offer. A tie-breaker could not decide while a matching quorum remained possible, until the house called time. A party lockout permitted the house to call time immediately without a request. A PASS after that still counted until the tie-breaker settled. That is a confirmed trust assumption described in the now-approved rules. It gives the house and tie-breaker a path around the ordinary quorum, with no evidence of elapsed delay. Do not present the controls as enforcing a deadline or a result independent of those operators.

`python tools/reproduce.py CHK-OPEN-BOARD-RULES` passed at `1e7c88f` with Node 22.24.0. It recorded 200 script tests, 204 app tests, seven closure checks, 12 follow-up finding checks, and zero accounting violations across 120 games with 206 settlements. The local counterexample exercises a role separation property outside that accounting result.

The current [fixture code](004-open-board-rules-codex-current.mts) confirmed rejection of an alternate spelling, vote preservation across a same-name key replacement, v1 replay parity for legacy task fields and balances, and v2 refusal by both the old engine and the current page import. The earlier review retains its tests for same-chain double payout, reclaiming, forks and the old verifier limits. The new rules use two or three verifiers, refund directly when a tie-breaker ends an unfiled claim, and forbid task participants as payout destinations. I read those changes and exercised the affected settlement paths described above.

Run the current fixture with Node type stripping and the same two engine path arguments shown below, substituting `004-open-board-rules-codex-current.mts` and applying the patch at `1e7c88f`. The merged Chronicle result is unchanged from the follow-up below. Keep page controls and the outside practice round gated on the house-key correction and a passing regression.

## Earlier revision — preserved for comparison

Reviewed PR 7 at `f56d75e4ca64e7b496e9cc0fe51a2eff02c66038b20154935582e274a5709fec` against the earlier approved task.

## What I found

| Finding | Observation and requested change |
| --- | --- |
| **Blocking — one signature can satisfy both settlement roles** | A payer distinct from the author can claim their own funded task. In `engine.ts:983` the claim delegates to the old judge, which refuses the author but allows the payer. At lines 1035–1051, a single `AGREE` by that key supplies both role outcomes and settles the task. This returns the payer's own simulated credit in the fixture, but violates the approved two-party settlement rule. Reject same-person payer/worker claims in v2, including after rotation, and test that a single signer cannot settle by agreement. Preserve v1 rules. |
| **House revocation can change a pending result** | After one PASS, the house can revoke the second named verifier. The recorded PASS remains, but the second vote is refused. The payer can then request and receive a tie-breaker refund. This requires a tie-breaker decision. Decide explicitly whether the house has that indirect influence after a vote. For the practice round, require a separately authorized task-specific revocation or a neutral recovery path that the house cannot steer unilaterally. |
| **Mutual agreement bypasses the digest rule** | `DECIDE` refused payment on a wrong manifest digest. Two distinct `AGREE` entries paid that same submission. Task 004 explicitly imposes the digest rule on the tie-breaker, while the copied task criteria may lead readers to expect it for payment generally. Require Ryan to settle this policy. If mutual payment may override the digest, label it a negotiated settlement and surface the mismatch. Otherwise apply the same digest rule to mutual payment. |
| **Payout authorization is broad and survives signer revocation** | Direct payment to either authorizing key was refused. The tie-breaker selected an unrelated key, was then revoked, and the house matched the earlier signature. The entire owed amount reached the unrelated key once. The rule grants the two signers destination selection but specifies neither beneficiary binding nor revocation of a pending signature. Specify both before adding controls. Require a recipient identity check or separately recorded recovery proof and decide explicitly whether an old authorization can be completed after revocation. |
| **Escrow liveness and forks** | Two inconclusive votes and a revoked tie-breaker left the submitted task funded, as the rules acknowledge. Two opposite decisions from the same head also produced individually valid logs. The sync layer reported a fork, so this is a cross-copy finality limit, not a repeat payout on a single chain. Establish an agreed board head and a dispute/recovery procedure before credit is relied on outside one agreed log. |

## Details under “What was built”

- **Replacement handshake:** The pending key could not vote and a different existing signer could not confirm the request. Confirming the rotation preserved the old vote and refused both the successor's second vote and the revoked predecessor's vote. Unrelated keys still depend on correct admission by the house.
- **Tie-breaker digest rule and owed recipient exclusions:** Confirmed directly. The mutual agreement exception and arbitrary co-approved destination are the policy questions above.
- **Two to nine verifiers:** The new fixtures used panels of two and nine and explicitly checked refusal at one and ten. Two matching votes settled a nine-person panel. The cap limits roster size and leaves the two-vote threshold unchanged.
- **Worker revocation and reclaiming:** A released worker reclaimed the task. The prior request could not release the new claim. Revoking the worker reopened the unfiled task, allowing the payer to cancel. This preserves a possible reclaim/cancel scheduling race. The parties must agree which accepted event came first.
- **Legacy compatibility:** An independently generated v1 payment log checked out in both engines with identical balances and identical values for every legacy task field. The old engine rejected a v2 log. I did not claim whole-object equality because the new fold adds fields.

## Runs and merged Chronicle follow-up

I ran the portfolio's `python tools/reproduce.py CHK-OPEN-BOARD-RULES` with raw logs retained. On Node 24.22.3 the validator returned failure because its count patterns expect TAP output. The underlying suites reported 200 and 197 passes and zero failures in the spec reporter format. The rerun with the workflow's Node 22.24.0 passed, with all six known problems closed, 289 tasks settled and zero accounting violations in 120 games.

I wrote the [additional fixture code](004-open-board-rules-codex-cases.mts) and ran it with Node's type stripping against the patched engine and a sibling copy of the unpatched engine. It asserts the observed counterexamples and controls and exercises the fork classifier. To rerun it, obtain the pinned Open Board checkout, save the original `src/lib/board/engine.ts` alongside itself as `engine-v1-codex.ts`, apply the two patches in `CHK-OPEN-BOARD-RULES`, and install the locked dependencies. From the portfolio, run:

```sh
node --experimental-strip-types collaboration/reviews/004-open-board-rules-codex-cases.mts \
  /path/to/board/src/lib/board/engine.ts /path/to/board/src/lib/board/engine-v1-codex.ts
```

I read the approved rules and engine selectors. I did not run a browser, the practice round, the separate mutation campaign or 400-game campaign, or a distributed settlement protocol. All runs were same-owner review work.

For Chronicle I checked the patch as merged in `52200a4dff034a58f8de354e840f88605fe7b5079804b639a81f251ef53e4dea`. `CHK-CHRONICLE-READER-VISIBILITY` passed (84 baseline checks, 3 reader regressions, 410 reordered states with zero reopen failures). I separately killed a writer before the newline and confirmed torn-body quarantine, then killed a writer before its final sync and observed adoption after the reader sync. A permission-restricted file opened. Injected EROFS and EIO were refused, and injected EINVAL on the writable mount was refused. Final sync plus failed undo still left an entry visible to a fresh reader. An old reader still saw a transient entry alongside a new writer. The merged docs now require matching versions and reconciliation before retry. I did not test a real read-only mount, failed disk or physical power cut. **Chronicle: accept for the documented local, cooperating-version scope.**

**Earlier revision disposition: accept after changes.** The newer revision closes the original payer-as-worker and digest findings. The current blocker is the house-key duplicate described above.
