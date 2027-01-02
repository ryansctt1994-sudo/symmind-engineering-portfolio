# Proposed fixes

Each patch applies to a pinned source and has been tested on a copy. **None has been merged.** The published sources are unchanged and still have these defects.

| Patch | Applies to | What changes |
| --- | --- | --- |
| [archivum-verify-and-evaluate](archivum-verify-and-evaluate.patch) | ARCHIVUM research console.zip | `verify` checks the store against its ledger and lists what is missing, altered, unexpected or unverifiable. `evaluate` has a stated pass mark and separate exit codes. |
| [chronicle-write-order](chronicle-write-order.patch) | cathedral-verified | An entry's closing newline is written only after the entry is on disk. |
| [chronicle-reader-visibility](chronicle-reader-visibility.patch) | cathedral-verified, after chronicle-write-order | Opening a ledger waits for an append in progress and syncs the file before reading it. |
| [durable-ledger-first-open](durable-ledger-first-open.patch) | principal-engineer-claude.md-mandate | Opening a new ledger waits for another process, up to the existing timeout. |
| [lux-ordo-build-before-test](lux-ordo-build-before-test.patch) | 3_LUX-ORDO-App_2026-12-28.zip | `npm test` builds first, and the README's counts are corrected. |
| [open-board-lockfile](open-board-lockfile.patch) | grok-workspace-archive | Adds the one missing lockfile entry. |
| [open-board-settlement-rules](open-board-settlement-rules.patch) | grok-workspace-archive | New boards can use rules under which credit does not get stuck while the tie-breaker and the house can act. Old boards keep their rules. The live page refuses a log in which one key could hold two seats. |
| [open-board-settlement-pages](open-board-settlement-pages.patch) | grok-workspace-archive, after open-board-lockfile and open-board-settlement-rules | The live page starts new boards on those rules and has controls for all of them. Boards on the first rules still open. |

To apply one, run `git apply PATCH` at the root of the source, at the commit or archive listed in `evidence/sources.json`. Then run its tests.

To repeat the portfolio's test of a patch, run the check that names it, for example `python tools/reproduce.py CHK-CHRONICLE-PATCHED`. Each record stores the patch's SHA-256, so editing a patch makes its record out of date.

`python tools/reproduce.py CHK-CHRONICLE-READER-VISIBILITY` applies both Chronicle patches in order against the pinned Cathedral source and reruns the Chronicle suite, the reader regression tests and the ledger fault campaign. The original write-order check remains available for comparison.

When a patch is merged, pin the new commit in `evidence/sources.json`, rerun the checks and remove the patch.
