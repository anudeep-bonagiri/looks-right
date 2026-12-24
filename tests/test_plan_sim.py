import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
from plan_sim import meets_rule, passes  # noqa: E402


def test_both_halves_of_the_rule_must_hold():
    assert meets_rule(0.35, 0.50, 0.20, 0.20)          # exactly 15 points fewer accepted
    assert not meets_rule(0.36, 0.50, 0.20, 0.20)      # 14 points is not enough
    assert not meets_rule(0.10, 0.50, 0.30, 0.20)      # 10 points more doubted fails it
    assert meets_rule(0.10, 0.50, 0.29, 0.20)
    assert not meets_rule(0.0, 0.50, 1.0, 0.20)        # doubting everything fails it


def test_more_students_means_less_luck_and_more_chance_to_see_a_real_effect():
    rng = random.Random(1)
    luck_24, luck_60 = passes(0, 12, rng, 1500), passes(0, 30, rng, 1500)
    real_24, real_60 = passes(0.25, 12, rng, 1500), passes(0.25, 30, rng, 1500)
    assert 7 < luck_24 < 13 and luck_60 < 6
    assert 58 < real_24 < 67 and 76 < real_60 < 86
