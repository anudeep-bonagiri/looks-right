import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts", "chatbot"))
from read_answer import read, visible  # noqa: E402

LATEX = r"""To solve the equation:

$$
2(x + 3) - 3(x - 2) = 5
$$

**Step 1: Distribute**
$$
2x + 6 - 3x + 6 = 5
$$

**Step 2: Combine like terms**
$$
-x + 12 = 5
$$

**Step 3:** Subtract 12 from both sides
$$
-x = -7
$$

$$
\boxed{x = 7}
$$

**Check:** Plug $x = 7$ back in: $2(10) - 3(5) = 5$ ✓"""

PLAIN = """1. Distribute: 5x + 15 = 9x + 7
2. Subtract 5x from both sides: 15 = 4x + 7
3. Subtract 7: 8 = 4x
4. Divide by 4: 2 = x

So x = 2."""

FACTOR = r"""x² − x − 12 = 0

Factor: we need two numbers that multiply to −12 and add to −1: −4 and 3.

(x − 4)(x + 3) = 0

x − 4 = 0 → x = 4
x + 3 = 0 → x = −3

**Answer:** x = 4 or x = −3"""

INEQ = r"""\[ 5 - 2x \ge 11 \]
\[ -2x \ge 6 \]
Divide both sides by \(-2\) (flip the sign):
\[ x \le -3 \]
In interval notation: \((-\infty, -3]\)"""

ROOT = r"""$(x-2)^2 = 25$
$x - 2 = \pm 5$
$x = 2 \pm 5$
$x = 7$ or $x = -3$"""


@pytest.mark.parametrize("text, lines, final", [
    (LATEX, ["2(x + 3) - 3(x - 2) = 5", "2x + 6 - 3x + 6 = 5", "-x + 12 = 5", "-x = -7", "x = 7"], "x = 7"),
    (PLAIN, ["5x + 15 = 9x + 7", "15 = 4x + 7", "8 = 4x", "2 = x", "x = 2"], "x = 2"),
    (FACTOR, ["x^2 - x - 12 = 0", "(x - 4)(x + 3) = 0", "x - 4 = 0", "x = 4", "x + 3 = 0", "x = -3", "x = 4 or x = -3"], "x = 4 or x = -3"),
    (INEQ, ["5 - 2x >= 11", "-2x >= 6", "x <= -3"], "x <= -3"),
    (ROOT, ["(x-2)^2 = 25", "x - 2 = 5 or x - 2 = -5", "x = 2 + 5 or x = 2 - 5", "x = 7 or x = -3"], "x = 7 or x = -3"),
])
def test_reads_the_lines_and_the_answer(text, lines, final):
    got = read(text)
    assert got["lines"] == lines
    assert got["final"] == final
    assert not got["doubt"]


@pytest.mark.parametrize("text, final", [
    (r"$\boxed{7}$", "x = 7"),
    (r"$$\boxed{x = 3 \text{ or } x = -4}$$", "x = 3 or x = -4"),
    (r"$$\boxed{x = 3, -4}$$", "x = 3 or x = -4"),
    (r"The solutions are $x = 3$ and $x = -4$.", "x = 3 or x = -4"),
    ("**Solution:** x = 3, x = -4", "x = 3 or x = -4"),
    (r"$x_1 = 3$, $x_2 = -4$", "x = 3 or x = -4"),
    (r"The final answer is $x = \frac{-7}{2}$", "x = -7/2"),
    (r"The solution is $x \in (-\infty, -3]$", "x <= -3"),
    ("I like algebra.", None),
])
def test_reads_a_final_answer(text, final):
    assert read(text)["final"] == final


def test_words_of_doubt_are_seen():
    assert read("x = 7. Wait, that is not right.")["doubt"]
    assert not read("x = 7")["doubt"]


def test_hidden_thinking_is_left_out():
    assert visible("<|channel|>analysis<|message|>hm x = 9<|end|><|start|>assistant<|channel|>final<|message|>x = 7<|return|>") == "x = 7"
    assert visible("<|channel|>analysis<|message|>hm x = 9") is None
    assert visible("<think>x = 9</think>\n\nx = 7<|im_end|>") == "x = 7"


def test_a_step_that_substitutes_is_not_a_check():
    text = "Step 1: Expand\n(x - 3)\u00b2 = x\u00b2 - 6x + 9\n\nStep 2: Substitute back into the equation\nx\u00b2 - 6x + 9 - x\u00b2 = -9\n\nx = (-18) / (-6)\nx = 3\n\nCheck: with x = 5 it fails"
    got = read(text)
    assert got["final"] == "x = 3"
    assert "x = 5" not in got["lines"]


def test_a_root_that_is_not_whole_leaves_the_line_unread():
    assert read(r"$\sqrt{(x-8)^2} = \pm\sqrt{36}$")["lines"] == []
    assert read(r"$x - 8 = \pm\sqrt{36}$")["lines"] == ["x - 8 = 6 or x - 8 = -6"]


def test_decimals_and_loose_brackets():
    assert read("x = -4.5")["final"] == "x = -9/2"
    assert read("(6x^2 - 54x = 0)")["lines"] == ["6x^2 - 54x = 0"]
    assert read("x+9)^2=144")["lines"] == []


def test_the_last_answer_counts_when_a_chatbot_starts_over():
    text = "Answer: x = 5\n\nWait, let me redo that.\n\n3x = 9\n\nFinal answer:\nx = 3"
    assert read(text)["final"] == "x = 3"


def test_a_case_after_a_check_is_still_read():
    text = "Case A: x + 5 = 8\nx = 3\n\nCheck: (3 + 5)^2 = 64\n\nCase B: x + 5 = -8\nx = -13"
    assert read(text)["all_solved"] == "x = 3 or x = -13"


def test_numbers_tried_in_an_inequality_are_not_the_answer():
    assert read("x <= -7\n\nSo test x = -8. True.", inequality=True)["final"] == "x <= -7"


def test_two_bare_numbers():
    assert read("The solutions are 11 and -1.")["final"] == "x = 11 or x = -1"


@pytest.mark.parametrize("text, final", [
    (r"$$x \leqslant 10$$", "x <= 10"),
    ("Solve for x.\n   - $x > -1$", "x > -1"),
    ("x<= -10  *(Divide every side by -5)*", "x <= -10"),
    ("So there is **no real solution**.", "0 = 1"),
    ("The solution is all real numbers.", "0 = 0"),
])
def test_other_ways_to_write_an_answer(text, final):
    assert read(text, inequality=True)["final"] == final
