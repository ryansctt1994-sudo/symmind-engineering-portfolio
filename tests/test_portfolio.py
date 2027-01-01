"""Each test breaks one rule in a copy of the portfolio and expects the validator to say so."""
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import check_release  # noqa: E402
import render  # noqa: E402
import reproduce  # noqa: E402
from validate_portfolio import overclaims, validate  # noqa: E402


class PortfolioTest(unittest.TestCase):
    def test_the_portfolio_itself_is_consistent(self):
        self.assertEqual(validate(ROOT), [])

    def test_reproduction_workflow_lists_exactly_the_checks_with_public_sources(self):
        ev = render.Evidence(ROOT)
        public = {c["id"] for c in ev.checks.values()
                  if all(ev.sources[s]["kind"] == "git" for s in [c["source"], *c.get("extra_sources", [])])}
        listed = re.findall(r"^ +- (CHK-\S+)$", (ROOT / ".github/workflows/reproduce.yml").read_text(), re.M)
        self.assertEqual(sorted(listed), sorted(public))


class FrozenVersion(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        patch = mock.patch.object(check_release, "ROOT", Path(self.dir.name))
        patch.start()
        self.addCleanup(patch.stop)
        self.git("init", "-q")
        commit = self.commit("first")
        self.release = {"tag": "v1", "commit": commit, "tree": self.git("rev-parse", "HEAD^{tree}"), "files": 1}
        self.commit("second")

    def git(self, *args):
        who = ["-c", "user.name=t", "-c", "user.email=t", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false"]
        return subprocess.run(["git", "-C", self.dir.name, *who, *args], check=True, capture_output=True,
                              text=True).stdout.strip()

    def commit(self, text):
        (Path(self.dir.name) / "file").write_text(text)
        self.git("add", "file")
        self.git("commit", "-q", "-m", text)
        return self.git("rev-parse", "HEAD")

    def expect(self, *words):
        with mock.patch("builtins.print"):
            found = check_release.check_version(self.release)
        self.assertEqual(len(found), len(words), found)
        for problem, word in zip(found, words):
            self.assertIn(word, problem)

    def test_the_tag_is_optional_but_must_agree(self):
        self.expect()
        self.git("tag", "v1", self.release["commit"])
        self.expect()
        self.git("tag", "-f", "-a", "-m", "moved", "v1", "HEAD")
        self.expect("the tag names another commit")

    def test_rewritten_history(self):
        self.git("checkout", "-q", "--orphan", "new")
        self.commit("rewritten")
        self.expect("history was rewritten")

    def test_commit_that_is_gone_or_holds_other_files(self):
        self.release["tree"] = "0" * 40
        self.expect("holds other files")
        self.release["commit"] = "0" * 40
        self.expect("is not in this history")


class BrokenCopy(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.root = Path(self.dir.name) / "portfolio"
        shutil.copytree(ROOT, self.root, ignore=shutil.ignore_patterns(".git", "__pycache__"))

    def edit(self, name, change):
        path = self.root / "evidence" / name
        data = json.loads(path.read_text(encoding="utf-8"))
        change(data)
        path.write_text(json.dumps(data), encoding="utf-8")

    def claim(self, cid, **changes):
        self.edit("claims.json", lambda d: next(c for c in d["claims"] if c["id"] == cid).update(changes))

    def append(self, name, text):
        with (self.root / name).open("a", encoding="utf-8") as f:
            f.write(text)

    def expect(self, words):
        problems = validate(self.root)
        self.assertTrue(any(words in p for p in problems), f"expected {words!r} in {problems}")

    # Claims
    def test_unknown_source(self):
        self.claim("CLM-ARCH-01", sources=["SRC-NOPE"])
        self.expect("unknown source SRC-NOPE")

    def test_missing_limitations(self):
        self.claim("CLM-ARCH-01", limitations=" ")
        self.expect("needs a statement and its limitations")

    def test_duplicate_claim(self):
        self.edit("claims.json", lambda d: d["claims"].append(d["claims"][0]))
        self.expect("duplicate id")

    def test_number_that_differs_from_the_record(self):
        self.claim("CLM-ARCH-01", evidence=[{"check": "CHK-ARCHIVUM-RESTORED", "metrics": {"hit_at_1": 0.99}}])
        self.expect("says hit_at_1 is 0.99")

    def test_level_2_without_evidence(self):
        self.claim("CLM-TECHNE-02", level=2)
        self.expect("Level 2 needs a passing run record")

    def test_level_2_on_a_failed_run(self):
        path = self.root / "evidence/evaluations/CHK-LUDUS-012.json"
        rec = json.loads(path.read_text(encoding="utf-8"))
        rec["outcome"], rec["steps"][0]["exit"] = "FAIL", 1
        path.write_text(json.dumps(rec), encoding="utf-8")
        self.expect("CLM-LUDUS-01: Level 2 needs a passing run record")

    def test_level_3_without_a_review(self):
        self.claim("CLM-ARCH-01", level=3)
        self.expect("needs a confirmed independent reproduction")

    def test_level_must_be_a_number_from_0_to_4(self):
        for level in (5, "2", True):
            with self.subTest(level=level):
                self.claim("CLM-ARCH-01", level=level)
                self.expect("level must be 0 to 4")

    def test_mathematical_claim_without_its_kind(self):
        self.claim("CLM-LUDUS-02", result_type="result")
        self.expect("need a result_type")

    def test_reviewer_who_is_not_independent(self):
        review = {"id": "R1", "reviewer": "A", "relationship": "the author", "date": "2027-01-02", "report": "r",
                  "kind": "independent-reproduction", "result": "confirmed", "claims": ["CLM-ARCH-01"]}
        self.edit("review-register.json", lambda d: d["reviews"].append(review))
        self.expect("reviewer is not independent")

    # Records
    def test_record_outcome_that_contradicts_its_steps(self):
        path = self.root / "evidence/evaluations/CHK-LUDUS-012.json"
        rec = json.loads(path.read_text(encoding="utf-8"))
        rec["steps"][0]["exit"] = 1
        path.write_text(json.dumps(rec), encoding="utf-8")
        self.expect("does not follow from its own steps")

    def test_check_changed_after_its_record(self):
        self.edit("checks.json", lambda d: d["checks"][0]["steps"][0].update(run="true"))
        self.expect("changed after this record")

    def test_source_pin_changed_after_its_record(self):
        def change(d):
            next(s for s in d["sources"] if s["id"] == "SRC-LUDUS-012")["sha256"] = "0" * 64
        self.edit("sources.json", change)
        self.expect("CHK-LUDUS-012: the check or its source changed")

    # Patches
    def test_patch_changed_after_its_record(self):
        self.append("patches/open-board-lockfile.patch", "\n")
        self.expect("CHK-OPEN-BOARD-PATCHED: the record names other patches")
        self.expect("CHK-OPEN-BOARD-PATCHED: the check or its source changed")

    def test_patch_that_is_missing_or_unused(self):
        (self.root / "patches/open-board-lockfile.patch").rename(self.root / "patches/other.patch")
        self.expect("patches/open-board-lockfile.patch does not exist")
        self.expect("patches/other.patch: no check uses this patch")

    def test_patch_for_a_source_the_check_does_not_use(self):
        def change(d):
            c = next(c for c in d["checks"] if c["id"] == "CHK-OPEN-BOARD-PATCHED")
            c["patches"]["SRC-WEAVER-OS"] = ["open-board-lockfile.patch"]
        self.edit("checks.json", change)
        self.expect("patches SRC-WEAVER-OS, which it does not use")

    def test_private_link_in_a_patch(self):
        self.append("patches/open-board-lockfile.patch", "+https://drive.google.com/file/d/abc\n")
        self.expect("open-board-lockfile.patch: contains a private link")

    # Sources and systems
    def test_short_commit(self):
        self.edit("sources.json", lambda d: d["sources"][0].update(commit="8e42039"))
        self.expect("needs a full commit")

    def test_fork_used_as_original_work(self):
        def change(d):
            next(r for r in d["repositories"] if r["name"] == "Weaver_Os")["fork"] = True
        self.edit("repositories.json", change)
        self.expect("Weaver_Os is not listed as an original repository")

    def test_missing_dossier(self):
        (self.root / "products/archivum.md").unlink()
        self.expect("does not exist")

    def test_dossier_missing_a_section(self):
        path = self.root / "products/archivum.md"
        path.write_text(path.read_text(encoding="utf-8").replace("## Limitations", "## Notes"), encoding="utf-8")
        self.expect("needs these sections in order")

    def test_unregistered_dossier(self):
        (self.root / "products/new.md").write_text("# New\n", encoding="utf-8")
        self.expect("dossier is not in systems.json")

    # Documents
    def test_hand_edited_table(self):
        path = self.root / "products/archivum.md"
        path.write_text(path.read_text(encoding="utf-8").replace("hit at 1 0.933", "hit at 1 0.99"), encoding="utf-8")
        self.expect("generated tables are out of date")

    def test_broken_link(self):
        self.append("README.md", "\n[gone](missing.md)\n")
        self.expect("broken link missing.md")

    def test_inconsistent_standing(self):
        self.append("README.md", "\nStanding: E3 · W1 · O0\n")
        self.expect("differs from the recorded")

    def test_private_link(self):
        self.append("README.md", "\nhttps://drive.google.com/file/d/abc\n")
        self.expect("private link or address")

    def test_overclaim(self):
        self.append("README.md", "\nARCHIVUM is production-ready.\n")
        self.expect("claims too much")

    def test_unreadable_evidence(self):
        (self.root / "evidence/claims.json").write_text("{", encoding="utf-8")
        self.expect("cannot be read")


class WordingTest(unittest.TestCase):
    def test_a_negated_phrase_is_allowed(self):
        self.assertEqual(overclaims("It is not production-ready. It was never independently reproduced."), [])

    def test_a_negation_in_another_sentence_does_not_excuse_it(self):
        self.assertEqual(len(overclaims("It is not finished. It is peer-reviewed.")), 1)


class ReproduceTest(unittest.TestCase):
    def test_differences_counts_leaves_and_ignores_named_paths(self):
        a, b = {"x": [1, 2], "t": 5}, {"x": [1, 3], "t": 9}
        self.assertEqual(reproduce.differences(a, b, {"/t"}), (2, ["/x/1"]))

    def test_differences_sees_a_changed_type(self):
        self.assertEqual(reproduce.differences({"x": 1}, {"x": True}, set()), (1, ["/x"]))

    def test_files_are_found_by_content_not_name(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "renamed.bin"
            path.write_bytes(b"abc")
            wanted = {"name": "original.zip", "bytes": 3, "sha256": reproduce.sha256(path)}
            self.assertEqual(reproduce.Files(Path(d)).find(wanted), path)
            path.write_bytes(b"abd")
            with self.assertRaises(reproduce.CannotRun):
                reproduce.Files(Path(d)).find(wanted)

    def test_archive_that_writes_outside_its_folder_is_refused(self):
        import zipfile
        with tempfile.TemporaryDirectory() as d:
            bad = Path(d) / "bad.zip"
            with zipfile.ZipFile(bad, "w") as z:
                z.writestr("../escape.txt", "x")
            with self.assertRaises(reproduce.CannotRun):
                reproduce.unpack(bad, Path(d) / "out")
            self.assertFalse((Path(d) / "escape.txt").exists())


if __name__ == "__main__":
    unittest.main()
