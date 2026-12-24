"""Spike, part 2: can SymPy find one planted wrong line in a worked solution?

Needs no key. Prints what it found and exits non-zero on any other result.
Run: python3 spike/sympy_spike.py
"""
import sys
import time

start = time.time()
from sympy import S, Symbol, Eq
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)
from sympy.solvers.solveset import solveset

x = Symbol("x", real=True)
T = standard_transformations + (implicit_multiplication_application, convert_xor)

# One worked solution. Line 3 has a planted slip: -3 times -2 written as -6.
LINES = [
    "2(x + 3) - 3(x - 2) = 5",
    "2x + 6 - 3(x - 2) = 5",
    "2x + 6 - 3x - 6 = 5",
    "-x = 5",
    "x = -5",
]
PLANTED = 3  # counted from 1, the way a student counts


def solutions(line):
    lhs, rhs = line.split("=")
    return solveset(Eq(parse_expr(lhs, local_dict={"x": x}, transformations=T),
                       parse_expr(rhs, local_dict={"x": x}, transformations=T)), x, S.Reals)


flagged = []
for n in range(1, len(LINES)):
    before, after = solutions(LINES[n - 1]), solutions(LINES[n])
    ok = before == after
    print("line %d  %-26s solutions %-6s %s" % (n + 1, LINES[n], after, "ok" if ok else "DOES NOT FOLLOW"))
    if not ok:
        flagged.append(n + 1)

print("planted wrong line: %d" % PLANTED)
print("lines flagged by SymPy: %s" % flagged)
print("seconds from start to result: %.2f" % (time.time() - start))
if flagged == [PLANTED]:
    print("PASS (SymPy part only. The Supabase part is spike/supabase.mjs and needs keys.)")
    sys.exit(0)
print("FAIL: SymPy did not flag exactly the planted line")
sys.exit(1)
