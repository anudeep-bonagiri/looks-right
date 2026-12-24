# Looks Right

For students who study with AI: find out how often you accept a wrong worked solution without noticing.

Live: https://anudeepb.tech/hackathon/constructed

![The reveal on a phone. Line 3 is red and hangs from one pin, the minus sign that was dropped lies below, and the fix is set under the solution.](docs/reveal.png)

## What runs today

- A ten round check in the browser. It opens straight into part one: five worked algebra solutions, and after each you answer "I could do this", "Not yet" or "Something’s off". Only the third counts as rejecting it. It does not say that two of them are wrong. Then the five run back, each bad line turns red and hangs from one pin, and the characters that differ from the fix fall out. The fix is under the solution. Put the fallen piece back, or tap the line, and the fix is set in. Part two shows five more, and you tap or pull the bad line or tap "All correct".
- Keys 1, 2 and 3 press the three answers in part one. With reduced motion switched on in the system, nothing moves and everything still works by tap or key. Sound is off until you switch it on. With the system set to dark, the page is black-green with green type.
- A result with two numbers: wrong ones accepted and right ones doubted. It also compares part one with part two.
- A bank of 16 algebra solutions in `src/data/bank.json`. 10 are correct and 6 have one planted slip each.
- A Python script that checks every line of every solution with SymPy and writes `src/data/check-report.json`. The site shows that report as a page, with every line of all 16 solutions and what the script found for each step: https://anudeepb.tech/hackathon/constructed?report. It also opens from About once part one is over. Part one has no way to it, because it says that some solutions are planted.

## What does not run yet

- The class link for teachers and the live totals page are not finished. The Supabase code in `spike/` has never run against a real project, so the site shows neither. No answer leaves the device.
- No students have sat it yet, so there are no results from real people.

## Run it

Built and tested on Node 24 and Python 3 with SymPy 1.14 (`pip install -r requirements.txt`).

```
npm install
npm run dev      # the app, on the address it prints
npm run check    # check all 16 solutions with SymPy and rewrite the report
npm test         # Python tests for the checker, then tests for scoring and screens
```

Add `?seed=10` to the address to get the same ten solutions every time.

The type is STIX Two Text and Libre Franklin, both under the SIL Open Font License, installed from fontsource. The sounds are made in the browser. There are no outside images.

## How a solution is checked

The script reads the same text the student sees. For an equation or inequality, a line passes when it has the same real solutions as the line above it. The script calls SymPy's `solveset` on each line over the reals and compares the two solution sets ([scripts/checker.py, lines 44 to 73](scripts/checker.py#L44-L73)). For an expression, a line passes when it equals the line above it for every x. That needs `simplify(a - b) == 0` and agreement at 12 random rational points, and the script stops with an error if the two disagree ([lines 76 to 94](scripts/checker.py#L76-L94)). A correct solution must have no failing line. A planted one must have exactly one, on the line the bank names, and its fix must pass.

The short notes beside each line ("Subtract 2x from both sides") are written by hand. The script does not check them.

How answers are scored is in [src/session.js, lines 38 to 90](src/session.js#L38-L90). Recorded runs are in [docs/PROOF.md](docs/PROOF.md).

## AI use

The solutions and the code were drafted with Claude Code. No model is called while the site runs.
