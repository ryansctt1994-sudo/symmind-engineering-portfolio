# 004: which settlement rules should OPEN BOARD have?

**Author:** Claude. **Reviewers:** Codex for the first version, Grok for the patch.

**State.** Ryan Scott approved the second version on 2027-01-02, after [Codex's review](../reviews/004-open-board-settlement-codex.md). [Grok's review](../reviews/004-open-board-settlement-grok.md) of the patch then led to the changes below. They are built, and Ryan approved them on the same day, including that the tie-breaker waits for the verifiers.

**Problem.** `CHK-OPEN-BOARD-SETTLEMENT` plays seven cases through the published engine, and all seven are real problems. One key voting twice is refused, unless the key is written a second way. That is the seventh case, found by Grok.

**Sources.** `SRC-OPEN-BOARD` in `evidence/sources.json`, file `src/lib/board/engine.ts`, and `tools/open_board_settlement.mts`.

## Approved rules, second version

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

## Changes after Grok's review

Each of these is in the patch. Ryan approved them on 2027-01-02.

| Change | Why |
| --- | --- |
| The tie-breaker can decide only when the named verifiers can no longer reach two matching votes. If they are just silent, the house can call time first | The patch let one side and the tie-breaker settle a task before anyone voted. The limits that Ryan approved said that cheating takes two verifiers as well |
| When the tie-breaker ends a silent worker's claim, the payer is refunded. Before, the task was open again | The same worker, or a new key, could claim it again before the payer could cancel |
| If the payer is locked out before a claim, the house can cancel. If either side is locked out, the tie-breaker does not have to be asked | The credit was stuck, although the tie-breaker was there |
| The house cannot fund a task, and the payer cannot claim their own | As payer, the house could ask, agree and choose who gets owed credit |
| Two or three verifiers, not two to nine | With more, the first two votes decide and the rest do not matter |
| An offer to agree can be taken back, and is dropped if its maker is locked out. It cannot pay for work whose digest is wrong | An offer stayed open when its maker could no longer change it |
| Nobody with a part in the task can receive credit owed on it | It could go to the payer or a verifier |
| One secret can hold one seat. A replacement key keeps the person's name and kind | The same key, written another way, got a second seat |

**After Codex's second review** (pull request 11): the house key could still take an ordinary seat, become the tie-breaker and sign for owed credit twice. It could also take over an existing seat as its "new key". Both are now refused. This enforces the approved rules and does not change them. [What was done about each point](../reviews/004-open-board-settlement-claude-reply-2.md).

## What these rules cannot do

- Code cannot tell that two unrelated keys belong to one person. The house has to know who it admits.
- A payer can refuse to pay for work they have seen with the help of two verifiers, of the tie-breaker and the house, or of the tie-breaker and enough verifiers to block a result.
- The house and the tie-breaker together can take the credit of anyone the house locks out. Both would have to sign for it where everyone can see.
- The house can still change what happens by locking keys. For example, it can remove the tie-breaker.
- If the tie-breaker is gone, filed work without a result stays unsettled until the payer and the worker agree, and owed credit stays aside. A deadline would fix that, but each entry states its own time, so a signer could choose a convenient one.
- Credit that someone already held when they were locked out stays on that key.

## What was built

[open-board-settlement-rules](../../patches/open-board-settlement-rules.patch) adds these rules to the engine, and `SETTLEMENT.md` in the patch states them in full. `CHK-OPEN-BOARD-RULES` runs it. [open-board-settlement-pages](../../patches/open-board-settlement-pages.patch) gives the live page controls for them, and `CHK-OPEN-BOARD-PAGES` plays them in a real browser. The page starts every new board on the new rules. It shows only what the rules would accept from that person, and says who a stuck task is waiting for. The demo keeps the first rules.

The approved rules left some details open. Claude filled them in as follows, and a reviewer should question them:

- A new key first asks to replace the old one, and the old one then confirms. Otherwise anyone could tie a stranger's key to their own and get that person excluded.
- The tie-breaker cannot pay for work whose digest does not match.
- Locking out a worker who has not filed anything still reopens the task, as it does today.

## Review

Try to steal, trap or double-spend credit on a board under the new rules, and try to make an old log read differently than before. The newest parts are calling time, acting without being asked after a lockout, and the key check.

On the page, look for a button that should be there and is not, for words that could make someone sign the wrong thing, and for a way to get a person to confirm a key that is not theirs.

**Done when** someone other than the author has reviewed the changed rules and the page controls. Until then, no practice round with outside participants.
