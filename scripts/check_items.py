"""Checks every line of every solution on the site with SymPy and writes
src/data/check-report.json, which the site shows as a page. First the 16 in
src/data/bank.json, then the 48 problems and 10 wrong versions in
src/data/more.json, and the right version of every wrong solution.
Then checks the solutions on the paper sheet, src/data/sheet.json, the same way.
What it prints for the sheet is also the answer key.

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
from checker import ItemError, check_item, note_ok, right_version  # noqa: E402

DATA = os.path.join(os.path.dirname(__file__), "..", "src", "data")
REPORT = os.path.join(DATA, "check-report.json")


def read(name):
    with open(os.path.join(DATA, name), "rb") as f:
        raw = f.read()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()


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


def check_notes(items):
    """Every note on a line that follows has to say what was done. On the wrong line it must not."""
    good, cannot, bad = 0, [], []
    for item in items:
        for i in range(1, len(item["lines"])):
            prev, cur = item["lines"][i - 1], item["lines"][i]
            says = note_ok(item["kind"], cur["note"], prev["math"], cur["math"])
            where = "%s line %d" % (item["id"], i + 1)
            if says is None:
                cannot.append(where)
            elif says == (not (item["wrong"] and i == item["bad_line"])):
                good += 1
            else:
                bad.append(where)
    return good, cannot, bad


def show(results):
    for r in results:
        # lines are counted from 1 here, as the site and the spike count them. The report file keeps indexes from 0.
        print("%s  %-8s %-7s steps %d  broken %-5s %s" % (
            "PASS" if r["pass"] else "FAIL", r["id"], "planted" if r["wrong"] else "correct",
            r["steps_checked"], [n + 1 for n in r["broken_lines"]], "; ".join(r["problems"])))


def main():
    (bank, bank_sha), (more, more_sha), (sheet_items, _) = read("bank.json"), read("more.json"), read("sheet.json")
    results = check_all(bank)
    rights = [right_version(item, item["id"] + "r") for item in bank + more if item["wrong"] and "twin_of" not in item]
    rest = check_all(more + rights)
    ids = [item["id"] for item in bank + more + rights]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    questions = [item["lines"][0]["math"] for item in bank + more if "twin_of" not in item]
    dupes += sorted({q for q in questions if questions.count(q) > 1})
    # each of the first right ones has a wrong version whose correction is that right one, line for line
    by_id = {item["id"]: item for item in bank}
    twins = [item for item in more if "twin_of" in item]
    lost = [item["id"] for item in twins if right_version(item, item["twin_of"])["lines"] != by_id[item["twin_of"]]["lines"]]
    lost += sorted({item["id"] for item in bank if not item["wrong"]} ^ {item["twin_of"] for item in twins})
    notes, notes_cannot, notes_bad = check_notes(bank + more + rights)
    every = results + rest
    report = {
        "bank_sha256": bank_sha,
        "sympy_version": sympy.__version__,
        "items": len(results),
        "correct_items": sum(1 for r in results if not r["wrong"]),
        "planted_items": sum(1 for r in results if r["wrong"]),
        "steps_checked": sum(r["steps_checked"] for r in results),
        "fixed_steps_checked": sum(r["fixed_steps_checked"] for r in results),
        "items_passed": sum(1 for r in results if r["pass"]),
        "duplicate_ids": dupes,
        "all_pass": all(r["pass"] for r in every) and not dupes and not lost and not notes_bad,
        "results": results,
        "more_sha256": more_sha,
        "whole_bank": {
            "problems": len(questions),
            "from_chatbots": sum(1 for item in more if "from" in item),
            "solutions": len(every),
            "solutions_passed": sum(1 for r in every if r["pass"]),
            "right": sum(1 for r in every if not r["wrong"]),
            "wrong": sum(1 for r in every if r["wrong"]),
            "steps_checked": sum(r["steps_checked"] for r in every),
            "notes_checked": notes,
            "notes_not_checked": notes_cannot,
        },
        "more_results": rest,
    }
    with open(REPORT, "w") as f:
        json.dump(report, f, indent=1)
        f.write("\n")
    show(results)
    print("%d of %d items pass, %d steps checked, %d correct, %d planted, %d corrected steps checked, SymPy %s" % (
        report["items_passed"], report["items"], report["steps_checked"], report["correct_items"],
        report["planted_items"], report["fixed_steps_checked"], report["sympy_version"]))
    print("\nAdded since the first 16, and the other version of each:")
    show(rest)
    whole = report["whole_bank"]
    print("The whole bank: %d problems, %d solutions, %d right and %d wrong, %d pass, %d steps checked, %d notes checked" % (
        whole["problems"], whole["solutions"], whole["right"], whole["wrong"], whole["solutions_passed"], whole["steps_checked"], notes))
    if notes_cannot:
        print("Notes the script cannot carry out: %s" % ", ".join(notes_cannot))
    if not report["all_pass"]:
        print("FAIL: do not deploy this bank", dupes, lost, notes_bad)
        return 1
    sheet = check_all(sheet_items)
    repeats = [i["id"] for i in sheet_items if i["lines"][0]["math"] in questions]
    print("\nPaper sheet, %d new solutions:" % len(sheet))
    show(sheet)
    if repeats or not all(r["pass"] for r in sheet) or check_notes(sheet_items)[2]:
        print("FAIL: do not print this sheet", repeats)
        return 1
    print("%d of %d on the sheet pass, %d steps checked, %d planted, none repeated from the bank" % (
        len(sheet), len(sheet), sum(r["steps_checked"] for r in sheet), sum(1 for r in sheet if r["wrong"])))
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
