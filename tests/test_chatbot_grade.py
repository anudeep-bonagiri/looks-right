import json
import os
import sys

import pytest

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts", "chatbot"))
from grade import SLIPS, grade, name_slip, sols, same  # noqa: E402

PLANTED = [i for name in ("bank", "sheet") for i in json.load(open(os.path.join(ROOT, "src", "data", name + ".json"))) if i["wrong"] and i["kind"] == "solve"]
PROBLEMS = [json.loads(line) for line in open(os.path.join(ROOT, "docs", "chatbot-test", "problems.jsonl"))]


def asked(problem, answer, kind="brackets"):
    return {"id": "t", "kind": kind, "shape": "two_brackets", "problem": problem, "answer": answer}


@pytest.mark.parametrize("item", PLANTED, ids=lambda i: i["id"])
def test_names_the_slip_planted_in_the_page(item):
    """The nets for the slips are tried on the page's own planted lines first."""
    lines = [line["math"] for line in item["lines"]]
    assert name_slip(lines[item["bad_line"] - 1], lines[item["bad_line"]]) == item["slip"]


@pytest.mark.parametrize("item", PLANTED, ids=lambda i: i["id"])
def test_grades_a_planted_solution_as_wrong_and_its_correction_as_right(item):
    lines = [line["math"] for line in item["lines"]]
    kind = "quadratic" if "^2" in lines[0] else "brackets"
    got = grade(asked(lines[0], item["right_answer"], kind), "\n\n".join("$%s$" % m for m in lines), "stop")
    assert (got["verdict"], got["slip"]) == ("wrong", item["slip"])
    good = lines[:item["bad_line"]] + [line["math"] for line in item["fixed_lines"]]
    got = grade(asked(lines[0], item["right_answer"], kind), "\n\n".join("$%s$" % m for m in good), "stop")
    assert (got["verdict"], got["broken"]) == ("right", None)


@pytest.mark.parametrize("prev, cur, slip", [
    ("2x + 6 = 14", "2x = 20", "sign-when-moving"),
    ("5 - 2(x + 1) = 9", "5 - 2x + 2 = 9", "sign-in-bracket"),
    ("3x > 12", "x < 4", "flipped-for-nothing"),
    ("(x + 4)^2 - x^2 = 40", "x^2 + 16 - x^2 = 40", "square-of-sum"),
    ("(x + 4)^2 - x^2 = 40", "x^2 + 4x + 16 - x^2 = 40", "arithmetic"),
    ("3x = 12", "x = 5", "arithmetic"),
    ("x^2 + 7x + 12 = 0", "(x + 2)(x + 6) = 0", "wrong-factors"),
])
def test_names_other_slips(prev, cur, slip):
    assert name_slip(prev, cur) == slip


def test_side_sums_and_cases_are_not_broken_steps():
    text = "2(x + 3) = 2x + 6\n\n2x + 6 - 3x + 6 = 5\n\n-x = -7\n\nx = 7"
    assert grade(asked("2(x + 3) - 3(x - 2) = 5", "x = 7"), text, "stop")["broken"] is None
    text = "(x - 4)(x + 3) = 0\n\nx - 4 = 0\n\nx = 4\n\nx + 3 = 0\n\nx = -3"
    got = grade(asked("x^2 - x - 12 = 0", "x = 4 or x = -3", "quadratic"), text, "stop")
    assert (got["verdict"], got["broken"]) == ("right", None)


def test_an_answer_that_cannot_be_read_is_not_wrong():
    assert grade(asked("2x = 4", "x = 2"), "It is two.", "stop")["verdict"] == "unread"
    assert grade(asked("2x = 4", "x = 2"), "x = 9", "length")["verdict"] == "no answer"


def test_the_problems():
    assert len(PROBLEMS) == 1000 and len({p["problem"] for p in PROBLEMS}) == 1000
    assert {k: sum(p["kind"] == k for p in PROBLEMS) for k in ("brackets", "both sides", "quadratic", "inequality")} == dict.fromkeys(("brackets", "both sides", "quadratic", "inequality"), 250)
    assert all(same(sols(p["problem"]), sols(p["answer"])) for p in PROBLEMS[::25])
    assert {i["slip"] for i in PLANTED} <= set(SLIPS)
