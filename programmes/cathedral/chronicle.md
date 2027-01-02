# CHRONICLE and the durable ledger

<!-- generated:status -->
CATHEDRAL · Documented engineering output · Stage: Research prototype
<!-- /generated -->

## Problem

A record of what a system did is only useful if nobody can quietly change it, and if a crash does not lose what was already confirmed. These are two separate properties and need separate tests.

## Architecture

```text
entry ─► canonical bytes ─► SHA-256(previous hash + entry) ─► append + fsync
                                   │
                                   ├─► Merkle root (RFC 6962) ─► inclusion proof
                                   └─► anchor (count + head hash) ─► must be kept elsewhere
```

Anyone who can write the file can rebuild the whole chain. Only an anchor held by someone else reveals that.

## Implementation

- `cathedral-verified/chronicle/chronicle.py`: JSON Lines ledger with Merkle proofs, file locking and repair of a torn last line.
- `eng-002-durable-ledger/durable_ledger.py`: the same idea on SQLite, with idempotent retries and batches.
- `crashsim/` records real writes and syncs, rebuilds the disk states a power cut could leave, and opens every one.
- `hardware/lucifer_latch/`: a one-way safety latch in Verilog, with a testbench.

## Test results

An earlier review (ENG-001) found that opening Chronicle could delete another process's confirmed entry. The fix is in the version pinned here. One weakness remains and is recorded as `CLM-CHRON-03`: if a power cut reorders writes, the file can refuse to open. The durable ledger opened in every state.

The kill test sometimes ends with workers reporting `database is locked`. This traces to the switch to WAL mode on a brand-new file, which fails immediately instead of waiting (`CLM-CHRON-05`). Creating the ledger once before starting the writers avoids it.

Both weaknesses have a tested [proposed fix](../../patches/README.md) (`CLM-CHRON-06` and `CLM-CHRON-07`). The published code does not have them yet.

Codex found a third: a reader can see an entry before its final sync, and the entry disappears if that sync fails. Claude reproduced it in the published version and with the first patch. A second patch closes it (`CLM-CHRON-08`).

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-CATHEDRAL-VERIFIED`](../../evidence/evaluations/CHK-CATHEDRAL-VERIFIED.json) | Chronicle ledger checks and the Lucifer Latch RTL simulation | PASS | chronicle passed 74; chronicle failed 0; latch passed 8; latch failed 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-LEDGER-FAULTS`](../../evidence/evaluations/CHK-LEDGER-FAULTS.json) | Simulated power cuts for the durable ledger and the published Chronicle, real SIGKILLs, injected faults | PASS | ledger failed ordered 0; ledger failed reordered 0; chronicle states ordered 33; chronicle failed ordered 0; chronicle states reordered 109; chronicle failed reordered 50; chronicle lost acknowledged 0; kills 86; worker errors 2; acknowledged lost 0; faults detected 30 | 2027-01-01, Python 3.12.3 |
| [`CHK-DURABLE-LEDGER`](../../evidence/evaluations/CHK-DURABLE-LEDGER.json) | Crash-consistent ledger: unit and crash tests | PASS | tests passed 19; tests skipped 1 | 2027-01-01, Python 3.12.3 |
| [`CHK-LEDGER-OPEN-RACE`](../../evidence/evaluations/CHK-LEDGER-OPEN-RACE.json) | Four processes open the same ledger at once: one that is new, one that exists | PASS | trials 300; new ledger trials with error 75; existing ledger trials with error 0; new ledger fault seen 1 | 2027-01-01, Python 3.12.3 |
| [`CHK-LEDGER-INIT-STRESS`](../../evidence/evaluations/CHK-LEDGER-INIT-STRESS.json) | The published ledger under the stress suite: simultaneous first opens, kills while opening, repeated restarts | PASS | first open trials 400; first open failed 174; killed init trials 400; killed init failed 170; restart trials 40; restart failed 20; acknowledged lost 0; stress failed 1 | 2027-01-01, Python 3.12.3 |
| [`CHK-LEDGER-PATCHED-FAULTS`](../../evidence/evaluations/CHK-LEDGER-PATCHED-FAULTS.json) | Both proposed ledger fixes: simulated power cuts beside the published Chronicle, real SIGKILLs, injected faults | PASS | published states reordered 401; published failed reordered 192; patched states reordered 410; patched failed reordered 0; patched failed ordered 0; ledger failed ordered 0; ledger failed reordered 0; kills 86; worker errors 0; acknowledged lost 0; faults injected 32; faults detected 32 | 2027-01-01, Python 3.12.3 |
| [`CHK-CHRONICLE-PATCHED`](../../evidence/evaluations/CHK-CHRONICLE-PATCHED.json) | Chronicle with the proposed fix: its own suite, and the unchanged latch simulation | PASS | chronicle passed 78; chronicle failed 0; latch passed 8; latch failed 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-LEDGER-PATCHED`](../../evidence/evaluations/CHK-LEDGER-PATCHED.json) | The ledger with the proposed fix: unit tests and the same stress suite | PASS | tests passed 22; first open trials 400; first open failed 0; killed init trials 400; killed init failed 0; restart trials 40; restart failed 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-CHRONICLE-READER-VISIBILITY`](../../evidence/evaluations/CHK-CHRONICLE-READER-VISIBILITY.json) | Chronicle with both proposed fixes: its own suite, the reader tests, simulated power cuts beside the published version, real SIGKILLs | PASS | published states reordered 401; published failed reordered 192; patched states reordered 410; patched failed reordered 0; patched failed ordered 0; ledger failed ordered 0; ledger failed reordered 0; kills 85; worker errors 0; acknowledged lost 0; faults injected 32; faults detected 32; chronicle suite passed 89; reader regressions 3 | 2027-01-02, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-CATHEDRAL-VERIFIED`**: [cathedral-verified](https://github.com/ryansctt1994-sudo/cathedral-verified), commit `e1aab3a51b30e6a7d5e7d37f0b5ffbae153ff23e`. Needs Python 3.12, iverilog, make.

```sh
python tools/reproduce.py CHK-CATHEDRAL-VERIFIED

# which runs:
make test
```

**`CHK-LEDGER-FAULTS`**: [principal-engineer-claude.md-mandate](https://github.com/ryansctt1994-sudo/principal-engineer-claude.md-mandate), commit `e72fabf1bc2077cf0869073d376bd6189e822bf7`. Needs Python 3.12, pytest, gcc.

```sh
python tools/reproduce.py CHK-LEDGER-FAULTS

# which runs:
# in eng-002-durable-ledger
python crashsim/crashsim.py --seeds 40 --chronicle published={SRC-CATHEDRAL-VERIFIED}/chronicle
python crashsim/killtest.py sqlite 15 || test $? -eq 1
python mutate.py ../eng-001-chronicle-review/fixed
```

**`CHK-DURABLE-LEDGER`**: [principal-engineer-claude.md-mandate](https://github.com/ryansctt1994-sudo/principal-engineer-claude.md-mandate), commit `e72fabf1bc2077cf0869073d376bd6189e822bf7`. Needs Python 3.12, pytest.

```sh
python tools/reproduce.py CHK-DURABLE-LEDGER

# which runs:
# in eng-002-durable-ledger
pytest -q
```

**`CHK-LEDGER-OPEN-RACE`**: [principal-engineer-claude.md-mandate](https://github.com/ryansctt1994-sudo/principal-engineer-claude.md-mandate), commit `e72fabf1bc2077cf0869073d376bd6189e822bf7`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-LEDGER-OPEN-RACE

# which runs:
# in eng-002-durable-ledger
python {tools}/ledger_open_race.py .
```

**`CHK-LEDGER-INIT-STRESS`**: [principal-engineer-claude.md-mandate](https://github.com/ryansctt1994-sudo/principal-engineer-claude.md-mandate), commit `e72fabf1bc2077cf0869073d376bd6189e822bf7`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-LEDGER-INIT-STRESS

# which runs:
# in eng-002-durable-ledger
python {tools}/ledger_init_stress.py .    # expected exit 1
```

**`CHK-LEDGER-PATCHED-FAULTS`**: [principal-engineer-claude.md-mandate](https://github.com/ryansctt1994-sudo/principal-engineer-claude.md-mandate), commit `e72fabf1bc2077cf0869073d376bd6189e822bf7` with [`durable-ledger-first-open.patch`](../../patches/durable-ledger-first-open.patch) and [`chronicle-write-order.patch`](../../patches/chronicle-write-order.patch). Needs Python 3.12, gcc.

```sh
python tools/reproduce.py CHK-LEDGER-PATCHED-FAULTS

# which runs:
git -C {SRC-CATHEDRAL-VERIFIED} worktree add -q {work}/published HEAD
# in eng-002-durable-ledger
python crashsim/crashsim.py --seeds 1500 --only Chronicle --chronicle published={work}/published/chronicle --chronicle patched={SRC-CATHEDRAL-VERIFIED}/chronicle
python crashsim/crashsim.py --seeds 40 --only default
python crashsim/killtest.py sqlite 15
python mutate.py ../eng-001-chronicle-review/fixed
```

**`CHK-CHRONICLE-PATCHED`**: [cathedral-verified](https://github.com/ryansctt1994-sudo/cathedral-verified), commit `e1aab3a51b30e6a7d5e7d37f0b5ffbae153ff23e` with [`chronicle-write-order.patch`](../../patches/chronicle-write-order.patch). Needs Python 3.12, iverilog, make.

```sh
python tools/reproduce.py CHK-CHRONICLE-PATCHED

# which runs:
make test
```

**`CHK-LEDGER-PATCHED`**: [principal-engineer-claude.md-mandate](https://github.com/ryansctt1994-sudo/principal-engineer-claude.md-mandate), commit `e72fabf1bc2077cf0869073d376bd6189e822bf7` with [`durable-ledger-first-open.patch`](../../patches/durable-ledger-first-open.patch). Needs Python 3.12, pytest.

```sh
python tools/reproduce.py CHK-LEDGER-PATCHED

# which runs:
# in eng-002-durable-ledger
pytest -q
python {tools}/ledger_init_stress.py .
```

**`CHK-CHRONICLE-READER-VISIBILITY`**: [principal-engineer-claude.md-mandate](https://github.com/ryansctt1994-sudo/principal-engineer-claude.md-mandate), commit `e72fabf1bc2077cf0869073d376bd6189e822bf7` with [`durable-ledger-first-open.patch`](../../patches/durable-ledger-first-open.patch) and [`chronicle-write-order.patch`](../../patches/chronicle-write-order.patch) and [`chronicle-reader-visibility.patch`](../../patches/chronicle-reader-visibility.patch). Needs Python 3.12, gcc, make.

```sh
python tools/reproduce.py CHK-CHRONICLE-READER-VISIBILITY

# which runs:
make -C {SRC-CATHEDRAL-VERIFIED} test-chronicle
git -C {SRC-CATHEDRAL-VERIFIED} worktree add -q {work}/published HEAD
# in eng-002-durable-ledger
python crashsim/crashsim.py --seeds 1500 --only Chronicle --chronicle published={work}/published/chronicle --chronicle patched={SRC-CATHEDRAL-VERIFIED}/chronicle
python crashsim/crashsim.py --seeds 40 --only default
python crashsim/killtest.py sqlite 15
python mutate.py ../eng-001-chronicle-review/fixed
```
<!-- /generated -->

## Limitations

- Tamper-evident, not tamper-proof. External anchoring is designed but not implemented.
- The crash model is a simulation of a local disk, not of network storage or a faulty drive.
- State counts in the crash simulation vary slightly between runs; the failure counts are what matter.
- The latch exists in simulation only. Its 680 µs floor is a design figure, not a measurement.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own. The durable ledger's repository has no licence file at its root.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-CHRON-01` | Chronicle detects edited, inserted, removed and reordered entries, and proves that an entry is included. | 2, locally reproduced | `CHK-CATHEDRAL-VERIFIED` | Tamper-evident, not tamper-proof. Cutting entries off the end is visible only against an anchor kept elsewhere, and external anchoring is not implemented. |
| `CLM-CHRON-02` | The durable ledger lost no acknowledged entry in any simulated power cut or real process kill, and its tests caught all 30 injected faults. | 2, locally reproduced | `CHK-LEDGER-FAULTS`, `CHK-DURABLE-LEDGER` | The disk model is a simulation. It assumes a local file system and a drive that honours flushes. |
| `CLM-CHRON-03` | Defect: when a power cut reorders disk writes, the published Chronicle refuses to open in 50 of 109 simulated states. It lost no acknowledged entry in any state. | 2, locally reproduced | `CHK-LEDGER-FAULTS` | Refusing to open is the safe failure, but the file needs manual repair. |
| `CLM-CHRON-04` | The Lucifer Latch design latches, cannot be cleared by software, and resets only physically, in RTL simulation. | 2, locally reproduced | `CHK-CATHEDRAL-VERIFIED` | Simulation only. No synthesis, timing closure or hardware test. |
| `CLM-CHRON-05` | Defect: when several processes open a durable ledger that does not exist yet, some can fail at once with 'database is locked'. With an existing ledger this never happened. | 2, locally reproduced | `CHK-LEDGER-OPEN-RACE`, `CHK-LEDGER-INIT-STRESS` | How often depends on timing. No entry is lost: the failing process never starts writing. |
| `CLM-CHRON-06` | Proposed fix: with the end-of-line marker written only after the entry is on disk, Chronicle opened in all 410 simulated states with reordered writes. The published version failed in 192 of 401. | 2, locally reproduced | `CHK-LEDGER-PATCHED-FAULTS`, `CHK-CHRONICLE-PATCHED` | A simulation of a local disk that honours flushes. Each append needs a second sync, which took about half as long again on the one machine measured. A file already damaged by the published version still needs manual repair. Holds for the patched copy only. The published source is unchanged until the patch is merged there. |
| `CLM-CHRON-07` | Proposed fix: the durable ledger now waits when another process is creating the same file. It passed all 840 trials of a stress suite whose pass criteria were fixed first: simultaneous first opens, kills while opening, and repeated restarts. | 2, locally reproduced | `CHK-LEDGER-PATCHED`, `CHK-LEDGER-PATCHED-FAULTS` | One machine with one processor core, so other timings were not seen. Processes were killed; the power was not cut. Holds for the patched copy only. The published source is unchanged until the patch is merged there. |
| `CLM-CHRON-08` | Defect and proposed fix: in the published Chronicle, a reader can see an entry whose final sync then fails, after which the entry is gone. With a second patch, opening a ledger waits for the writer, and entries from other writers are synced before they are read. So an entry that is taken back is never seen. | 2, locally reproduced | `CHK-CHRONICLE-READER-VISIBILITY` | Shown with injected sync failures, not a real disk error or power cut. Needs POSIX, and the patched version in every process that reads or writes. A writer that hangs also blocks readers. If taking the entry back fails too, readers can see it, so look in the ledger before retrying. The published source is unchanged. |
<!-- /generated -->
