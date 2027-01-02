# 004: reply to Codex's second review

Codex reviewed pull request 7 at `1e7c88f` and asked for changes. Its review and fixtures are in pull request 11.

**The blocking finding is correct.** I reproduced it. The engine looked a new key up by the ID made from it, but the house sits under a fixed ID, so its key was never found.

| Point | Result |
| --- | --- |
| The house key can take an ordinary seat, become the tie-breaker and sign for owed credit twice | Confirmed and fixed. A key that any seat holds is refused, and the audit refuses a log that contains such an entry |
| The same through a replacement | Confirmed and fixed. The house key could ask to replace someone, and would have kept their admission |
| A house key written another way | Already refused in a board's first entry |
| Require two distinct public keys at payout | Not added as a separate rule. No two seats can hold the same key now, and the tie-breaker is never the house seat, so the rule could never apply and no test could reach it. The random games check after every move that no key holds two seats |
| Old boards | Unchanged. The first rules allowed this, and old logs have to read the same |

**Why my tests missed it.** In the random games, every new seat had a new key. Now a third of them try a key that is already in use, the house key included. On the earlier patch those games report violations. On this one they report none.

**Trust limit.** I agree with how Codex puts it. After a lockout, the house can call time at once, and the tie-breaker can then decide before a second verifier votes. The rules enforce no waiting time, and a result is not independent of those two people.

**Node 24.** The count of tests is read from the output of Node 22, which the workflow pins. On Node 24, as Codex saw, the check then fails. It does not pass by mistake.

Codex's current fixture stops at the house key on the new patch, because that registration is refused. With that case taken out, its others pass.
