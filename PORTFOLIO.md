# Portfolio

**SYMMIND Ω 369** is an independent applied research and engineering programme led by Ryan Scott, working as an independent AI researcher, research software engineer and principal research architect. It is not an accredited institution, a commercial laboratory or a certified technology provider, and no academic appointment is claimed.

The work asks five questions:

1. Can a system find the information that separates competing explanations?
2. Can it notice and correct an inadequate model?
3. Can it prove, or reproducibly test, a bounded technical claim?
4. Can it act only when properly authorized?
5. Can someone else inspect the evidence and get the same result?

SYMMIND organizes the programmes. It does not merge them: each system is versioned, tested and judged separately, and no system inherits another's standing.

## What the evidence supports

**Strongest today**

- Software whose tests were rerun from pinned versions: the authority kernels, the VERITAS checkers, ARCHIVUM, LUX ORDO and OPEN CIRCLE.
- Exact mathematical computations that replay byte for byte, with the written arguments still awaiting review.
- Experiments whose stored results were regenerated in full, including the ones that failed their own criteria.

**Not established**

- Independent reproduction. No outside reviewer has recorded one.
- Performance with real users, real voices, real institutions or real hardware.
- Novelty of the mathematical results.
- General AI, autonomous science, or a single integrated platform. None of these is claimed.

## Systems

<!-- generated:systems -->
| Programme | System | What it is | Stage | Claims |
| --- | --- | --- | --- | --- |
| CATHEDRAL | [Authority Spine and Protected Commit](programmes/cathedral/authority-spine.md) (flagship) | Signed, single-use grants checked inside the transaction that makes the change | Research prototype | 3 at Level 2 |
| CATHEDRAL | [FRI-001 Protected Counter](programmes/cathedral/fri-001-protected-counter.md) | A small shared test case for grants, receipts and revocation | Reference fixture | 2 at Level 2 |
| CATHEDRAL | [CHRONICLE and the durable ledger](programmes/cathedral/chronicle.md) | Append-only, hash-chained records with Merkle proofs and crash tests | Research prototype | 5 at Level 2 |
| CATHEDRAL | [GIE Kernel](programmes/cathedral/gie-kernel.md) | Governed execution harness with witnessed checkpoints | Research prototype | 2 at Level 2 |
| CATHEDRAL | [Assurance Lab](programmes/cathedral/assurance-lab.md) | Exhaustive finite models of how evidence becomes authority | Research prototype | 1 at Level 2, 1 at Level 1 |
| CATHEDRAL | [ZOREL-717 and AEGIS](programmes/cathedral/zorel-aegis.md) | Hardware veto specification and layered software guard | Partly specified | 2 at Level 2, 1 at Level 1 |
| LABYRINTH | [FLUMEN R002](programmes/labyrinth/flumen.md) (flagship) | Correcting a learner whose feedback has silently inverted | Research experiment | 2 at Level 2 |
| LABYRINTH | [FRI-001 Causal Discovery Benchmark](programmes/labyrinth/fri-001-causal.md) | Choosing interventions that tell causal models apart | Research experiment | 3 at Level 2 |
| LABYRINTH | [BASA R007](programmes/labyrinth/basa.md) | Carrying learned priors over to new combined tasks | Research experiment | 2 at Level 2 |
| LABYRINTH | [AURORA R009 and EGAR](programmes/labyrinth/aurora.md) | Deciding when to audit evidence that may share a hidden bias | Research experiment | 3 at Level 2 |
| WEAVER | [WEAVER OS](programmes/weaver/weaver-os.md) | The canonical repository: signed-authority verifier, policy and release checks | Research prototype | 1 at Level 2 |
| WEAVER | [METANOIA (PHILOSOPHIA v0.7)](programmes/weaver/metanoia.md) | Revising stored beliefs when their evidence is withdrawn | Research prototype | 1 at Level 2 |
| MATHEMATICA | [LUDUS 012 and 014 (MathOS)](programmes/mathematica/ludus.md) | Bounds on the smallest tournament-like relation with a given overlap property | Research result | 2 at Level 2, 2 at Level 1 |
| MATHEMATICA | [Golay octad colouring (CP006)](programmes/mathematica/golay.md) | Colouring results on the octad disjointness graph, with checkable certificates | Research result | 1 at Level 2, 1 at Level 1 |
| MATHEMATICA | [Mathematical Discovery Engine v0.6](programmes/mathematica/discovery-engine.md) | Exact symbolic algebra that emits checkable certificates | Research tool | 1 at Level 2 |
| MATHEMATICA | [Exceptional algebra and formalization](programmes/mathematica/exceptional-algebra.md) | Exact E8 and Albert-algebra computations, and a first Lean build | Research prototype | 3 at Level 2, 1 at Level 1 |
| INFRASTRUCTURE | [TECHNE Synthesis 007](programmes/infrastructure/techne.md) | A benchmark for whether engineering notes transfer to new tasks | Instrument ready, study not run | 1 at Level 2, 1 at Level 0 |
| INFRASTRUCTURE | [PRAXIS-QOPT](programmes/infrastructure/praxis-qopt.md) | Governed optimization compared with simulated quantum optimization | Research experiment | 1 at Level 2 |
| WEAVER | [ARCHIVUM Research Console](products/archivum.md) (flagship) | Offline evidence workbench: sources, passages, claims and conflicts | Pilot | 4 at Level 2 |
| INFRASTRUCTURE | [VERITAS Verification Toolkit](products/veritas.md) (flagship) | Bounded checks that a code change keeps, or breaks, stated behaviour | Tested scope | 3 at Level 2, 1 at Level 0 |
| PRODUCTS | [CADENCE Gold Miner v0.2](products/cadence.md) | Local recorder that suggests which vocal take to listen to first | Prototype | 1 at Level 2, 1 at Level 1 |
| SOPHIAMYTHOS | [LUX ORDO](products/lux-ordo.md) | Offline reader that links a knowledge graph to its source passages | Release candidate | 1 at Level 2, 1 at Level 1 |
| PRODUCTS | [OPEN BOARD](products/open-board.md) | Board where verifiers vote on work that anyone can recompute | Research | 2 at Level 2 |
| PRODUCTS | [OPEN CIRCLE v2.7.1](products/open-circle.md) | Event-based community app with consent and venue-privacy rules | Research, fictional users only | 1 at Level 2 |
<!-- /generated -->

"Stage" is the author's own term for the products, and otherwise a plain description of what exists. "Claims" counts the separately classified claims in each dossier; [GOVERNANCE.md](GOVERNANCE.md) defines the levels.

The systems fall into three groups. Each dossier's first line says which one applies.

- **Documented engineering output:** working software with tests.
- **Research result awaiting independent review:** an experiment or computation that reproduces locally.
- **Exploratory research:** specifications, instruments and early designs.

## Not yet evidenced

These are named in the portfolio description but have no dossier, because nothing here supports one yet.

<!-- generated:not-evidenced -->
| Programme | System | Why it has no dossier |
| --- | --- | --- |
| LABYRINTH | M006 (UNIVERSALIS INTELLECTUS) | Located, but the 61 MB archive is over the connector's download limit. Its reported figures are not repeated here as results. |
| MATHEMATICA | INVARIANTIA | No package with this name was found. A handoff note reports results for v0.7; they could not be checked. |
| MATHEMATICA | Golay CP007 | Located, 16 MB, over the same limit. |
| MATHEMATICA | Lean formalizations | The Lean projects were not built: that needs a Mathlib toolchain and several gigabytes. |
| SOPHIAMYTHOS | PHILOSOPHIA MAGNA | Scholarly programme. Its software part is covered under METANOIA; the writing needs scholarly review, not a test run. |
| SOPHIAMYTHOS | CODEX UNIVERSALIS | Manuscript work with no runnable artifact found. |
| SOPHIAMYTHOS | SOPHIA–LOGOS | Manuscript work with no runnable artifact found. |
| PRODUCTS | Applied domains | Computational physics, electromagnetic engineering, neurotechnology, energy and marine systems, public-sector systems and social systems research are at concept or feasibility stage. None has been field tested. |
<!-- /generated -->

## Figures reported elsewhere and not confirmed here

| Figure | Where it comes from | Status |
| --- | --- | --- |
| 19 documents, 1,327 passages, 23 of 26 questions | January 2027 portfolio text | This version of ARCHIVUM was not found. The tested version has 16 documents and 15 questions. |
| 2,619 catalogue records | Same | A different catalogue. Not checked. |
| 2,180 inventoried files | Portfolio Draft 001 | The December 30 handoff lists 2,140 files across the same five collections. Not reconciled. |
| 90 GitHub repositories | Portfolio Draft 001 | Superseded by the count below. |

## Repositories

<!-- generated:repositories -->
91 public GitHub repositories: 25 not marked as forks, and 66 forks of other people's projects. Forks are not presented here as original work.
<!-- /generated -->

GitHub does not flag every copy. `Delta-RPM-Protocol` is not marked as a fork, but `Weaver_Os` records that it originated with someone else. The full list is in `evidence/repositories.json`.

## Ways of working

The programme draws on Python, JavaScript and TypeScript, C++, Verilog, SQLite, exact computation, certificate checking, experiment design, and access-control and audit design. The dossiers show where each is used. This is a description of the work, not a certification of proficiency.

Much of the code and writing was produced with AI assistance under the author's direction. Same-author tests therefore share the same blind spots, which is the main reason outside review comes next.
