"""Reads the lines copied from ?trial, one a student, and adds them up. Run:

    npm run trial -- results.txt        or        pbpaste | npm run trial

The counts are worked out again from what was said to each solution, and have to match the words
on the line, so a line that lost a piece when it was pasted is caught. Counts are added up over
the students, not averaged: one student can meet one wrong solution and another five.
"""
import json
import os
import re
import sys

DATA = os.path.join(os.path.dirname(__file__), "..", "src", "data")
FIRST = ("while answering", "when it told me", "the third button")
LINE = re.compile(
    r"Looks Right trial \| (\d+) min \| part one: accepted (\d+) of (\d+) wrong, not yet (\d+), doubted (\d+) of (\d+) right"
    r" \| part two: found (\d+) of (\d+) wrong lines, accepted (\d+), doubted (\d+) of (\d+) right"
    r" \| first thought some were wrong: (%s) \| ([a-z0-9: ]+) / ([a-z0-9: ]+)" % "|".join(FIRST))


def read_bank():
    """id of every wrong solution on the page, with the line its slip is on, counted from 1. Any other id is a right one."""
    items = [i for name in ("bank.json", "more.json") for i in json.load(open(os.path.join(DATA, name)))]
    return {i["id"]: i["bad_line"] + 1 for i in items if i["wrong"]}


def read_line(text, slips):
    found = LINE.search(" ".join(text.split()))
    if not found:
        raise ValueError("this is not a whole line from the page")
    said = [int(n) for n in found.groups()[:11]]
    one, two = [[c.split(":") for c in found[i].split()] for i in (13, 14)]
    wrong1, right1 = [w for i, w in one if i in slips], [w for i, w in one if i not in slips]
    wrong2, right2 = [(slips[i], w) for i, w in two if i in slips], [w for i, w in two if i not in slips]
    counts = [said[0],
              wrong1.count("could"), len(wrong1), wrong1.count("notyet"), right1.count("off"), len(right1),
              sum(w == str(line) for line, w in wrong2), len(wrong2), sum(w == "ok" for _, w in wrong2),
              sum(w != "ok" for w in right2), len(right2)]
    if counts != said or len(one) != 5 or len(two) != 5:
        raise ValueError("the counts do not match the answers, so a piece is missing")
    keys = ("minutes", "accepted1", "wrong1", "notyet1", "doubted1", "right1", "found2", "wrong2", "accepted2", "doubted2", "right2")
    return dict(zip(keys, counts), first=found[12], got_past=[i for i, w in one if i in slips and w == "could"])


def report(students):
    t = {k: sum(s[k] for s in students) for k in students[0] if k not in ("first", "got_past")}
    n = len(students)
    lines = ["student  minutes  part one: accepted, not yet, doubted   part two: found the line, accepted, doubted"]
    for i, s in enumerate(students, 1):
        lines.append("%7d  %7d  %11d of %d, %7d, %4d of %d   %14d of %d, %8d, %4d of %d" % (
            i, s["minutes"], s["accepted1"], s["wrong1"], s["notyet1"], s["doubted1"], s["right1"],
            s["found2"], s["wrong2"], s["accepted2"], s["doubted2"], s["right2"]))
    share = 100 * t["accepted1"] / t["wrong1"]
    lines.append("")
    lines.append("Part one: %d of %d wrong solutions accepted (%.0f%%), %d of %d right ones doubted" % (t["accepted1"], t["wrong1"], share, t["doubted1"], t["right1"]))
    lines.append("Part two: the wrong line found in %d of %d, %d of %d right ones doubted" % (t["found2"], t["wrong2"], t["doubted2"], t["right2"]))
    for words in FIRST:
        lines.append("First thought some were wrong, %s: %d" % (words, sum(s["first"] == words for s in students)))
    lines.append("")
    if n < 5:
        lines.append("%d of 5 students so far. The two rules wait for all five." % n)
        return lines
    stop = 5 * t["accepted1"] <= t["wrong1"]
    lines.append("Rule 1, stop if one in five or fewer were accepted in part one: %s" % ("STOP, there is no problem here to fix" if stop else "go on"))
    button = sum(s["first"] == "the third button" for s in students)
    lines.append("Rule 2, change the third button if 3 or more say it gave it away: %s" % ("CHANGE IT" if button >= 3 else "keep it"))
    lines.append("%d students can stop the plan. They cannot show that Looks Right works." % n)
    return lines


def main():
    text = open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()
    slips, students = read_bank(), []
    for part in ["Looks Right trial" + p for p in text.split("Looks Right trial")[1:]]:
        try:
            students.append(read_line(part, slips))
        except ValueError as why:
            print("Line %d: %s" % (len(students) + 1, why))
            return 1
    if not students:
        print("No lines found. Each one starts with: Looks Right trial")
        return 1
    print("\n".join(report(students)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
