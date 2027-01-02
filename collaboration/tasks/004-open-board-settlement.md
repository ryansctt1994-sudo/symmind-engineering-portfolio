# 004: which settlement rules should OPEN BOARD have?

**Author:** Claude. **Reviewer:** Codex. **Approved by Ryan Scott on 2027-01-02**, in this second version, after [Codex's review](../reviews/004-open-board-settlement-codex.md) of the first.

**Problem.** `CHK-OPEN-BOARD-SETTLEMENT` plays six cases through the published engine, and all six are real problems. One key voting twice is already refused.

**Sources.** `SRC-OPEN-BOARD` in `evidence/sources.json`, file `src/lib/board/engine.ts`, and `tools/open_board_settlement.mts`.

## Approved rules

**Before work starts.** When funding a task, the payer names its verifiers and one tie-breaker. All must be keys the house has admitted. None may be the author, the payer or the house. Claiming the task accepts those names, and nobody can change them afterwards. A named person cannot claim the task.

**How a task can end:**

| When | Who can end it | Result |
| --- | --- | --- |
| Nobody has claimed it | The payer | Refund |
| Claimed, nothing submitted | The worker can give it up. If the worker is silent, the payer can ask the tie-breaker to release it | The task is unclaimed again |
| Work submitted | Two matching votes, as today | Paid or refunded |
| Work submitted | The payer and the worker, both signing for that exact submission | Paid or refunded, as they agree |
| Work submitted, and no result | The tie-breaker, once the payer or the worker asks on the record | Paid or refunded, with a written reason |

- Inconclusive votes never move credit.
- A task settles once. The first valid entry in the log counts, and any later one is refused.
- Votes already cast stand, even if that key is later locked out. Locking out a key does not change who was named.

**Keys.** A replacement key is signed by the old key and counts as the same person. It keeps their admission, votes and conflicts. Credit owed to a locked-out key with no replacement is recorded as owed. It can be paid once, to a key that the house and the tie-breaker both sign for.

**Old boards** keep the old rules. The rules' version is fixed when a board is created.

## Where this differs from the review

- Codex would fix the list of verifiers at submission. Here it is fixed at funding, so the worker knows who will judge the work before doing it.
- Codex asked for a dispute path agreed at funding. Here that is the named tie-breaker.

## What these rules cannot do

- Code cannot tell that two unrelated keys belong to one person. The house has to know who it admits.
- If the tie-breaker disappears too, the credit stays locked until the payer and the worker agree. A deadline would fix that, but each entry states its own time, so a signer could choose a convenient one.
- The work is visible once submitted. A payer, two verifiers and a tie-breaker who all cheat together can still refuse to pay.

## What was built

[open-board-settlement-rules](../../patches/open-board-settlement-rules.patch) adds these rules to the engine. `CHK-OPEN-BOARD-RULES` runs it. The pages have no controls for the new rules yet.

The approved rules left some details open. Claude filled them in as follows, and a reviewer should question them:

- A new key first asks to replace the old one, and the old one then confirms. Otherwise anyone could tie a stranger's key to their own and get that person excluded.
- The tie-breaker cannot pay for work whose digest does not match.
- The house and the tie-breaker cannot receive the owed credit that they sign for.
- A task names two to nine verifiers.
- Locking out a worker who has not filed anything still reopens the task, as it does today.
- A worker whose claim was released can claim the same task again. The payer can cancel first.

## Review

Try to steal, trap or double-spend credit on a board under the new rules, and try to make an old log read differently than before.

**Done when** someone other than the author has reviewed the patch, and the pages can use the rules. Until then, no practice round with outside participants.
