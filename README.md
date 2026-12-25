# Looks Right

A chatbot gives you a worked algebra solution. It looks finished, so you copy it down. Looks Right shows you how often a wrong one gets past you, and then the check that would have caught it: put the answer back into line 1.

Live: https://anudeepb.tech/hackathon/constructed

![The reveal on a phone. Line 3 is red and hangs from one pin, and the wrong minus sign has fallen out of it. The answer, x = −5, has been put back into line 1, where it gives 17, not 5.](docs/reveal.png)

## The problem

The learner: a student in a first algebra course who does the homework with a chatbot. The barrier: a tidy worked solution feels understood, so a wrong step goes into the notes and nothing tells them.

- In a randomized study, 36 students in their last year of high school solved math puzzles with ChatGPT's advice. They took the wrong advice in 52.1% of trials, and 94.4% of them took it at least once. Of the 36, 19 first read a short lesson about how AI works and where it goes wrong. That group took wrong advice in 48.7% of trials against 55.9% for the others, a difference that was not significant, so there was no clear improvement. It did turn down right advice more often: 36.8% against 19.1% [1].
- In a 2025 survey of 1,458 US teens, 54% had used a chatbot for schoolwork, and one in ten did all or most of their schoolwork with one [2].

So a warning may not be enough, and "trust it less" is the wrong target. The skill is telling a right solution from a wrong one, and it needs two numbers: wrong ones accepted and right ones doubted.

## Do chatbots really make these mistakes?

I put the wrong lines on the page on purpose, so I checked. I gave four open chatbots 1,000 new problems of the kinds on the page, one plain message each: "Solve 2(x+3)-3(x-2)=5. Show each step on its own line." SymPy graded every answer. The plan was committed before the first run.

| Chatbot | Wrong answers, out of 1,000 | Wrong, and looks finished |
|---|---|---|
| Qwen3.5-2B | **259** | 202 |
| Qwen3-4B | **3** | 3 |
| gpt-oss-20b | **0** | 0 |
| Gemma 4 31B | **8** | 8 |

- **It depends on the chatbot.** The smallest gets one in four wrong, or one in eight with randomness switched off. The other three almost never slip on problems this short.
- **When a good one slips, it still looks finished.** That's true of all 11 wrong answers from the larger three. Gemma's 10 − (5x − 5) = 70 goes to 10 − 5x + 5 = 70, 15 − 5x = 70, −5x = 60, x = −12. It should be −11.
- **The planted mistakes are real, but they aren't the usual ones.** They're 11 of the 259. The slip in the picture above does happen: Qwen3.5-2B turned 9(x + 1) − 8(x − 2) = 20 into 9x + 9 − 8x − 16 = 20. "Divided only one term" never came up. Most often it just gets a number wrong.

I didn't test ChatGPT or any paid chatbot, and harder problems may go differently. The counts, the plan and every answer are in [docs/CHATBOT_TEST.md](docs/CHATBOT_TEST.md).

## What came before

Wrong worked examples are a known way to teach algebra. I did not invent that.

- AlgebraByExample is a set of 42 Algebra I assignments. Students explain why worked solutions are correct or incorrect. The What Works Clearinghouse reviewed a randomized study of it with 380 students in 25 classrooms. It lists significant gains on all three algebra measures. It rates the study as meeting its standards with reservations, and the effect on algebra as uncertain [3].
- A smaller randomized study gave 8th graders worksheets of wrong worked solutions and tested 81 students. Its review lists no significant gain [4].

I claim one thing as new here: the errors stay hidden until the student has committed to an answer.

## What runs today

- **Part one.** Five worked solutions. After each one you answer "I could do this", "Not yet" or "Something’s off". The page does not say that two of them are wrong.
- **The reveal.** The five run back. Each bad line turns red and hangs from one pin, and the characters that differ from the fix fall out.
- **The check.** One tap puts the answer back into line 1. For the demo item that is x = −5, and the page says "x = −5 gives 17, not 5." A second tap puts in the corrected lines, down to x = 7, and shows that 7 passes. An inequality or an expression has no single answer to put back, so the page tries a number in it. A solution that lost an answer passes the check, so it gets its own tip: a square can mean two answers.
- **Part two.** Five more, and now you know. The page asks you to put the answer back yourself, then tap the wrong line or "All correct".
- **The result.** Wrong ones accepted and right ones doubted, then a sentence that says how many exact wrong lines you found and how many right solutions you doubted. Tapping a line every time shows up in the second number. "Not yet" is not counted as accepting or as doubting. It is counted on its own.
- **Five new ones.** The bank has two wrong solutions that the first sitting never showed. After those, the button says that some are repeats.
- **For teachers.** The [check report](https://anudeepb.tech/hackathon/constructed?report) lists all 16 solutions with the name of the slip, the right answer and the corrected lines. The [paper sheet](https://anudeepb.tech/hackathon/constructed?sheet) prints on three pages: the sheet marked A, the same sheet marked B, and an answer key.

Keys 1, 2 and 3 press the three answers in part one. Every line carries its equation in words for a screen reader. With reduced motion switched on, nothing moves and everything still works by tap or key. Reloading keeps your place, in that browser tab only.

## How I will test it with students

No students have tried it yet. This is the plan, with what would count as failing written down first.

**Step 1: five students, one at a time.** Fifteen minutes each. They are 18 or older, take a first algebra course and use a chatbot for homework. They use Looks Right while I watch and say nothing. I write down the counts on the result screen, then ask when they first thought some solutions were wrong.

- Stop if the five say "I could do this" to 2 or fewer of the 10 wrong solutions in part one. Then there is no problem here to fix. "Not yet" is written down but does not count.
- If 3 or more say the third button gave it away, that button changes before step 2.

**Step 2: 60 students, two groups of 30, split by coin flip.** Group A goes through Looks Right once. Group B reads the lesson text the study used, which is printed in Appendix B of the paper. A week later everyone gets the same paper sheet, marked A or B: six new solutions, three of them wrong. Both groups get the question in full, so neither has to know a trick: "Is this right? If not, circle the wrong line." The boxes are Right, Wrong and Not sure.

- Measured: wrong ones ticked Right, out of 3, and right ones ticked Wrong, out of 3. "Not sure" and the lines circled are counted on their own.
- It failed if group A does not accept at least 15 points fewer wrong ones, or if it doubts right ones 10 or more points more often.

**Why 60.** I first planned 24. `npm run plan` makes up students who behave like the ones in the study, lets them differ in doubting as much as in accepting, and applies both halves of the rule:

| Students | A tool that does nothing passes | A real 15 point effect passes | A real 25 point effect passes |
|---|---|---|---|
| 24 | 10% | 40% | 62% |
| 40 | 6% | 45% | 74% |
| **60** | **3%** | **44%** | **80%** |
| 80 | 2% | 49% | 88% |
| 100 | 1% | 48% | 91% |

With 24, a tool that really helped by 25 points would be called a failure more than a third of the time. A real effect of exactly 15 points passes a little under half the time at any size, because 15 is the line. If I only find 24 students, I will post the counts and call it neither a pass nor a fail.

Every student says yes first, gives no name, and is told at the end what the check hid, as the study did. I will ask my university whether it needs an ethics review before step 2. I will post the counts whatever they are.

## What does not run yet

- No students have tried it, so there are no results from real people.
- Part two has two wrong solutions, the same as part one, and a student can guess that. This is one reason the real test is on paper.
- The class link for teachers and the live totals page are not finished. The Supabase code in `spike/` has never run against a real project, so the site shows neither. No answer leaves the device.

## Run it

Built and tested on Node 24 and Python 3 with SymPy 1.14 (`pip install -r requirements.txt`).

```
npm install
npm run dev      # the app, on the address it prints
npm run check    # check all 16 solutions and the paper sheet with SymPy, and rewrite the report
npm run plan     # what a test with 24 to 100 students can show, about 25 seconds
npm run chatbots # grade the 8,000 chatbot answers again, about 20 seconds
npm test         # Python tests, then tests for the sums, the scoring and the screens
```

Add `?seed=10` to the address to get the same ten solutions every time.

The type is STIX Two Text and Libre Franklin, both under the SIL Open Font License, installed from fontsource. The sounds are made in the browser. There are no outside images.

## How a solution is checked

The script reads the same text the student sees. For an equation or inequality, a line passes when it has the same real solutions as the line above it. The script calls SymPy's `solveset` on each line over the reals and compares the two solution sets ([scripts/checker.py, lines 44 to 73](scripts/checker.py#L44-L73)). For an expression, a line passes when it equals the line above it for every x. That needs `simplify(a - b) == 0` and agreement at 12 random rational points, and the script stops with an error if the two disagree ([lines 76 to 94](scripts/checker.py#L76-L94)). A correct solution must have no failing line. A planted one must have exactly one, on the line the bank names, and every corrected line must pass, down to the right answer.

The page works out what an answer gives in line 1 from the text of the solution ([src/check.js](src/check.js)). `tests/test_putback.py` works out the same numbers with SymPy, for all 22 solutions and the 9 corrected ones. Putting the answer back catches 7 of the 9 wrong solutions, 5 of 6 on the site and 2 of 3 on the sheet. The other two lost an answer.

The short notes beside each line ("Subtract 2x from both sides") are written by hand. The script does not check them.

How answers are scored is in [src/session.js, lines 52 to 130](src/session.js#L52-L130). Recorded runs are in [docs/PROOF.md](docs/PROOF.md).

## Sources

1. Puppart B, Aru J (2025, revised 2026). A Brief AI Literacy Intervention Does Not Significantly Reduce Over-Reliance and Increases Under-Reliance on ChatGPT: A Randomized Study. https://arxiv.org/abs/2503.10556
2. Pew Research Center (February 24, 2026). How Teens Use and View AI. https://www.pewresearch.org/internet/2026/02/24/how-teens-use-and-view-ai/
3. What Works Clearinghouse review of Booth and others (2015), AlgebraByExample. https://ies.ed.gov/ncee/WWC/Study/92843
4. What Works Clearinghouse review of Barbieri and Booth (2016), incorrect worked examples. https://ies.ed.gov/ncee/WWC/Study/95149

## AI use

The solutions, the code and this text were drafted with Claude Code. No model is called while the site runs.
