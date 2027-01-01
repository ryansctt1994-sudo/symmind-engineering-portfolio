#!/usr/bin/env python3
"""Run the portfolio's checks against pinned sources and record what happened.

    python tools/reproduce.py --list
    python tools/reproduce.py CHK-TYPED-EQUIVALENCE --files ~/symmind-archives
    python tools/reproduce.py CHK-WEAVER-OS --repos ~/src --record

Each check in evidence/checks.json names one pinned source: a git commit, or a
file identified by its SHA-256. The source is copied into a new temporary
directory, so your originals are never modified. A check can name proposed fixes
from patches/, which are applied to that copy. Without --record nothing in the
repository changes; with it, evidence/evaluations/<check>.json is replaced.

  --repos DIR   look here for existing clones before cloning from GitHub
  --files DIR   look here for archives; files are matched by SHA-256, not name
  --logs DIR    write each full log here, except logs that quote private documents

These checks run the code inside the source. Only run sources you trust.
Exit code: 0 all checks passed, 1 a check failed, 2 a check could not run.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import platform
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RECORDS = ROOT / "evidence" / "evaluations"
PATCHES = ROOT / "patches"
TAIL_LINES = 12


class CannotRun(Exception):
    """The check could not be attempted (missing file, tool or interpreter)."""


def load(name: str):
    return json.loads((ROOT / "evidence" / name).read_text(encoding="utf-8"))


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def patch_digests(check: dict, folder: Path = PATCHES) -> dict[str, str]:
    names = [n for group in check.get("patches", {}).values() for n in group]
    return {n: sha256(folder / n) for n in names}


def definition_digest(check: dict, sources: dict, folder: Path = PATCHES) -> str:
    """Ties a record to the exact check, source pins and patches that produced it."""
    used = {i: sources[i] for i in [check["source"], *check.get("extra_sources", [])]}
    pins = {i: s.get("commit") or s.get("sha256") for i, s in used.items()}
    what = {k: check.get(k) for k in ("steps", "metrics", "expect", "compare", "python", "pip")}
    if check.get("patches"):
        what["patches"] = {"to": check["patches"], "sha256": patch_digests(check, folder)}
    return hashlib.sha256(json.dumps([what, pins], sort_keys=True).encode()).hexdigest()


class Files:
    """Finds files under a directory by SHA-256, hashing only matching sizes."""

    def __init__(self, folder: Path | None):
        self.by_size: dict[int, list[Path]] = {}
        self.folder = folder
        if folder:
            for p in folder.rglob("*"):
                if p.is_file() and not p.is_symlink():
                    self.by_size.setdefault(p.stat().st_size, []).append(p)

    def find(self, source: dict) -> Path:
        for p in self.by_size.get(source["bytes"], []):
            if sha256(p) == source["sha256"]:
                return p
        where = f"under {self.folder}" if self.folder else "(pass --files DIR)"
        raise CannotRun(f"{source['name']} with SHA-256 {source['sha256'][:12]}… not found {where}")


def unpack(archive: Path, dest: Path) -> None:
    root = dest.resolve()
    with zipfile.ZipFile(archive) as z:
        for item in z.infolist():
            target = (dest / item.filename).resolve()
            if root not in target.parents and target != root:
                raise CannotRun(f"unsafe path in archive: {item.filename}")
            if stat.S_ISLNK(item.external_attr >> 16):
                raise CannotRun(f"symlink in archive: {item.filename}")
        z.extractall(dest)


def fetch(source: dict, dest: Path, files: Files, repos: Path | None) -> None:
    dest.mkdir(parents=True)
    if source["kind"] == "git":
        origin = source["url"]
        local = repos / source["name"] if repos else None
        if local and (local / ".git").exists():
            origin = str(local.resolve())
        git(["clone", "-q", "--no-hardlinks", origin, str(dest)])
        git(["-C", str(dest), "checkout", "-q", source["commit"]])
        return
    path = files.find(source)
    if source["kind"] == "zip":
        unpack(path, dest)
    elif source["kind"] == "bundle":
        git(["clone", "-q", str(path), str(dest)])
        git(["-C", str(dest), "checkout", "-q", source["commit"]])
    elif source["kind"] == "tar":
        import tarfile
        with tarfile.open(path) as t:
            t.extractall(dest, filter="data")
    else:
        shutil.copy(path, dest / "source")


def apply_patches(check: dict, source: str, folder: Path) -> None:
    for name in check.get("patches", {}).get(source, []):
        r = subprocess.run(["git", "apply", str(PATCHES / name)], cwd=folder, capture_output=True, text=True)
        if r.returncode:
            raise CannotRun(f"{name} does not apply to {source}: {r.stderr.strip()[-300:]}")


def git(args: list[str]) -> None:
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    if r.returncode:
        raise CannotRun(f"git {args[0]} failed: {r.stderr.strip()[-300:]}")


def environment(check: dict, work: Path) -> tuple[dict, dict]:
    """A fresh virtual environment with the pinned packages, first on PATH."""
    version = check.get("python", "3.12")
    base = shutil.which(f"python{version}")
    if not base:
        raise CannotRun(f"python{version} is not installed")
    for tool in check.get("tools", []):
        if not shutil.which(tool):
            raise CannotRun(f"{tool} is not installed")
    venv = work / "venv"
    pip = check.get("pip", [])
    uses_pip = bool(pip) or any("pip install" in s["run"] for s in check["steps"])
    subprocess.run([base, "-m", "venv", *([] if uses_pip else ["--without-pip"]), str(venv)], check=True)
    if pip:
        r = subprocess.run([str(venv / "bin/python"), "-m", "pip", "install", "-q", *pip],
                           capture_output=True, text=True)
        if r.returncode:
            raise CannotRun(f"pip install failed: {r.stderr.strip()[-300:]}")
    env = {k: v for k, v in os.environ.items() if not k.startswith(("PYTHON", "VIRTUAL_ENV"))}
    env.update(PATH=f"{venv}/bin:{env['PATH']}", OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1")
    seen = {"platform": platform.platform(), "python": output([str(venv / "bin/python"), "-V"])}
    if pip:
        seen["packages"] = output([str(venv / "bin/python"), "-m", "pip", "freeze"]).splitlines()
    for tool in check.get("tools", []):
        seen[tool] = output([tool, "-V" if tool == "iverilog" else "--version"]).splitlines()[0]
    return env, seen


def output(cmd: list[str]) -> str:
    r = subprocess.run(cmd, capture_output=True, text=True)
    return (r.stdout or r.stderr).strip()


def differences(a, b, ignore: set[str], at: str = "") -> tuple[int, list[str]]:
    """Count compared leaf values, and list the paths that differ."""
    if at in ignore:
        return 0, []
    if isinstance(a, dict) and isinstance(b, dict):
        pairs = [(a.get(k), b.get(k), f"{at}/{k}") for k in sorted(set(a) | set(b))]
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        pairs = [(x, y, f"{at}/{i}") for i, (x, y) in enumerate(zip(a, b))]
    else:
        return 1, [] if type(a) is type(b) and a == b else [at]
    total, where = 0, []
    for x, y, p in pairs:
        n, d = differences(x, y, ignore, p)
        total, where = total + n, where + d
    return total, where


def number(text: str):
    value = float(text.replace(",", ""))
    return int(value) if value.is_integer() and "." not in text else value


def run_check(check: dict, sources: dict, files: Files, repos: Path | None, keep: bool,
              logs: Path | None = None) -> dict:
    work = Path(tempfile.mkdtemp(prefix="portfolio-"))
    try:
        src = work / "src"
        fetch(sources[check["source"]], src, files, repos)
        apply_patches(check, check["source"], src)
        names = {"tools": str(ROOT / "tools"), "files": str(files.folder or ""), "work": str(work)}
        for extra in check.get("extra_sources", []):
            if sources[extra]["kind"] == "git":
                fetch(sources[extra], work / extra, files, repos)
                apply_patches(check, extra, work / extra)
                names[extra] = str(work / extra)
            else:
                names[extra] = str(files.find(sources[extra]))
        env, seen = environment(check, work)
        shipped = {c["file"]: json.loads((src / c["file"]).read_text()) for c in check.get("compare", [])}

        log, steps, stopped = [], [], False
        for step in check["steps"]:
            command = re.sub(r"\{([\w-]+)\}", lambda m: names.get(m[1], m[0]), step["run"])
            start = time.monotonic()
            r = subprocess.run(["bash", "-c", command], cwd=src / step.get("cwd", "."), env=env,
                               stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
            log.append(f"$ {step['run']}\n{r.stdout}")
            want = step.get("expect_exit", 0)
            steps.append({"run": step["run"], "cwd": step.get("cwd", "."), "exit": r.returncode,
                          "expected_exit": want, "seconds": round(time.monotonic() - start, 1)})
            if r.returncode != want:
                stopped = True
                break

        text = "\n".join(log).replace(str(work), "<work>").replace(str(files.folder or "\0"), "<files>")
        if logs and not check.get("private_log"):
            logs.mkdir(parents=True, exist_ok=True)
            (logs / f"{check['id']}.log").write_text(text, encoding="utf-8")
        metrics = {}
        for name, pattern in check.get("metrics", {}).items():
            # "count:" counts the matches, "first:" reads the first; otherwise the last.
            how, _, rest = pattern.partition(":")
            found = re.findall(rest if how in ("count", "first") else pattern, text, re.M)
            if how == "count":
                metrics[name] = len(found)
            else:
                metrics[name] = number(found[0 if how == "first" else -1]) if found else None
        if not stopped:
            for c in check.get("compare", []):
                total, where = differences(shipped[c["file"]], json.loads((src / c["file"]).read_text()),
                                           set(c.get("ignore", [])))
                metrics["values_compared"] = total
                metrics["values_different"] = len(where)
        expect = check.get("expect", {})
        ok = not stopped and all(metrics.get(k) == v for k, v in expect.items())
        return {
            "check": check["id"],
            "outcome": "PASS" if ok else "FAIL",
            "source": {"id": check["source"],
                       "pin": sources[check["source"]].get("commit") or sources[check["source"]]["sha256"]},
            **({"patches": patch_digests(check)} if check.get("patches") else {}),
            "definition": definition_digest(check, sources),
            "date": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
            "performed_by": "author-side",
            "environment": seen,
            "steps": steps,
            "metrics": metrics,
            "log_sha256": hashlib.sha256(text.encode()).hexdigest(),
            # Logs that quote private documents are kept only as a digest.
            "log_tail": [] if check.get("private_log") else
                        [line[:200] for line in text.strip().splitlines()[-TAIL_LINES:]],
        }
    finally:
        if keep:
            print(f"    kept {work}")
        else:
            shutil.rmtree(work, ignore_errors=True)


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("checks", nargs="*", help="check IDs, or 'all'")
    p.add_argument("--list", action="store_true")
    p.add_argument("--repos", type=Path)
    p.add_argument("--files", type=Path)
    p.add_argument("--logs", type=Path)
    p.add_argument("--record", action="store_true", help="replace the stored run record")
    p.add_argument("--keep", action="store_true", help="keep the temporary directory")
    args = p.parse_args(argv)

    checks = {c["id"]: c for c in load("checks.json")["checks"]}
    sources = {s["id"]: s for s in load("sources.json")["sources"]}
    if args.list or not args.checks:
        for c in checks.values():
            print(f"{c['id']:30} {sources[c['source']]['kind']:7} {c['about']}")
        return 0
    wanted = list(checks) if args.checks == ["all"] else args.checks
    unknown = [c for c in wanted if c not in checks]
    if unknown:
        p.error(f"unknown check: {', '.join(unknown)}")

    files, worst = Files(args.files), 0
    for cid in wanted:
        try:
            record = run_check(checks[cid], sources, files, args.repos, args.keep, args.logs)
        except CannotRun as e:
            print(f"SKIP {cid}: {e}", flush=True)
            worst = max(worst, 2)
            continue
        seconds = sum(s["seconds"] for s in record["steps"])
        print(f"{record['outcome']} {cid} ({seconds:.0f}s) {json.dumps(record['metrics'])}", flush=True)
        if record["outcome"] == "FAIL":
            worst = max(worst, 1)
            print("    " + "\n    ".join(record["log_tail"]), flush=True)
        if args.record:
            RECORDS.mkdir(parents=True, exist_ok=True)
            (RECORDS / f"{cid}.json").write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n",
                                                 encoding="utf-8")
    return worst


if __name__ == "__main__":
    sys.exit(main())
