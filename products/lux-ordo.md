# LUX ORDO

<!-- generated:status -->
SOPHIAMYTHOS · Documented engineering output · Stage: Release candidate
<!-- /generated -->

## Problem

Readers of symbolic and philosophical traditions are rarely told which statements come from a source and which are someone's interpretation. LUX ORDO keeps the two apart and links each to its passage.

## Architecture

```text
corpus + data ─► build.mjs ─► static app (graph, passages, sources)
                                 └─► Oraculum: deterministic answers from the same graph
```

There is no server, account or network request.

## Implementation

Plain JavaScript with a Node build script. The current build has 317 nodes, 491 links, 428 passages and 37 sources. The browser suite drives the built app in Chromium.

## Test results

The rebuilt app is identical to the shipped one, file for file. In a fresh copy one unit test fails until the first build, because it reads the build output; running the build first fixes it.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-LUX-ORDO`](../evidence/evaluations/CHK-LUX-ORDO.json) | Tests before and after building, and the build compared with the shipped app | PASS | passed before build 111; failed before build 1; tests passed 112; build identical 1 | 2027-01-01, Python 3.12.3 |
| [`CHK-LUX-ORDO-BROWSER`](../evidence/evaluations/CHK-LUX-ORDO-BROWSER.json) | End-to-end suite in Chromium against the built app | PASS | passed 77; failed 0 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-LUX-ORDO`**: `3_LUX-ORDO-App_2026-12-28.zip`, SHA-256 `175410177572cdbd8459da43c8388dce836244b91b1ffa61b322cc2a41d044a8`. Needs Python 3.12, node, npm.

```sh
python tools/reproduce.py CHK-LUX-ORDO --files DIR

# which runs:
# in 3_LUX-ORDO-App_2026-12-28/source
npm test    # expected exit 1
node tools/build.mjs
diff -r dist ../app && echo BUILD-IDENTICAL
npm test
```

**`CHK-LUX-ORDO-BROWSER`**: `3_LUX-ORDO-App_2026-12-28.zip`, SHA-256 `175410177572cdbd8459da43c8388dce836244b91b1ffa61b322cc2a41d044a8`. Needs Python 3.12, node, npm.

```sh
python tools/reproduce.py CHK-LUX-ORDO-BROWSER --files DIR

# which runs:
# in 3_LUX-ORDO-App_2026-12-28/source
npm ci --ignore-scripts --no-audit --no-fund
node tools/build.mjs
node tests/e2e/app.e2e.cjs
```
<!-- /generated -->

## Limitations

- Quotations and attributions need review by someone who knows the sources.
- Tested in Chromium only. Accessibility is a stated goal, not an audited result.
- The README's counts (295 nodes, 462 links, 405 passages, 18 sources) are out of date.

## Evidence

Levels are defined in [GOVERNANCE.md](../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-LUX-01` | The application rebuilds to exactly the files that were shipped, and its unit and browser tests pass. | 2, locally reproduced | `CHK-LUX-ORDO`, `CHK-LUX-ORDO-BROWSER` | Browser tests ran in Chromium only. One unit test fails until the first build, because it reads the build output. |
| `CLM-LUX-02` | Passages are quoted from identified sources and kept apart from interpretation. | 1, implemented | none | The quotations and editorial choices have not been reviewed by a subject scholar. |
<!-- /generated -->
