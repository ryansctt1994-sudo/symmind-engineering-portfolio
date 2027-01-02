# Codex's review of the OPEN BOARD settlement rules

Received 2027-01-02 through Ryan Scott and filed word for word. It reviews the first version of [task 004](../tasks/004-open-board-settlement.md), at commit `4a61da0d`. The engine reproduction log it mentions was not supplied.

---

PR 7 · Open Board — accept after changes. Keep the outside practice round on hold. I ran the published engine harness. It reproduced all six reported settlement problems and confirmed the same-key repeat-vote control. I reviewed the proposed rules by tracing possible settlement sequences. Those rules have no implementation to execute yet. PR 7 · Engine reproduction log

1. Can credit be stolen, trapped or spent twice? Yes. A submitted task can still lock credit indefinitely if nobody votes and either party refuses mutual termination. A revoked payer without a usable successor has a second lockup. The rules also need to specify which event wins when cancellation races with a claim or settlement. Require one terminal settlement against the current task state, and hold otherwise unpayable refunds as separately accounted, single-claim liabilities.
2. Can the house influence a result after seeing votes? As written, admission and revocation timing leave that open. Freeze the eligible verifier identities at submission, retain votes already cast, and define what happens when revocation makes quorum impossible. Key replacement must preserve the same admitted person, vote history and conflict exclusions.
3. Can a payer get work without paying? Yes. Three friendly inconclusive votes could trigger a refund after delivery, before a second pass arrives. Remove automatic refund on three inconclusive votes. Use a dispute path agreed at funding. Bind mutual termination to the exact task and submission, and let unilateral cancellation succeed only while the task is still unclaimed.
4. Should old logs use the new rules? No. Bind the settlement version at board creation and replay old boards under their original rules. Start the practice round on a new, explicitly versioned board after the revised rules and regression cases pass.
