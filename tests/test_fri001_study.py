"""Tests for the FRI-001 study's statistics and its follow-up. They need no source files."""
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import fri001_followup as followup  # noqa: E402
import fri001_paired_study as study  # noqa: E402


def rows(both, only_active, only_random, neither):
    cells = ((1, 1, both), (1, 0, only_active), (0, 1, only_random), (0, 0, neither))
    return [{"active_correct": a, "random_correct": r} for a, r, n in cells for _ in range(n)]


class Statistics(unittest.TestCase):
    def test_part_a_from_its_four_counts(self):
        c = study.compare(rows(780, 154, 53, 13), "correct")
        self.assertEqual([round(c[k], 4) for k in ("difference", "low", "high")], [0.101, 0.0733, 0.1283])
        self.assertAlmostEqual(c["p"], 1.28837e-12, delta=1e-16)

    def test_holm(self):
        for got, want in zip(study.holm([0.03, 0.01, 0.02]), [0.04, 0.03, 0.04]):
            self.assertAlmostEqual(got, want)

    def test_a_large_disadvantage_reads_as_less_than_5_points(self):
        """The protocol's size rule only looks for a gain of active. This pins that limit, so nobody misreads it."""
        c = study.compare(rows(300, 50, 200, 50), "correct")
        self.assertLess(c["high"], -0.10)
        self.assertEqual(study.decide(c, c["p"]), "DISADVANTAGE SHOWN, LESS THAN 5 POINTS")

    def test_recorded_row(self):
        def episode(agent, *_, **__):
            right = agent == "active_causal"
            return SimpleNamespace(identified_correct=right, ece_bin_err=0.2 if right else 0.7, brier_score=0.1,
                                   steps_to_90=1 if right else None, m_open_flagged=False)
        row = study.pair(SimpleNamespace(run_episode=episode), "A", 1, "H1", 0.1, 0.05, 12)
        self.assertEqual((row["active_confidence"], row["random_confidence"]), (0.8, 0.7))
        self.assertEqual((row["active_steps_to_90"], row["random_steps_to_90"]), (1, ""))


class Ties(unittest.TestCase):
    def episode(self, active, random, truth):
        return {"row": {"true_model": truth}, "final": {"active": active, "random": random}}

    def test_near_equal_probabilities_are_tied_and_close_ones_are_not(self):
        self.assertEqual(followup.tied([0.5, 0.5 - 1e-15, 0.0, 0.0]), ["H1", "H2"])
        self.assertEqual(followup.tied([0.5, 0.499999, 0.000001, 0.0]), ["H1"])
        self.assertEqual(followup.gaps([0.25, 0.75, 0.0, 0.0]), [0.5, 0.75, 0.75])

    def test_each_rule(self):
        tie, sure = [0.0, 0.5, 0.5, 0.0], [0.0, 0.0, 1.0, 0.0]
        got = {name: followup.rescore([self.episode(tie, tie, "H3"), self.episode(sure, sure, "H3")], rule)
               for name, rule in followup.RULES.items()}
        first, last, stress = got.values()
        self.assertEqual([tuple(r.values()) for r in first], [(0, 0), (1, 1)])
        self.assertEqual([tuple(r.values()) for r in last], [(1, 1), (1, 1)])
        self.assertEqual([tuple(r.values()) for r in stress], [(0, 1), (1, 1)])

    def test_shared_credit(self):
        tie, sure = [0.0, 0.5, 0.5, 0.0], [0.0, 0.0, 1.0, 0.0]
        self.assertEqual(followup.shared([self.episode(sure, tie, "H3")], "H3"), 0.5)


if __name__ == "__main__":
    unittest.main()
