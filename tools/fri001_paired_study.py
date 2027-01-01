#!/usr/bin/env python3
"""Paired study of the FRI-001 causal benchmark: chosen against random interventions.

    python fri001_paired_study.py fri001_benchmark.py OUT_DIR
    python fri001_paired_study.py fri001_benchmark.py OUT_DIR --rehearse

Follows research/studies/fri-001-causal-paired/protocol.md. Writes OUT_DIR/outcomes.csv
(one line per pair) and prints every number and decision the protocol asks for.
--rehearse uses only the 40 published seeds, to test this script without
looking at new data.
"""
import csv
import importlib.util
import math
import sys
from functools import lru_cache
from pathlib import Path

PARTS = {  # name: (noise, noise on the last link, interventions, pairs, first seed, true model or None)
    "A": (0.10, 0.05, 12, 1000, 100_000, None),
    "B": (0.20, 0.10, 12, 600, 200_000, None),
    "C": (0.10, 0.05, 6, 600, 300_000, None),
    "D": (0.20, 0.10, 6, 600, 400_000, None),
    "E": (0.10, 0.05, 12, 600, 500_000, "M_XOR"),
    "F": (0.10, 0.05, 12, 600, 600_000, "M_SHORTCUT"),
}
USEFUL = 0.05       # smallest difference in accuracy treated as useful
FIELDS = ["part", "seed", "true_model"] + [f"{m}_{x}" for m in ("active", "random")
                                           for x in ("correct", "confidence", "brier", "steps_to_90", "alarm")]


def load(path):
    spec = importlib.util.spec_from_file_location("fri001_benchmark", path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    module.exact_joint_prob = lru_cache(None)(module.exact_joint_prob)
    return module


def pair(bench, part, seed, model, eps, eps_w, budget):
    row = {"part": part, "seed": seed, "true_model": model}
    for name, agent in (("active", "active_causal"), ("random", "random_intervention")):
        r = bench.run_episode(agent, model, seed, n_int=budget, eps=eps, eps_w=eps_w)
        confidence = 1 - r.ece_bin_err if r.identified_correct else r.ece_bin_err
        row |= {f"{name}_correct": int(r.identified_correct), f"{name}_confidence": round(confidence, 6),
                f"{name}_brier": round(r.brier_score, 6), f"{name}_steps_to_90": r.steps_to_90 or "",
                f"{name}_alarm": int(r.m_open_flagged)}
    return row


def compare(rows, field):
    """Paired 2 x 2 table, difference, 95% interval and exact McNemar p-value."""
    n = len(rows)
    both = sum(r[f"active_{field}"] and r[f"random_{field}"] for r in rows)
    b = sum(r[f"active_{field}"] for r in rows) - both
    c = sum(r[f"random_{field}"] for r in rows) - both
    # Agresti and Min (2005): half a pair added to each cell.
    m, b2, c2 = n + 2, b + 0.5, c + 0.5
    centre, se = (b2 - c2) / m, math.sqrt(b2 + c2 - (b2 - c2) ** 2 / m) / m
    k = b + c
    p = min(1.0, 2 * sum(math.comb(k, i) for i in range(min(b, c) + 1)) / 2 ** k)
    return {"n": n, "both": both, "only_active": b, "only_random": c, "neither": n - both - b - c,
            "difference": (b - c) / n, "low": centre - 1.959964 * se, "high": centre + 1.959964 * se, "p": p}


def holm(ps):
    """Adjusted p-values, in the order given."""
    out, highest = [0.0] * len(ps), 0.0
    for rank, i in enumerate(sorted(range(len(ps)), key=ps.__getitem__)):
        highest = max(highest, min(1.0, (len(ps) - rank) * ps[i]))
        out[i] = highest
    return out


def decide(c, p):
    if p < 0.05 and c["low"] > 0:
        found = "ADVANTAGE SHOWN"
    elif p < 0.05 and c["high"] < 0:
        found = "DISADVANTAGE SHOWN"
    else:
        found = "NOT SHOWN"
    size = "AT LEAST 5 POINTS" if c["low"] >= USEFUL else "LESS THAN 5 POINTS" if c["high"] < USEFUL else "SIZE UNDECIDED"
    return f"{found}, {size}"


def calibration_error(rows, method):
    bins = {}
    for r in rows:
        bins.setdefault(min(9, int(10 * r[f"{method}_confidence"])), []).append(r)
    return sum(abs(sum(r[f"{method}_confidence"] - r[f"{method}_correct"] for r in b)) for b in bins.values()) / len(rows)


def mean(rows, field):
    return sum(float(r[field]) for r in rows) / len(rows)


def main(source, out, rehearse):
    bench = load(source)
    graphs = bench.HYPOTHESES
    old = [pair(bench, "published", s, graphs[i % 4], 0.10, 0.05, 12) for i, s in enumerate(range(201, 241))]
    got = (sum(r["active_correct"] for r in old), sum(r["random_correct"] for r in old))
    print(f"published seeds: active {got[0]}, random {got[1]} of 40")
    if got != (37, 35):
        sys.exit("the published result did not come out again; study not run")

    data = {}
    for part, (eps, eps_w, budget, n, first, model) in PARTS.items():
        if rehearse:
            n, first = 40, 201
        data[part] = [pair(bench, part, first + i, model or graphs[i % 4], eps, eps_w, budget) for i in range(n)]
    out.mkdir(parents=True, exist_ok=True)
    with (out / "outcomes.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, FIELDS, lineterminator="\n")
        w.writeheader()
        for rows in data.values():
            w.writerows(rows)

    results = {p: compare(data[p], "correct") for p in "ABCD"}
    adjusted = dict(zip("BCD", holm([results[p]["p"] for p in "BCD"])), A=results["A"]["p"])
    for p, c in results.items():
        rows = data[p]
        print(f"\npart {p}: {c['n']} pairs")
        print(f"  {p} accuracy: active {mean(rows, 'active_correct'):.4f}, random {mean(rows, 'random_correct'):.4f}")
        print(f"  {p} both right {c['both']}, only active {c['only_active']}, only random {c['only_random']}, neither {c['neither']}")
        print(f"  {p} difference {c['difference']:.4f}, 95% interval {c['low']:.4f} to {c['high']:.4f}, "
              f"McNemar p {c['p']:.2g}, adjusted {adjusted[p]:.2g}")
        print(f"  {p} reached 90%: active {sum(r['active_steps_to_90'] != '' for r in rows) / len(rows):.4f}, "
              f"random {sum(r['random_steps_to_90'] != '' for r in rows) / len(rows):.4f}")
        print(f"  {p} Brier: active {mean(rows, 'active_brier'):.4f}, random {mean(rows, 'random_brier'):.4f}")
        print(f"  {p} DECISION: {decide(c, adjusted[p])}")

    error = calibration_error(data["A"], "active")
    print(f"\ncalibration error, part A: active {error:.4f}, random {calibration_error(data['A'], 'random'):.4f}")
    print(f"  calibration DECISION: {'ADEQUATE' if error <= 0.05 else 'NOT ADEQUATE'}")
    alarm = {p: (mean(data[p], "active_alarm"), mean(data[p], "random_alarm")) for p in "AEF"}
    for p, what in (("A", "false alarms"), ("E", "XOR noticed"), ("F", "shortcut noticed")):
        print(f"{what}, part {p}: active {alarm[p][0]:.4f}, random {alarm[p][1]:.4f}")
    good = alarm["A"][0] <= 0.05 and min(alarm["E"][0], alarm["F"][0]) >= 0.80
    print(f"  noticing DECISION: {'ADEQUATE' if good else 'NOT ADEQUATE'}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), "--rehearse" in sys.argv[3:])
