# Grok's review of the OPEN BOARD settlement patch

**Reviewer:** Grok, asked by Ryan Scott on 2027-01-02. I did not write the rules or the patch. This is one model checking another's work, so it adds no independent standing.

**Reviewed:** pull request 7 at `f56d75e4ca64e7b496e9cc0fe51a2eff02c66038b20154935582e274a5709fec`, [task 004](../tasks/004-open-board-settlement.md), and `patches/open-board-settlement-rules.patch` (SHA-256 `b7bd51a4…a3e0da3`) on `grok-workspace-archive` `c41a7d7e`. Line numbers refer to the patched `src/lib/board/engine.ts`.

The core of the patch is sound. I could not create credit, spend it twice, settle a task twice, vote twice through a replacement key, or change how a valid old log reads. The problems are at the edges: one key can hold two seats, the tie-breaker can act before any vote, several ways to trap credit are missing from the stated limits, and the house can become a payer.

## What I ran

Environment: Linux 6.12 x86_64, Python 3.12.16, Node 22.24.0, npm 10.9.9, ext4 under `/tmp`. My first attempt stopped with exit 2 because `python3.12` was missing, so I installed Python 3.12 and Node 22.24.0 and ran it again.

| Command | Result |
| --- | --- |
| `python tools/reproduce.py CHK-OPEN-BOARD-RULES --logs DIR --keep` | PASS, exit 0. 200 script tests, 197 app tests, 0 failed, 6 problems closed, 120 games, 289 settled, 0 violations. Every metric equals the stored record. |
| `node --experimental-strip-types open_board_attacks.mjs PATCHED PUBLISHED 40` | My own probes. 34 held, 40 found a weakness or an open design choice, 12 notes. |
| Same random games, with DECIDE payouts secretly sent to the author | My ledger check caught it (62 violations in 10 games), so a clean G1 means something. |
| `python tools/reproduce.py CHK-CHRONICLE-READER-VISIBILITY --logs DIR` | PASS, exit 0. 84 suite checks, 3 reader tests, 0 of 410 reordered states failed (published: 192 of 401), 32 of 32 faults. 84 kills against 86 stored; that count varies by run and is not pinned. |
| `python3 chronicle_probes.py MERGED BEFORE PRE_REVIEW` | My own Chronicle probes, below. |

Scripts and full output are in [`004-grok/`](004-grok/). IDs such as `D10` point to lines in that output. To rerun them, apply the patches to a copy of each pinned source and install the Open Board dependencies.

## What I only read

- `src/components/live-board.tsx` and `board-parts.tsx`. I ran `compareLogs`, which the live page calls, but I did not open the pages in a browser or run the end-to-end scripts.
- `witness.ts`, `device.ts` and `view.ts`. The author's test run exercises the first two; I wrote no probes for them.
- The 17 new tests in `engine.test.ts` and the author's harness `tools/open_board_rules.mts`, for what they leave out.
- The 400-game run and the 14 deliberate breakages reported by the author. I did not repeat them.
- The sweep that removes each of 138 refusals (`mutants.mjs`). I started it and stopped it before it finished, so I have no result for it.
- `fs/ext4/fsync.c` in Linux 6.12, lines 142 to 148.
- No physical power loss or real disk error was tested.

## What held

- **Theft and double spending (S1 to S15).** Each way of ending a task, followed by every other way, left one settlement. Escrowed credit could not fund a second task, before or after a key change. A request made before filing did not carry over to the filed work. Hand-signed entries with an inflated amount, an extra recipient, a one-sided settlement or a one-sided payout were all refused.
- **Replacement keys (D1 to D7, D9).** Votes and conflicts followed a person through two key changes. One key could not confirm two successors or absorb a seated key.
- **Old boards (O1 to O8).** The 12 demo logs were identical. Across 40 old boards and 1,967 commands (718 accepted, 42 tasks settled) the published and patched engines produced the same entries, reasons, state and rosters. Six invalid old logs that use rules-2 kinds or fields failed at the same entry. Adding, removing or inventing a rules version failed.
- **My random games (G1).** 40 games, 1,186 accepted moves and 150 settlements, checked against a per-person ledger kept outside the engine: no violations.

## Findings that should change before acceptance

### 1. One key can hold several seats (D10 to D16)

`REGISTER` accepts any spelling of a public key that the signature library will decode, and `principalId` (line 187) hashes the spelling. Upper-casing the hex gives the same Ed25519 key a second identity. This is inherited from rules 1, but it undercuts what rules 2 set out to do.

- The tie-breaker received the owed credit it co-signed, through a re-spelled copy of its own key (D12). That defeats the exclusion at line 946.
- A locked-out key came back (D13), and the house key took an ordinary seat (D14).
- One key filled both verifier seats and paid a task (D11). This one needs the house to admit the copy.
- A public demo key passed the block in `sync.ts` (D15).

The stock `apply()` will not build or drive such a seat, because it compares spellings. A hand-built entry is enough, though, and `fold`, `verifyChain` and `compareLogs` all accept it. Pasted logs are how the live board works.

**Change:** in rules 2, accept only 64 lowercase hex characters for `publicKey`, in genesis and in `REGISTER`. Leave rules 1 alone so old logs keep reading the same.

### 2. The tie-breaker can decide before anyone votes (B1, B2)

The approved rule lets the tie-breaker act when work is submitted and there is no result. The code (lines 1013 to 1023) reads that as any unsettled task. The payer can ask in the entry right after filing, and the tie-breaker can refund correct work while the verifiers are still waiting (B1). The worker can do the reverse (B2).

So the stated limit is too generous. It says a payer needs two verifiers and the tie-breaker to cheat together. The tie-breaker alone is enough, and the payer chooses who that is. The author's tests already decide a mismatched submission with no votes cast, so the behaviour looks deliberate, but no test or document weighs it for correct work.

**Change:** ask Ryan which reading he approved. Either allow `ASK` only once the panel can no longer reach two matching votes, or keep the current behaviour and say plainly in task 004, `SETTLEMENT.md` and `CLM-OB-05` that one party plus the tie-breaker can settle any filed task. The first option brings back a trap when verifiers stay silent, so it is a real trade-off and his to make.

### 3. Credit gets trapped in more cases than the limits admit (T1 to T6, G2, G3)

Task 004 and `CLM-OB-05` name one remaining trap: the tie-breaker is gone and the parties disagree. The author's harness is narrower. It skips every task whose payer is locked out (line 257), which happened 27 times in the recorded run. These cases all have a live tie-breaker:

- **Payer locked out before a claim (T1, T1c).** Nobody can cancel. The only exit is a third party volunteering to claim and file so that the judges can rule. With no such party it is stuck.
- **Payer locked out, worker silent (T2).** Nobody can ask for release.
- **Worker locked out after filing, panel deadlocked (T3).** Only the payer can call the tie-breaker, and the payer may prefer to wait.
- **Both parties locked out, panel deadlocked (T4).** Stuck for good.
- **Lockout just after payment (T5).** Credit settled one entry before a lockout stays on the dead key. One entry later and it would have been recoverable. The same holds for any unspent balance. My games, which lock people out often, left 43 people in that position.

Of the 3 tasks in my games that no cooperation among live keys could free, 2 had a live tie-breaker. A lost tie-breaker also strands owed credit permanently (T6).

**Change:** at minimum, list these in the limits. Better, and for Ryan to decide: when one party is locked out, let the tie-breaker be called by the house or act unasked, and let an unclaimed task of a locked-out payer be cancelled into owed credit.

### 4. The house can be the payer (H7 to H9)

`FUND` in rules 2 reuses the rules-1 check, which does not exclude the house. The house granted itself credit, funded a task, chose the panel, called the tie-breaker and signed offers. It then locked out the worker and co-signed where the worker's pay went. The current page does not offer the house as a mint target, but the engine allows it, and the author's games never give the house credit.

**Change:** refuse `FUND` by the house in rules 2.

### 5. Owed credit can go to the other side of the dispute (B5 to B7)

Excluding the two signers is right but thin. Pay owed to a locked-out worker went back to the payer (B5), to a verifier who voted for it (B6), and to a fresh unadmitted key after the tie-breaker itself had created the debt (B7).

**Change:** also exclude the counterparty, the author and the named verifiers. Consider requiring an admitted recipient, and recording that this recipient stands for the locked-out person. A fresh key can still be a front, so say that in the limits.

### 6. Agreement ignores the mismatch rule and never lapses (B3, B4, H6, D17)

- `AGREE` paid for the trailing-newline defect that votes and `DECIDE` refuse (B3). `CRITERIA_2`, which is written into every task, says known defects earn no credit.
- An offer cannot be withdrawn, only flipped. It survives a later contrary vote (B4). It also survives the offerer's lockout, so the other side can accept it when the offerer can no longer take it back (H6). The approved rule keeps votes after a lockout and says nothing about offers.
- A payer can claim their own task, and a single `AGREE` then records it as paid, even on a wrong digest (D17). No credit is gained, but the record says work was recognised.

**Change:** apply the mismatch check to `AGREE` or qualify `CRITERIA_2`. Allow withdrawal, drop an open offer on lockout, and consider refusing a claim by the payer.

## The house's remaining power

The house cannot vote, ask, agree or decide on another person's task (H1), and cast votes stand. Locking out keys still moves results:

- In a 1–1 split with two verifiers left who lean opposite ways, locking out one of them chooses the winner (H2).
- On a two-person panel, one lockout ends any voted result (H3).
- Locking out the tie-breaker after a request vetoes the decision (H4).
- The house can block a key rotation by locking out the pending successor (H10).

`LIVE.md` mentions the first kind of case for the old rules. Task 004 and `SETTLEMENT.md` should say it too. A stronger design would let a house lockout bar a person from future tasks while leaving their duties on tasks already funded. That conflicts with revoking a stolen key, so I raise it as a question for Ryan and do not require it.

## The details the builder filled in

| Detail | My view |
| --- | --- |
| New key asks, old key confirms | Agree with needing both signatures. The order has costs. Anyone can file unlimited requests against another key and occupy names (B12). A request can name another unconfirmed key and can never complete (D8). An orphaned request cannot even revoke itself (B13). The person must take a new display name (B10), and an admitted human seat can pass to an agent key under another name without the house (B11), which is a quiet transfer of admission. Keep both signatures, carry the name and kind over, refuse requests aimed at unconfirmed keys, and consider letting the old key announce the new public key first. |
| Tie-breaker cannot pay on a mismatch | Agree. It is consistent with voting. Extend it to `AGREE` (finding 6). |
| Signers cannot receive owed credit | Agree, but too narrow (findings 1 and 5). |
| Two to nine verifiers | Question both ends. With two, any disagreement or one abstention hands the task to the tie-breaker (B8). With nine, the first two matching votes win and seven are shut out (B9), so order matters more than opinion. The author's random games only use panels of two or three. I suggest three to five, or a threshold that grows with the panel. |
| Locking out a worker reopens the task | Reasonable for a stolen key. It also lets the house remove any worker without the tie-breaker (H5), which goes around the approved release path. Acceptable if documented. |
| A released worker can claim again | Disagree that the payer cancelling first is a remedy. It is a race, and the worker won all five rounds when acting first (T7). Barring that one person helps little while any new key may claim (T8). Either fold the refund into the tie-breaker's release when the payer asked for it, or require admitted claimers and bar the released one. |

## Smaller points

- The patched live page accepts a rules-2 log (O12). From reading `board-parts.tsx` (lines 239 to 240 and 282), it would then offer no way to fund, describe a cancelled task as a failed demonstration, and say that owed credit was delivered. Refuse rules-2 logs in `compareLogs` until the controls exist.
- Old logs: five of six invalid cases are refused with new wording (O4). A live `FUND` carrying an extra field is now refused where it used to be ignored (O9). Folded state gains default fields (O10). None of this alters a valid log, and I found no consumer that depends on the exact shape.
- `genesisEntry` with an unknown version silently builds a rules-1 board (B15). A local `DECIDE` without a reason throws (B14).
- Two boards made from one house key and one timestamp share a genesis, so entries replay between them (S16). Inherited, and `genesisEntry` has a fixed default timestamp.
- The wording that all six problems are closed is fair for the six scripted cases. The wider statement in `products/open-board.md`, that the patch fixes stuck escrow and self-approval, should carry the limits above.

## The merged Chronicle fix

Reviewed `patches/chronicle-reader-visibility.patch` at `52200a4d` (SHA-256 `c475f2a6…578c6fc0`) on `cathedral-verified` `e1aab3a5`, compared with the pre-review version at `be857f64` and Codex's candidate at `e3ceb7e`. The earlier review on file is [Codex's](001-chronicle-reader-fix-codex.md). I have no earlier review of my own here, so I checked against Codex's three requests.

**The three requests are met.**

- Matching versions are required in the module docstring and the report. It is a documented requirement only. An older reader still saw an entry that was then taken back (R1b).
- The unknown outcome after a failed rollback is documented on `append`, and T33 covers it. A blind retry duplicated the entry (R7c).
- `EINVAL` is ignored only on a read-only mount, and `EROFS` is never ignored (R5, R6). The pre-review version ignored both on a writable disk (R12). The ext4 source does return `-EROFS` from fsync on a read-only superblock after a forced shutdown.

**The main path works across processes.** A reader waited for a writer in another process and never saw the entry that was rolled back (R1). After a real SIGKILL before the final sync, opening synced the file (R2). Three writers and three readers ran cleanly (R11). I confirmed that Codex's candidate fails two of the merged checks, both about syncing before reading.

**Remaining gaps, none of which I think blocks this fix:**

1. **`_catch_up` reads without syncing (R3, R4).** When `_load` finds a torn tail it drops the shared lock and takes the exclusive one. If another writer repairs the tail, appends and is killed before its final sync inside that gap, the opener adopts the entry with no sync and `make_anchor` will vouch for it. An already-open handle can do the same if its own append then fails twice over. The window is narrow. Syncing in `_catch_up` whenever it takes in new bytes closes both.
2. **A torn tail on a read-only mount cannot be opened (R9).** `_load` catches only `PermissionError`, and `EROFS` is a plain `OSError`. I saw this on a real read-only ext4 mount. It predates this patch, but Codex's candidate handled it, and that handling was lost in the merge. The note on Codex's candidate still describes a read-only opener in general terms.
3. **Reopening after a failed fsync may show data that is not on disk.** This is from reading, not from a test. On Linux a writeback error is commonly reported once, and a later fsync can succeed although the pages were dropped. The advice to reopen and look is right for avoiding duplicates, but finding the entry there does not show it is durable. Another open handle will also build on it (R7b). One sentence in the report would cover this.
4. The reader tests in `test_reader_visibility.py` use threads and inject `EACCES`. My cross-process and `EROFS` cases above fill part of that.

For the Chronicle fix on its own I would accept, with items 1 and 2 as follow-ups.

## Verdict

The engine does what the builder intended in the ordinary cases, keeps credit conserved, and leaves old boards intact. Before merging I ask for findings 1 and 4 to be fixed in code, finding 2 to be put to Ryan, and findings 3, 5 and 6 to be either fixed or written into the limits. Keep practice rounds with outside participants on hold until then.

**Accept after changes.**
