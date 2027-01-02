# Checks rerun on GitHub

On 2027-01-02 all 18 checks with public sources ran on GitHub's machines through the *Research reproduction* workflow. Until then every record came from one container. 15 passed the first time. Three failed, and passed after the workflow was corrected.

**What this shows.** The results do not depend on the author's container. The same code, tests and author were used, so this is not an independent reproduction, and no claim changes level. Checks that need a private archive, FRI-001 among them, cannot run there.

| Check | First run | After the correction | Numbers that differ from the stored record |
| --- | --- | --- | --- |
| `CHK-ASSURANCE-LAB` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221450908) |  | none |
| `CHK-AUTHORITY-DEMOS` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221453194) |  | none |
| `CHK-AUTHORITY-SPINE` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221456766) |  | none |
| `CHK-CATHEDRAL-VERIFIED` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221460460) |  | none |
| `CHK-CHRONICLE-PATCHED` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221464160) |  | none |
| `CHK-CMA-KERNEL` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221467927) |  | none |
| `CHK-DURABLE-LEDGER` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221471649) |  | none |
| `CHK-GIE-KERNEL` | [failed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221475378) | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53222085477) | none |
| `CHK-LEDGER-FAULTS` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221479034) |  | worker errors 2 here, 3 there |
| `CHK-LEDGER-INIT-STRESS` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221482795) |  | first open failed 174 here, 113 there; killed init failed 170 here, 108 there; restart failed 20 here, 37 there |
| `CHK-LEDGER-OPEN-RACE` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221486308) |  | new ledger trials with error 75 here, 193 there |
| `CHK-LEDGER-PATCHED` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221489951) |  | none |
| `CHK-LEDGER-PATCHED-FAULTS` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221493577) |  | kills 86 here, 85 there |
| `CHK-OPEN-BOARD` | [failed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221497010) | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221938868) | none |
| `CHK-OPEN-BOARD-PATCHED` | [failed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221500548) | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221941105) | none |
| `CHK-SACREDGEO` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221504082) |  | none |
| `CHK-WEAVER-OS` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221507733) |  | none |
| `CHK-ZOREL-KERNEL` | [passed](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221511259) |  | none |

The differing numbers count races and kills, which depend on timing. Quote them as examples, not as rates.

## Why three failed

- **`CHK-OPEN-BOARD`** expects `npm ci` to refuse an out-of-date lockfile. npm 10.9.9 refuses it. npm 11.21.3 accepted it in a local test. `CLM-OB-02` said that `npm ci` fails, without naming a version, and now does.
- **`CHK-OPEN-BOARD-PATCHED`** passed its tests, but a newer Node printed the totals in a format the check does not read.
- **`CHK-GIE-KERNEL`** ran 147 of 148 tests. The last needs root and was skipped.

The workflow now uses Node 22.24.0, as in the stored records, and runs the GIE check as root. The first attempt at that [stopped](https://github.com/ryansctt1994-sudo/symmind-engineering-portfolio/actions/runs/53221943726) because `sudo` lost the path to Python.

Runs are listed by number because GitHub deletes logs after a time.
