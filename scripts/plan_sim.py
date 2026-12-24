"""How much can a small test with real students show? Run: python3 scripts/plan_sim.py

The plan: two groups. One goes through Looks Right, the other reads the lesson text from the
study. A week later both answer the same paper sheet: six new solutions, three of them wrong.
The rule was set before anyone sits it. The tool failed unless its group
  accepts at least 15 points fewer wrong solutions, and
  doubts right ones by less than 10 points more.

This makes up students, not results. They accept wrong answers and doubt right ones at the
rates Puppart and Aru report. They differ from each other as much as those students did in what
they accepted. In the paper doubt varied a little less than that. Using the larger figure for
both makes the rule harder to pass, so it is the careful guess. Standard library only.
"""
import random

ACCEPT, SD, TRIALS = 0.521, 0.289, 4    # arXiv 2503.10556, section 3: 52.1% of wrong advice taken, SD 28.9 points
DOUBT = 0.285                           # the same section: 28.5% of right advice turned down
EACH = 3                                # wrong solutions on the sheet, and right ones
FEWER, MORE = 0.15, 0.10
GROUPS = (12, 20, 30, 40, 50)
RUNS = 10000

# How alike one student's answers are, once the noise of only 4 trials each is taken out.
_noise = ACCEPT * (1 - ACCEPT) / TRIALS
RHO = (SD ** 2 / _noise - 1) / (TRIALS - 1)


def meets_rule(tool_accepted, other_accepted, tool_doubted, other_doubted):
    """Shares from 0 to 1. Both halves of the rule must hold."""
    return other_accepted - tool_accepted >= FEWER - 1e-9 and tool_doubted - other_doubted < MORE - 1e-9


def share(rate, size, rng):
    """Share of EACH answers that `size` made-up students get wrong at this average rate."""
    k = 1 / RHO - 1
    took = 0
    for _ in range(size):
        p = rng.betavariate(rate * k, (1 - rate) * k)
        took += sum(rng.random() < p for _ in range(EACH))
    return took / (size * EACH)


def passes(drop, size, rng, runs=RUNS):
    """How often the rule is met, in percent, when the tool really cuts accepting by `drop` and leaves doubt alone."""
    hits = sum(
        meets_rule(share(ACCEPT - drop, size, rng), share(ACCEPT, size, rng), share(DOUBT, size, rng), share(DOUBT, size, rng))
        for _ in range(runs)
    )
    return 100 * hits / runs


if __name__ == "__main__":
    rng = random.Random(10)
    print("%d made-up runs for each number. The rule: 15 points fewer accepted, and less than 10 points more doubted" % RUNS)
    print("students    no effect    15 points    25 points    35 points")
    for size in GROUPS:
        row = [passes(drop, size, rng) for drop in (0, 0.15, 0.25, 0.35)]
        print("%8d" % (2 * size) + "".join("%12.0f%%" % r for r in row))
