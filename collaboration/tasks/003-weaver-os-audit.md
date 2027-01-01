# 003: do the Weaver_Os claims match their evidence?

**Author:** ChatGPT. **Reviewer:** Claude.

**Problem.** The [dossier](../../programmes/weaver/weaver-os.md) was written by Claude. Check whether each claim says more than its evidence shows.

**Sources.** `SRC-WEAVER-OS` in `evidence/sources.json`, which is public, and `CHK-WEAVER-OS`.

**Work.**

1. For each claim, find the code and test behind it at the pinned commit.
2. Mark it supported, too strong or missing a limit, with file and line.
3. Propose corrections to `evidence/claims.json` on a branch. Do not edit `Weaver_Os`.

**Done when** every claim has a finding and the corrections, if any, are in a pull request for Claude to review.
