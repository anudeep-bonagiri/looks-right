# How often does a chatbot really hand you a wrong solution?

Looks Right plants wrong lines in worked algebra. Two fair questions: does a real chatbot do that, and are these the mistakes it makes? This is the plan to find out. It was committed before any model was asked anything.

## The plan (December 25, 2026, before any run)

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
