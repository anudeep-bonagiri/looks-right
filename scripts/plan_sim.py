"""How much can a small test with real students show? Run: python3 scripts/plan_sim.py

The plan: two groups. One goes through Looks Right, the other reads the lesson text from the
study. A week later both answer the same paper sheet: new solutions, half of them wrong.
The rule was set before anyone sits it. The tool failed unless its group
  accepts at least 15 points fewer wrong solutions, and
  doubts right ones by less than 10 points more.

This makes up students, not results. They accept wrong answers and doubt right ones at the
rates Puppart and Aru report. They differ from each other as much as those students did in what
they accepted. In the paper doubt varied a little less than that. Using the larger figure for
both makes the rule harder to pass, so it is the careful guess.

A coin flip now decides each solution on the page, so one student meets two wrong ones and
another meets eight. Here what a student gains grows with the wrong ones they met. The average
gain is the number at the top of the column. Standard library only.
"""
import random
from concurrent.futures import ProcessPoolExecutor

ACCEPT, SD, TRIALS = 0.521, 0.289, 4    # arXiv 2503.10556, section 3: 52.1% of wrong advice taken, SD 28.9 points
DOUBT = 0.285                           # the same section: 28.5% of right advice turned down
EACH = 3                                # wrong solutions on the paper sheet, and right ones
FEWER, MORE = 0.15, 0.10
GROUPS = (12, 20, 30, 40, 50)
DROPS = (0, 0.15, 0.25)
RUNS = 40000

PART = 5                                # solutions in each part on the page, as in src/session.js
AVERAGE_MET = PART / 2 / (1 - 0.5 ** PART) + PART / 2   # part one is dealt again if none is wrong

# How alike one student's answers are, once the noise of only 4 trials each is taken out.
_noise = ACCEPT * (1 - ACCEPT) / TRIALS
RHO = (SD ** 2 / _noise - 1) / (TRIALS - 1)
_k = 1 / RHO - 1


def meets_rule(tool_accepted, other_accepted, tool_doubted, other_doubted):
    """Shares from 0 to 1. Both halves of the rule must hold."""
    return other_accepted - tool_accepted >= FEWER - 1e-9 and tool_doubted - other_doubted < MORE - 1e-9


def coins(rng, some=False):
    """Wrong ones in five solutions. Part one is dealt again if there is none."""
    while True:
        n = sum(rng.random() < 0.5 for _ in range(PART))
        if n or not some:
            return n


def student(rate, of, rng):
    """How many of `of` answers one made-up student gets wrong, when such students average `rate`."""
    p = rng.betavariate(rate * _k, (1 - rate) * _k)
    return sum(rng.random() < p for _ in range(of))


def share(rate, size, rng, drop=0.0, each=EACH, varied=True):
    """Share of the answers `size` made-up students get wrong. `drop` is what the page gains them on average."""
    took = 0
    for _ in range(size):
        met = (coins(rng, True) + coins(rng)) / AVERAGE_MET if drop and varied else 1
        took += student(rate - drop * met, each, rng)
    return took / (size * each)


def passes(drop, size, rng, runs=RUNS, each=EACH, varied=True):
    """How often the rule is met, in percent, when the tool really cuts accepting by `drop` and leaves doubt alone."""
    hits = sum(
        meets_rule(share(ACCEPT, size, rng, drop, each, varied), share(ACCEPT, size, rng, each=each),
                   share(DOUBT, size, rng, each=each), share(DOUBT, size, rng, each=each))
        for _ in range(runs)
    )
    return 100 * hits / runs


def five_students_stop(rate, rng, runs=RUNS):
    """Step 1. How often five students accept one in five or fewer of the wrong ones in part one, in percent."""
    stops = 0
    for _ in range(runs):
        wrong = [coins(rng, True) for _ in range(5)]
        stops += 5 * sum(student(rate, n, rng) for n in wrong) <= sum(wrong)
    return 100 * stops / runs


def _cell(job):
    drop, size, each, varied = job
    return passes(drop, size, random.Random("%s %s %s %s" % job), each=each, varied=varied)


def table(pool, name, each, varied):
    print("\n%s" % name)
    print("students    no effect    15 points    25 points")
    jobs = [(drop, size, each, varied) for size in GROUPS for drop in DROPS]
    found = list(pool.map(_cell, jobs))
    enough = None
    for i, size in enumerate(GROUPS):
        row = found[3 * i:3 * i + 3]
        print("%8d" % (2 * size) + "".join("%12.1f%%" % r for r in row))
        if enough is None and row[0] <= 5 and row[2] >= 80:
            enough = 2 * size
    print("smallest that passes 5%% of the time or less by luck, and 80%% or more with a real 25 point effect: %s" % (enough or "none of these"))


if __name__ == "__main__":
    print("%d made-up runs for each number. The rule: 15 points fewer accepted, and less than 10 points more doubted" % RUNS)
    with ProcessPoolExecutor() as pool:
        table(pool, "As first planned: every student gains the same, six solutions on the sheet", 3, False)
        table(pool, "The page now: gains vary with the wrong ones met, six solutions on the sheet", 3, True)
        table(pool, "The page now, eight solutions on the sheet", 4, True)
    rng = random.Random(10)
    print("\nStep 1, five students. Stop if they accept one in five or fewer of the wrong ones in part one")
    for rate in (ACCEPT, 0.3, 0.1):
        print("if students really accept %2.0f%%, the rule stops me %.1f%% of the time" % (100 * rate, five_students_stop(rate, rng)))
