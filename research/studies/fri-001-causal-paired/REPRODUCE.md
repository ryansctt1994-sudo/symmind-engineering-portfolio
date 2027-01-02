# FRI-001 Causal Reproduction

This reviewer kit reproduces the paired intervention-selection study. The separate FRI-001 protected-counter experiment has its own protocol and artifacts. The [pinned protocol](protocol.md), [frozen outcomes](outcomes.csv), [report](report.md) and [exploratory follow-up](followup.txt) describe the analysis and its limits.

Provide the registered 46,677-byte `FRI-001 (v1)_ Causal Discovery Benchmark.html`, SHA-256 `822b32ae0da0fe3cda70bc6807f0c1416618419da8a753575cac1349a10ac1f3`. The original HTML and its extracted Python are supplied separately by the owner, subject to rights clearance.

From the extracted kit or portfolio root, set up the pinned environment:

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install numpy==2.3.5
.venv/bin/python tools/fri001_reproduce.py --source /path/to/benchmark.html --out /path/to/new-run
```

You can launch the same command from another directory using absolute paths to the kit's interpreter and script. The output directory must be new and its parent must already exist. The runner checks the source hash before extraction, verifies the original 37/40 active and 35/40 random baseline, generates all 4,000 paired rows, and compares the CSV bytes with the frozen outcomes. It then runs the exploratory sensitivity analysis separately. Match the source and outcome hashes independently when reviewing the receipt.

The run directory contains the input snapshot and extracted private source, raw logs, generated CSV and a JSON receipt with the platform, interpreter, NumPy version, commands, exit statuses and hashes. On a mismatch, the runner retains the generated rows and logs and returns a nonzero exit. Return the CSV, receipt and logs through the agreed review channel after checking them for private paths or data. Keep the original HTML and extracted code out of a public report unless Ryan clears redistribution.

The evaluated setting uses four candidate graphs, binary variables and known noise. The alarm detected only 10.2% of out-of-class shortcut episodes for active selection. Part B's effect-size conclusion is sensitive to tie-handling and interval choices. These limits apply even when the pinned output reproduces exactly.
