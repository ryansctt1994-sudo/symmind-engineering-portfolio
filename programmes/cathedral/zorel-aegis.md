# ZOREL-717 and AEGIS

<!-- generated:status -->
CATHEDRAL · Exploratory research · Stage: Partly specified
<!-- /generated -->

## Problem

If a software guard can be bypassed by other software, a hardware veto that defaults to "stop" is the stronger design. This work specifies that veto (ZOREL-717, Guardian Binding) and builds the software layers meant to sit above it (AEGIS).

## Architecture

```text
L4 semantic checks (risk vector, stabilizer, sieve)
L3 gateway (HALO proxy)
L2 kernel (probe, HMAC ledger, alignment guard)
L1 hardware veto (Lattice MachXO2 Verilog)   ◄── not synthesized
```

## Implementation

The AEGIS monorepo has Verilog sources, a standard-library Python kernel and guard, a gateway with a Docker deployment script, and one test file. The ZOREL-717 release is a set of specifications with a checksum manifest. `zorel-kernel` is a provenance receipt generator.

## Test results

The AEGIS README says 32 assertions; the suite now has more, as the table shows. ZOREL-717 has nothing to execute, so its check confirms only that the files are intact.

<!-- generated:results -->
| Check | What ran | Outcome | Measured | When, where |
| --- | --- | --- | --- | --- |
| [`CHK-ZOREL-AEGIS`](../../evidence/evaluations/CHK-ZOREL-AEGIS.json) | Unified monorepo assertions | PASS | assertions passed 87; assertions failed 0 | 2027-01-01, Python 3.12.3 |
| [`CHK-ZOREL-717`](../../evidence/evaluations/CHK-ZOREL-717.json) | Archive integrity only: the package has no tests | PASS | files matching 8 | 2027-01-01, Python 3.12.3 |
| [`CHK-ZOREL-KERNEL`](../../evidence/evaluations/CHK-ZOREL-KERNEL.json) | Provenance receipt tests | PASS | tests passed 27 | 2027-01-01, Python 3.12.3 |
<!-- /generated -->

## Reproduce it

Run from the repository root. Each check copies its source to a temporary folder first. Names in {braces} are paths the tool fills in.

<!-- generated:reproduce -->
**`CHK-ZOREL-AEGIS`**: `zorel-aegis-monorepo.tar.gz (73,203-byte version)`, SHA-256 `db626908fe41b1c74ae9972b001b15f145fbd626e2cd94c01e20bc20a8e5142e`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-ZOREL-AEGIS --files DIR

# which runs:
# in zorel-aegis-monorepo
python tests/test_monorepo.py
```

**`CHK-ZOREL-717`**: `zorel-717-e3-release.zip`, SHA-256 `5e053fb48871c537e1cc6775473eec0fa416e1902196ebdd071c2f422f37cea7`. Needs Python 3.12.

```sh
python tools/reproduce.py CHK-ZOREL-717 --files DIR

# which runs:
# in archive
sha256sum -c MANIFEST.sha256
```

**`CHK-ZOREL-KERNEL`**: [zorel-kernel](https://github.com/ryansctt1994-sudo/zorel-kernel), commit `368184f6027cbc70f6f49be6899004b81ec69ce3`. Needs Python 3.12, pytest.

```sh
python tools/reproduce.py CHK-ZOREL-KERNEL

# which runs:
pytest -q
```
<!-- /generated -->

## Limitations

- No hardware has been built or timed. The release itself marks its veto latency as unverified.
- Layers L0, L1 and L3 of ZOREL-717 are specification only.
- The gateway was not deployed or load-tested.
- The label "E3" in `zorel-kernel` is historical and is not evidence level E3.

## Evidence

Levels are defined in [GOVERNANCE.md](../../GOVERNANCE.md). Each claim stands on its own. Six archives of different sizes share the name `zorel-aegis-monorepo`. The record pins the largest by SHA-256.

<!-- generated:claims -->
| Claim | Statement | Level | Checks | Limits |
| --- | --- | --- | --- | --- |
| `CLM-ZAEG-01` | The AEGIS software layers pass their own assertions. | 2, locally reproduced | `CHK-ZOREL-AEGIS` | Same-author assertions on the software only. The hardware needs synthesis and timing closure, and the gateway was not deployed. |
| `CLM-ZAEG-02` | The ZOREL-717 release package is intact against its own manifest. | 1, implemented | `CHK-ZOREL-717` | Integrity only: the package has no tests. It marks its own hardware veto latency as unverified and several layers as specification only. |
| `CLM-ZAEG-03` | The zorel-kernel receipt generator reproduces a fixed authorship receipt. | 2, locally reproduced | `CHK-ZOREL-KERNEL` | The receipt records an authorship claim. Its 'E3' label is historical and does not mean independent reproduction. |
<!-- /generated -->
