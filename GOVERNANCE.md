# Governance

## Status of this repository

This is a candidate index. It does not replace `Weaver_Os` as the portfolio's anchor, change any system's standing, or grant operational authority. Only Ryan Scott can change those.

## Evidence levels

Each claim is classified separately. These levels are this project's own categories, not an external certification.

| Level | Name | Needs |
| --- | --- | --- |
| 0 | Concept | A hypothesis, design or manuscript |
| 1 | Implemented | A pinned artifact someone can inspect, or a result reported but not rerun |
| 2 | Locally reproduced | A passing run record: pinned source, exact commands, environment, date |
| 3 | Independently reproduced | A confirmed entry in the review register from someone independent of the author |
| 4 | Qualified for defined use | Level 3, plus a confirmed review of security, reliability and operation for that use |

A run made by the author, by someone directed by the author, or by an AI system working for the author counts for Level 2 at most.

The portfolio already uses a separate scale: E (evidence), W (outside witness) and O (operational authority). The current standing is E2 · W0 · O0 · V008 HOLD. **The two scales are kept apart**: a claim's level says nothing about standing, and the reverse.

## Rules for claims

- State what was shown, then its limits. The limits are part of the claim.
- Point to a pinned source: a full commit, or a SHA-256.
- Record failures the same way as successes.
- A check that exits without an error is not enough. The record must also show the expected numbers, and someone must judge whether they support the sentence in the claim.
- A claim about a proposed fix holds for the patched copy only. The defect stays listed until the fix is merged and the source is pinned again.
- Never add test counts from different systems into one total.
- Mathematical claims say what kind of result they are: proven theorem, certified finite statement, conditional argument, conjecture or exploratory observation. Software in the mathematics programme is marked as software.
- A passing test is not a security certification. A hash shows a file is unchanged, not that its contents are true. A computation is not a reviewed proof.

## Recording a review

Add an entry to `evidence/review-register.json` with `id`, `reviewer`, `relationship` (`independent` or a description), `date`, `kind` (`independent-reproduction` or `qualification`), `result` (`confirmed` or `not-confirmed`), `claims` and `report`. Keep entries that did not confirm a claim.

## Frozen versions

`v0.1.0-baseline` is the first version, exactly as it was delivered. `evidence/releases.json` records its commit, its files and the SHA-256 of the archive, and `tools/check_release.py` confirms they still match. The commit ID is what counts. A tag of the same name is optional, and must name that commit. Do not force-push to `main` or move a tag.

## Before publishing anything

Check licensing, private data, attribution and security for each artifact. Reviewer kits can contain answer keys or private paths. This repository records file names and hashes only, never links to private storage.

## Licences of the sources

What each pinned source says about itself. "Not stated" means no licence was found, so nobody else may reuse that work yet.

<!-- generated:licences -->
| Licence | Sources |
| --- | --- |
| MIT | `Weaver--Cathedral-`, `cathedral-verified`, `Assurance-Lab`, `Weaver_Os`, `SacredGeoCore`, `Math_Build1994`, `zorel-kernel` |
| none assigned (stated in README) | `VERITAS_v0.1.0_Standalone_Candidate.zip` |
| none at repository root | `principal-engineer-claude.md-mandate`, `grok-workspace-archive` |
| none found | `V.-G.-I-` |
| not stated | `ARCHIVUM research console.zip`, `typed-equivalence-v0.1-offline.zip`, `veritas_workspace_r3_runner_fix.zip`, `TECHNE_SYNTHESIS_007_TRANSFER_REVIEWER_KIT_2026-12-30.zip`, `FRI-001_Protected_Counter_v0.1.0.zip`, `zorel-aegis-monorepo.tar.gz (73,203-byte version)`, `zorel-717-e3-release.zip`, `FLUMEN_R002_ADAPTIVE_CORRECTION_STANDALONE_2026-12-30.zip`, `FRI-001 (v1)_ Causal Discovery Benchmark.html`, `BASA_R007_Compositional_Transfer.zip`, `AURORA_R009_research_package.zip`, `LABYRINTH_EGAR_AURORA_CONTINUATION_003.zip`, `LUDUS_012_STANDALONE_REPRODUCTION_KIT_2026-12-30.zip`, `MATHOS_PRIME_R005_LUDUS_014_ORBITA_ET_INCIDENCIA.zip`, `GOLAY_CP006_Star_Obstruction_and_Petersen_Certificates.zip`, `SYMMIND_MATHEMATICAL_DISCOVERY_ENGINE_v0.6.zip`, `PHILOSOPHIA_v0.7_METANOIA.zip`, `3_LUX-ORDO-App_2026-12-28.zip`, `OPEN_CIRCLE_v2.7.1_Consolidated_Candidate.zip`, `cadence-brother-mentor-v0.2.zip`, `PRAXIS_QOPT_Repository_R002.bundle`, `LABRYNTH_MASTER_FIVE_PASS_SYNTHESIS_2026-12-31.md.txt` |
<!-- /generated -->

## Decisions

Adopted on 2027-01-01 from the Advancement Plan's recommendations, after Ryan Scott left the choice to the editor of this repository. Ryan can reverse any of them.

1. **Levels 0 to 4** classify single claims. They are not a standing, and nothing converts them to E/W/O.
2. **Home:** a separate repository. The plan recommended a private one; Ryan chose to make it public. `Weaver_Os` stays authoritative for its own work, and this index does not replace it.
3. **FRI-001:** the two projects are told apart by name, FRI-001 causal and FRI-001 protected counter. Historical records are not rewritten.
4. **Licence:** none yet. Ownership and third-party code need review first. The same applies to the GIE Kernel, VERITAS v0.1.0, OPEN BOARD and the durable ledger.
5. **Operational authority:** V008 stays on HOLD.
6. **Fixes** are kept as [patches](patches/README.md) against pinned sources. A source changes only when its owner merges one.

## Open decisions

1. Which proposed fixes to merge into their source repositories.
2. The licences, once the review is done.
