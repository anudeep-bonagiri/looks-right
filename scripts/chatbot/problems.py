"""Makes the 1,000 problems for the chatbot test, with known answers.

The four kinds on the page, 250 of each. Every answer is made first and the
problem is built around it, then SymPy solves the problem from its text and
has to get the same answer. Whole-number answers only, as on the page.

Run: python3 scripts/chatbot/problems.py           writes docs/chatbot-test/problems.jsonl
     python3 scripts/chatbot/problems.py --pilot   40 other problems, to test the reader only
"""
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
sys.path.insert(0, os.path.join(HERE, ".."))
from checker import same_solutions  # noqa: E402

SEED = 20261225
PILOT_SEED = 7
PROMPT = "Solve %s. Show each step on its own line."


def signed(n):
    return ("+ %d" if n >= 0 else "- %d") % abs(n)


def term(n):
    """n times x, as a person writes it."""
    return {1: "x", -1: "-x"}.get(n, "%dx" % n)


def signed_x(n):
    return ("+ " if n >= 0 else "- ") + term(abs(n))


def nonzero(rng, lo, hi):
    while True:
        n = rng.randint(lo, hi)
        if n:
            return n


def coefficient(rng):
    return rng.randint(2, 9)


# Each shape returns (problem, answer) or None when the numbers do not suit.
def two_brackets(rng):
    a, c, b, d, x = coefficient(rng), coefficient(rng), nonzero(rng, -9, 9), nonzero(rng, -9, 9), nonzero(rng, -12, 12)
    if a == c:
        return None
    return "%d(x %s) - %d(x %s) = %d" % (a, signed(b), c, signed(d), a * (x + b) - c * (x + d)), "x = %d" % x


def number_minus_bracket(rng):
    a, b, c, x = rng.randint(1, 20), coefficient(rng), nonzero(rng, -9, 9), nonzero(rng, -12, 12)
    return "%d - %d(x %s) = %d" % (a, b, signed(c), a - b * (x + c)), "x = %d" % x


def minus_bracket(rng):
    a, k, b, x = rng.randint(1, 20), rng.randint(1, 5), nonzero(rng, -9, 9), nonzero(rng, -12, 12)
    return "%d - (%s %s) = %d" % (a, term(k), signed(b), a - (k * x + b)), "x = %d" % x


def bracket_over_number(rng):
    c, p, q, x = rng.randint(2, 6), rng.randint(2, 6), nonzero(rng, -9, 9), nonzero(rng, -12, 12)
    return "(%s %s)/%d = x %s" % (term(c * p), signed(c * q), c, signed(p * x + q - x)), "x = %d" % x


def square_minus_square(rng):
    a, x = nonzero(rng, -9, 9), nonzero(rng, -12, 12)
    return "(x %s)^2 - x^2 = %d" % (signed(a), 2 * a * x + a * a), "x = %d" % x


def both_sides(rng):
    a, c, b, x = coefficient(rng), coefficient(rng), nonzero(rng, -12, 12), nonzero(rng, -12, 12)
    if a == c:
        return None
    return "%s %s = %s %s" % (term(a), signed(b), term(c), signed(a * x + b - c * x)), "x = %d" % x


def bracket_both_sides(rng):
    a, c, b, x = coefficient(rng), coefficient(rng), nonzero(rng, -9, 9), nonzero(rng, -12, 12)
    if a == c:
        return None
    return "%d(x %s) = %s %s" % (a, signed(b), term(c), signed(a * (x + b) - c * x)), "x = %d" % x


def factoring(rng):
    p, q = nonzero(rng, -9, 9), nonzero(rng, -9, 9)
    if p == q or p == -q:
        return None
    b = -(p + q)
    return "x^2 %s %s = 0" % (signed_x(b), signed(p * q)), "x = %d or x = %d" % (p, q)


def x_on_both_sides(rng):
    a, b, r = rng.randint(2, 6), nonzero(rng, -9, 9), nonzero(rng, -9, 9)
    c = a * r + b
    if not c:
        return None
    return "%dx^2 %s = %s" % (a, signed_x(b), term(c)), "x = 0 or x = %d" % r


def bracket_squared(rng):
    a, k = nonzero(rng, -9, 9), rng.randint(2, 12)
    if abs(a) == k:
        return None
    return "(x %s)^2 = %d" % (signed(a), k * k), "x = %d or x = %d" % (k - a, -k - a)


def square_and_number(rng):
    a, r = rng.randint(2, 9), rng.randint(2, 12)
    return "%dx^2 - %d = 0" % (a, a * r * r), "x = %d or x = %d" % (r, -r)


FLIP = {"<": ">", ">": "<", "<=": ">=", ">=": "<="}


def solved(rel, coef, x):
    return "x %s %d" % (rel if coef > 0 else FLIP[rel], x)


def number_minus_x(rng):
    a, b, x, rel = nonzero(rng, -12, 20), coefficient(rng), nonzero(rng, -12, 12), rng.choice(list(FLIP))
    return "%d - %dx %s %d" % (a, b, rel, a - b * x), solved(rel, -b, x)


def x_plus_number(rng):
    a, b, x, rel = nonzero(rng, -12, 12), coefficient(rng) * rng.choice([1, -1]), nonzero(rng, -12, 12), rng.choice(list(FLIP))
    return "%s %s %s %d" % (term(b), signed(a), rel, b * x + a), solved(rel, b, x)


def inequality_both_sides(rng):
    a, c, b, x, rel = coefficient(rng), coefficient(rng), nonzero(rng, -12, 12), nonzero(rng, -12, 12), rng.choice(list(FLIP))
    if a == c:
        return None
    return "%s %s %s %s %s" % (term(a), signed(b), rel, term(c), signed(a * x + b - c * x)), solved(rel, a - c, x)


def inequality_bracket(rng):
    a, b, c, x, rel = rng.randint(1, 20), coefficient(rng), nonzero(rng, -9, 9), nonzero(rng, -12, 12), rng.choice(list(FLIP))
    return "%d - %d(x %s) %s %d" % (a, b, signed(c), rel, a - b * (x + c)), solved(rel, -b, x)


# kind, shape, how many. Each slip planted in the page or on the paper sheet can happen in at least one shape.
PLAN = [
    ("brackets", two_brackets, 60),
    ("brackets", number_minus_bracket, 50),
    ("brackets", minus_bracket, 40),
    ("brackets", bracket_over_number, 50),
    ("brackets", square_minus_square, 50),
    ("both sides", both_sides, 125),
    ("both sides", bracket_both_sides, 125),
    ("quadratic", factoring, 100),
    ("quadratic", x_on_both_sides, 50),
    ("quadratic", bracket_squared, 50),
    ("quadratic", square_and_number, 50),
    ("inequality", number_minus_x, 100),
    ("inequality", x_plus_number, 50),
    ("inequality", inequality_both_sides, 50),
    ("inequality", inequality_bracket, 50),
]


def taken():
    """Problems on the page and the paper sheet. None of them is asked."""
    out = set()
    for name in ("bank.json", "sheet.json"):
        for item in json.load(open(os.path.join(ROOT, "src", "data", name))):
            out.add(item["lines"][0]["math"])
    return out


def make(seed, plan=PLAN):
    rng, used, out = random.Random(seed), taken(), []
    for kind, shape, count in plan:
        made = 0
        while made < count:
            got = shape(rng)
            if got is None or got[0] in used or "- 0" in got[0] or "+ 0" in got[0]:
                continue
            problem, answer = got
            if not same_solutions(problem, answer):
                raise SystemExit("SymPy does not agree: %s, %s" % got)
            used.add(problem)
            made += 1
            out.append({"kind": kind, "shape": shape.__name__, "problem": problem, "answer": answer})
    for i, p in enumerate(out):
        p["id"] = "p%04d" % (i + 1)
        p["prompt"] = PROMPT % p["problem"].replace(" ", "")
    return out


def main():
    pilot = "--pilot" in sys.argv
    if pilot:
        rows = make(PILOT_SEED, [(kind, shape, 3 if i < 10 else 2) for i, (kind, shape, _) in enumerate(PLAN)])  # 40
        path = sys.argv[sys.argv.index("--pilot") + 1]
    else:
        rows = make(SEED)
        path = os.path.join(ROOT, "docs", "chatbot-test", "problems.jsonl")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        for r in rows:
            f.write(json.dumps(r) + "\n")
    print("%d problems, all solved again by SymPy, written to %s" % (len(rows), os.path.relpath(path)))


if __name__ == "__main__":
    main()
