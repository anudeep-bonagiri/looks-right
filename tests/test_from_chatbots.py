"""48 problems on the page say a chatbot wrote their wrong line. This looks each one up in the kept answers:
the problem is the one that was asked, the answer the chatbot gave was graded wrong, and the line is in it."""
import json
import os
import sys

import pytest
from sympy import simplify

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path[:0] = [os.path.join(ROOT, "scripts"), os.path.join(ROOT, "scripts", "chatbot")]
from checker import _REL, parse_side, step_ok  # noqa: E402
from grade import DOCS, load, sols  # noqa: E402
from read_answer import read  # noqa: E402

FILES = {"Gemma 4 31B": "gemma-4-31b", "Qwen3-4B": "qwen3-4b", "Qwen3.5-2B": "qwen3.5-2b"}
PROBLEMS = {p["id"]: p for p in load(DOCS, "problems.jsonl")}
ITEMS = [i for i in json.load(open(os.path.join(ROOT, "src", "data", "more.json"))) if "from" in i]
ANSWERS = {(m, run): {a["id"]: a for a in load(os.path.join(DOCS, "answers"), "%s.%s.jsonl.gz" % (FILES[m], run))}
           for m, run in {(i["from"]["model"], i["from"]["run"]) for i in ITEMS}}


def sides(line):
    try:
        return [(parse_side(a), rel, parse_side(b)) for a, rel, b in (_REL.split(p) for p in line.split(" or "))]
    except Exception:  # a line the reader kept but SymPy cannot read is not a match
        return []


def same(a, b):
    return a[1] == b[1] and simplify(a[0] - b[0]) == 0 and simplify(a[2] - b[2]) == 0


def test_there_are_48_and_no_answer_is_used_twice():
    assert len(ITEMS) == 48
    assert len({i["from"]["problem"] for i in ITEMS}) == 48


@pytest.mark.parametrize("item", ITEMS, ids=lambda i: i["id"])
def test_a_chatbot_wrote_this_wrong_line_for_this_problem(item):
    src = item["from"]
    problem, answer = PROBLEMS[src["problem"]], ANSWERS[src["model"], src["run"]][src["problem"]]
    assert item["lines"][0]["math"] == problem["problem"]
    got = read(answer["raw"], problem["kind"] == "inequality")
    assert not step_ok("solve", problem["problem"], got["final"])
    written = [s for line in got["lines"] for s in sides(line)]
    # spaces and brackets around one number are tidied, so sides are compared, not letters. The two cases
    # of a square are sometimes on two lines of the answer and stand on one here.
    for part in sides(item["lines"][item["bad_line"]]["math"]):
        assert any(same(part, w) for w in written), item["lines"][item["bad_line"]]["math"]
