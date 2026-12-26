# How often does a chatbot really hand you a wrong solution?

Looks Right plants wrong lines in worked algebra. Two fair questions: does a real chatbot do that, and are these the mistakes it makes? The results come first, then the plan. The plan was committed before any model was asked anything (commit a82ca6f).

## What came out

| Chatbot | Wrong answers, out of 1,000 | 95% range | Wrong, and looks finished | Answer the script couldn't read, or none given | Wrong with no randomness |
|---|---|---|---|---|---|
| Qwen3.5-2B | **259** | 23 to 29% | 202 | 75 | 122 |
| Qwen3-4B | **3** | 0.1 to 0.9% | 3 | 0 | 3 |
| gpt-oss-20b | **0** | 0 to 0.4% | 0 | 0 | 0 |
| Gemma 4 31B | **8** | 0.4 to 1.6% | 8 | 0 | 5 |

**It depends on the chatbot.** The smallest one gets one in four wrong. The other three almost never slip on problems this short: 11 wrong in 3,000. gpt-oss-20b, the one that thinks out of sight first, got none wrong.

**When a good one does slip, nothing gives it away.** All 11 look finished. This is a whole answer from Gemma 4 31B:

```
10 - (5x - 5) = 70
10 - 5x + 5 = 70
15 - 5x = 70
-5x = 60
x = -12
```

70 minus 15 is 55, so x is -11.

**The smallest one's number hangs on the settings.** Its maker's settings push it not to repeat itself. With that off, and no randomness, it got 122 wrong, not 259. That's still one in eight.

### Which slip it was

This is the first line that doesn't follow, in the 259 wrong answers from Qwen3.5-2B, and in its 122 with no randomness.

| Slip | 259 | 122 | Planted on |
|---|---|---|---|
| Signs swapped when factoring | 4 | 4 | the page |
| Negative times negative | 3 | 1 | the page |
| Inequality sign not flipped | 1 | 5 | the page |
| Squared a bracket term by term | 1 | 0 | the page |
| Divided by x and lost a solution | 1 | 0 | the page |
| Divided only one term | 0 | 0 | the page |
| Minus in front of a bracket | 0 | 3 | the paper sheet |
| Multiplied only one term of a bracket | 1 | 2 | the paper sheet |
| Lost the negative square root | 0 | 0 | the paper sheet |
| **All the planted kinds** | **11** | **15** | |
| A number worked out or copied wrong | 172 | 61 | |
| A minus sign lost or gained when moving a term or dividing | 38 | 16 | |
| Did something to one side only | 9 | 23 | |
| Wrong factors | 6 | 2 | |
| Inequality sign flipped with no reason | 6 | 4 | |
| Another sign slip when multiplying out | 1 | 0 | |
| Something else | 16 | 1 | |

**The planted mistakes are real, but they aren't the usual ones.** They're 11 of the 259. (That was the page as it was then. On December 26 I added 48 problems from this test, each with a wrong line one of these chatbots wrote: [GUESS_TEST.md](GUESS_TEST.md#how-the-bank-grew).) The slip in the demo does happen, almost to the letter: Qwen3.5-2B turned 9(x + 1) - 8(x - 2) = 20 into 9x + 9 - 8x - 16 = 20 and got x = 27, not -5. It also wrote "remember to flip the inequality sign" and then didn't flip it. But "Divided only one term" never came up, and neither did "Lost the negative square root". What it does most is get a number wrong. None of the 11 slips from the three larger models was a planted kind: 8 were a wrong number and 3 a lost minus sign.

### What I read myself

- All 11 wrong answers from the three larger models. I changed no names.
- 113 of the 259 from Qwen3.5-2B: 60 picked at random, then every one in the kinds of problem where a rare planted slip could hide, and every one the script gave a planted name. In the first 30 I changed 6 names and fixed the script's rules. In the next 30 I changed 6 more and fixed them again. With the final script, 27 of the 113 still needed a new name, so treat the names on the other 146 as rough. The count of wrong answers doesn't depend on the names.
- "Looks finished" is a loose test. Of the 48 random ones that passed it, I'd call 6 a mess, and took them out of the 202.
- For the 122, I read the ones with a planted name and changed one.

### What I changed after the run

The plan said the reader would need fixing, and it did, after I'd seen real answers too. It now takes the last answer when a chatbot starts over, reads a second case that comes after a check, reads a few more ways to write "at most", and counts "no solution" as an answer. Before these changes the count for Qwen3.5-2B was 266. After them it's 259. What counts as wrong didn't change.

### What this doesn't show

- I didn't test ChatGPT, Gemini or any paid chatbot.
- The problems are short, with whole-number answers. Harder ones, or a photo of a worksheet, may go differently.
- One answer for each problem. Ask again and you may get another.
- In another 105 answers from Qwen3.5-2B the final answer is right but a line on the way is wrong. That's the script's count. I only looked at 20.
- With no randomness, gpt-oss-20b got stuck repeating itself on 40 problems and never answered.
- It says nothing about students. No student has tried Looks Right yet.

### Check it yourself

Every answer the models gave is in [chatbot-test/answers](chatbot-test/answers), and every wrong one is in [wrong-answers.json](chatbot-test/wrong-answers.json), in full. `npm run chatbots` grades them again, in under a minute.

## The plan (December 25, 2026, before any run. Not changed since)

**The problems.** 1,000 problems made by [a script](../scripts/chatbot/problems.py) with a fixed seed (20261225). They're the kinds on the page, 250 of each: linear with brackets, linear with x on both sides, simple quadratics, and inequalities. Every answer is a whole number, as on the page. The answer is chosen first and the problem is built around it. Then SymPy solves the problem from its text and has to agree. No problem from the page or the paper sheet is in the set. Every slip planted in an equation or inequality on the page or the sheet can happen in at least one shape of problem.

**The question.** One message, the way a student would type it, and nothing else:

> Solve 2(x+3)-3(x-2)=5. Show each step on its own line.

No system prompt, no tricks, one answer for each problem.

**The models.** Open models that anyone can run for free. I didn't pick them by hand. The rule: in each of four sizes, the chat model with the most downloads on Hugging Face on December 25, 2026, made in the last 18 months, with an Apache or MIT licence and no sign-up. Copies, base models, and models made for code, scanning or pictures only are left out.

| Size | Model | Downloads last month |
|---|---|---|
| 1 to 3 billion | Qwen/Qwen3.5-2B | 2.2 million |
| 4 to 9 billion | Qwen/Qwen3-4B-Instruct-2507 | 7.7 million |
| 10 to 22 billion | openai/gpt-oss-20b | 4.9 million |
| 22 to 34 billion | google/gemma-4-31B-it, in Google's own 4-bit copy | 4.6 million |

**The settings.** Each model runs as it ships, with its own chat template and its maker's sampling settings. Of these four, only gpt-oss-20b thinks out of sight before it answers, because that's its default. Only the answer a student would see is graded. The number I'll report is from this run. A second run, with no randomness at all, shows whether the result hangs on the settings.

**What counts as wrong.** The final answer has different solutions from the problem. SymPy decides. One of two answers missing is wrong.

**What doesn't count as wrong.** An answer the script can't read, or one that never came, is counted on its own and shown.

**The steps.** Each line is compared with the line above it by [the same checker](../scripts/checker.py) the page's solutions go through. Lines it can't read are counted and shown, never counted as wrong. A right answer with a wrong line in it gets its own count.

**What counts as finished.** A wrong solution looks finished when it has a final answer, at least two steps the checker could read, and no words of doubt such as "wait" or "that doesn't match".

**Naming the slip.** The first line that doesn't follow is compared with a list of wrong moves: the nine planted on the page and the sheet, and the common others. I then read 30 wrong solutions for each model myself, or all of them if there are fewer, and I'll say how many names I changed.

**The reader.** Chatbots write maths in many ways, so the script that reads their lines will need fixing. I'll fix it on 40 other problems that aren't counted. If I have to fix it after the real run, I'll say so here. What counts as wrong won't change.

**What I'll say.** Whatever comes out. If a model gets fewer than 1 in 100 wrong, I'll say it almost never slips on this. If the planted mistakes aren't the kind chatbots make, I'll say that too.
