# Can a student guess instead of checking?

In the first version, each five solutions hid exactly two wrong ones. Once a student saw that in part one, part two could be counted, not checked: find two, tap "All correct" on the rest. The bank had 16 solutions and 6 wrong ones, so it also ran out after one round of five more.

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
