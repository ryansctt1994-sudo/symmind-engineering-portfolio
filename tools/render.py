#!/usr/bin/env python3
"""Fill the generated blocks in the portfolio's Markdown from the evidence files.

    python tools/render.py

A generated block sits between <!-- generated:NAME --> and <!-- /generated -->.
Edit the JSON under evidence/, not the block: validate_portfolio.py fails when
a block does not match.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCK = re.compile(r"(<!-- generated:([\w-]+) -->\n).*?(<!-- /generated -->)", re.S)
LEVELS = {0: "Concept", 1: "Implemented", 2: "Locally reproduced",
          3: "Independently reproduced", 4: "Qualified for defined use"}
CATEGORIES = {"engineering": "Documented engineering output",
              "result": "Research result awaiting independent review",
              "exploratory": "Exploratory research"}


class Evidence:
    def __init__(self, root: Path):
        self.root = root
        folder = root / "evidence"

        def load(name):
            return json.loads((folder / name).read_text(encoding="utf-8"))

        self.claims = load("claims.json")["claims"]
        self.sources = {s["id"]: s for s in load("sources.json")["sources"]}
        self.checks = {c["id"]: c for c in load("checks.json")["checks"]}
        register = load("systems.json")
        self.standing = register["standing"]
        self.systems = {s["id"]: s for s in register["systems"]}
        self.not_evidenced = register["not_evidenced"]
        self.reviews = load("review-register.json")["reviews"]
        self.repositories = load("repositories.json")["repositories"]
        self.records = {p.stem: json.loads(p.read_text(encoding="utf-8"))
                        for p in sorted((folder / "evaluations").glob("*.json"))}

    def claims_of(self, system: str) -> list[dict]:
        return [c for c in self.claims if c["system"] == system]

    def checks_of(self, system: str) -> list[str]:
        seen = dict.fromkeys(e["check"] for c in self.claims_of(system) for e in c.get("evidence", []))
        return list(seen)


def show(value) -> str:
    return f"{value:,}" if isinstance(value, int) else str(value)


def table(head: list[str], rows: list[list[str]]) -> str:
    lines = ["| " + " | ".join(head) + " |", "|" + " --- |" * len(head)]
    lines += ["| " + " | ".join(c.replace("|", "\\|") for c in row) + " |" for row in rows]
    return "\n".join(lines) + "\n"


def results(ev: Evidence, system: str) -> str:
    rows = []
    for cid in ev.checks_of(system):
        rec = ev.records.get(cid)
        if not rec:
            rows.append([f"`{cid}`", ev.checks[cid]["about"], "No record", "", ""])
            continue
        measured = "; ".join(f"{k.replace('_', ' ')} {show(v)}" for k, v in rec["metrics"].items())
        rows.append([f"[`{cid}`]({up(ev, system)}evidence/evaluations/{cid}.json)", ev.checks[cid]["about"],
                     rec["outcome"], measured, f"{rec['date'][:10]}, {rec['environment']['python']}"])
    return table(["Check", "What ran", "Outcome", "Measured", "When, where"], rows)


def up(ev: Evidence, system: str) -> str:
    return "../" * (len(Path(ev.systems[system]["dossier"]).parts) - 1)


def claims(ev: Evidence, system: str) -> str:
    maths = ev.systems[system]["programme"] == "MATHEMATICA"
    rows = []
    for c in ev.claims_of(system):
        row = [f"`{c['id']}`", c["statement"]]
        if maths:
            row.append(c["result_type"])
        row += [f"{c['level']}, {LEVELS[c['level']].lower()}",
                ", ".join(f"`{e['check']}`" for e in c.get("evidence", [])) or "none", c["limitations"]]
        rows.append(row)
    return table(["Claim", "Statement", *(["Type of result"] if maths else []), "Level", "Checks", "Limits"], rows)


def reproduce(ev: Evidence, system: str) -> str:
    out = []
    for cid in ev.checks_of(system):
        check = ev.checks[cid]
        src = ev.sources[check["source"]]
        pin = f"commit `{src['commit']}`" if src["kind"] == "git" else f"SHA-256 `{src['sha256']}`"
        name = f"[{src['name']}]({src['url']})" if src["kind"] == "git" else f"`{src['name']}`"
        archives = [s for s in (check["source"], *check.get("extra_sources", [])) if ev.sources[s]["kind"] != "git"]
        needs = [f"Python {check.get('python', '3.12')}", *check.get("pip", []), *check.get("tools", [])]
        fixes = [n for group in check.get("patches", {}).values() for n in group]
        patched = " with " + " and ".join(f"[`{n}`]({up(ev, system)}patches/{n})" for n in fixes) if fixes else ""
        out += [f"**`{cid}`**: {name}, {pin}{patched}. Needs {', '.join(needs)}.", "", "```sh",
                f"python tools/reproduce.py {cid}" + (" --files DIR" if archives else ""), "", "# which runs:"]
        folder = "."
        for step in check["steps"]:
            if step.get("cwd", ".") != folder:
                folder = step.get("cwd", ".")
                out.append(f"# in {folder}")
            code = step.get("expect_exit", 0)
            out.append(step["run"] + (f"    # expected exit {code}" if code else ""))
        out += ["```", ""]
    return "\n".join(out)


def status(ev: Evidence, system: str) -> str:
    s = ev.systems[system]
    flag = " · Flagship" if s.get("flagship") else ""
    return f"{s['programme']}{flag} · {CATEGORIES[s['category']]} · Stage: {s['stage']}\n"


def systems(ev: Evidence) -> str:
    rows = []
    for s in ev.systems.values():
        levels = [c["level"] for c in ev.claims_of(s["id"])]
        count = ", ".join(f"{levels.count(n)} at Level {n}" for n in sorted(set(levels), reverse=True))
        rows.append([s["programme"], f"[{s['name']}]({s['dossier']})" + (" (flagship)" if s.get("flagship") else ""),
                     s["summary"], s["stage"], count])
    return table(["Programme", "System", "What it is", "Stage", "Claims"], rows)


def unevidenced(ev: Evidence) -> str:
    return table(["Programme", "System", "Why it has no dossier"],
                 [[n["programme"], n["name"], n["why"]] for n in ev.not_evidenced])


def repositories(ev: Evidence) -> str:
    forks = sum(r["fork"] for r in ev.repositories)
    total = len(ev.repositories)
    return (f"{total} public GitHub repositories: {total - forks} not marked as forks, and {forks} forks of other "
            f"people's projects. Forks are not presented here as original work.\n")


def licences(ev: Evidence) -> str:
    groups: dict[str, list[str]] = {}
    for s in ev.sources.values():
        groups.setdefault(s["licence"], []).append(f"`{s['name']}`")
    return table(["Licence", "Sources"], [[k, ", ".join(dict.fromkeys(v))] for k, v in sorted(groups.items())])


def render(root: Path) -> dict[Path, str]:
    """Return the full text every Markdown file with generated blocks should have."""
    ev = Evidence(root)
    by_path = {s["dossier"]: s["id"] for s in ev.systems.values()}
    local = {"status": status, "results": results, "reproduce": reproduce, "claims": claims}
    wide = {"systems": systems, "not-evidenced": unevidenced, "repositories": repositories,
            "licences": licences}
    out = {}
    for path in markdown(root):
        text = path.read_text(encoding="utf-8")
        system = by_path.get(path.relative_to(root).as_posix())

        def fill(m):
            name = m[2]
            if name in wide:
                body = wide[name](ev)
            elif name in local and system:
                body = local[name](ev, system)
            else:
                raise ValueError(f"{path.relative_to(root)}: unknown generated block '{name}'")
            return f"{m[1]}{body}{m[3]}"

        new = BLOCK.sub(fill, text)
        if BLOCK.search(text):
            out[path] = new
    return out


def markdown(root: Path) -> list[Path]:
    return [p for p in sorted(root.rglob("*.md")) if ".git" not in p.relative_to(root).parts]


if __name__ == "__main__":
    changed = 0
    for path, text in render(ROOT).items():
        if path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8")
            changed += 1
    print(f"{changed} file(s) updated")
    sys.exit(0)
