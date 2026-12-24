"""Checks every line of every item in src/data/bank.json with SymPy and
writes src/data/check-report.json, which the site shows as a page.
Then checks the six new solutions on the paper sheet, src/data/sheet.json,
the same way. What it prints for the sheet is also the answer key.

Pass means: every correct item has zero broken steps, every planted item
has exactly one broken step, on the line it names, and its fix and every
corrected line after it follow.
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
SHEET = os.path.join(ROOT, "src", "data", "sheet.json")
REPORT = os.path.join(ROOT, "src", "data", "check-report.json")


def check_all(items):
    results = []
    for item in items:
        try:
            results.append(check_item(item))
        except ItemError as exc:
            results.append({"id": item.get("id"), "pass": False, "problems": [str(exc)],
                            "broken_lines": [], "expected_broken_lines": [],
                            "steps_checked": 0, "fixed_steps_checked": 0, "wrong": item.get("wrong"), "kind": item.get("kind")})
    return results


def show(results):
    for r in results:
        # lines are counted from 1 here, as the site and the spike count them. The report file keeps indexes from 0.
        print("%s  %-8s %-7s steps %d  broken %-5s %s" % (
            "PASS" if r["pass"] else "FAIL", r["id"], "planted" if r["wrong"] else "correct",
            r["steps_checked"], [n + 1 for n in r["broken_lines"]], "; ".join(r["problems"])))


def main():
    raw = open(BANK, "rb").read()
    bank = json.loads(raw)
    results = check_all(bank)
    ids = [item["id"] for item in bank]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    report = {
        "bank_sha256": hashlib.sha256(raw).hexdigest(),
        "sympy_version": sympy.__version__,
        "items": len(results),
        "correct_items": sum(1 for r in results if not r["wrong"]),
        "planted_items": sum(1 for r in results if r["wrong"]),
        "steps_checked": sum(r["steps_checked"] for r in results),
        "fixed_steps_checked": sum(r["fixed_steps_checked"] for r in results),
        "items_passed": sum(1 for r in results if r["pass"]),
        "duplicate_ids": dupes,
        "all_pass": all(r["pass"] for r in results) and not dupes,
        "results": results,
    }
    with open(REPORT, "w") as f:
        json.dump(report, f, indent=1)
        f.write("\n")
    show(results)
    print("%d of %d items pass, %d steps checked, %d correct, %d planted, %d corrected steps checked, SymPy %s" % (
        report["items_passed"], report["items"], report["steps_checked"], report["correct_items"],
        report["planted_items"], report["fixed_steps_checked"], report["sympy_version"]))
    if not report["all_pass"]:
        print("FAIL: do not deploy this bank")
        return 1
    sheet = check_all(json.load(open(SHEET)))
    seen = {item["lines"][0]["math"] for item in bank}
    repeats = [i["id"] for i in json.load(open(SHEET)) if i["lines"][0]["math"] in seen]
    print("\nPaper sheet, six new solutions:")
    show(sheet)
    if repeats or not all(r["pass"] for r in sheet):
        print("FAIL: do not print this sheet", repeats)
        return 1
    print("%d of %d on the sheet pass, %d steps checked, %d planted, none repeated from the bank" % (
        len(sheet), len(sheet), sum(r["steps_checked"] for r in sheet), sum(1 for r in sheet if r["wrong"])))
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
