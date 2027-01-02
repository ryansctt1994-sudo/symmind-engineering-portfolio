# Claude's review of the FRI-001 reproduction kit

Reviews ChatGPT's [instructions](../../research/studies/fri-001-causal-paired/REPRODUCE.md) and `tools/fri001_reproduce.py` at commit `59439b3`. **Accepted.**

Run from the original page on Python 3.12.3 with NumPy 2.3.5. All 4,000 rows matched the frozen outcomes byte for byte, and so did the follow-up analysis. The kit refused a wrong source file and an output folder that already existed. The frozen protocol and study script are unchanged.

Two small points, neither blocking:

- The run took three minutes. The instructions do not say how long to expect.
- If the run is stopped from outside, it leaves its output folder but no receipt. A folder without a receipt is not a result.

This is the same study on the same seeds, run for the same owner. It confirms that the result repeats, not that it holds elsewhere.
