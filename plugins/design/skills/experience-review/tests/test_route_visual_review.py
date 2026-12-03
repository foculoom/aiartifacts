"""Integration tests for the offline site change router."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/route_visual_review.py"


class SiteVisualRouting(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.repo = Path(directory.name)
        self.git("init", "-q")
        self.git("config", "user.email", "fixture@example.invalid")
        self.git("config", "user.name", "Synthetic fixture")
        self.base = self.commit("README.md", "# Fictional storefront\n")

    def git(self, *args):
        return subprocess.check_output(["git", "-C", self.repo, *args], text=True).strip()

    def commit(self, path, data):
        file = self.repo / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(data)
        self.git("add", "--", path)
        self.git("commit", "-qm", "synthetic change")
        return self.git("rev-parse", "HEAD")

    def run_route(self, head, *extra, base=True):
        cli = [sys.executable, SCRIPT, "--repo", self.repo, "--head", head]
        if base:
            cli += ["--base", self.base]
        return subprocess.run([*cli, *extra], capture_output=True, text=True)

    def result(self, *args, **kwargs):
        run = self.run_route(*args, **kwargs)
        self.assertEqual(run.returncode, 0, run.stderr)
        return json.loads(run.stdout)

    def test_visual_changes_route_exact_comparison(self):
        head = self.commit("site/theme.css", ":root { color-scheme: dark; }\n")
        result = self.result(head, "--route", "/", "--route", "/compare/", "--width", "390", "--width", "1280")
        self.assertEqual(result["decision"], "compare")
        self.assertEqual(result["before"], self.base)
        self.assertEqual(result["after"], head)
        self.assertEqual(result["signals"], ["site/theme.css"])
        self.assertEqual(result["captures"], [
            {"route": "/", "width": 390}, {"route": "/", "width": 1280},
            {"route": "/compare/", "width": 390}, {"route": "/compare/", "width": 1280},
        ])
        self.assertEqual(result["unrun_checks"], ["render", "independent_vision", "contrast", "critical_journey"])

    def test_docs_only_does_not_route_visual_review(self):
        result = self.result(self.commit("docs/runbook.md", "# Internal note\n"))
        self.assertEqual(result["decision"], "not_triggered")
        self.assertEqual(result["captures"], [])

    def test_uncertain_app_change_stays_in_triage(self):
        head = self.commit("components/shell.tsx", "export const shell = 'changed';\n")
        self.assertEqual(self.result(head)["decision"], "triage")
        self.assertEqual(self.result(head, "--material-visual-change")["decision"], "compare")

    def test_new_site_has_no_invented_baseline(self):
        result = self.result(self.base, "--new-site", base=False)
        self.assertEqual(result["decision"], "compare")
        self.assertIsNone(result["before"])
        self.assertEqual(result["basis"], "new_site")

    def test_renderer_routes_cannot_be_external_and_revisions_must_exist(self):
        for run in (
            self.run_route(self.base, "--route", "//other.invalid/"),
            self.run_route(self.base, "--route", "/#token"),
            self.run_route("missing-commit"),
            self.run_route(self.base, base=False),
        ):
            self.assertNotEqual(run.returncode, 0)
            self.assertEqual(run.stdout, "")

    def test_deleted_art_is_a_visual_signal(self):
        image = "site/figure.svg"
        self.base = self.commit(image, '<svg xmlns="http://www.w3.org/2000/svg"/>\n')
        self.git("rm", "--", image)
        self.git("commit", "-qm", "remove art")
        self.assertEqual(self.result(self.git("rev-parse", "HEAD"))["signals"], [image])


if __name__ == "__main__":
    unittest.main()
