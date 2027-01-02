# Review of task 002, by ChatGPT

**How it was made.** Ryan gave ChatGPT four files and no others: `AGENTS.md`, the [task](../tasks/002-fri001-reanalysis.md), `protocol.md` and `outcomes.csv`. Ryan pasted the answer to Claude, who filed it on 2027-01-01. The text below the line is unchanged. Two things were lost in pasting: a formula under Q1, and the download link to a longer version of the code. The shorter code is complete and runs.

**What followed.** ChatGPT's [comparison with the report](002-fri001-reanalysis-chatgpt-comparison.md), and [the author's reply](002-fri001-reanalysis-claude-reply.md).

---

### ADVERSARIAL SYNTHESIS Ω

### Independent Review — FRI-001 Task 002

Analysis executed

Review scope: Only the four files supplied in `fri001-task-002-files.zip`. I read `AGENTS.md`, the task, and the complete protocol before opening `outcomes.csv`. I did not consult the original report, original analysis code, or external sources.

### Executive finding

The data support a statistically significant advantage for active intervention selection over random intervention selection in all four in-candidate settings (A–D).

The evidence is strongest in A, B, and C, where the estimated advantage is not only positive but the entire specified 95% interval exceeds five percentage points. In D, the advantage is statistically significant, but its practical size remains undecided under the protocol.

Calibration passes the specified ECE criterion in A. Out-of-candidate detection fails overall because the shortcut model in F is rarely detected.

Primary result — Part A

Active accuracy

### 93.4%

Random accuracy

### 83.3%

Difference

### +10.1 pp

95% adjusted interval: +7.33 to +12.83 percentage points. Exact McNemar p = 1.28837 × 10⁻¹².

### Q1 — Part A: primary comparison

| Paired outcome      | Episodes |
| ------------------- | -------- |
| Both correct        | 780      |
| Only active correct | 154      |
| Only random correct | 53       |
| Neither correct     | 13       |
| Total               | 1,000    |

The paired accuracy difference is .

Decision: Advantage shown; size at least five points.

### Q2 — Parts B, C and D

| Part | Both right | Active only | Random only | Neither |
| ---- | ---------- | ----------- | ----------- | ------- |
| B    | 361        | 123         | 65          | 51      |
| C    | 332        | 158         | 63          | 47      |
| D    | 246        | 165         | 112         | 77      |

| Part | Difference | 95% interval (pp) | Exact p       | Holm-adjusted p |
| ---- | ---------- | ----------------- | ------------- | --------------- |
| B    | +9.67 pp   | +5.23 to +14.04   | 0.00002812    | 0.00005624      |
| C    | +15.83 pp  | +11.10 to +20.47  | 1.338 × 10⁻¹⁰ | 4.015 × 10⁻¹⁰   |
| D    | +8.83 pp   | +3.42 to +14.19   | 0.001732      | 0.001732        |

Decisions: B and C show an advantage of at least five points. D shows an advantage, but the five-point threshold is undecided.

The Holm correction was applied across B, C and D only, as specified.

### Q3 — Calibration, Part A

Using the active method's reported confidence as confidence in its selected model, I partitioned observations into ten equal-width bins and calculated:

\\operatorname{ECE}=\\sum_{b=1}^{10}\\frac{n_b}{1000}
\\left|\\operatorname{accuracy}(b)-\\operatorname{confidence}(b)\\right|

Expected calibration error

### 0.011255

Adequate

1.13%, below the protocol's 5% threshold.

| Confidence bin | n   | Mean confidence | Accuracy |
| -------------- | --- | --------------- | -------- |
| 0.0–0.3        | 0   | —               | —        |
| 0.3–0.4        | 2   | 37.93%          | 50.00%   |
| 0.4–0.5        | 12  | 47.26%          | 50.00%   |
| 0.5–0.6        | 25  | 53.70%          | 56.00%   |
| 0.6–0.7        | 26  | 66.50%          | 69.23%   |
| 0.7–0.8        | 60  | 75.21%          | 73.33%   |
| 0.8–0.9        | 108 | 85.51%          | 84.26%   |
| 0.9–1.0        | 767 | 98.19%          | 99.09%   |

Empty bins contribute zero. The final bin includes confidence exactly equal to 1.

This is a pass under the prespecified metric, not evidence of calibration in all deployment settings.

### Q4 — Out-of-candidate alarms

| Part             | Active alarms   | Random alarms  | Active decision |
| ---------------- | --------------- | -------------- | --------------- |
| A — false alarms | 6/1,000 (0.6%)  | 2/1,000 (0.2%) | Pass            |
| E — XOR          | 600/600 (100%)  | 600/600 (100%) | Pass            |
| F — shortcut     | 61/600 (10.17%) | 42/600 (7.00%) | Fail            |

Overall alarm adequacy: FAIL. The rule requires at least 80% detection in both E and F, with at most 5% false alarms in A. The shortcut condition fails decisively.

This is a major substantive limitation: high accuracy among the candidate models does not establish reliable recognition that the candidate set is incomplete.

### Additional results and adversarial checks

The protocol also requests secondary metrics without formal decisions.

| Part | Active Brier | Random Brier | Active reached 90% | Random reached 90% |
| ---- | ------------ | ------------ | ------------------ | ------------------ |
| A    | 0.0995       | 0.2496       | 820/1,000          | 476/1,000          |
| B    | 0.2595       | 0.3961       | 320/600            | 125/600            |
| C    | 0.2777       | 0.4310       | 260/600            | 95/600             |
| D    | 0.4250       | 0.5155       | 115/600            | 41/600             |
| E    | 0.6409       | 0.6329       | 0/600              | 0/600              |
| F    | 0.7588       | 0.6977       | 0/600              | 0/600              |

These Brier values are averages of the supplied columns, not independently reconstructed scores from probability vectors.

### An important result hidden by aggregate accuracy

The advantage is not uniform across the four candidate models.

| True model | A difference | B difference | C difference | D difference |
| ---------- | ------------ | ------------ | ------------ | ------------ |
| H1         | +8.0 pp      | +6.7 pp      | +1.3 pp      | −6.0 pp      |
| H2         | +15.2 pp     | +12.0 pp     | +22.0 pp     | +16.0 pp     |
| H3         | +8.8 pp      | +15.3 pp     | +22.7 pp     | +19.3 pp     |
| H4         | +8.4 pp      | +4.7 pp      | +17.3 pp     | +6.0 pp      |

The negative H1 result in D does not establish a statistically significant disadvantage for that model. It does establish that the aggregate positive effect conceals potentially important heterogeneity.

This deserves attention before generalizing the advantage to every candidate graph.

### Design criticisms — ranked

1

Critical: Closed-world success versus open-world failure.

Part F detects the out-of-candidate shortcut in only 10.17% of episodes. The system's strong in-candidate accuracy must not be described as general causal-model discovery reliability.

2

High: Pairing is structurally fair, but not fully auditable.

Shared seeds, true models and passive observations are an appropriate matched design. However, the CSV does not contain the passive observations, intervention histories, or random-number streams. I can verify seed alignment and model balance, but cannot establish from these files alone that both methods actually received identical passive data or that the implementation was unchanged.

3

High: Possible model-specific effect heterogeneity.

H1 in D favors random by six points, whereas H2 and H3 favor active substantially. These subgroup observations are exploratory and require appropriately powered follow-up tests. The aggregate advantage is real in this dataset, but may depend strongly on model composition.

4

Moderate: Interval method is underspecified.

The protocol names Agresti and Min's adjusted method without specifying its exact implementation. I used a four-cell adjusted Wald interval adding 0.5 to each cell. Adding one to each cell gives slightly different limits, without changing any of the four decisions. Holm-adjusted p-values are also paired with nominal, rather than simultaneous multiplicity-adjusted, confidence intervals.

5

Moderate: Confidence and alarm semantics are incomplete.

The protocol does not explicitly define `active_confidence`, the exact alarm calculation, or the probability-vector scoring formula behind `active_brier`. I interpreted confidence as the selected model's probability, used the supplied alarm indicator literally, and did not reverse-engineer the Brier values.

6

Moderate: Generalizability and independence remain limited.

The study uses a fixed model family, synthetic binary variables, known noise settings and one author's simulation implementation. New seeds reduce reuse of the original episodes, but do not constitute independent replication. The protocol's claimed pre-data commitment date is also not externally verified by the four files.

Other limitations include no preregistered decision threshold for the secondary Brier metrics, limited evidence about calibration away from the dominant high-confidence bin, and ambiguity about whether `steps_to_90` means ever reaching 90% or ending above it.

I verified that the CSV has 4,000 rows, the specified part sizes, balanced H1–H4 assignments in A–D, expected seed ranges, and no duplicate `(part, seed)` records.

### Reproducible analysis code

The complete executed Python source, including data validation, paired tests, Holm adjustment, confidence intervals, calibration bins, alarm calculations and secondary metrics, is available here:

Download the full independent analysis — Python

The source is standalone apart from `outcomes.csv` and SciPy. It uses no original study code. For a compact, inspectable version of the full statistical computation:

```python

import csv
import math
from collections import defaultdict
from scipy.stats import binomtest, norm

with open("outcomes.csv", newline="") as f:
    rows = list(csv.DictReader(f))

parts = defaultdict(list)
for row in rows:
    parts[row["part"]].append(row)

assert len(rows) == 4000
assert [len(parts[p]) for p in "ABCDEF"] == [
    1000, 600, 600, 600, 600, 600
]

z = norm.ppf(0.975)
results = {}

def adjusted_ci(b, c, n, add=0.5):
    # Add 0.5 to all four paired-table cells.
    N = n + 4 * add
    B, C = b + add, c + add
    delta = (B - C) / N
    variance = (B + C) / N**2 - (B - C)**2 / N**3
    se = math.sqrt(variance)
    return delta - z * se, delta + z * se

def exact_mcnemar(b, c):
    if b + c == 0:
        return 1.0
    return binomtest(min(b, c), b + c, 0.5).pvalue

for part in "ABCD":
    data = parts[part]
    n = len(data)

    a = sum(r["active_correct"] == "1" and
            r["random_correct"] == "1" for r in data)
    b = sum(r["active_correct"] == "1" and
            r["random_correct"] == "0" for r in data)
    c = sum(r["active_correct"] == "0" and
            r["random_correct"] == "1" for r in data)
    d = n - a - b - c

    results[part] = {
        "paired_counts": (a, b, c, d),
        "active_accuracy": (a + b) / n,
        "random_accuracy": (a + c) / n,
        "difference": (b - c) / n,
        "interval": adjusted_ci(b, c, n),
        "p": exact_mcnemar(b, c)
    }

# Holm step-down adjustment for B, C, D
ordered = sorted("BCD", key=lambda p: results[p]["p"])
previous = 0.0

for i, part in enumerate(ordered):
    raw = results[part]["p"]
    previous = max(previous, min(1.0, (3 - i) * raw))
    results[part]["holm_p"] = previous

for part in "ABCD":
    r = results[part]
    p = r.get("holm_p", r["p"])
    low, high = r["interval"]

    direction = (
        "advantage" if p < 0.05 and low > 0 else
        "disadvantage" if p < 0.05 and high < 0 else
        "not shown"
    )
    magnitude = (
        "at least 5 points" if low >= 0.05 else
        "less than 5 points" if high < 0.05 else
        "undecided"
    )
    print(part, r, direction, magnitude)

# Ten equal-width calibration bins, part A
bins = [[] for _ in range(10)]

for row in parts["A"]:
    conf = float(row["active_confidence"])
    correct = int(row["active_correct"])
    index = min(9, int(conf * 10))
    bins[index].append((conf, correct))

ece = 0.0
for i, values in enumerate(bins):
    if not values:
        print("bin", i, "empty")
        continue
    n = len(values)
    mean_conf = sum(x for x, _ in values) / n
    accuracy = sum(y for _, y in values) / n
    contribution = n / 1000 * abs(accuracy - mean_conf)
    ece += contribution
    print(i, n, mean_conf, accuracy, contribution)

print("ECE:", ece, "adequate:", ece <= 0.05)

# Alarm decision
alarm_rates = {}
for part in "AEF":
    data = parts[part]
    alarm_rates[part] = {}
    for method in ("active", "random"):
        count = sum(int(r[f"{method}_alarm"]) for r in data)
        alarm_rates[part][method] = count / len(data)
        print(part, method, count, len(data),
              alarm_rates[part][method])

adequate = (
    alarm_rates["E"]["active"] >= 0.80
    and alarm_rates["F"]["active"] >= 0.80
    and alarm_rates["A"]["active"] <= 0.05
)
print("Alarm adequate:", adequate)

# Secondary descriptive metrics
for part in "ABCDEF":
    data = parts[part]
    for method in ("active", "random"):
        mean_brier = sum(
            float(r[f"{method}_brier"]) for r in data
        ) / len(data)
        reached_90 = sum(
            bool(r[f"{method}_steps_to_90"])
            for r in data
        )
        print(part, method, mean_brier, reached_90)
```

### Execution record and limitations

Executed: Python analysis using the uploaded CSV and SciPy 1.17.0. All primary statistical computations completed successfully.

Not executed or independently verified: The original causal simulation, intervention-selection algorithms, passive-observation equality, alarm-generation logic, probability-vector Brier scoring, original published 37/40 and 35/40 reproduction, and the protocol's precommit chronology.

Final independent verdict: The supplied outcomes support an active-selection advantage within the tested candidate-model settings. They do not support reliable detection of all tested out-of-candidate mechanisms, nor broad claims of general causal-discovery competence.

The most informative next experiment would isolate the shortcut failure in F, compare its intervention-response signatures against the candidate graphs, and test whether a revised alarm can detect that misspecification without substantially increasing false alarms in A.

This review is complete. No original report or author analysis was consulted.
