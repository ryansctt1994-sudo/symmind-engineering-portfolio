# Negative results and open defects

Results that went against the hypothesis, and faults found while rerunning the checks. Each links to the dossier that holds the evidence.

## Negative results

| System | What happened | Claim |
| --- | --- | --- |
| [FLUMEN](../programmes/labyrinth/flumen.md) | Two of four prespecified criteria failed: shorter memory, and timing audits by doubt | `CLM-FLUMEN-02` |
| [FRI-001 causal](../programmes/labyrinth/fri-001-causal.md) | Missed a true mechanism outside its candidate set in 85% to 97.5% of episodes | `CLM-CAUSAL-02` |
| [BASA](../programmes/labyrinth/basa.md) | Learned priors did worse than none on unfamiliar tasks | `CLM-BASA-02` |
| [AURORA](../programmes/labyrinth/aurora.md) | The best policy led by less than 0.001; the two earlier gates lost to having no gate | `CLM-AURORA-02` |
| [EGAR](../programmes/labyrinth/aurora.md) | No method recovered a shift when every channel shared the bias | `CLM-AURORA-03` |
| [PRAXIS-QOPT](../programmes/infrastructure/praxis-qopt.md) | Simulated QAOA found the best decision less often than random sampling | `CLM-PRAXIS-01` |
| [ARCHIVUM](../products/archivum.md) | Automatic claim labels matched exactly on only 40% of held-out lines | `CLM-ARCH-04` |

## Open defects

| System | Defect | Suggested fix |
| --- | --- | --- |
| [ARCHIVUM](../products/archivum.md) | `verify` reports success on an empty store | Fail when the ledger lists objects that are not there |
| [ARCHIVUM](../products/archivum.md) | `evaluate` exits successfully with a score of 0 | Fail when nothing is retrieved, or below a stated minimum |
| [ARCHIVUM](../products/archivum.md) | The package is shipped without the documents it needs to rebuild | Say so in its README, and ship the restore script |
| [CHRONICLE](../programmes/cathedral/chronicle.md) | A power cut that reorders writes can leave a file that will not open | Use the SQLite ledger where that matters, or add a repair command |
| [Durable ledger](../programmes/cathedral/chronicle.md) | Opening a new ledger from several processes at once can fail with `database is locked` | Retry the switch to WAL mode, or create the ledger before starting writers |
| [OPEN BOARD](../products/open-board.md) | `npm ci` fails because the lockfile is out of date | Regenerate and commit `package-lock.json` |
| [FRI-001 causal](../programmes/labyrinth/fri-001-causal.md) | Crashes at the end when a hard-coded folder is missing | Create the folder, or take an output path |
| [LUX ORDO](../products/lux-ordo.md) | One unit test fails until the first build; README counts are out of date | Build before testing; generate the counts |
| [AEGIS](../programmes/cathedral/zorel-aegis.md) | README says 32 assertions; there are now 87 | Update the README |
| FRI-001 (both) | Two unrelated projects share one ID | Rename one |
