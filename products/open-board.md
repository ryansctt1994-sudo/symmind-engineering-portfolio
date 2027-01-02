# OPEN BOARD

<!-- generated:status -->
PRODUCTS · Documented engineering output · Stage: Research
<!-- /generated -->

## Problem

If a claim can be recomputed, strangers can check it without trusting each other. OPEN BOARD is a place to post such work, have independent verifiers vote on it, and release credit only when they agree.

## Architecture

```text
author ─► task with pinned input ─► worker ─► result + transcript hashes
                                                 │
                       verifiers (not author, payer, worker or house) ─► settle or refund
                                                 └─► signed, hash-chained log ─► outside witness
```

## Implementation

TypeScript web app. `src/lib/board/engine.ts` holds the rules, `sign.ts` the signatures and `witness.ts` the tool that signs how long the log was. The repository is named `grok-workspace-archive`. It also contains a mutation transcript, which was not rerun here.

## Test results

Results are split between the repository's script tests and its app and board tests. With npm 10, dependencies had to be installed with `npm install`, because the lockfile is out of date. npm 11 accepts it, so this check needs npm 10. A [proposed fix](../patches/README.md) adds the missing entry (`CLM-OB-03`).

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-OPEN-BOARD`](../evidence/evaluations/CHK-OPEN-BOARD.json) | Board engine, witness and app tests; the lockfile defect is recorded first | PASS | script tests 200; app tests 180; failed 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-OPEN-BOARD-PATCHED`](../evidence/evaluations/CHK-OPEN-BOARD-PATCHED.json) | With the repaired lockfile: clean install, then the same tests | PASS | script tests 200; app tests 180; failed 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-OPEN-BOARD-SETTLEMENT`](../evidence/evaluations/CHK-OPEN-BOARD-SETTLEMENT.json) | Seven settlement problems played through the published board engine, with a control that must be refused | PASS | control holds 1; problems confirmed 7; problems not found 0 | 2027-01-02, Python 3.12.3 |
| [`CHK-OPEN-BOARD-RULES`](../evidence/evaluations/CHK-OPEN-BOARD-RULES.json) | The proposed settlement rules: the project's own tests, the seven known problems and the reviews' findings played again, and random games checked from outside the engine | PASS | script tests 200; app tests 205; failed 0; problems closed 7; findings closed 13; random games 120; tasks settled 215; violations 0 | 2027-01-02, Python 3.12.3 |
| [`CHK-OPEN-BOARD-PAGES`](../evidence/evaluations/CHK-OPEN-BOARD-PAGES.json) | The proposed page controls for the second rules: the project's own tests and lint, a build, then journeys in a real browser with a device for each person | PASS | script tests 200; app tests 215; failed 0; live board checks 29; second rules checks 20; demo checks 32; browser checks failed 0 | 2027-01-02, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-OPEN-BOARD`**: [grok-workspace-archive](https://github.com/ryansctt1994-sudo/grok-workspace-archive), commit `c41a7d7ec305588f66705b1c0702b6100f4517db`. Needs Python 3.12, node, npm.

```sh
python tools/reproduce.py CHK-OPEN-BOARD

# which runs:
npm ci --ignore-scripts --no-audit --no-fund    # expected exit 1
npm install --ignore-scripts --no-audit --no-fund
npm test
```

**`CHK-OPEN-BOARD-PATCHED`**: [grok-workspace-archive](https://github.com/ryansctt1994-sudo/grok-workspace-archive), commit `c41a7d7ec305588f66705b1c0702b6100f4517db` with [`open-board-lockfile.patch`](../patches/open-board-lockfile.patch). Needs Python 3.12, node, npm.

```sh
python tools/reproduce.py CHK-OPEN-BOARD-PATCHED

# which runs:
npm ci --ignore-scripts --no-audit --no-fund
npm test
```

**`CHK-OPEN-BOARD-SETTLEMENT`**: [grok-workspace-archive](https://github.com/ryansctt1994-sudo/grok-workspace-archive), commit `c41a7d7ec305588f66705b1c0702b6100f4517db`. Needs Python 3.12, node, npm.

```sh
python tools/reproduce.py CHK-OPEN-BOARD-SETTLEMENT

# which runs:
npm install --ignore-scripts --no-audit --no-fund
node --experimental-strip-types {tools}/open_board_settlement.mts src/lib/board/engine.ts
```

**`CHK-OPEN-BOARD-RULES`**: [grok-workspace-archive](https://github.com/ryansctt1994-sudo/grok-workspace-archive), commit `c41a7d7ec305588f66705b1c0702b6100f4517db` with [`open-board-lockfile.patch`](../patches/open-board-lockfile.patch) and [`open-board-settlement-rules.patch`](../patches/open-board-settlement-rules.patch). Needs Python 3.12, node, npm.

```sh
python tools/reproduce.py CHK-OPEN-BOARD-RULES

# which runs:
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run typecheck
node --experimental-strip-types {tools}/open_board_rules.mts src/lib/board/engine.ts
```

**`CHK-OPEN-BOARD-PAGES`**: [grok-workspace-archive](https://github.com/ryansctt1994-sudo/grok-workspace-archive), commit `c41a7d7ec305588f66705b1c0702b6100f4517db` with [`open-board-lockfile.patch`](../patches/open-board-lockfile.patch) and [`open-board-settlement-rules.patch`](../patches/open-board-settlement-rules.patch) and [`open-board-settlement-pages.patch`](../patches/open-board-settlement-pages.patch). Needs Python 3.12, node, npm.

```sh
python tools/reproduce.py CHK-OPEN-BOARD-PAGES

# which runs:
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run typecheck
npm run lint
npm run build
node {tools}/open_board_pages.mjs
```
<!-- /generated -->

## Limitations

- Credit is simulated, and there are no payments.
- Escrow can stay locked for good, one person with several keys can approve their own work, and one key can hold several seats (`CLM-OB-04`). A patch adds [new rules](../collaboration/tasks/004-open-board-settlement.md) that close the tested cases (`CLM-OB-05`). They have limits of their own, listed there. A second patch gives the live page controls for them (`CLM-OB-06`). Do not run a round with outside participants until someone other than the author has reviewed both.
- A witness run by the same person as the board proves nothing.
- The log shows that records were kept, not that votes were honest.
- No licence file at the repository root.

## Evidence

Levels are defined in [GOVERNANCE.md](../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-OB-01` | The board engine, witness and app tests pass. | 2, locally reproduced | `CHK-OPEN-BOARD` | Simulated credit, one operator. A witness only helps if someone else runs it. |
| `CLM-OB-02` | Defect: the lockfile is out of step with package.json, so a clean `npm ci` fails with npm 10. npm 11 accepts the same file. | 2, locally reproduced | `CHK-OPEN-BOARD` | Seen with npm 10.9.9 and not with npm 11.21.3; other versions were not tried. |
| `CLM-OB-03` | Proposed fix: with one missing entry added to the lockfile, `npm ci` installs from a clean checkout and the same tests pass. | 2, locally reproduced | `CHK-OPEN-BOARD-PATCHED` | No dependency version was changed or reviewed for vulnerabilities. Holds for the patched copy only. The published source is unchanged until the patch is merged there. |
| `CLM-OB-04` | Defects: escrow can stay locked for good if nobody claims a task, the worker goes silent or verifiers stay inconclusive, and a refund can reach a payer whose key is revoked. One person with several keys can approve their own work, and one key written two ways can hold two seats. | 2, locally reproduced | `CHK-OPEN-BOARD-SETTLEMENT` | Shown on the published engine with seven made-up cases, in simulated credit. The project's own guide already warns that one person can make several keys. The published source is unchanged. `CLM-OB-05` covers the proposed fix. |
| `CLM-OB-05` | Proposed fix: with a patch, a new board can play by a second set of rules that closes all seven settlement problems and the thirteen cases drawn from reviews of the patch. In 120 random games no credit was lost, created, paid twice or left stuck while the tie-breaker and the house could act. Old boards keep their old rules. | 2, locally reproduced | `CHK-OPEN-BOARD-RULES` | This patch covers the engine only. `CLM-OB-06` covers the pages. Rules, patch and tests are by the same author. Other models reviewed earlier versions of the patch, and nobody else has reviewed the latest fix. Code cannot tell that two unrelated keys belong to one person. The house can still affect a result by locking keys, and the house and the tie-breaker together can take the credit of someone who is locked out. Credit can still get stuck if the tie-breaker is gone. |
| `CLM-OB-06` | Proposed addition: with a further patch, the live page can run a board on the second rules. In a real browser, with a device for each person, tasks ended by votes, cancellation, a released claim, agreement and the tie-breaker's decision. A seat moved to a new key, and credit kept aside for a locked-out worker was paid once. A board on the first rules still opens. | 2, locally reproduced | `CHK-OPEN-BOARD-PAGES` | A script played every person, on one machine and in one browser. No real group has used the page. Patch and tests are by the same author, and nobody else has reviewed them. The limits of `CLM-OB-05` apply. The published source is unchanged until the patches are merged there. |
<!-- /generated -->
