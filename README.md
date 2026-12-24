# Looks Right

For students who study with AI: find out how often you accept a wrong worked solution without noticing.

## What runs today

- A ten round check in the browser. Part one shows five worked algebra solutions and asks how well you followed each. It does not say that two of them are wrong. Then it tells you, and shows each bad line in red with the fix beside it. Part two shows five more, and you tap the bad line or tap "All correct".
- A result with two numbers: wrong ones accepted and right ones doubted. It also compares part one with part two.
- A bank of 16 algebra solutions in `src/data/bank.json`. 10 are correct and 6 have one planted slip each.
- A Python script that checks every line of every solution with SymPy and writes `src/data/check-report.json`. The site shows that report as a page.

## What does not run yet

- The class link and the live totals page. The result screen says "Not connected". No answer leaves the device.
- There is no public link yet.

## Run it

Built and tested on Node 24 and Python 3 with SymPy 1.14 (`pip install -r requirements.txt`).

```
npm install
npm run dev      # the app, on the address it prints
npm run check    # check all 16 solutions with SymPy and rewrite the report
npm test         # Python tests for the checker, then tests for scoring and screens
```

## How a solution is checked

The script reads the same text the student sees. For an equation or inequality, a line passes when it has the same real solutions as the line above it. For an expression, a line passes when it equals the line above it for every x. A correct solution must have no failing line. A planted one must have exactly one, on the line the bank names, and its fix must pass.

The short notes beside each line ("Subtract 2x from both sides") are written by hand. The script does not check them.

Recorded runs are in `docs/PROOF.md`.

## AI use

The solutions and the code were drafted with Claude Code. No model is called while the site runs.
