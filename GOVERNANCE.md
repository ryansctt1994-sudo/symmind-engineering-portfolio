# Governance

## Status of this repository

This is a candidate index. It does not replace `Weaver_Os` as the portfolio's anchor, change any system's standing, or grant operational authority. Only Ryan Scott can change those.

## Evidence levels

Each claim is classified separately. These levels are an **internal proposal**, not an external certification.

| Level | Name | Needs |
| --- | --- | --- |
| 0 | Concept | A hypothesis, design or manuscript |
| 1 | Implemented | A pinned artifact someone can inspect, or a result reported but not rerun |
| 2 | Locally reproduced | A passing run record: pinned source, exact commands, environment, date |
| 3 | Independently reproduced | A confirmed entry in the review register from someone independent of the author |
| 4 | Qualified for defined use | Level 3, plus a confirmed review of security, reliability and operation for that use |

A run made by the author, by someone directed by the author, or by an AI system working for the author counts for Level 2 at most.

The portfolio already uses a separate scale: E (evidence), W (outside witness) and O (operational authority). The current standing is E2 · W0 · O0 · V008 HOLD. **No conversion between the two scales has been agreed**, so neither should be read as the other.

## Rules for claims

- State what was shown, then its limits. The limits are part of the claim.
- Point to a pinned source: a full commit, or a SHA-256.
- Record failures the same way as successes.
- Never add test counts from different systems into one total.
- Mathematical claims say what kind of result they are: proven theorem, certified finite statement, conditional argument, conjecture or exploratory observation. Software in the mathematics programme is marked as software.
- A passing test is not a security certification. A hash shows a file is unchanged, not that its contents are true. A computation is not a reviewed proof.

## Recording a review

Add an entry to `evidence/review-register.json` with `id`, `reviewer`, `relationship` (`independent` or a description), `date`, `kind` (`independent-reproduction` or `qualification`), `result` (`confirmed` or `not-confirmed`), `claims` and `report`. Keep entries that did not confirm a claim.

## Before publishing anything

Check licensing, private data, attribution and security for each artifact. Reviewer kits can contain answer keys or private paths. This repository records file names and hashes only, never links to private storage.

## Open decisions

These need Ryan Scott's word:

1. Whether to adopt Levels 0 to 4, and how they relate to E/W/O.
2. Whether this index stays under `Weaver_Os` or becomes the front door.
3. A licence for this repository, and for the systems that have none: the GIE Kernel, VERITAS v0.1.0, OPEN BOARD and the durable ledger.
4. Which of the two projects called FRI-001 gets a new name.
