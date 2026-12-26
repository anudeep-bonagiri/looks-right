"""The line the page copies at the end of a trial is read back by scripts/trial.py. Made-up answers, no students."""
import json
import os
import subprocess
import sys

import pytest

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from trial import read_bank, read_line, report  # noqa: E402

FROM_THE_PAGE = """
import { problems } from './src/bank.js'
import { answerPartOne, answerPartTwo, pickSession, scoreSession } from './src/session.js'
import { trialLine } from './src/trial.js'
import { seeded } from './scripts/guess_test.mjs'
const rng = seeded(5)
const any = (list) => list[Math.floor(rng() * list.length)]
console.log(JSON.stringify(Array.from({ length: 300 }, () => {
  const { part1, part2 } = pickSession(problems, rng)
  const answers = [
    ...part1.map((i) => answerPartOne(i, any(['could', 'follow', 'off']))),
    ...part2.map((i) => answerPartTwo(i, any([null, null, ...i.lines.slice(1).map((_, k) => k + 1)]))),
  ]
  return { line: trialLine({ answers, first: any(['answering', 'told', 'button']), minutes: 9 }), score: scoreSession(answers) }
})))
"""
MADE_UP = json.loads(subprocess.run(["node", "--input-type=module", "-e", FROM_THE_PAGE], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
SLIPS = read_bank()


def test_every_line_the_page_writes_is_read_back_with_the_same_counts():
    assert len(SLIPS) == 64
    for m in MADE_UP:
        got, one, two = read_line(m["line"], SLIPS), m["score"]["part1"], m["score"]["part2"]
        assert [got[k] for k in ("accepted1", "wrong1", "notyet1", "doubted1", "right1")] == [
            one[k] for k in ("wrongAccepted", "wrongShown", "wrongUnsure", "rightDoubted", "rightShown")]
        assert [got[k] for k in ("found2", "wrong2", "accepted2", "doubted2", "right2")] == [
            two[k] for k in ("linesFound", "wrongShown", "wrongAccepted", "rightDoubted", "rightShown")]
        assert len(got["got_past"]) == one["wrongAccepted"]


def test_a_line_that_lost_a_piece_is_refused():
    line = MADE_UP[0]["line"]
    with pytest.raises(ValueError):
        read_line(line.rsplit(" ", 1)[0], SLIPS)
    with pytest.raises(ValueError):
        read_line(line[20:], SLIPS)
    assert read_line(line.replace(" | ", "\n| "), SLIPS)  # a notes app may break the line


def students(accepted, wrong, first="while answering"):
    s = read_line(MADE_UP[0]["line"], SLIPS)
    return [dict(s, accepted1=a, wrong1=w, first=first) for a, w in zip(accepted, wrong)]


def test_the_two_rules():
    said = lambda s: "\n".join(report(s))
    assert "STOP" in said(students([1, 0, 1, 0, 0], [2, 2, 2, 2, 2]))         # 2 of 10 is one in five
    assert "go on" in said(students([1, 0, 1, 1, 0], [2, 2, 2, 2, 2]))
    assert "go on" in said(students([1, 0, 0, 0, 1], [1, 2, 3, 2, 1]))        # added up, not averaged: 2 of 9
    assert "CHANGE IT" in said(students([2] * 5, [2] * 5, "the third button"))
    assert "keep it" in said(students([2] * 5, [2] * 5))
    assert "wait for all five" in said(students([0] * 4, [2] * 4))
