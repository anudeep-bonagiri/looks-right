"""The page works out what you get when an answer is put back into line 1 (src/check.js).
SymPy works out the same numbers here, for all 134 solutions, paper sheet included, and every corrected one."""
import json
import os
import re
import subprocess
import sys

import pytest
from sympy import S, simplify

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from checker import X, parse_side, right_version, solution_set  # noqa: E402

ASK_THE_PAGE = """
import fs from 'node:fs'
import { solutions } from './src/bank.js'
import { putBack, putFixBack } from './src/check.js'
const items = [...solutions, ...JSON.parse(fs.readFileSync('src/data/sheet.json', 'utf8'))]
console.log(JSON.stringify({ items, page: items.flatMap((i) => [
  { id: i.id, fixed: false, ...putBack(i) },
  ...(i.wrong ? [{ id: i.id, fixed: true, ...putFixBack(i) }] : []),
]) }))
"""
SHEET = json.load(open(os.path.join(ROOT, "src", "data", "sheet.json")))
ASKED = json.loads(subprocess.run(["node", "--input-type=module", "-e", ASK_THE_PAGE],
                                 cwd=ROOT, capture_output=True, text=True, check=True).stdout)


ITEMS, PAGE = {i["id"]: i for i in ASKED["items"]}, ASKED["page"]


def test_covers_every_solution():
    wrong = [i for i in ITEMS.values() if i["wrong"]]
    assert len(ITEMS) == 128 + len(SHEET)
    assert len(PAGE) == len(ITEMS) + len(wrong)


def test_the_page_builds_the_right_versions_the_way_the_checker_does():
    built = 0
    for item in ITEMS.values():
        if item["wrong"] and item["id"] + "r" in ITEMS:
            page = {k: v for k, v in ITEMS[item["id"] + "r"].items() if k != "problem"}
            assert page == right_version(item, item["id"] + "r")
            built += 1
    assert built == 54


@pytest.mark.parametrize("t", PAGE, ids=lambda t: t["id"] + ("-fixed" if t["fixed"] else ""))
def test_page_and_sympy_agree(t):
    item = ITEMS[t["id"]]
    first = item["lines"][0]["math"]
    answer = item["right_answer"] if t["fixed"] else item["lines"][-1]["math"]
    if t["form"] == "expression":
        left, right = first, answer
    else:
        left, right = re.split(r"<=|>=|=|<|>", first)
    for one in t["tries"]:
        x = S(one["x"])
        assert parse_side(left).subs(X, x) == S(one["left"])
        assert parse_side(right).subs(X, x) == S(one["right"])
        if t["form"] == "expression":
            assert one["holds"] == (S(one["left"]) == S(one["right"]))
        else:
            assert one["holds"] == (x in solution_set(first))
            assert x in solution_set(answer)
    if t["form"] == "equation":
        # every number the answer gives was tried, and what is called lost is what SymPy says is missing
        assert {S(o["x"]) for o in t["tries"]} == set(solution_set(answer))
        missing = set(solution_set(first)) - set(solution_set(answer)) if t["passes"] else set()
        assert {S(x) for x in t["lost"]} == missing
    # a right answer passes. A wrong one fails, or passes and has lost an answer
    right_one = t["fixed"] or not item["wrong"]
    assert right_one == (t["passes"] and not t["lost"])
    if t["form"] == "expression":
        assert right_one == (simplify(parse_side(first) - parse_side(answer)) == 0)
