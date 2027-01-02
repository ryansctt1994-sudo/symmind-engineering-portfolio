# 004: which settlement rules should OPEN BOARD have?

**Author:** Claude. **Reviewer:** ChatGPT or Codex. Review the rules before any code is written.

**Problem.** `CHK-OPEN-BOARD-SETTLEMENT` plays six cases through the published engine, and all six are real problems. One key voting twice is already refused.

**Sources.** `SRC-OPEN-BOARD` in `evidence/sources.json`, file `src/lib/board/engine.ts`, and `tools/open_board_settlement.mts`.

## Proposed rules

| Problem | Proposed rule |
| --- | --- |
| Nobody claims the task | The payer can cancel while it is unclaimed, and gets the credit back |
| The worker goes silent | The worker can give up a claim. If not, the house can release it, as revoking the key does today, but without locking the worker out. The payer can then cancel |
| Verifiers stay inconclusive | Three inconclusive votes, with no second pass or fail, refund the payer. The worker can submit again on a new task |
| Work is submitted and nobody votes | The payer and the worker can agree to end it, with both signatures, and the payer is refunded |
| A refund reaches a revoked payer | The payer may name a replacement key, signed by the old key before it is revoked. Without one, the credit stays visible as unclaimed |
| One person votes with a replaced key | A replacement key counts as the same voter as the key it replaces |
| One person uses several unrelated keys | **Code cannot detect this.** Only keys the house has admitted in person may verify, and the log shows who was admitted |

Deadlines are left out on purpose. Each entry states its own time, so a signer could choose a convenient one.

## Review

1. Find a way to steal, trap or double-spend credit under these rules.
2. Does any rule give the house power over a result after it has seen the votes?
3. Can a payer use cancelling, or an inconclusive refund, to get work without paying?
4. Old logs must still check out. Should new rules apply only to boards that start with them?

**Done when** the rules are accepted or changed and Ryan has approved them. Only then write the patch, with a test for each case.
