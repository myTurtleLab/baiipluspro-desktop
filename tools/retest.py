"""Re-run every PracCalc Financial test suite and write a dated report.

    python tools/retest.py            all suites (needs Node.js 20+; the page tests need
                                      Playwright: pip install -r requirements-dev.txt)
    python tools/retest.py --coverage also line/branch coverage (c8 through npx, coverage.py)

Writes build/retest-<version>-<YYYYmmdd-HHMMSS>/ with one log per suite,
retest_results.json and retest_report.md. Exit code 0 only when no suite failed.
Standard library only. (c) 2026 Law Sir.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import platform
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin import version  # noqa: E402

SUITES = [
    ("T-UP", "imrenhe/ba-ii-plus-emu tests, unchanged (commit 26d7391)", "node", ["tests/*.test.js"]),
    ("T-FRESH", "freshtemp-labs/ba2plus-calculator cases, rewritten (commit 1c77578)", "node", ["tests/fresh/*.test.js"]),
    ("T-OWN", "own engine tests: save/restore, dispatcher", "node", ["tests/own/*.test.js"]),
    ("T-GUIDE", "BA II PLUS PROFESSIONAL Guidebook: every worked example and described feature, key by key", "node", ["tests/guide/*.test.js"]),
    ("T-HOST", "desktop host: storage, page assembly, links, screens, themes, upstream identity", "pytest", ["tests/host"]),
    ("T-UI", "the page in headless Chromium: drawn LCD, keys, keyboard, menu, themes, slider, copy/paste, saving", "pytest", ["tests/ui"]),
    ("T-WEB", "web version in web/: up to date, runs over http, menu, dialogs, local storage, service worker, phone screen, download file", "pytest", ["tests/web"]),
]


def expand(patterns):
    files = []
    for p in patterns:
        files += sorted(str(f.relative_to(ROOT)) for f in ROOT.glob(p))
    return files


def run_node(patterns, log: Path, node: str):
    files = expand(patterns)
    proc = subprocess.run([node, "--test", "--test-reporter=tap", *files], cwd=ROOT,
                          capture_output=True, text=True, encoding="utf-8", errors="replace")
    log.write_text(proc.stdout + proc.stderr, encoding="utf-8")
    counts = {}
    for key in ("tests", "pass", "fail", "skipped", "cancelled", "todo"):
        m = re.findall(rf"^# {key} (\d+)$", proc.stdout, re.M)
        counts[key] = int(m[-1]) if m else 0
    return {"tests": counts["tests"], "passed": counts["pass"], "failed": counts["fail"] + counts["cancelled"],
            "skipped": counts["skipped"], "known": counts["todo"], "returncode": proc.returncode}


def run_pytest(patterns, log: Path, xml: Path, extra=()):
    proc = subprocess.run([sys.executable, "-m", "pytest", "-q", "-rs", f"--junitxml={xml}", *extra, *patterns],
                          cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    log.write_text(proc.stdout + proc.stderr, encoding="utf-8")
    res = {"tests": 0, "passed": 0, "failed": 0, "skipped": 0, "known": 0, "returncode": proc.returncode}
    if xml.is_file():
        root = ET.parse(xml).getroot()
        suites = [root] if root.tag == "testsuite" else list(root)
        for s in suites:
            t, f, e, sk = (int(s.get(k, 0)) for k in ("tests", "failures", "errors", "skipped"))
            res["tests"] += t
            res["failed"] += f + e
            res["skipped"] += sk
        res["passed"] = res["tests"] - res["failed"] - res["skipped"]
    elif proc.returncode:
        res["failed"] = 1
    return res


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--coverage", action="store_true", help="also measure line and branch coverage")
    args = ap.parse_args()
    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    out = ROOT / "build" / f"retest-{version.VERSION}-{stamp}"
    out.mkdir(parents=True, exist_ok=True)
    node = shutil.which("node")
    results, env = [], {
        "app": f"{version.APP_NAME} {version.VERSION}", "when": dt.datetime.now().isoformat(timespec="seconds"),
        "python": platform.python_version(), "os": platform.platform(),
        "node": subprocess.run([node, "--version"], capture_output=True, text=True).stdout.strip() if node else "missing",
    }
    for sid, what, kind, pats in SUITES:
        log = out / f"{sid}.log"
        if kind == "node":
            if not node:
                r = {"tests": 0, "passed": 0, "failed": 0, "skipped": 0, "known": 0, "returncode": None, "note": "Node.js not found"}
            else:
                r = run_node(pats, log, node)
                if sid == "T-GUIDE":   # case-by-case results and the guidebook answers reached
                    subprocess.run([node, "tools/guide_report.mjs", str(out / "guide")], cwd=ROOT, capture_output=True)
        else:
            r = run_pytest(pats, log, out / f"{sid}.xml")
        r.update({"suite": sid, "what": what})
        results.append(r)
        print(f"{sid:8} {r['passed']:4} passed  {r['failed']:3} failed  {r['skipped']:3} skipped  {r['known']:3} known defect   {what}")

    cov = {}
    if args.coverage:
        npx = shutil.which("npx")
        if npx and node:
            files = expand(["tests/*.test.js", "tests/fresh/*.test.js", "tests/own/*.test.js", "tests/guide/*.test.js"])
            p = subprocess.run([npx, "-y", "c8@10", "--reporter=text", "--reporter=json-summary",
                                f"--report-dir={out / 'coverage-js'}", "--include=src/**", node, "--test", *files],
                               cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
            (out / "coverage-js.log").write_text(p.stdout + p.stderr, encoding="utf-8")
            summ = out / "coverage-js" / "coverage-summary.json"
            if summ.is_file():
                tot = json.loads(summ.read_text(encoding="utf-8"))["total"]
                cov["js"] = {k: tot[k]["pct"] for k in ("lines", "branches", "functions", "statements")}
        import importlib.util
        if importlib.util.find_spec("coverage"):
            p = subprocess.run([sys.executable, "-m", "coverage", "run", "--branch", "--source=praccalc_fin",
                                "-m", "pytest", "-q", "tests/host", "tests/ui", "tests/web"], cwd=ROOT, capture_output=True,
                               text=True, encoding="utf-8", errors="replace")
            r2 = subprocess.run([sys.executable, "-m", "coverage", "report", "-m"], cwd=ROOT, capture_output=True,
                                text=True, encoding="utf-8", errors="replace")
            (out / "coverage-py.log").write_text(p.stdout + r2.stdout + r2.stderr, encoding="utf-8")
            m = re.search(r"^TOTAL\s+.*?(\d+)%$", r2.stdout, re.M)
            if m:
                cov["python_total_pct"] = int(m.group(1))
        else:
            cov["python"] = "coverage.py not installed"

    total = {k: sum(r.get(k, 0) for r in results) for k in ("tests", "passed", "failed", "skipped", "known")}
    data = {"environment": env, "suites": results, "total": total, "coverage": cov}
    (out / "retest_results.json").write_text(json.dumps(data, indent=2), encoding="utf-8")
    lines = [f"# {version.APP_NAME} {version.VERSION} - retest report", "",
             f"Run {env['when']} on {env['os']}; Python {env['python']}; Node {env['node']}.", "",
             "| Suite | What it checks | Passed | Failed | Skipped | Known defect |", "|---|---|---|---|---|---|"]
    for r in results:
        lines.append(f"| {r['suite']} | {r['what']} | {r['passed']} | {r['failed']} | {r['skipped']} | {r.get('known', 0)} |")
    lines.append(f"| **Total** | | **{total['passed']}** | **{total['failed']}** | **{total['skipped']}** | **{total['known']}** |")
    lines += ["", "Skipped: T-FRESH lists 13 tests of the source repository's own helper functions as not "
              "applicable (reasons in tests/fresh/freshtemp_cases.json); T-UI is skipped when no Chromium "
              "browser is found; T-GUIDE lists 5 guidebook items that do not apply to a software calculator.",
              "Known defect: T-GUIDE cases that differ from the guidebook because of a recorded defect "
              "(tests/guide/known_defects.json); they run every time as 'todo'. Case-by-case results: guide/guide_results.md.", ""]
    if cov:
        lines += ["## Coverage", "", "```", json.dumps(cov, indent=2), "```", ""]
    lines.append("Logs: one file per suite in this folder.")
    (out / "retest_report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\nTotal: {total['passed']} passed, {total['failed']} failed, {total['skipped']} skipped, {total['known']} known defect")
    print(f"Report: {out / 'retest_report.md'}")
    return 0 if total["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
