"""Line by line algebra checker for the Looks Right item bank.

Every line is checked from the same text the student sees. There is no
second, hidden copy of the math. Two kinds of item:

  solve     each line is an equation or inequality in x (or several joined
            by "or"). A step is good when it has the same real solutions
            as the line above it.
  simplify  each line is an expression in x. A step is good when it equals
            the line above it for every x.
"""
import random
import re

from sympy import S, Symbol, Eq, Rational, simplify
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)
from sympy.solvers.solveset import solveset

X = Symbol("x", real=True)
_TRANSFORMS = standard_transformations + (implicit_multiplication_application, convert_xor)
_REL = re.compile(r"(<=|>=|=|<|>)")
_ALLOWED = re.compile(r"^[0-9x+\-*/^()<>=. ]+$")


class ItemError(Exception):
    """The item is malformed, so no verdict can be given."""


def parse_side(text):
    text = text.strip()
    if not text or not _ALLOWED.match(text):
        raise ItemError("cannot read: %r" % text)
    try:
        return parse_expr(text, local_dict={"x": X}, transformations=_TRANSFORMS)
    except Exception as exc:  # sympy raises many kinds here
        raise ItemError("cannot read %r: %s" % (text, exc))


def solution_set(line):
    """Real solutions of a line such as '2x = 6' or 'x = 2 or x = 3'."""
    result = S.EmptySet
    for part in line.split(" or "):
        pieces = _REL.split(part)
        if len(pieces) != 3:
            raise ItemError("expected one =, <, >, <= or >= in %r" % part)
        lhs, op, rhs = parse_side(pieces[0]), pieces[1], parse_side(pieces[2])
        rel = {
            "=": Eq(lhs, rhs),
            "<": lhs < rhs,
            ">": lhs > rhs,
            "<=": lhs <= rhs,
            ">=": lhs >= rhs,
        }[op]
        if rel is S.true:
            found = S.Reals
        elif rel is S.false:
            found = S.EmptySet
        else:
            found = solveset(rel, X, S.Reals)
        result = result.union(found)
    return result


def same_solutions(a, b):
    sa, sb = solution_set(a), solution_set(b)
    if sa == sb:
        return True
    return sa.symmetric_difference(sb) is S.EmptySet


def same_value(a, b):
    """True when two expressions agree for every x. Two methods must agree."""
    ea, eb = parse_side(a), parse_side(b)
    symbolic = simplify(ea - eb) == 0
    rng = random.Random(20261223)
    numeric = True
    tested = 0
    while tested < 12:
        point = Rational(rng.randint(-50, 50), rng.randint(1, 9))
        va, vb = ea.subs(X, point), eb.subs(X, point)
        if not (va.is_finite and vb.is_finite):
            continue
        tested += 1
        if va != vb:
            numeric = False
            break
    if symbolic != numeric:
        raise ItemError("symbolic and numeric checks disagree on %r vs %r" % (a, b))
    return symbolic


def step_ok(kind, prev, cur):
    if kind == "solve":
        return same_solutions(prev, cur)
    if kind == "simplify":
        if _REL.search(prev) or _REL.search(cur):
            raise ItemError("simplify items hold expressions, not equations")
        return same_value(prev, cur)
    raise ItemError("unknown kind %r" % kind)


def broken_steps(kind, lines):
    """Indexes of lines that do not follow from the line above. Line 0 is the problem."""
    return [i for i in range(1, len(lines)) if not step_ok(kind, lines[i - 1], lines[i])]


def is_solved_form(line):
    """Last line of a solve item: x alone on the left, a number on the right."""
    for part in line.split(" or "):
        pieces = _REL.split(part)
        if len(pieces) != 3 or pieces[0].strip() != "x":
            return False
        if not parse_side(pieces[2]).is_number:
            return False
    return True


def check_item(item):
    """Return a report dict for one item. 'pass' is True only when the item
    is exactly what it claims to be."""
    kind = item["kind"]
    lines = [line["math"] for line in item["lines"]]
    problems = []
    if len(lines) < 3:
        problems.append("needs the problem and at least two steps")
    if len(set(lines)) != len(lines):
        problems.append("a line is repeated")
    broken = broken_steps(kind, lines)
    if kind == "solve" and not is_solved_form(lines[-1]):
        problems.append("last line does not give x alone")

    if item["wrong"]:
        bad = item.get("bad_line")
        if broken != [bad]:
            problems.append("claims one slip at line index %r, script found %r" % (bad, broken))
        else:
            fix = item["fix"]
            if fix == lines[bad]:
                problems.append("fix is the same as the bad line")
            if not step_ok(kind, lines[bad - 1], fix):
                problems.append("fix does not follow from the line above")
            # what the page shows once the fix is in: every line of it has to be true
            corrected = [line["math"] for line in item["fixed_lines"]]
            if corrected[0] != fix or corrected[-1] != item.get("right_answer"):
                problems.append("corrected lines must run from the fix to the right answer")
            if broken_steps(kind, lines[:bad] + corrected):
                problems.append("a corrected line does not follow")
            if step_ok(kind, lines[0], lines[-1]):
                problems.append("final answer is still right, so the slip is arguable")
        for field in ("slip", "slip_label", "why", "right_answer"):
            if not item.get(field):
                problems.append("missing %s" % field)
        if item.get("right_answer") and not step_ok(kind, lines[0], item["right_answer"]):
            problems.append("right_answer does not solve the problem")
    else:
        if broken:
            problems.append("claims to be correct, script found broken lines %r" % broken)
        for field in ("bad_line", "fix", "fixed_lines", "slip"):
            if item.get(field) is not None:
                problems.append("correct item must not carry %s" % field)

    return {
        "id": item["id"],
        "kind": kind,
        "wrong": item["wrong"],
        "steps_checked": len(lines) - 1,
        "fixed_steps_checked": len(item["fixed_lines"]) if item["wrong"] else 0,
        "broken_lines": broken,
        "expected_broken_lines": [item["bad_line"]] if item["wrong"] else [],
        "problems": problems,
        "pass": not problems,
    }


def right_version(item, new_id):
    """The same problem without the slip: the lines above it, then the corrected ones. src/bank.js builds it the same way."""
    bad = item["bad_line"]
    note = item.get("fix_note") or item["lines"][bad]["note"]
    return {"id": new_id, "kind": item["kind"], "prompt": item["prompt"], "wrong": False,
            "lines": item["lines"][:bad] + [{"math": item["fix"], "note": note}] + item["fixed_lines"][1:]}


# ---- the short note beside a line, such as "Subtract 2x from both sides"
_OP = re.compile(r"^(add|subtract|multiply|divide)(?: both sides)?(?: by)? (.+?)(?: (?:to|from) both sides)?( and flip the sign)?$")
_SAME_VALUE = re.compile(r"^(multiply out|collect|remove|work out|square|factor|take out the common factor|divide the top|use the difference)\b")
_FLIP = {"<": ">", ">": "<", "<=": ">=", ">=": "<=", "=": "="}


def _parts(line):
    out = []
    for part in line.split(" or "):
        left, rel, right = _REL.split(part)
        out.append((parse_side(left), rel, parse_side(right)))
    return out


def _do(op, by, part):
    left, rel, right = part
    if op == "add":
        return left + by, rel, right + by
    if op == "subtract":
        return left - by, rel, right - by
    if op == "divide":
        by = 1 / by
    return left * by, _FLIP[rel] if by.is_negative else rel, right * by


def note_ok(kind, note, prev, cur):
    """Do what the note says to the line above. True when that gives this line, side by side, False when it
    does not, None when the note is not one this can carry out."""
    if kind == "simplify":
        return same_value(prev, cur) if _SAME_VALUE.match(note.lower()) else None
    if note in ("Set each bracket to zero", "Set each part to zero"):
        return all(p[2] == 0 for p in _parts(prev)) and same_solutions(prev, cur)
    if note == "Take the square root of both sides":
        ((left, _, right),) = _parts(prev)
        return same_solutions(prev, cur) and all(simplify(a ** 2 - left) == 0 and b ** 2 == right for a, _, b in _parts(cur))
    now = _parts(prev)
    for do in note.lower().split(", then "):
        if _SAME_VALUE.match(do):
            continue
        found = _OP.match(do)
        if not found or "x" in found[2] and found[1] in ("multiply", "divide"):
            return None
        now = [_do(found[1], parse_side(found[2]), p) for p in now]
    want = _parts(cur)
    if len(now) != len(want):
        return False
    same = lambda a, b: simplify(a[0] - b[0]) == 0 and simplify(a[2] - b[2]) == 0 and a[1] == b[1]
    return all(same(a, b) or same((a[2], _FLIP[a[1]], a[0]), b) for a, b in zip(now, want))
