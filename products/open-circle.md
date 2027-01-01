# OPEN CIRCLE v2.7.1

<!-- generated:status -->
PRODUCTS · Documented engineering output · Stage: Research, fictional users only
<!-- /generated -->

## Problem

Community apps expose people through their location, attendance and connections. OPEN CIRCLE puts events first and requires consent before a connection or a private venue is revealed.

## Architecture

```text
browser UI ─► browser gateway ─► FastAPI service ─► SQLite
                                     │
      accounts · blocking · consent · organizer approval · capacity · private venue rules
```

The product tour, `demo-preview.html`, is separate and never connects to the service.

## Implementation

Python with FastAPI, Argon2 password hashing and SQLite. Private venue responses are marked so that browsers do not cache them. A later PostgreSQL design exists as research and is not part of the app.

## Test results

The package's own run used a stand-in for its security libraries, because they could not be installed there. Here the tests ran against the real ones, so that gap is closed for these versions.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-OPEN-CIRCLE`](../evidence/evaluations/CHK-OPEN-CIRCLE.json) | Package verification and the application tests with the real dependencies | PASS | files verified 85; tests 82 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-OPEN-CIRCLE`**: `OPEN_CIRCLE_v2.7.1_Consolidated_Candidate.zip`, SHA-256 `2f587d7987a3009abfe884e944b239ea9b2e1197454b95dd6a048abe9c34f2e2`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-OPEN-CIRCLE --files DIR

# which runs:
# in OPEN_CIRCLE_v2.7.1_Consolidated_Candidate
python verify_package.py
# in OPEN_CIRCLE_v2.7.1_Consolidated_Candidate/app
pip install -q -r requirements.txt
python -W ignore -m unittest discover -s tests
```
<!-- /generated -->

## Limitations

- **Public pilot: NO-GO.** Use fictional people only.
- No chat, identity or age assurance, moderation staff, payments or refunds.
- Tests call the service directly. No browser-to-service test exists.
- Real users would first need separate security, privacy, legal and safety reviews.

## Evidence

Levels are defined in [GOVERNANCE.md](../GOVERNANCE.md). Each claim stands on its own.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-OC-01` | The application tests pass with the real password-hashing, cryptography and web libraries, which the package itself had not been able to show. | 2, locally reproduced | `CHK-OPEN-CIRCLE` | Fictional users on one computer. No real chat, identity or age checks, payments or moderation. Public pilot remains NO-GO. |
<!-- /generated -->
