import copy
import json
import os
import sys

import pytest

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from checker import ItemError, broken_steps, check_item, note_ok, right_version, same_solutions, same_value  # noqa: E402

BANK = json.load(open(os.path.join(ROOT, "src", "data", "bank.json")))
MORE = json.load(open(os.path.join(ROOT, "src", "data", "more.json")))
SHEET = json.load(open(os.path.join(ROOT, "src", "data", "sheet.json")))
CORRECT = [i for i in BANK if not i["wrong"]]
PLANTED = [i for i in BANK if i["wrong"]]


def test_bank_shape():
    assert len(BANK) == 16
    assert len(PLANTED) == 6
    assert len({i["id"] for i in BANK}) == 16
    assert len({i["slip"] for i in PLANTED}) == 6
    assert len(MORE) == 58 and all(i["wrong"] for i in MORE)
    assert len({i["id"] for i in BANK + MORE + SHEET}) == 16 + 58 + len(SHEET)


@pytest.mark.parametrize("item", BANK + MORE + SHEET, ids=lambda i: i["id"])
def test_every_item_passes(item):
    report = check_item(item)
    assert report["pass"], report["problems"]


@pytest.mark.parametrize("item", PLANTED + MORE, ids=lambda i: i["id"])
def test_planted_item_has_exactly_one_broken_line(item):
    lines = [l["math"] for l in item["lines"]]
    assert broken_steps(item["kind"], lines) == [item["bad_line"]]


@pytest.mark.parametrize("item", PLANTED + MORE, ids=lambda i: i["id"])
def test_planted_item_fails_if_labelled_correct(item):
    relabelled = {k: v for k, v in item.items() if k not in ("bad_line", "fix", "fixed_lines", "slip")}
    relabelled["wrong"] = False
    assert not check_item(relabelled)["pass"]


@pytest.mark.parametrize("item", CORRECT, ids=lambda i: i["id"])
def test_correct_item_fails_if_labelled_planted(item):
    relabelled = dict(item, wrong=True, bad_line=1, fix=item["lines"][1]["math"],
                      fixed_lines=item["lines"][1:], slip="s", slip_label="s", why="w",
                      right_answer=item["lines"][-1]["math"])
    assert not check_item(relabelled)["pass"]


def test_second_slip_in_planted_item_is_caught():
    item = copy.deepcopy(next(i for i in BANK if i["id"] == "q02"))
    item["lines"][-1]["math"] = "x = 5"
    report = check_item(item)
    assert not report["pass"]
    assert report["broken_lines"] == [2, 4]


def test_wrong_bad_line_index_is_caught():
    item = copy.deepcopy(next(i for i in BANK if i["id"] == "q02"))
    item["bad_line"] = 3
    assert not check_item(item)["pass"]


def test_fix_that_does_not_follow_is_caught():
    item = copy.deepcopy(next(i for i in BANK if i["id"] == "q02"))
    item["fix"] = "2x + 6 - 3x + 5 = 5"
    assert not check_item(item)["pass"]


def test_solve_steps():
    assert same_solutions("2x = 6", "x = 3")
    assert not same_solutions("x^2 = 9", "x = 3")
    assert same_solutions("x^2 = 9", "x = 3 or x = -3")
    assert same_solutions("-2x >= 6", "x <= -3")
    assert not same_solutions("-2x >= 6", "x >= -3")
    assert not same_solutions("-2x > 6", "x <= -3")


def test_simplify_steps():
    assert same_value("(x + 4)^2", "x^2 + 8x + 16")
    assert not same_value("(x + 4)^2", "x^2 + 16")
    assert same_value("3(x - 2)(x + 2)", "3x^2 - 12")


def test_unreadable_line_is_an_error_not_a_pass():
    with pytest.raises(ItemError):
        same_solutions("2x = 6", "x = three")
    with pytest.raises(ItemError):
        same_value("x + 1", "__import__('os')")


WRONG = PLANTED + MORE + [i for i in SHEET if i["wrong"]]


@pytest.mark.parametrize("item", WRONG, ids=lambda i: i["id"])
def test_the_corrected_lines_are_true_all_the_way_down(item):
    """What is left on screen once the fix is in: the lines above the slip, then the corrected ones."""
    kept = [l["math"] for l in item["lines"][: item["bad_line"]]]
    corrected = [l["math"] for l in item["fixed_lines"]]
    assert corrected[0] == item["fix"]
    assert broken_steps(item["kind"], kept + corrected) == []
    assert corrected[-1] == item["right_answer"]
    # same number of lines, so each corrected line lands where the wrong one was
    assert len(kept + corrected) == len(item["lines"])


def test_a_wrong_line_left_under_the_fix_is_caught():
    item = copy.deepcopy(next(i for i in BANK if i["id"] == "q02"))
    item["fixed_lines"][1]["math"] = "-x = 5"
    assert not check_item(item)["pass"]


def test_corrected_lines_that_stop_short_of_the_answer_are_caught():
    item = copy.deepcopy(next(i for i in BANK if i["id"] == "q02"))
    item["fixed_lines"].pop()
    assert not check_item(item)["pass"]


@pytest.mark.parametrize("item", WRONG, ids=lambda i: i["id"])
def test_the_right_version_passes_on_its_own(item):
    right = right_version(item, "r")
    report = check_item(right)
    assert report["pass"], report["problems"]
    assert len(right["lines"]) == len(item["lines"]) <= 5  # five lines fit on a phone
    assert all(line["note"] for line in right["lines"])


@pytest.mark.parametrize("item", WRONG, ids=lambda i: i["id"])
def test_wrong_and_right_answers_are_both_whole_numbers(item):
    """A fraction in the answer would give a wrong one away, since every right answer is whole."""
    if item["kind"] == "solve":
        assert "/" not in item["lines"][-1]["math"] + item["right_answer"]


def test_a_note_is_carried_out_on_the_line_above():
    assert note_ok("solve", "Subtract 2x from both sides", "3x - 6 = 2x + 5", "x - 6 = 5")
    assert not note_ok("solve", "Subtract 2x from both sides", "3x - 6 = 2x + 5", "5x - 6 = 5")
    assert not note_ok("solve", "Add 2x to both sides", "3x - 6 = 2x + 5", "x - 6 = 5")  # a true line with the wrong note
    assert note_ok("solve", "Divide both sides by -2 and flip the sign", "-2x >= 6", "x <= -3")
    assert not note_ok("solve", "Divide both sides by -2", "-2x >= 6", "x >= -3")
    assert note_ok("solve", "Add 5 to both sides, then divide by 4", "3 = 4x - 5", "x = 2")
    assert note_ok("solve", "Add 8 to both sides", "x - 8 = 6 or x - 8 = -6", "x = 6 + 8 or x = -6 + 8")
    assert not note_ok("solve", "Collect like terms", "2x + 4 = 6", "x + 2 = 3")  # same answer, but that is dividing
    assert note_ok("solve", "Take the square root of both sides", "(x - 2)^2 = 25", "x - 2 = 5 or x - 2 = -5")
    assert not note_ok("solve", "Take the square root of both sides", "(x - 2)^2 = 25", "x - 2 = 5")
    assert note_ok("solve", "Divide both sides by x", "x^2 = 7x", "x = 7") is None
    assert note_ok("solve", "Do some algebra", "2x = 4", "x = 2") is None
