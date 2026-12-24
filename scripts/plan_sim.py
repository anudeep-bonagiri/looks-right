"""How much can a small test with real students show? Run: python3 scripts/plan_sim.py

The plan: two groups of 12, one uses Looks Right and one reads a one page warning.
A week later both answer the same paper sheet, with 3 wrong solutions out of 6.
The rule set before anyone sits it: the tool failed unless its group accepts at least
15 points fewer wrong ones.

This makes up students, not results. They accept wrong answers at the rate and with the
spread Puppart and Aru report (52.1% of trials, SD 28.9 points over 4 trials each, n = 36),
and the script counts how often luck alone would beat the rule. Standard library only.
"""
import random

MEAN, SD, TRIALS = 0.521, 0.289, 4      # arXiv 2503.10556, section 3
PER_GROUP, WRONG_ON_SHEET = 12, 3
RULE = 0.15
RUNS = 20000

# How much students differ from each other, once the noise of only 4 trials each is taken out.
noise = MEAN * (1 - MEAN) / TRIALS
rho = (SD ** 2 / noise - 1) / (TRIALS - 1)
spread = 1 / rho - 1


def group(rate, rng):
    a, b = rate * spread, (1 - rate) * spread
    took = 0
    for _ in range(PER_GROUP):
        p = rng.betavariate(a, b)
        took += sum(rng.random() < p for _ in range(WRONG_ON_SHEET))
    return took / (PER_GROUP * WRONG_ON_SHEET)


def passes(drop, rng):
    hits = sum(group(MEAN, rng) - group(MEAN - drop, rng) >= RULE - 1e-9 for _ in range(RUNS))
    return 100 * hits / RUNS


if __name__ == "__main__":
    rng = random.Random(10)
    print("%d students, %d a group, %d wrong solutions each, %d made-up runs per line" % (
        2 * PER_GROUP, PER_GROUP, WRONG_ON_SHEET, RUNS))
    for drop in (0, 0.15, 0.25, 0.35):
        print("real effect %2d points: the 15 point rule is met in %2.0f%% of runs" % (100 * drop, passes(drop, rng)))
