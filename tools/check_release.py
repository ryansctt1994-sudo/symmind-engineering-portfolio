#!/usr/bin/env python3
"""Confirm that the frozen versions in evidence/releases.json have not been rewritten.

    python tools/check_release.py                  # the commits recorded there
    python tools/check_release.py --archive FILE   # also an archive delivered as a release

Needs full history. Exit code: 0 all match, 1 something differs.
"""
import hashlib
import json
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def git(*args):
    r = subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def line(*args):
    return (git(*args) or b"").decode().strip()


def check_version(r):
    """The commit ID is what is frozen. A tag is optional, but if there is one it must agree."""
    name, commit = r["tag"], r["commit"]
    if line("cat-file", "-t", commit) != "commit":
        return [f"{name}: commit {commit[:12]} is not in this history"]
    found = []
    if line("rev-parse", f"{commit}^{{tree}}") != r["tree"]:
        found.append(f"{name}: the commit holds other files than recorded")
    if len(line("ls-tree", "-r", "--name-only", commit).splitlines()) != r["files"]:
        found.append(f"{name}: the commit holds another number of files than recorded")
    if git("merge-base", "--is-ancestor", commit, "HEAD") is None:
        found.append(f"{name}: current work does not build on it, so history was rewritten")
    tag = f"refs/tags/{name}"
    if git("rev-parse", "--verify", "--quiet", tag) is None:
        print(f"{name}: no tag here, checked by commit ID")
    elif line("rev-parse", f"{tag}^{{commit}}") != commit:
        found.append(f"{name}: the tag names another commit")
    return found


def check_archive(path, releases):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    r = next((r for r in releases if r["archive_sha256"] == digest), None)
    if not r:
        return [f"{path.name}: SHA-256 {digest} is not a recorded release"]
    with zipfile.ZipFile(path) as z:
        inside = {n.split("/", 1)[1]: z.read(n) for n in z.namelist() if not n.endswith("/")}
    names = line("ls-tree", "-r", "--name-only", r["commit"]).splitlines()
    if sorted(inside) != sorted(names):
        return [f"{path.name}: does not hold the same files as {r['tag']}"]
    return [f"{path.name}: {n} differs from {r['tag']}" for n in names if git("show", f"{r['commit']}:{n}") != inside[n]]


def main(argv):
    releases = json.loads((ROOT / "evidence/releases.json").read_text(encoding="utf-8"))["releases"]
    found = [p for r in releases for p in check_version(r)]
    if argv[:1] == ["--archive"]:
        found += check_archive(Path(argv[1]), releases)
    for p in found:
        print(f"PROBLEM {p}")
    if not found:
        print(f"{len(releases)} release(s) unchanged")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
