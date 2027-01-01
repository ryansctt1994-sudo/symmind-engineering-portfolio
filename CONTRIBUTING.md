# Contributing

**To check a result,** run its check from the dossier and compare. If you are independent of the author, your report can become the first Level 3 evidence here, whether or not it confirms the claim. Say what you ran, where, and what happened. [GOVERNANCE.md](GOVERNANCE.md#recording-a-review) lists the fields.

**To add or change a claim:**

1. Pin the source in `evidence/sources.json`.
2. Add a check to `evidence/checks.json` with commands, the numbers to read from the output, and the values you expect.
3. Run `python tools/reproduce.py <check> --record`.
4. Add the claim to `evidence/claims.json` with its limits.
5. Run `python tools/render.py`, then `python tools/validate_portfolio.py`.

Do not edit text between `generated` markers; the tools overwrite it. Do not commit private documents, storage links or email addresses.
