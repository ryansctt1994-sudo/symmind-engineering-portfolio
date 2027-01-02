#!/usr/bin/env python3
"""Checks on the FRI-001 paired study, made after ChatGPT reviewed it.

    python fri001_followup.py fri001_benchmark.py outcomes.csv

Runs every pair again with the study's own code and looks inside:
- Does every recorded field come out again?
- Did both methods see the same passive data?
- Is the recorded confidence the final probability of the model the method named?
- How many final answers are numerical ties, and does breaking them another way change a decision?
- Do wider intervals for the three tests of question 2 change a decision?

Exploratory and on the author's side: the protocol did not plan these checks.
Takes about a minute. The study script is frozen by its protocol and is not changed here.
"""
import csv
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import fri001_paired_study as study

PASSIVE = 40
METHODS = ("active", "random")
GRAPHS = ("H1", "H2", "H3", "H4")
TIE = 1e-9      # final probabilities this close to the best one count as tied with it
WIDER = 2.393980 / 1.959964     # from 95% for each interval to 95% for three together (Bonferroni)


def part(source, name):
    """Run one part again. One entry per pair: the recorded row and what the episodes looked like inside."""
    bench = study.load(source)
    assert tuple(bench.HYPOTHESES) == GRAPHS
    seen, finals = [], []
    sample, brier = bench.sample_state, bench.brier_score

    def watch_sample(*args, **kwargs):
        seen.append(sample(*args, **kwargs))
        return seen[-1]

    def watch_brier(posterior, truth):
        finals.append([float(v) for v in posterior])
        return brier(posterior, truth)

    bench.sample_state, bench.brier_score = watch_sample, watch_brier
    eps, eps_w, budget, n, first, model = study.PARTS[name]
    out = []
    for i in range(n):
        seen.clear()
        finals.clear()
        row = study.pair(bench, name, first + i, model or GRAPHS[i % 4], eps, eps_w, budget)
        assert len(seen) == 2 * (PASSIVE + budget) and len(finals) == 2
        second = PASSIVE + budget
        out.append({"row": row, "final": dict(zip(METHODS, finals)),
                    "same": seen[:PASSIVE] == seen[second:second + PASSIVE]})
    return out


def tied(final):
    """The models whose final probability is the best one, or within TIE of it."""
    return [g for g, v in zip(GRAPHS, final) if v >= max(final) - TIE]


def gaps(final):
    """Distance from the best model to each of the others."""
    best = max(range(len(final)), key=final.__getitem__)
    return [final[best] - v for i, v in enumerate(final) if i != best]


RULES = {   # how a tie is scored: (named models, true model, method) -> 0 or 1
    "the first model listed": lambda names, truth, method: int(names[0] == truth),
    "the last model listed": lambda names, truth, method: int(names[-1] == truth),
    "stress test, never active and always random":
        lambda names, truth, method: int(names == [truth] if method == "active" else truth in names),
}


def rescore(episodes, rule):
    return [{f"{m}_correct": rule(tied(e["final"][m]), e["row"]["true_model"], m) for m in METHODS} for e in episodes]


def shared(episodes, model):
    """Difference in accuracy if a tie earns each tied model an equal share of the credit."""
    def credit(e, m):
        names = tied(e["final"][m])
        return (model in names) / len(names)
    return sum(credit(e, "active") - credit(e, "random") for e in episodes) / len(episodes)


def main(source, outcomes):
    with open(outcomes, newline="") as f:
        published = list(csv.DictReader(f))
    with ProcessPoolExecutor() as pool:
        data = dict(zip(study.PARTS, pool.map(part, [source] * len(study.PARTS), study.PARTS)))
    everything = [e for episodes in data.values() for e in episodes]
    assert len(everything) == len(published)

    fields = [f for f in study.FIELDS if f.startswith(METHODS)]
    print(f"rerun against outcomes.csv, {len(published)} pairs")
    for field in fields:
        same = sum(str(e["row"][field]) == old[field] for e, old in zip(everything, published))
        print(f"  {field}: {same} identical")
    print(f"pairs with identical passive data: {sum(e['same'] for e in everything)} of {len(everything)}")
    named = sum(abs(e["row"][f"{m}_confidence"] - max(e["final"][m])) < 1e-6 for e in everything for m in METHODS)
    print(f"recorded confidence is the final probability of the named model: {named} of {2 * len(everything)}")
    steps = [int(e["row"][f"{m}_steps_to_90"]) for e in everything for m in METHODS if e["row"][f"{m}_steps_to_90"] != ""]
    print(f"smallest step at which 90% was reached: {min(steps)}")

    candidate = [g for p in "ABCD" for e in data[p] for m in METHODS for g in gaps(e["final"][m])]
    print(f"\nparts A to D, distance to the best model: largest that counts as a tie {max(g for g in candidate if g <= TIE):.1e}, "
          f"smallest that does not {min(g for g in candidate if g > TIE):.1e}")

    for name, rule in RULES.items():
        result = {p: study.compare(rescore(data[p], rule), "correct") for p in "ABCD"}
        adjusted = dict(zip("BCD", study.holm([result[p]["p"] for p in "BCD"])), A=result["A"]["p"])
        print(f"\nties go to: {name}")
        for p, c in result.items():
            print(f"  {p} {100 * c['difference']:.1f} points, {100 * c['low']:.1f} to {100 * c['high']:.1f}, "
                  f"{study.decide(c, adjusted[p])}")

    print("\npublished answers, intervals at 95% for the three tests together")
    for p in "BCD":
        c = study.compare([e["row"] for e in data[p]], "correct")
        centre, half = (c["low"] + c["high"]) / 2, (c["high"] - c["low"]) / 2 * WIDER
        print(f"  {p} {100 * (centre - half):.1f} to {100 * (centre + half):.1f}")

    print("\nby true model: difference as published, and with the credit for a tie shared")
    for p in "ABCD":
        ties = [sum(len(tied(e["final"][m])) > 1 for e in data[p]) for m in METHODS]
        print(f"  {p} ties: active {ties[0]}, random {ties[1]} of {len(data[p])}")
        for model in GRAPHS:
            group = [e for e in data[p] if e["row"]["true_model"] == model]
            c = study.compare([e["row"] for e in group], "correct")
            print(f"    {model} {100 * c['difference']:+.1f} (p {c['p']:.2g}), shared {100 * shared(group, model):+.1f}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
