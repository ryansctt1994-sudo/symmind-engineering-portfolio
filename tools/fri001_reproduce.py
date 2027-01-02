#!/usr/bin/env python3
"""Reproduce the pinned FRI-001 causal study and retain the run evidence."""

import argparse
import hashlib
import importlib.metadata
import json
import os
import platform
import subprocess
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
STUDY = TOOLS.parent / "research" / "studies" / "fri-001-causal-paired"
SOURCE_SHA256 = "822b32ae0da0fe3cda70bc6807f0c1416618419da8a753575cac1349a10ac1f3"
NUMPY_VERSION = "2.3.5"


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def reproduce(source, output):
    output = output.absolute()
    if output.exists() or output.is_symlink():
        raise ValueError("output directory already exists")
    source_bytes = source.read_bytes()
    if sha256(source_bytes) != SOURCE_SHA256:
        raise ValueError("source SHA-256 differs from the registered FRI-001 causal HTML")
    numpy = importlib.metadata.version("numpy")
    if sys.version_info[:2] != (3, 12) or numpy != NUMPY_VERSION:
        raise ValueError(f"the reproduction requires Python 3.12 and numpy=={NUMPY_VERSION}")

    # An exclusive mkdir also catches competing invocations after the check above.
    output.mkdir()
    expected = (STUDY / "outcomes.csv").read_bytes()
    receipt = {
        "study": "FRI-001 causal",
        "source_sha256": SOURCE_SHA256,
        "expected_outcomes_sha256": sha256(expected),
        "python": platform.python_version(),
        "numpy": numpy,
        "platform": platform.platform(),
        "steps": [],
        "outcomes_match": None,
        "status": "INCOMPLETE",
    }
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")

    def run(label, script, *args):
        command = [sys.executable, "-B", str(TOOLS / script), *map(str, args)]
        step = {"command": command, "log": f"{label}.log"}
        receipt["steps"].append(step)
        with (output / step["log"]).open("xb") as log:
            step["exit_code"] = subprocess.run(
                command, cwd=output, env=env, stdout=log, stderr=subprocess.STDOUT,
            ).returncode
        step["log_sha256"] = sha256((output / step["log"]).read_bytes())
        return step["exit_code"] == 0

    try:
        (output / "source.html").write_bytes(source_bytes)
        if not run("extract", "extract_fri001_source.py", "source.html", "fri001_benchmark.py"):
            return 1
        if not run("paired", "fri001_paired_study.py", "fri001_benchmark.py", "paired"):
            return 1
        actual = (output / "paired" / "outcomes.csv").read_bytes()
        receipt["actual_outcomes_sha256"] = sha256(actual)
        receipt["outcomes_match"] = actual == expected
        receipt["outcome_rows"] = len(actual.splitlines()) - 1
        if not receipt["outcomes_match"]:
            receipt["status"] = "MISMATCH"
            return 1
        # The follow-up is exploratory and does not change the protocol decisions.
        if not run("exploratory-sensitivity", "fri001_followup.py", "fri001_benchmark.py", STUDY / "outcomes.csv"):
            return 1
        receipt["status"] = "REPRODUCED"
        return 0
    finally:
        (output / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")
        print(f"{receipt['status']} — {output / 'receipt.json'}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True, help="registered causal benchmark HTML")
    parser.add_argument("--out", type=Path, required=True, help="new directory under an existing parent")
    args = parser.parse_args()
    try:
        return reproduce(args.source, args.out)
    except (OSError, ValueError, importlib.metadata.PackageNotFoundError) as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    sys.exit(main())
