# SYMMIND Ω 369: research and engineering portfolio

Independent research and software by Ryan Scott, documented project by project. Each dossier says what problem the system addresses, how it works, what its tests showed when they were run, how to run them again, and what is still unproven.

**Start here:** [PORTFOLIO.md](PORTFOLIO.md) lists every system. The four flagships are:

- [ARCHIVUM](products/archivum.md): answers questions from a private document collection, with the source passage
- [VERITAS](products/veritas.md): checks whether a code change kept its stated behaviour, for a small class of programs
- [Authority Spine](programmes/cathedral/authority-spine.md): lets an agent act only under a valid, single-use grant
- [FLUMEN](programmes/labyrinth/flumen.md): corrects a learner whose feedback has silently flipped

Failures are collected in [negative results and open defects](research/negative-results-and-defects.md).

## Standing

**E2 · W0 · O0 · V008 HOLD.** Selected results reproduce locally. Nobody outside the project has confirmed them, and nothing here is authorized for operational use. Every recorded run was made on the author's side.

This is an index of evidence. `Weaver_Os` remains the portfolio's anchor, and the source repositories remain authoritative for their own code.

## Run a check

You need Python 3.12. Some checks need more, and each dossier lists what.

```sh
python tools/reproduce.py --list
python tools/reproduce.py CHK-CATHEDRAL-VERIFIED            # clones a public repository
python tools/reproduce.py CHK-LUDUS-012 --files ~/archives  # finds the archive by SHA-256
```

Add `--record` to replace the stored run record with yours. Checks run the code in the source they name, so run only sources you trust.

Git sources are public. The other sources are archives the author holds; ask for the one you want to check.

## Check the portfolio itself

```sh
python tools/render.py               # refresh the generated tables
python tools/validate_portfolio.py   # confirm claims, records, links and tables agree
python -m unittest discover -s tests
```

A pass means the documents agree with the evidence files. It does not certify any claim.

On GitHub, three workflows do this work. *Portfolio integrity* runs the two checks above on every change. *Security and release qualification* looks for secrets and confirms that frozen versions are unchanged. *Research reproduction* runs the code of one public source, and only when someone starts it by hand.

## Layout

| Path | Contents |
| --- | --- |
| [PORTFOLIO.md](PORTFOLIO.md) | Overview, system register, and what is not yet evidenced |
| [GOVERNANCE.md](GOVERNANCE.md) | Evidence levels, rules for claims, decisions |
| `programmes/`, `products/` | One dossier per system |
| `research/` | Negative results, open defects, and [studies](research/studies/fri-001-causal-paired/report.md) with their protocols |
| [`patches/`](patches/README.md) | Proposed fixes, tested on copies and not merged |
| `evidence/` | Claims, pinned sources, check definitions, run records, reviews, repositories |
| [`collaboration/`](collaboration/README.md) | Tasks, reviews and handoffs shared by the AI collaborators; rules in [AGENTS.md](AGENTS.md) |
| `tools/`, `tests/` | Reproduction, table generation, validation |

There is no licence yet, so no reuse rights are granted. See [GOVERNANCE.md](GOVERNANCE.md#decisions).
