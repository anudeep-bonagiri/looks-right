"""Checks every line of every item in src/data/bank.json with SymPy and
writes src/data/check-report.json, which the site shows as a page.

Pass means: every correct item has zero broken steps, every planted item
has exactly one broken step, on the line it names, and its fix follows.
Exits non-zero if any item fails. Run: python3 scripts/check_items.py
"""
import hashlib
import json
import os
import sys

import sympy

sys.path.insert(0, os.path.dirname(__file__))
from checker import ItemError, check_item  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), "..")
BANK = os.path.join(ROOT, "src", "data", "bank.json")
REPORT = os.path.join(ROOT, "src", "data", "check-report.json")


def main():
    raw = open(BANK, "rb").read()
    bank = json.loads(raw)
    results = []
    for item in bank:
        try:
            results.append(check_item(item))
        except ItemError as exc:
            results.append({"id": item.get("id"), "pass": False, "problems": [str(exc)],
                            "broken_lines": [], "expected_broken_lines": [],
                            "steps_checked": 0, "wrong": item.get("wrong"), "kind": item.get("kind")})
    ids = [item["id"] for item in bank]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    report = {
        "bank_sha256": hashlib.sha256(raw).hexdigest(),
        "sympy_version": sympy.__version__,
        "items": len(results),
        "correct_items": sum(1 for r in results if not r["wrong"]),
        "planted_items": sum(1 for r in results if r["wrong"]),
        "steps_checked": sum(r["steps_checked"] for r in results),
        "items_passed": sum(1 for r in results if r["pass"]),
        "duplicate_ids": dupes,
        "all_pass": all(r["pass"] for r in results) and not dupes,
        "results": results,
    }
    with open(REPORT, "w") as f:
        json.dump(report, f, indent=1)
        f.write("\n")
    for r in results:
        # lines are counted from 1 here, as the site and the spike count them. The report file keeps indexes from 0.
        print("%s  %-8s %-7s steps %d  broken %-5s %s" % (
            "PASS" if r["pass"] else "FAIL", r["id"], "planted" if r["wrong"] else "correct",
            r["steps_checked"], [n + 1 for n in r["broken_lines"]], "; ".join(r["problems"])))
    print("%d of %d items pass, %d steps checked, %d correct, %d planted, SymPy %s" % (
        report["items_passed"], report["items"], report["steps_checked"],
        report["correct_items"], report["planted_items"], report["sympy_version"]))
    if not report["all_pass"]:
        print("FAIL: do not deploy this bank")
        return 1
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
