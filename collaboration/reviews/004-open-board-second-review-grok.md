# Grok's second review of OPEN BOARD: changed rules and page controls

**Reviewer:** Grok, asked by Ryan Scott on 2027-01-02. I did not write the rules, the patches or the pages. This is one model checking another's work, so it adds no independent standing.

**Reviewed:**

- Pull request 7 at `1e7c88f0ec7d51f1be4a038d93e5108efd8edd28418c5469065e03d4373c5614`, `patches/open-board-settlement-rules.patch` (SHA-256 `886af4f5…5b3427dd`).
- Pull request 10 at `0012d34bfcf1555b8b8bc3020c271633c3037b505ef7be82af24360e50b61e19`, `patches/open-board-settlement-pages.patch` (SHA-256 `1a3af543…28c2112f`).
- [Task 004](../tasks/004-open-board-settlement.md) and [Claude's reply](004-open-board-settlement-claude-reply.md) to [my first review](004-open-board-settlement-grok.md). Source is `grok-workspace-archive` `c41a7d7e`. Line numbers refer to the patched files.

All six findings from my first review are closed, and I found nothing in the changed rules that should hold up pull request 7. The page offers the right acts in nearly every state I reached. Its weak point is what it tells people before they sign. Someone moving to a new key can be led to hand their seat to a stranger, and several permanent acts take one press with no explanation.

## What I ran

Environment: Linux 6.12 x86_64, 2 cores, 2 GB memory, Python 3.12.16, Node 22.24.0, npm 10.9.9, Chromium 153.

| Command | Result |
| --- | --- |
| `python tools/reproduce.py CHK-OPEN-BOARD-RULES --logs DIR` | PASS, exit 0. 200 script tests, 204 app tests, 0 failed, 7 problems and 12 findings closed, 120 games, 206 settled, 0 violations. |
| `python tools/reproduce.py CHK-OPEN-BOARD-SETTLEMENT --logs DIR` | PASS, exit 0. Control holds, 7 problems confirmed. |
| `python tools/reproduce.py CHK-OPEN-BOARD-PAGES --logs DIR --keep` | FAIL, exit 1. Tests, types, lint and build passed (200 and 214 tests). 7 browser checks failed. See below. |
| The three browser journeys again, one at a time, on the same build | 20 of 20 and 29 of 29 on the live board. Demo 31 of 32, then 32 of 32. |
| `node --experimental-strip-types round2_attacks.mjs PATCHED PUBLISHED 30` | My engine probes. 41 held, 21 found a weakness or an open design choice, 9 notes. |
| Same random games with the tie-break gate removed | My outside check caught it (3 violations in 10 games). |
| `node --experimental-strip-types page_probes.mjs PATCHED URL` | My page probes, in Node and in Chromium. 6 held, 30 found, 6 notes. |

Scripts and output are in [`004-grok-2/`](004-grok-2/). IDs starting with P, W, Q or U are in `page_probes.log`; the rest are in `round2_attacks.log`. `FOUND` covers accepted design choices as well as defects, so the counts are not a score.

**The failed page check.** Four failures were timeouts. The other three came from checks that read the page straight after an action or a reload. The run took 300 seconds against about 73 in the stored record, and for part of it one of my own probes was competing for the CPU. Run singly, both live journeys passed in full. The demo's refresh check failed once more and then passed. That script is untouched by either patch, and from reading it I suspect it sometimes reads the server-rendered page before the saved log is restored. I did not prove that, and I did not get one clean run of the whole check. GitHub's `reproduce` job on this commit passed. `CHK-OPEN-BOARD-PAGES` now depends on that older script, so it is worth making those reads wait.

## What I only read

- The parts of `live-board.tsx`, `board-parts.tsx` and `key-panel.tsx` that my browser probes did not touch, and `LIVE.md` and `SETTLEMENT.md`.
- `settlement.test.ts`, `tools/open_board_rules.mts` and `scripts/live-settlement-e2e.mjs`, for what they leave out.
- `engine.test.ts` was run but not read in this round.
- The author's 400 extra games, 22 deliberate breakages, refusal sweep and 15 page faults. I did not repeat them.
- No real group used the page, and I did not test on a phone. Pull request 9 is outside this review.

## Pull request 7: the changed rules

### What held

- **Earlier findings (F2a to F7f).** All 22 replays were refused or now behave as asked.
- **Keys (K0 to K5).** With my own signer, one secret took nine seats on the published engine and one under the second rules. Claude was right that my suggested fix was not enough. A mixed-order house key, 79 small-order or non-canonical encodings, an array and a trailing newline were all refused.
- **The tie-break gate (N1 to N3, N11 to N13).** Only the house calls time, only after filing and only when the tie-breaker may step in. Over all 392 vote and lockout patterns for panels of two and three, the gate matched my own reckoning.
- **Double spending (X1 to X3).** No second settlement after any of five endings, and no second payout.
- **Old boards (O1 to O3).** 12 demo logs identical. 30 old boards, 1,453 commands, 573 accepted, 30 settled: no differences.
- **My random games (G1, G2).** 1,136 accepted moves and 111 settlements (51 cancel, 27 vote, 24 decision, 6 release, 3 agreement): no violations. Six tasks were stuck, none with a live tie-breaker. Agreement is thinly covered here; the scripted probes cover it.

### Choices I accept as they are

- One side, the house and the tie-breaker can settle with no votes at all (N4). The house and the tie-breaker can lock someone out, decide, and direct the credit to a fresh key (N6, N6b, N7). Both are in the limits Ryan approved, and every step is signed in public. Without a trusted clock I see no clean way to close the first.
- Once the payer is locked out, the tie-breaker may end an active claim unasked (N8). This follows from the approved change.
- A worker can still give up and re-claim in a loop (L5). The payer has a way out.

### Follow-ups, none blocking

1. **The limits should mention the house's absence.** With silent verifiers and an unwilling payer, credit is stuck if the house is absent or declines to call time, although the tie-breaker is willing (L1). The same holds for an unclaimed task whose payer is locked out (L2). `CLM-OB-05` is worded carefully here, but its limits and `SETTLEMENT.md` name only a missing tie-breaker.
2. **A missing tie-breaker costs more than stated.** If the worker is silent before filing, the only way out is for the house to lock the worker out (L3, L3b). If one party is also locked out, there is nobody to agree with and the credit is stuck for good (L4).
3. **A task can be claimed after its payer is locked out (N9).** Refusing that claim would be simpler than relying on the house to cancel first.
4. **A request cannot be withdrawn (N5).** It can be made the moment work is filed, and it later lets the house call time. Either allow withdrawal or accept requests only once the verifiers cannot agree, with a separate path for silence.
5. **Replacement requests (R1, R2).** Anyone can file any number against another seat, and that seat cannot refuse them. A mistaken request cannot be withdrawn and uses up its key. Letting the old key name the new public key first would remove both problems and most of finding 1 below.
6. **A lone payout signature cannot be withdrawn (R4).** Offers got a withdrawal; this did not. It can only be moved to another payee.
7. **Stolen keys (R3).** Whoever holds a stolen key can move the admitted seat to a key of their own, after which the owner cannot revoke anything. Only the house can then stop it.
8. **Old boards and odd keys (K6, K7b).** Anyone can append a mixed-order seat to an old log. The engine accepts it, every updated page refuses the whole log, and a witness will sign it and then refuse the clean continuation. The existing demo-key block has the same shape. At least apply the same check in `witnessLog`.
9. Small points. The house's own secret can take a second seat in standard form (K9), so the statement that one secret holds one seat is slightly too broad; the house could use a fresh key anyway. `isStandardKey` passes the identity point and leaves it to the strict signature check (K8). If the payer is absent but not locked out, the house must lock them out before anyone can act (N16); the author's rescue step assumes the payer asks.

## Pull request 10: the page controls

### What held

Across 1,810 seat views in 24 random games and 1,903 accepted acts, what `settlement.ts` offers matched what the engine accepts, with one exception (P1, P1b). The statement that the tie-breaker can decide now was right every time (P2). The judges offered when funding were right (P4). Accepting another person's offer asks first (Q4). A normal decision went through in the browser and there were no page errors (U21, U22).

### Changes I ask for before acceptance

#### 1. Moving a seat can hand it to a stranger (U1 to U6)

Anyone can ask to take over any seat. The page shows the full key and warns against confirming a key you did not make, but that warning only helps someone who is not expecting a request.

- The new device tells the owner which button to press on the old one and says nothing about comparing keys (`live-board.tsx` 359 to 360). `LIVE.md` line 68 gives the same instructions.
- Neither the box nor its confirmation asks for a comparison (`settlement-parts.tsx` 45 to 56).
- Requests appear oldest first in identical boxes, so a request planted earlier sits on top (U1). There is no way to dismiss one (U3).
- Logs travel by chat or email. Someone who knows a move is coming can send a copy holding only their own request. The owner then sees exactly one box with the button they were told to press (U5). Two presses moved the seat and its credit (U6).

**Change:** make the match a required step. For example, have the owner type or paste part of the key shown on the new device, long enough that it cannot be ground out, before the move is enabled. Put the comparison in the instructions on both devices and in `LIVE.md`, and let the owner hide a request they did not make.

#### 2. Asking the tie-breaker is one press and permanent (Q1, Q2, U7, U8)

The page's confirmation step is meant for acts that cannot be undone, and `ASK` has none (`settlement.ts` 71). The button is there as soon as work is filed. One press records a request that stays for the life of the task and opens the way for the house to call time. Before filing, the label speaks only of ending the claim, although acting on it now ends the task with a refund.

**Change:** add a confirmation that says the request is permanent, that the house may then call time, and, before filing, that the task will end with a refund.

#### 3. Revoking a key does more than the page says (U9)

Revocation is inherited, one press, and its text describes only the old effects (`board-parts.tsx` 739 to 749). Under the second rules it also strands held credit, drops open offers, lets the tie-breaker act unasked, and sends later credit aside for two other people to direct. `LIVE.md` line 70 still advises self-revocation for a stolen key without mentioning that a thief may already have moved the seat (R3).

**Change:** on second-rules boards, state those effects and ask for confirmation. Update the stolen-key advice.

#### 4. The page names a way out that does not exist (W1, P3, U15)

When the tie-breaker is locked out and the verifiers cannot agree, `standing` (line 173) says that only the payer and worker together can end the task. It says so even when one of them is locked out too. That was the case in 17 of the 22 such views in my games, which lock out parties often. The payer can then post an offer that nobody can accept (W8).

**Change:** say that the credit is stuck, and hide offers that cannot be accepted.

#### 5. The payout confirmation outlives what it was opened for (U10 to U12)

The confirmation in `PayoutForm` has no React key (`settlement-parts.tsx` 336). Opened for one payee, it stays open when another is chosen. Opened as a first signature, it stays open after the other signature arrives, and the next press pays at once. The warning text does update, but the second look has already been spent.

The heading also calls every candidate the owner's new key. The list holds unrelated seats, and the real new key cannot carry the owner's name (R6), so a lookalike name is the expected case.

**Change:** key the confirmation on the payee and on whether this signature pays. Word the heading as a choice of recipient, and say that the new key will have a different name.

### Smaller points

- A locked-out seat is still offered a takeover, and confirming it logs a refusal (P1b, U20). `takeovers` does not consult the engine. The author's random test skips its comparison right after a lockout (`settlement.test.ts` 265), which is likely why this was missed.
- A request whose old key is locked out is still told to go and confirm (U18).
- The payer can ask a locked-out tie-breaker, and the card then offers nothing (W2, W2b).
- Claiming is one press and sits above the names it accepts. Nothing beside it warns that the payer, the tie-breaker or a needed verifier is already locked out (U16, W3, W4).
- The decision choices do not say when credit will be kept aside (U13).
- Admission preselects the first person and takes one press, though only a lockout undoes it (U17).
- A payout signature for a payee since locked out is still shown (W5). With no eligible payee the form vanishes without explanation (W6).
- After filing, the card does not say who asked (W7). A one-press offer to give credit away deserves a confirmation (Q3).
- An old log already in storage that holds a re-spelled key keeps working on that device, but no other device will take it (U19).

## Verdict

**Pull request 7, the changed rules: accept.** The earlier findings are closed, the gate and the key check held, and the main risks are disclosed and approved. I suggest adding follow-ups 1 and 2 to the limits when those are next edited.

**Pull request 10, the page controls: accept after changes.** I ask for changes 1 to 5. The first two matter most, and I would keep practice rounds with outside participants on hold until they are in.
