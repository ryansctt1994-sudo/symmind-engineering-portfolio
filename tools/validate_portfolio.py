#!/usr/bin/env python3
"""Check that the portfolio agrees with itself.

    python tools/validate_portfolio.py

Every claim must point at pinned sources, state its limits, and hold no more
than the level its evidence supports. Numbers in claims must equal the numbers
in the run records, and the tables in the dossiers must equal the JSON.

A pass means the documents are consistent. It does not mean any claim is true,
certified or independently confirmed. Exit code: 0 consistent, 1 problems found.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import render  # noqa: E402
from reproduce import definition_digest, patch_digests  # noqa: E402

HEADINGS = ["Problem", "Architecture", "Implementation", "Test results", "Reproduce it", "Limitations", "Evidence"]
RESULT_TYPES = {"proven theorem", "certified finite statement", "conditional argument",
                "conjecture", "exploratory observation", "software"}
PROGRAMMES = {"CATHEDRAL", "LABYRINTH", "WEAVER", "MATHEMATICA", "SOPHIAMYTHOS", "INFRASTRUCTURE", "PRODUCTS"}
HEX = {"commit": re.compile(r"[0-9a-f]{40}"), "sha256": re.compile(r"[0-9a-f]{64}")}

# Words that claim more than Level 2 evidence can show, unless the sentence negates them.
OVERCLAIM = re.compile(r"production[- ]ready|\bcertified\b(?! finite)|independently (?:reproduced|verified|validated)"
                       r"|peer[- ]reviewed|state[- ]of[- ]the[- ]art|fully verified|\bguarantees?\b", re.I)
NEGATION = re.compile(r"\b(?:no|not|never|none|nor|without|neither|cannot|isn't|doesn't|hasn't|before|until)\b", re.I)
WORDING_EXEMPT = {"GOVERNANCE.md"}  # defines the level names

PRIVATE = re.compile(r"(?:drive|docs)\.google\.com|dropbox\.com/|chatgpt\.com/|[\w.+-]+@[\w-]+\.[a-z]{2,}", re.I)
LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)\)")
STANDING = re.compile(r"\bE(\d)\s*[·/]\s*W(\d)\s*[·/]\s*O(\d)")


def validate(root: Path) -> list[str]:
    """Return every problem found; an empty list means the portfolio is consistent."""
    try:
        ev = render.Evidence(root)
    except (OSError, KeyError, json.JSONDecodeError) as e:
        return [f"evidence files cannot be read: {type(e).__name__}: {e}"]
    try:
        problems = (sources(ev) + patches(ev) + systems(ev) + records(ev) + claims(ev) + reviews(ev))
        if not problems:  # the tables are only meaningful once the JSON is sound
            problems += generated(root)
    except (KeyError, TypeError) as e:
        return [f"evidence files are malformed: {type(e).__name__}: {e}"]
    return problems + text(root, ev)


def duplicates(root: Path, name: str, key: str) -> list[str]:
    ids = [x["id"] for x in json.loads((root / "evidence" / name).read_text(encoding="utf-8"))[key]]
    return [f"{name}: duplicate id {i}" for i in sorted({i for i in ids if ids.count(i) > 1})]


def sources(ev) -> list[str]:
    out = duplicates(ev.root, "sources.json", "sources") + duplicates(ev.root, "checks.json", "checks")
    repos = {r["name"]: r["fork"] for r in ev.repositories}
    for s in ev.sources.values():
        pin = "commit" if s["kind"] == "git" else "sha256"
        if not HEX[pin].fullmatch(s.get(pin, "")):
            out.append(f"{s['id']}: needs a full {pin}")
        if s["kind"] == "git" and repos.get(s["name"]) is not False:
            out.append(f"{s['id']}: {s['name']} is not listed as an original repository")
    for c in ev.checks.values():
        for src in [c["source"], *c.get("extra_sources", [])]:
            if src not in ev.sources:
                out.append(f"{c['id']}: unknown source {src}")
        if not any(c["id"] == e["check"] for claim in ev.claims for e in claim.get("evidence", [])):
            out.append(f"{c['id']}: no claim uses this check")
    return out


def patches(ev) -> list[str]:
    out, used, folder = [], set(), ev.root / "patches"
    for c in ev.checks.values():
        for src, names in c.get("patches", {}).items():
            used |= set(names)
            if src not in [c["source"], *c.get("extra_sources", [])]:
                out.append(f"{c['id']}: patches {src}, which it does not use")
            out += [f"{c['id']}: patches/{n} does not exist" for n in names if not (folder / n).is_file()]
    out += [f"patches/{p.name}: no check uses this patch" for p in sorted(folder.glob("*.patch")) if p.name not in used]
    return out


def systems(ev) -> list[str]:
    out = duplicates(ev.root, "systems.json", "systems")
    registered = {s["dossier"] for s in ev.systems.values()}
    for s in ev.systems.values():
        path = ev.root / s["dossier"]
        if s["programme"] not in PROGRAMMES:
            out.append(f"{s['id']}: unknown programme {s['programme']}")
        if s["category"] not in render.CATEGORIES:
            out.append(f"{s['id']}: unknown category {s['category']}")
        if not ev.claims_of(s["id"]):
            out.append(f"{s['id']}: has a dossier but no claims")
        if not path.is_file():
            out.append(f"{s['id']}: dossier {s['dossier']} does not exist")
            continue
        body = path.read_text(encoding="utf-8")
        found = re.findall(r"^## (.+)$", body, re.M)
        if [h for h in found if h in HEADINGS] != HEADINGS:
            out.append(f"{s['dossier']}: needs these sections in order: {', '.join(HEADINGS)}")
        for block in ("status", "results", "reproduce", "claims"):
            if f"<!-- generated:{block} -->" not in body:
                out.append(f"{s['dossier']}: missing generated block '{block}'")
    for folder in ("programmes", "products"):
        for p in sorted((ev.root / folder).rglob("*.md")):
            if p.relative_to(ev.root).as_posix() not in registered:
                out.append(f"{p.relative_to(ev.root)}: dossier is not in systems.json")
    return out


def records(ev) -> list[str]:
    out = []
    for cid, rec in ev.records.items():
        check = ev.checks.get(cid)
        if not check or rec["check"] != cid:
            out.append(f"evaluations/{cid}.json: no such check")
            continue
        folder = ev.root / "patches"
        try:
            current = definition_digest(check, ev.sources, folder)
            if rec.get("patches", {}) != patch_digests(check, folder):
                out.append(f"{cid}: the record names other patches than the check")
        except (OSError, KeyError):
            continue    # a missing patch or source is already reported
        if rec["definition"] != current:
            out.append(f"{cid}: the check or its source changed after this record; run it again with --record")
        met = (len(rec["steps"]) == len(check["steps"])
               and all(s["exit"] == s["expected_exit"] for s in rec["steps"])
               and all(rec["metrics"].get(k) == v for k, v in check.get("expect", {}).items()))
        if (rec["outcome"] == "PASS") != met:
            out.append(f"{cid}: outcome {rec['outcome']} does not follow from its own steps and metrics")
    return out


def claims(ev) -> list[str]:
    out = duplicates(ev.root, "claims.json", "claims")
    for c in ev.claims:
        cid, level = c["id"], c["level"]
        if type(level) is not int or level not in render.LEVELS:
            out.append(f"{cid}: level must be 0 to 4")
            continue
        if c["system"] not in ev.systems:
            out.append(f"{cid}: unknown system {c['system']}")
            continue
        if not c["statement"].strip() or not c["limitations"].strip():
            out.append(f"{cid}: needs a statement and its limitations")
        maths = ev.systems[c["system"]]["programme"] == "MATHEMATICA"
        if maths and c.get("result_type") not in RESULT_TYPES:
            out.append(f"{cid}: mathematical claims need a result_type")
        if not c["sources"]:
            out.append(f"{cid}: cites no source")
        out += [f"{cid}: unknown source {s}" for s in c["sources"] if s not in ev.sources]

        passing = 0
        for e in c.get("evidence", []):
            rec = ev.records.get(e["check"])
            if e["check"] not in ev.checks:
                out.append(f"{cid}: unknown check {e['check']}")
            elif not rec:
                out.append(f"{cid}: {e['check']} has no run record")
            else:
                if ev.checks[e["check"]]["source"] not in c["sources"]:
                    out.append(f"{cid}: does not cite the source that {e['check']} ran")
                passing += rec["outcome"] == "PASS"
                for name, value in e.get("metrics", {}).items():
                    if rec["metrics"].get(name) != value:
                        out.append(f"{cid}: says {name} is {value}, {e['check']} measured {rec['metrics'].get(name)}")
        kinds = {r["kind"] for r in ev.reviews if cid in r["claims"] and r["result"] == "confirmed"}
        if level >= 2 and not passing:
            out.append(f"{cid}: Level {level} needs a passing run record")
        if level >= 3 and "independent-reproduction" not in kinds:
            out.append(f"{cid}: Level {level} needs a confirmed independent reproduction")
        if level >= 4 and "qualification" not in kinds:
            out.append(f"{cid}: Level 4 needs a confirmed qualification review")
    return out


def reviews(ev) -> list[str]:
    out, known = [], {c["id"] for c in ev.claims}
    for r in ev.reviews:
        for field in ("reviewer", "relationship", "date", "kind", "result", "claims", "report"):
            if not r.get(field):
                out.append(f"review {r.get('id', '?')}: missing {field}")
        if r.get("relationship") != "independent" and r.get("kind") == "independent-reproduction":
            out.append(f"review {r.get('id', '?')}: reviewer is not independent")
        out += [f"review {r.get('id', '?')}: unknown claim {c}" for c in r.get("claims", []) if c not in known]
    return out


def generated(root: Path) -> list[str]:
    try:
        wanted = render.render(root)
    except ValueError as e:
        return [str(e)]
    return [f"{p.relative_to(root)}: generated tables are out of date; run tools/render.py"
            for p, body in wanted.items() if p.read_text(encoding="utf-8") != body]


def text(root: Path, ev) -> list[str]:
    out = []
    standing = STANDING.search(ev.standing).groups()
    for path in render.markdown(root):
        name, body = path.relative_to(root).as_posix(), path.read_text(encoding="utf-8")
        for target in LINK.findall(re.sub(r"```.*?```", "", body, flags=re.S)):
            if not re.match(r"[a-z]+:|#", target) and not (path.parent / target.split("#")[0]).exists():
                out.append(f"{name}: broken link {target}")
        for m in STANDING.finditer(body):
            if m.groups() != standing:
                out.append(f"{name}: standing {m[0]} differs from the recorded {ev.standing}")
        if name not in WORDING_EXEMPT:
            out += [f"{name}: {p}" for p in overclaims(body)]
    for path in sorted((root / "evidence").rglob("*.json")):
        out += [f"{path.relative_to(root)}: {p}" for p in private(path.read_text(encoding="utf-8"))]
    for path in [*render.markdown(root), *sorted((root / "patches").glob("*.patch"))]:
        out += [f"{path.relative_to(root)}: {p}" for p in private(path.read_text(encoding="utf-8"))]
    return out


def overclaims(body: str) -> list[str]:
    out = []
    for sentence in re.split(r"(?<=[.!?])\s+|\n\s*\n|\n(?=[|#*-])|\|", body):
        m = OVERCLAIM.search(sentence)
        if m and not NEGATION.search(sentence):
            out.append(f"claims too much: '{m[0]}' in '{' '.join(sentence.split())[:90]}'")
    return out


def private(body: str) -> list[str]:
    return [f"contains a private link or address: {m[:24]}…" for m in sorted(set(PRIVATE.findall(body)))]


def main() -> int:
    root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else render.ROOT
    problems = validate(root)
    for p in problems:
        print(f"PROBLEM {p}")
    if problems:
        print(f"\n{len(problems)} problem(s).")
        return 1
    print("Consistent. This checks the documents against the evidence files; it does not certify any claim.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
