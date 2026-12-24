# Looks Right

A chatbot gives you a worked algebra solution. It looks finished, so you copy it down. Looks Right shows you how often you accept a wrong one without noticing.

Live: https://anudeepb.tech/hackathon/constructed

![The reveal on a phone. Line 3 is red and hangs from one pin, the minus sign that was dropped lies below, and the fix is set under the solution.](docs/reveal.png)

## The problem

The learner: a student in a first algebra course who does the homework with a chatbot. The barrier: a tidy worked solution feels understood, so a wrong step goes into the notes and nothing tells them.

- In a randomized study, 36 students in their last year of high school solved math puzzles with ChatGPT's advice. They took the wrong advice in 52.1% of trials, and 94.4% of them took it at least once. A short lesson about AI's limits did not significantly change that. It made them turn down right advice more often: 36.8% against 19.1% [1].
- In a 2025 survey of 1,458 US teens, 54% had used a chatbot for schoolwork, and one in ten did all or most of their schoolwork with one [2].

So a warning is not enough, and "trust it less" is the wrong target. The skill is telling a right solution from a wrong one, and it needs two numbers: wrong ones accepted and right ones doubted. The authors say brief texts may not work and that more interactive approaches may be needed. This is one.

## What runs today

- A ten round check in the browser. It opens straight into part one: five worked algebra solutions, and after each you answer "I could do this", "Not yet" or "Something’s off". Only the third counts as rejecting it. It does not say that two of them are wrong. Then the five run back, each bad line turns red and hangs from one pin, and the characters that differ from the fix fall out. The fix is under the solution. Put the fallen piece back, or tap the line, and the fix is set in. Part two shows five more, and you tap or pull the bad line or tap "All correct".
- Keys 1, 2 and 3 press the three answers in part one. With reduced motion switched on in the system, nothing moves and everything still works by tap or key. Sound is off until you switch it on. With the system set to dark, the page is black-green with green type.
- A result with two numbers: wrong ones accepted and right ones doubted. It also compares part one with part two.
- A bank of 16 algebra solutions in `src/data/bank.json`. 10 are correct and 6 have one planted slip each.
- A Python script that checks every line of every solution with SymPy and writes `src/data/check-report.json`. The site shows that report as a page, one row for each solution and one mark for each step, and every row opens to its lines: https://anudeepb.tech/hackathon/constructed?report. It also opens from About once part one is over. Part one has no way to it, because it says that some solutions are planted.

- A paper sheet of six new solutions, checked by the same script, for testing students a week later: https://anudeepb.tech/hackathon/constructed?sheet. It prints on one page and does not say that any are wrong.

## How I will test it with students

No students have tried it yet. This is the plan, with what would count as failing written down first.

**Step 1: five students, one at a time.** Fifteen minutes each. They are 18 or older, take a first algebra course and use a chatbot for homework. They use Looks Right while I watch and say nothing. I write down the counts on the result screen, then ask when they first thought some solutions were wrong.

- Stop if the five accept 2 or fewer of the 10 wrong solutions in part one. Then there is no problem here to fix.
- If 3 or more say the third button gave it away, that button changes before step 2.

**Step 2: 24 students, two groups of 12, split by coin flip.** One group uses Looks Right for ten minutes. The other reads a one page note saying that AI makes mistakes, the kind of lesson the study tested. A week later both get the paper sheet: six new solutions, three of them wrong. The question and the three answers are the ones from part one.

- Measured: wrong ones accepted, out of 3, and right ones doubted, out of 3.
- It failed if the Looks Right group does not accept at least 15 points fewer wrong ones, or if it doubts right ones 10 or more points more often.

**What 24 students can show.** `npm run plan` makes up students who behave like the ones in the study and applies the 15 point rule. A tool that does nothing still passes 12% of the time by luck. A real 25 point effect passes 79% of the time. So a pass earns a bigger test and is not proof, and a fail means changing the design.

Every student says yes first, gives no name, and is told at the end what the check hid, as the study did. I will ask my university whether it needs an ethics review before step 2. I will post the counts whatever they are.

## What does not run yet

- The class link for teachers and the live totals page are not finished. The Supabase code in `spike/` has never run against a real project, so the site shows neither. No answer leaves the device.
- No students have tried it, so there are no results from real people.

## Run it

Built and tested on Node 24 and Python 3 with SymPy 1.14 (`pip install -r requirements.txt`).

```
npm install
npm run dev      # the app, on the address it prints
npm run check    # check all 16 solutions and the paper sheet with SymPy, and rewrite the report
npm run plan     # what a test with 24 students can show
npm test         # Python tests for the checker, then tests for scoring and screens
```

Add `?seed=10` to the address to get the same ten solutions every time.

The type is STIX Two Text and Libre Franklin, both under the SIL Open Font License, installed from fontsource. The sounds are made in the browser. There are no outside images.

## How a solution is checked

The script reads the same text the student sees. For an equation or inequality, a line passes when it has the same real solutions as the line above it. The script calls SymPy's `solveset` on each line over the reals and compares the two solution sets ([scripts/checker.py, lines 44 to 73](scripts/checker.py#L44-L73)). For an expression, a line passes when it equals the line above it for every x. That needs `simplify(a - b) == 0` and agreement at 12 random rational points, and the script stops with an error if the two disagree ([lines 76 to 94](scripts/checker.py#L76-L94)). A correct solution must have no failing line. A planted one must have exactly one, on the line the bank names, and its fix must pass.

The short notes beside each line ("Subtract 2x from both sides") are written by hand. The script does not check them.

How answers are scored is in [src/session.js, lines 38 to 90](src/session.js#L38-L90). Recorded runs are in [docs/PROOF.md](docs/PROOF.md).

## Sources

1. Puppart B, Aru J (2025, revised 2026). A Brief AI Literacy Intervention Does Not Significantly Reduce Over-Reliance and Increases Under-Reliance on ChatGPT: A Randomized Study. https://arxiv.org/abs/2503.10556
2. Pew Research Center (February 24, 2026). How Teens Use and View AI. https://www.pewresearch.org/internet/2026/02/24/how-teens-use-and-view-ai/

## AI use

The solutions, the code and this text were drafted with Claude Code. No model is called while the site runs.
