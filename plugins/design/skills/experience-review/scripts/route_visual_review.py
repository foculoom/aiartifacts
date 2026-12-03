"""Route exact Git changes for local site review without rendering or network calls."""
import argparse
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
from urllib.parse import urlsplit

VISUAL = {".html", ".htm", ".css", ".scss", ".sass", ".less", ".svg", ".png", ".jpg",
          ".jpeg", ".webp", ".avif", ".gif", ".ico", ".woff", ".woff2", ".ttf"}
TOKENS = {"theme", "palette", "tokens", "design-tokens", "tailwind.config"}
DOCS = {".md", ".rst", ".adoc"}


def git(repo, *args):
    run = subprocess.run(["git", "-C", repo, *args], capture_output=True, check=True)
    return run.stdout


def route(value):
    parsed = urlsplit(value)
    if (not value.startswith("/") or value.startswith("//") or "\\" in value
            or parsed.scheme or parsed.netloc or parsed.query or parsed.fragment
            or any(ord(c) <= 32 for c in value)):
        raise argparse.ArgumentTypeError("use a local path without a query or fragment")
    return value


def width(value):
    result = int(value)
    if not 1 <= result <= 10000:
        raise argparse.ArgumentTypeError("use a width from 1 through 10000 CSS px")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path.cwd(), help="consumer site Git checkout")
    parser.add_argument("--base", help="exact baseline Git revision; optional for a new site")
    parser.add_argument("--head", required=True, help="exact candidate Git revision")
    parser.add_argument("--route", action="append", type=route, help="local routes; default /")
    parser.add_argument("--width", action="append", type=width, help="paired viewports; default 390 and 1280")
    parser.add_argument("--new-site", action="store_true")
    parser.add_argument("--material-visual-change", action="store_true", help="route an identified visual change hidden in source or data")
    args = parser.parse_args()
    if not args.base and not args.new_site:
        parser.error("--base is required unless this is a --new-site review")
    try:
        before = git(args.repo, "rev-parse", "--verify", "--end-of-options", args.base + "^{commit}").decode().strip() if args.base else None
        after = git(args.repo, "rev-parse", "--verify", "--end-of-options", args.head + "^{commit}").decode().strip()
        raw = git(args.repo, "diff", "--name-only", "--no-renames", "-z", before, after, "--") if before else b""
        paths = sorted(p.decode("utf-8", errors="surrogateescape") for p in raw.split(b"\0") if p)
    except (OSError, subprocess.CalledProcessError):
        parser.error("cannot resolve and compare the requested Git revisions")

    visual, uncertain = [], []
    for path in paths:
        item = PurePosixPath(path.lower())
        if item.suffix in VISUAL or item.stem in TOKENS or re.search(r"(^|[./_-])(theme|palette|tokens)([./_-]|$)", path.lower()):
            visual.append(path)
        elif item.suffix not in DOCS and item.name not in {"license", "readme", "changelog"}:
            uncertain.append(path)
    if args.new_site:
        decision, basis, signals = "compare", "new_site", visual
    elif args.material_visual_change or visual:
        decision, basis, signals = "compare", "declared_visual_impact" if args.material_visual_change else "visual_paths", visual
    elif uncertain:
        decision, basis, signals = "triage", "unknown_visual_impact", uncertain
    else:
        decision, basis, signals = "not_triggered", "docs_or_empty", []
    widths = sorted(set(args.width or [390, 1280]))
    if len(widths) < 2:
        parser.error("supply both a narrow and a desktop width, or use the two defaults")
    captures = [{"route": page, "width": w} for page in dict.fromkeys(args.route or ["/"])
                for w in widths] if decision != "not_triggered" else []
    unrun = ["render", "independent_vision", "contrast", "critical_journey"] if captures else []
    print(json.dumps({"decision": decision, "basis": basis, "before": before, "after": after,
                      "signals": signals, "captures": captures, "unrun_checks": unrun}, indent=2))


if __name__ == "__main__":
    main()
