# Can a student guess instead of checking?

In the first version, each five solutions hid exactly two wrong ones. Once a student saw that in part one, part two could be counted, not checked: find two, tap "All correct" on the rest. The bank had 16 solutions and 6 wrong ones, so it also ran out after one round of five more.

No. Counting now does no better than a coin flip. The results come first, then the plan. The plan was committed before the new version was built (commit f4f4d65).

## What came out

**Test 1, counting: pass.** How often the best possible counter calls the next solution in part two, without doing any algebra. 200,000 sittings each way.

| | 1st | 2nd | 3rd | 4th | 5th |
|---|---|---|---|---|---|
| The first version, two wrong in every five | 59.9% | 60.0% | 69.9% | 70.1% | **100%** |
| Now, a coin flip for each solution | 50.0% | 49.9% | 49.9% | 50.1% | **49.8%** |

The mark was 55% or less at every place.

**Test 2, tells: pass.** The guesser who sees only the surface called 69 of the 128 solutions, 53.9%. The mark was 60% or less. I ran it once on the finished bank. Since then I shortened some of the reasons shown after an answer, which the guesser never sees.

**Test 3, students: 60 is still enough.** 40,000 made-up runs for each number, six solutions on the paper sheet.

| Students | A tool that does nothing passes | A real 25 point effect passes, before | The same, with the new deal |
|---|---|---|---|
| 24 | 10% | 63% | 63% |
| 40 | 7% | 74% | 73% |
| **60** | **3%** | **81%** | **81%** |
| 80 | 2% | 88% | 87% |
| 100 | 1% | 91% | 90% |

The number of wrong ones a student happens to meet changes little next to how much students differ. The sheet stays at six. I ran a sheet of eight too, and it would lift 60 students to 85%.

**The five-student step.** If students accept 52% of wrong ones, as in the study, the new rule stops me by mistake 2% of the time. If they really accept only 10%, it stops me 87% of the time.

### How the bank grew

- 64 problems, up from 16. Each has a right version and a wrong one: 128 solutions, 414 steps, and SymPy passes every one.
- 48 problems are from the chatbot test. `tests/test_from_chatbots.py` looks up each wrong line in the answers I kept: Qwen3.5-2B wrote 42, Gemma 4 31B 5 and Qwen3-4B 1. I tidied the lines around them, and finished a solution myself where the chatbot went on to slip again.
- The other 10 new wrong versions belong to right solutions the page already had. Those slips are mine.
- I only took slips that end in a whole number. Every right answer is whole, so a fraction would give a wrong one away.
- I left out inequalities where every number the wrong answer allows really works, such as x < 1 when the answer is x < 3. Trying a number can't catch those.
- The short notes beside the lines are checked now too. The script does what the note says to the line above. That has to give the line, or on a wrong line it must not. It can do that for 412 of the 414. The other two are on the solution that divides by x.

### What this doesn't show

- A student who knows the wrong lines come from chatbots, or who has done all 64 problems, has an edge that these tests don't measure.
- Tapping a line without reading can still find a wrong one by luck. That is why a line tapped on a right solution counts against you.
- It says nothing about whether the page teaches anyone. No student has tried it yet.

`npm run guess` and `npm run plan` run all of this again.

## The plan (December 26, 2026, written before the new version was built or any of this was run)

**What changes**

- Every problem gets two versions, a right one and a wrong one. The two are the same down to the line with the slip.
- A coin flip for each solution picks the version. So five solutions can have no wrong one, or five.
- Part one is dealt again if all five come up right. There would be nothing to show, and nobody has been told yet that any are wrong.
- The page says before part two that any number can be wrong, even none.
- The bank grows with problems from my [chatbot test](CHATBOT_TEST.md). In each new one, the wrong line is one a chatbot really wrote for that same problem. SymPy checks every line of both versions with the checker the first 16 went through.
- `?seed=10` still opens the ten solutions in my video.

**Test 1: counting.** `npm run guess` deals 200,000 sittings with the code the page uses, and 200,000 the old way. A counter never does any algebra. After each solution in part two they learn if it was wrong, and they remember everything since part one. How often can the best possible counter call the next one?

- Pass: 55% or less at every place in part two. A coin flip is 50%.

**Test 2: tells.** A guesser who can't do algebra may still see a pattern, such as wrong answers being bigger numbers. A naive Bayes guesser sees only the surface of each solution: is it an equation, an inequality or an expression, is there a square or a fraction bar in line 1, how many lines, the longest line, how many answers, and the size and sign of the answer, 0 and fractions included. It learns from every other problem in the bank, then guesses both versions of the one left out.

- Pass: 60% or less of all solutions.

**Test 3: is 60 students still right?** `npm run plan` runs again with 40,000 made-up runs for each number. In group A each made-up student now gets a real deal, so some meet two wrong ones and some meet eight. I assume that what a student gains grows with the wrong ones they met, with the same average as before. The fail rule for the class test does not change.

- The number I ask for is the smallest of 24, 40, 60, 80 and 100 where a tool that does nothing passes 5% of the time or less, and a real 25 point effect passes 80% or more.
- If 60 is no longer enough with six solutions on the paper sheet, I try a sheet of eight, four of them wrong, before I ask for more students.

**The five-student step.** The old rule was "stop if they accept 2 or fewer of the 10 wrong ones in part one". The number of wrong ones now varies, so the rule becomes the same share: stop if they accept one in five or fewer. The same script shows how often that rule stops me by mistake.

I'll post what comes out. If test 1 or 2 fails, I'll say so here with the first number.
