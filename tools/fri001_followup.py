#!/usr/bin/env python3
"""Two checks on the FRI-001 paired study, made after ChatGPT reviewed it.

    python fri001_followup.py fri001_benchmark.py outcomes.csv

Runs every pair again and looks inside. Did both methods see the same passive
data? How many final answers are ties, and does the way ties are broken change
a decision? Do wider intervals for the three tests of question 2 change one?
Exploratory: the protocol did not plan these checks. Takes about a minute.
"""
import csv
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import fri001_paired_study as study

PASSIVE = 40
TIE = 1e-9      # posteriors closer than this count as equal
WIDER = 2.393980 / 1.959964     # from 95% for each interval to 95% for three together (Bonferroni)


def part(source, name):
    """One line per pair: same passive data, and for each method the tied best answers."""
    bench = study.load(source)
    graphs, seen, posteriors = bench.HYPOTHESES, [], []
    sample, brier = bench.sample_state, bench.brier_score

    def watch_sample(*args, **kwargs):
        seen.append(sample(*args, **kwargs))
        return seen[-1]

    def watch_brier(posterior, truth):
        posteriors.append(posterior.copy())
        return brier(posterior, truth)

    bench.sample_state, bench.brier_score = watch_sample, watch_brier
    eps, eps_w, budget, n, first, model = study.PARTS[name]
    out = []
    for i in range(n):
        truth, row, passive = model or graphs[i % 4], {"part": name, "seed": first + i}, []
        row["model"] = truth
        for method, agent in (("active", "active_causal"), ("random", "random_intervention")):
            seen.clear()
            r = bench.run_episode(agent, truth, first + i, n_int=budget, eps=eps, eps_w=eps_w)
            assert len(seen) == PASSIVE + budget
            passive.append(seen[:PASSIVE])
            p = posteriors.pop()
            row[method] = {"correct": int(r.identified_correct), "tied": [g for g, v in zip(graphs, p) if v >= p.max() - TIE]}
        row["same"] = passive[0] == passive[1]
        out.append(row)
    return out


def rescore(rows, rule):
    return [{f"{m}_correct": rule(r[m]["tied"], r["model"]) for m in ("active", "random")} for r in rows]


def main(source, outcomes):
    with open(outcomes, newline="") as f:
        published = {(r["part"], int(r["seed"])): r for r in csv.DictReader(f)}
    with ProcessPoolExecutor() as pool:
        data = dict(zip(study.PARTS, pool.map(part, [source] * len(study.PARTS), study.PARTS)))
    rows = [r for p in data.values() for r in p]
    agree = sum(str(r[m]["correct"]) == published[r["part"], r["seed"]][f"{m}_correct"] for r in rows for m in ("active", "random"))
    print(f"outcomes that match outcomes.csv: {agree} of {2 * len(published)}")
    print(f"pairs with identical passive data: {sum(r['same'] for r in rows)} of {len(rows)}")

    rules = {"first listed": lambda tied, truth: int(tied[0] == truth),
             "last listed": lambda tied, truth: int(tied[-1] == truth),
             "never for active, always for random": None}
    for name, rule in rules.items():
        scored = {}
        for p in "ABCD":
            if rule:
                scored[p] = rescore(data[p], rule)
            else:
                scored[p] = [{"active_correct": int(r["active"]["tied"] == [r["model"]]),
                              "random_correct": int(r["model"] in r["random"]["tied"])} for r in data[p]]
        result = {p: study.compare(scored[p], "correct") for p in "ABCD"}
        adjusted = dict(zip("BCD", study.holm([result[p]["p"] for p in "BCD"])), A=result["A"]["p"])
        print(f"\nties go to: {name}")
        for p, c in result.items():
            print(f"  {p} {100 * c['difference']:.1f} points, {100 * c['low']:.1f} to {100 * c['high']:.1f}, "
                  f"{study.decide(c, adjusted[p])}")

    print("\npublished answers, intervals at 95% for the three tests together")
    for p in "BCD":
        c = study.compare([{f"{m}_correct": r[m]["correct"] for m in ("active", "random")} for r in data[p]], "correct")
        centre, half = (c["low"] + c["high"]) / 2, (c["high"] - c["low"]) / 2 * WIDER
        print(f"  {p} {100 * (centre - half):.1f} to {100 * (centre + half):.1f}")

    print("\nby true model: difference as published, and with the credit for a tie shared")
    for p in "ABCD":
        ties = {m: sum(len(r[m]["tied"]) > 1 for r in data[p]) for m in ("active", "random")}
        print(f"  {p} ties: active {ties['active']}, random {ties['random']} of {len(data[p])}")
        for model in ("H1", "H2", "H3", "H4"):
            group = [r for r in data[p] if r["model"] == model]
            c = study.compare([{f"{m}_correct": r[m]["correct"] for m in ("active", "random")} for r in group], "correct")
            shared = sum((model in r["active"]["tied"]) / len(r["active"]["tied"])
                         - (model in r["random"]["tied"]) / len(r["random"]["tied"]) for r in group) / len(group)
            print(f"    {model} {100 * c['difference']:+.1f} (p {c['p']:.2g}), shared {100 * shared:+.1f}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
