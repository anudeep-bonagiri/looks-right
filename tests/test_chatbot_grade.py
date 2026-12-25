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
    ("8 - (4x + 8) = 40", "8 - (4x + 8) = 40 - 8", "one-side-only"),
    ("(6x - 10)/2 = x - 17", "((6x - 10)/2) = ((x - 17)/2)", "one-side-only"),
    ("-2x < -17 - 7", "-2x < -20", "arithmetic"),
    ("19 - 4x - 16 = -5", "-3 - 4x = -5", "arithmetic"),
    ("-18x = 54", "x = 3", "sign-when-moving"),
    ("-6x < -60", "x <= 10", "inequality-not-flipped"),
    ("x = -(54/18)", "x = 3", "sign-when-moving"),
    ("(6/(-6)) = ((-6x)/(-6))", "x = 1", "sign-when-moving"),
    ("5 - 8x < -59", "8x >= 64", "other"),
    ("6x^2 - 4x = 32x", "6x^2 + (-4x) + 32x = 32x + 0", "arithmetic"),
    ("x^2 + 10x + 16 = 0", "x(x + 8) + 4(x + 8) = 0", "wrong-factors"),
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


def test_a_lost_minus_in_front_of_a_bracket_is_found_on_its_own_line():
    text = "1-6(x-2)=19\n6(x-2) = 19 - 1\n6(x-2) = 18\nx - 2 = 3\nx = 5"
    got = grade(asked("1 - 6(x - 2) = 19", "x = -1"), text, "stop")
    assert (got["verdict"], got["broken"][1], got["slip"], got["finished"]) == ("wrong", "6(x-2) = 19 - 1", "sign-when-moving", True)


def test_an_answer_that_cannot_be_read_is_not_wrong():
    assert grade(asked("2x = 4", "x = 2"), "It is two.", "stop")["verdict"] == "unread"
    assert grade(asked("2x = 4", "x = 2"), "x = 9", "length")["verdict"] == "no answer"


def test_the_problems():
    assert len(PROBLEMS) == 1000 and len({p["problem"] for p in PROBLEMS}) == 1000
    assert {k: sum(p["kind"] == k for p in PROBLEMS) for k in ("brackets", "both sides", "quadratic", "inequality")} == dict.fromkeys(("brackets", "both sides", "quadratic", "inequality"), 250)
    assert all(same(sols(p["problem"]), sols(p["answer"])) for p in PROBLEMS[::25])
    assert {i["slip"] for i in PLANTED} <= set(SLIPS)


def test_the_readme_says_what_the_table_says():
    table = json.load(open(os.path.join(ROOT, "docs", "chatbot-test", "table.json")))
    readme = open(os.path.join(ROOT, "README.md")).read()
    names = {"qwen3.5-2b": "Qwen3.5-2B", "qwen3-4b": "Qwen3-4B", "gpt-oss-20b": "gpt-oss-20b", "gemma-4-31b": "Gemma 4 31B"}
    got = {m: table[m + ".shipped"] for m in names}
    for m, name in names.items():
        assert "| %s | **%d** | %d |" % (name, got[m]["wrong"], got[m]["wrong_and_finished"]) in readme
    small, *others = (got[m] for m in names)
    planted = sum(n for slip, n in small["slips"].items() if SLIPS[slip][1])
    assert "%d of the %d" % (planted, small["wrong"]) in readme
    story = os.path.join(ROOT, "docs", "STORY.md")  # the entry text, kept out of the repo
    if os.path.exists(story):
        assert "got %d wrong, and %d of those looked finished. The other three got %d, %d and %d." % (
            small["wrong"], small["wrong_and_finished"], *(o["wrong"] for o in others)) in open(story).read()
