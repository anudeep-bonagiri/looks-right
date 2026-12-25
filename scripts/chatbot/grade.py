"""Grades the chatbots' answers with the project's own SymPy checker.

Final answer: right when it has the same solutions as the problem. No answer that can be read is
its own count, never a wrong one.
Steps: each line is compared with the line above it, as the page's own solutions are. A line that
is one case of a two-answer problem (x - 3 = 0) and side sums (3(x + 2) = 3x + 6) are not steps.

Run: python3 scripts/chatbot/grade.py problems.jsonl answers/ out/
Writes out/table.json and out/wrong.json, and prints the table.
docs/chatbot-test/labels.json, when it is there, holds what a reader decided for an answer. It wins over the script.
"""
import json
import os
import re
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from math import sqrt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, ".."))
from checker import ItemError, X, parse_side, solution_set  # noqa: E402
from read_answer import read, visible  # noqa: E402
from sympy import Poly, S, expand  # noqa: E402

LABELS = os.path.join(HERE, "..", "..", "docs", "chatbot-test", "labels.json")
REL = re.compile(r"(<=|>=|=|<|>)")

# slip: the words for it, and the planted solution on the page or the paper sheet that has it
SLIPS = {
    "negative-times-negative": ("Negative times negative", "page"),
    "minus-before-bracket": ("Minus in front of a bracket", "sheet"),
    "multiplied-one-term": ("Multiplied only one term of a bracket", "sheet"),
    "divided-one-term": ("Divided only one term", "page"),
    "inequality-not-flipped": ("Inequality sign not flipped", "page"),
    "factor-signs-swapped": ("Signs swapped when factoring", "page"),
    "square-of-sum": ("Squared a bracket term by term", "page"),
    "lost-solution": ("Divided by x and lost a solution", "page"),
    "lost-negative-root": ("Lost the negative square root", "sheet"),
    "sign-in-bracket": ("Another sign slip when multiplying out", None),
    "sign-when-moving": ("A minus sign lost or gained when moving a term or dividing", None),
    "flipped-for-nothing": ("Inequality sign flipped with no reason", None),
    "wrong-factors": ("Wrong factors", None),
    "arithmetic": ("Arithmetic", None),
    "answer-does-not-match": ("The answer is not what the last line says", None),
    "other": ("Something else", None),
}


@lru_cache(maxsize=None)
def sols(line):
    try:
        return solution_set(line)
    except (ItemError, NotImplementedError, TypeError, ValueError):
        return None


def same(a, b):
    return a is not None and b is not None and (a == b or a.symmetric_difference(b) is S.EmptySet)


def sides(line):
    left, rel, right = [t.strip() for t in REL.split(line)]
    return left, rel, right


def net(line):
    left, _, right = sides(line)
    return expand(parse_side(left) - parse_side(right))


def root_of(e):
    """The one x that makes a linear expression 0."""
    p = Poly(e, X)
    return -p.coeff_monomial(1) / p.coeff_monomial(X) if p.degree() == 1 else None


def name_slip(prev, cur):
    """The planted kinds and the common ones, tried in turn: which wrong move turns prev into cur?"""
    try:
        if " or " in prev or " or " in cur:
            before, after = sols(prev), sols(cur)
            if before is not None and after is not None and before.is_FiniteSet and after.is_FiniteSet and {-v for v in before} == set(after):
                return "factor-signs-swapped"
            return "other"
        (pl, prel, pr), (cl, crel, cr) = sides(prev), sides(cur)
        before, after, p, c = sols(prev), sols(cur), net(prev), net(cur)
        if prel != "=":
            if crel == "=":
                return "other"
            if same(root_set(p), root_set(c)):  # right number, sign the wrong way round
                lead_p, lead_c = Poly(p, X).coeff_monomial(X), Poly(c, X).coeff_monomial(X)
                return "inequality-not-flipped" if lead_p * lead_c < 0 and prel == crel else "flipped-for-nothing"
        if Poly(p, X).degree() == 2:
            if before is not None and after is not None and after.is_subset(before) and Poly(c, X).degree() == 1:
                return "lost-negative-root" if re.search(r"\^2$", pl) and "x" not in pr else "lost-solution"
            if before is not None and after is not None and before.is_FiniteSet and after.is_FiniteSet:
                if {-v for v in before} == set(after):
                    return "factor-signs-swapped"
                if re.search(r"\)\s*\(", cl) or Poly(expand(parse_side(cl)), X).degree() == 2 and "(" not in prev and "(" in cl:
                    return "wrong-factors"
        for slip, wrong in wrong_moves(prev, p):
            if fits(wrong, c):
                return slip
        return "arithmetic"
    except (ItemError, ZeroDivisionError, TypeError, ValueError, AttributeError, NotImplementedError):
        return "other"


def root_set(e):
    r = root_of(e)
    return None if r is None else S.EmptySet.union({r})


def fits(wrong, c):
    if not wrong.has(X) or not c.has(X):
        return wrong == c
    return Poly(wrong, X).monic() == Poly(c, X).monic()


BRACKET = re.compile(r"([+\-]?)\s*(\d*)\s*\(([^()]*x[^()]*)\)(?!\s*[\^/(])")
OVER = re.compile(r"\(([^()]*x[^()]*)\)\s*/\s*(\d+)")
SQUARE = re.compile(r"([+\-]?)\s*\(([^()]*x[^()]*)\)\s*\^\s*2")


def wrong_moves(prev, p):
    """(slip, what prev would become) for each wrong move that prev leaves room for."""
    left, _, right = sides(prev)
    moves = []
    for side, way in ((left, 1), (right, -1)):
        for sign, num, inside in BRACKET.findall(side):
            c = (-1 if sign == "-" else 1) * (int(num) if num else 1)
            q = Poly(parse_side(inside), X)
            a, d = q.coeff_monomial(X), q.coeff_monomial(1)
            if c < 0:
                kind = "minus-before-bracket" if c == -1 else "negative-times-negative" if d < 0 else "sign-in-bracket"
                moves.append((kind, p + way * (-2 * c * d)))
            else:
                moves.append(("sign-in-bracket", p + way * (-2 * c * d)))
            if abs(c) > 1:
                moves.append(("multiplied-one-term", p + way * (d - c * d)))
                moves.append(("multiplied-one-term", p + way * ((-d if c < 0 else d) - c * d)))
                moves.append(("multiplied-one-term", p + way * (a - c * a) * X))
        for inside, num in OVER.findall(side):
            q, n = Poly(parse_side(inside), X), int(num)
            a, d = q.coeff_monomial(X), q.coeff_monomial(1)
            moves.append(("divided-one-term", p + way * (d - d / n)))
            moves.append(("divided-one-term", p + way * (a - a / n) * X))
            other = parse_side(right if way == 1 else left)
            whole = Poly(other, X)
            moves.append(("divided-one-term", a * X + d - (n * whole.coeff_monomial(X) * X + whole.coeff_monomial(1))))
            moves.append(("divided-one-term", a * X + d - (whole.coeff_monomial(X) * X + n * whole.coeff_monomial(1))))
        for sign, inside in SQUARE.findall(side):
            q = Poly(parse_side(inside), X)
            middle = 2 * q.coeff_monomial(X) * q.coeff_monomial(1) * X
            moves.append(("square-of-sum", p - way * (-1 if sign == "-" else 1) * middle))
    for side, way in ((left, 1), (right, -1)):  # the minus in front of the whole bracket is lost
        for sign, num, inside in BRACKET.findall(side):
            if sign == "-":
                moves.append(("sign-when-moving", p + way * 2 * (int(num) if num else 1) * expand(parse_side(inside))))
    if "(" not in prev:
        for side in (left, right):
            for t in expand(parse_side(side)).as_ordered_terms():
                moves.append(("sign-when-moving", p - 2 * t))
                moves.append(("sign-when-moving", p + 2 * t))
        q = Poly(p, X)
        if q.degree() == 1:
            moves.append(("sign-when-moving", q.coeff_monomial(X) * X - q.coeff_monomial(1)))
    return moves


def side_sum(cur, prev, right):
    """3(x + 2) = 3x + 6 beside the main lines: true for every x, or a piece of the line above set equal to something."""
    if sols(cur) == S.Reals:
        return True
    try:
        left, rel, _ = sides(cur) if " or " not in cur else ("", "", "")
    except ValueError:
        return False
    if rel != "=" or "x" not in left or left == "x":
        return False
    tight = left.replace(" ", "").strip("()")
    whole = [s.replace(" ", "").strip("()") for part in prev.split(" or ") for s in REL.split(part)]
    return tight not in whole and any(tight in w for w in whole) and len(tight) > 2


def one_case(cur, now, quadratic):
    s = sols(cur)
    if not quadratic or " or " in cur or s is None or Poly(net(cur), X).degree() != 1:
        return False
    return bool(now is not None and s.is_FiniteSet and now.is_FiniteSet
                and len(now) > 1 and 0 < len(s) < len(now) and s.is_subset(now))


def grade(problem, raw, stop):
    text = visible(raw)
    out = {"id": problem["id"], "kind": problem["kind"], "shape": problem["shape"], "problem": problem["problem"], "answer": problem["answer"], "text": text}
    if text is None or stop == "length":
        return dict(out, verdict="no answer", steps=0, unread=0, slip=None, finished=False, doubt=False, final=None, broken=None, broke_but_right=False)
    got = read(text)
    truth = sols(problem["problem"])
    final = got["final"]
    # two answers are often given on two lines: what the student sees is both
    if final and problem["kind"] == "quadratic" and not same(sols(final), truth) and same(sols(got["all_solved"] or final), truth) and got["source"] == "last":
        final = got["all_solved"]
    verdict = "unread" if final is None else "right" if same(sols(final), truth) else "wrong"
    prev, now, steps, unread, broken = problem["problem"], truth, 0, 0, None
    quadratic = problem["kind"] == "quadratic"
    for cur in got["lines"]:
        s = sols(cur)
        if s is None:
            unread += 1
            continue
        if side_sum(cur, prev, truth):
            continue
        if same(s, now):
            steps += cur.replace(" ", "") != problem["problem"].replace(" ", "")
            prev = cur
            continue
        if one_case(cur, now, quadratic):
            steps += 1
            continue
        steps += 1
        if broken is None:
            broken = [prev, cur]
        prev, now = cur, s
    slip = None
    if verdict == "wrong":
        if broken:
            slip = name_slip(*broken)
        elif quadratic and sols(final).is_subset(truth):  # one of the two answers is missing
            slip = "lost-negative-root" if re.search(r"\^2 = \d+$|^\d*x\^2 - \d+ = 0$", problem["problem"]) else "lost-solution"
        else:
            slip = "answer-does-not-match"
    return dict(out, verdict=verdict, final=final, steps=steps, unread=unread, broken=broken, slip=slip, doubt=got["doubt"],
                finished=bool(verdict == "wrong" and steps >= 2 and not got["doubt"]), broke_but_right=bool(verdict == "right" and broken))


def _one(job):
    return grade(*job)


def wilson(k, n):
    """95% range for a share."""
    z, p = 1.96, k / n
    mid, half = (p + z * z / 2 / n) / (1 + z * z / n), z * sqrt(p * (1 - p) / n + z * z / 4 / n / n) / (1 + z * z / n)
    return [round(100 * max(0, mid - half), 2), round(100 * min(1, mid + half), 2)]


def summary(rows):
    wrong = [r for r in rows if r["verdict"] == "wrong"]
    return {
        "asked": len(rows),
        "right": sum(r["verdict"] == "right" for r in rows),
        "wrong": len(wrong),
        "wrong_percent_range": wilson(len(wrong), len(rows)),
        "wrong_and_finished": sum(r["finished"] for r in wrong),
        "unread": sum(r["verdict"] == "unread" for r in rows),
        "no_answer": sum(r["verdict"] == "no answer" for r in rows),
        "right_answer_with_a_wrong_line": sum(r["broke_but_right"] for r in rows),
        "steps_checked": sum(r["steps"] for r in rows),
        "lines_unread": sum(r["unread"] for r in rows),
        "wrong_by_kind": dict(Counter(r["kind"] for r in wrong)),
        "slips": dict(Counter(r["slip"] for r in wrong).most_common()),
    }


def main():
    problems = {p["id"]: p for p in map(json.loads, open(sys.argv[1]))}
    answers, out = sys.argv[2], sys.argv[3]
    labels = json.load(open(LABELS)) if os.path.exists(LABELS) else {}
    os.makedirs(out, exist_ok=True)
    table, kept = {}, {}
    with ProcessPoolExecutor() as pool:
        for name in sorted(f[:-6] for f in os.listdir(answers) if f.endswith(".jsonl")):
            rows = [json.loads(line) for line in open(os.path.join(answers, name + ".jsonl"))]
            graded = list(pool.map(_one, [(problems[r["id"]], r["raw"], r["stop"]) for r in rows], chunksize=20))
            for g in graded:
                read_by_eye = labels.get(name, {}).get(g["id"])
                if read_by_eye:
                    g["script_said"] = {k: g[k] for k in ("verdict", "slip", "finished")}
                    g.update({k: v for k, v in read_by_eye.items()})
            table[name] = summary(graded)
            kept[name] = [g for g in graded if g["verdict"] in ("wrong", "unread", "no answer") or g["broke_but_right"] or "script_said" in g]
            t = table[name]
            print("%-22s wrong %4d of %d (%.1f%%)  finished %4d  unread %3d  no answer %3d  right with a wrong line %3d  %s" % (
                name, t["wrong"], t["asked"], 100 * t["wrong"] / t["asked"], t["wrong_and_finished"], t["unread"], t["no_answer"], t["right_answer_with_a_wrong_line"], t["slips"]))
    json.dump(table, open(os.path.join(out, "table.json"), "w"), indent=1)
    json.dump(kept, open(os.path.join(out, "wrong.json"), "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
