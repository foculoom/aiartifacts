"""README last-reviewed date must match the changelog banner."""
from __future__ import annotations

import re
import unittest
from pathlib import Path


def _repo_root() -> Path | None:
    here = Path(__file__).resolve()
    for candidate in (here, *here.parents):
        if (candidate / "README.md").is_file() and (candidate / "CHANGELOG.md").is_file():
            return candidate
    return None


class ReviewDateTests(unittest.TestCase):
    def test_readme_last_reviewed_matches_changelog(self):
        repo = _repo_root()
        if repo is None:
            self.skipTest("README.md and CHANGELOG.md are not in this checkout")
        readme = (repo / "README.md").read_text(encoding="utf-8")
        changelog = (repo / "CHANGELOG.md").read_text(encoding="utf-8")
        readme_date = re.search(r"\*\*Last reviewed:\s*(\d{4}-\d{2}-\d{2})", readme)
        changelog_date = re.search(r"^## Last reviewed — (\d{4}-\d{2}-\d{2})", changelog, re.M)
        self.assertIsNotNone(readme_date, "README is missing a Last reviewed date")
        self.assertIsNotNone(changelog_date, "CHANGELOG is missing a Last reviewed banner")
        self.assertEqual(readme_date.group(1), changelog_date.group(1))


if __name__ == "__main__":
    unittest.main()
