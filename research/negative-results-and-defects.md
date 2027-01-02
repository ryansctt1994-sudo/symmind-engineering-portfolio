# Negative results and open defects

Results that went against the hypothesis, and faults found while rerunning the checks. Each links to the dossier that holds the evidence.

## Negative results

| System | What happened | Claim |
| --- | --- | --- |
| [FLUMEN](../programmes/labyrinth/flumen.md) | Two of four prespecified criteria failed: shorter memory, and timing audits by doubt | `CLM-FLUMEN-02` |
| [FRI-001 causal](../programmes/labyrinth/fri-001-causal.md) | Missed a true mechanism outside its candidate set in 85% to 97.5% of episodes; 90% in a larger study | `CLM-CAUSAL-02`, `CLM-CAUSAL-05` |
| [BASA](../programmes/labyrinth/basa.md) | Learned priors did worse than none on unfamiliar tasks | `CLM-BASA-02` |
| [AURORA](../programmes/labyrinth/aurora.md) | The best policy led by less than 0.001; the two earlier gates lost to having no gate | `CLM-AURORA-02` |
| [EGAR](../programmes/labyrinth/aurora.md) | No method recovered a shift when every channel shared the bias | `CLM-AURORA-03` |
| [PRAXIS-QOPT](../programmes/infrastructure/praxis-qopt.md) | Simulated QAOA found the best decision less often than random sampling | `CLM-PRAXIS-01` |
| [ARCHIVUM](../products/archivum.md) | Automatic claim labels matched exactly on only 40% of held-out lines | `CLM-ARCH-04` |

## Open defects

All of these are still present in the published sources. Where a [proposed fix](../patches/README.md) exists, it has been tested on a copy and waits to be merged.

| System | Defect | Fix |
| --- | --- | --- |
| [ARCHIVUM](../products/archivum.md) | `verify` reports success on an empty store | Patch tested: `CLM-ARCH-05` |
| [ARCHIVUM](../products/archivum.md) | `evaluate` exits successfully with a score of 0 | Patch tested: `CLM-ARCH-05` |
| [ARCHIVUM](../products/archivum.md) | The package is shipped without the documents it needs to rebuild | The patch says so in its README. The documents are private, so they stay out |
| [CHRONICLE](../programmes/cathedral/chronicle.md) | A power cut that reorders writes can leave a file that will not open | Patch tested: `CLM-CHRON-06`. Files already damaged need manual repair |
| [CHRONICLE](../programmes/cathedral/chronicle.md) | A reader can see an entry that disappears if its final sync fails | Patch tested: `CLM-CHRON-08` |
| [Durable ledger](../programmes/cathedral/chronicle.md) | Opening a new ledger from several processes at once can fail with `database is locked` | Patch tested: `CLM-CHRON-07` |
| [OPEN BOARD](../products/open-board.md) | `npm ci` fails with npm 10 because the lockfile is out of date; npm 11 accepts it | Patch tested: `CLM-OB-03` |
| [OPEN BOARD](../products/open-board.md) | Escrow can stay locked for good, one person with several keys can approve their own work, and one key can hold several seats | Patch tested in the engine, not yet in the pages: `CLM-OB-05`. [Rules](../collaboration/tasks/004-open-board-settlement.md) |
| [FRI-001 causal](../programmes/labyrinth/fri-001-causal.md) | Crashes at the end when a hard-coded folder is missing | Open. Create the folder first, or take an output path |
| [LUX ORDO](../products/lux-ordo.md) | One unit test fails until the first build; README counts are out of date | Patch tested: `CLM-LUX-03` |
| [AEGIS](../programmes/cathedral/zorel-aegis.md) | README says 32 assertions; there are now 87 | Open. Update the README |
| FRI-001 (both) | Two unrelated projects share one ID | Told apart here by name: [causal](../programmes/labyrinth/fri-001-causal.md) and [protected counter](../programmes/cathedral/fri-001-protected-counter.md). Historical records keep the shared ID |
