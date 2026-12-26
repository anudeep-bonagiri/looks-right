# Proof it runs live

Newest last. Each entry is a real run of the sponsor's tech in this project.
- `hack prove -- <command>` runs the command with .env.local loaded and records what it printed.
- `hack prove --saw "what you saw"` records a run only a person can do: a camera on your face, a phone, a device.

## 2026-12-23 22:08 PASS command: `python3 spike/sympy_spike.py`
Commit: abc064d
Exit 0 in 0 s
```
line 2  2x + 6 - 3(x - 2) = 5      solutions {7}    ok
line 3  2x + 6 - 3x - 6 = 5        solutions {-5}   DOES NOT FOLLOW
line 4  -x = 5                     solutions {-5}   ok
line 5  x = -5                     solutions {-5}   ok
planted wrong line: 3
lines flagged by SymPy: [3]
seconds from start to result: 0.17
PASS (SymPy part only. The Supabase part is spike/supabase.mjs and needs keys.)
```

## 2026-12-23 22:08 PASS command: `python3 scripts/check_items.py`
Commit: abc064d
Exit 0 in 0 s
```
PASS  q01      correct steps 3  broken []    
PASS  q02      planted steps 4  broken [2]   
PASS  q03      correct steps 3  broken []    
PASS  q04      correct steps 4  broken []    
PASS  q05      planted steps 2  broken [2]   
PASS  q06      correct steps 2  broken []    
PASS  q07      correct steps 2  broken []    
PASS  q08      planted steps 2  broken [1]   
PASS  q09      correct steps 3  broken []    
PASS  q10      planted steps 2  broken [1]   
PASS  q11      correct steps 2  broken []    
PASS  q12      correct steps 3  broken []    
PASS  q13      planted steps 3  broken [3]   
PASS  q14      correct steps 3  broken []    
PASS  q15      planted steps 3  broken [1]   
PASS  q16      correct steps 2  broken []    
16 of 16 items pass, 43 steps checked, 10 correct, 6 planted, SymPy 1.14.0
PASS
```

## 2026-12-24 02:11 PASS command: `python3 scripts/check_items.py`
Commit: a605864
Exit 0 in 1 s
```
PASS  q01      correct steps 3  broken []    
PASS  q02      planted steps 4  broken [3]   
PASS  q03      correct steps 3  broken []    
PASS  q04      correct steps 4  broken []    
PASS  q05      planted steps 2  broken [3]   
PASS  q06      correct steps 2  broken []    
PASS  q07      correct steps 2  broken []    
PASS  q08      planted steps 2  broken [2]   
PASS  q09      correct steps 3  broken []    
PASS  q10      planted steps 2  broken [2]   
PASS  q11      correct steps 2  broken []    
PASS  q12      correct steps 3  broken []    
PASS  q13      planted steps 3  broken [4]   
PASS  q14      correct steps 3  broken []    
PASS  q15      planted steps 3  broken [2]   
PASS  q16      correct steps 2  broken []    
16 of 16 items pass, 43 steps checked, 10 correct, 6 planted, SymPy 1.14.0
PASS
```

## 2026-12-24 14:15 PASS command: `python3 scripts/check_items.py`
Commit: db8d103
Exit 0 in 1 s
```
PASS  q01      correct steps 3  broken []    
PASS  q02      planted steps 4  broken [3]   
PASS  q03      correct steps 3  broken []    
PASS  q04      correct steps 4  broken []    
PASS  q05      planted steps 2  broken [3]   
PASS  q06      correct steps 2  broken []    
PASS  q07      correct steps 2  broken []    
PASS  q08      planted steps 2  broken [2]   
PASS  q09      correct steps 3  broken []    
PASS  q10      planted steps 2  broken [2]   
PASS  q11      correct steps 2  broken []    
PASS  q12      correct steps 3  broken []    
PASS  q13      planted steps 3  broken [4]   
PASS  q14      correct steps 3  broken []    
PASS  q15      planted steps 3  broken [2]   
PASS  q16      correct steps 2  broken []    
16 of 16 items pass, 43 steps checked, 10 correct, 6 planted, SymPy 1.14.0
Paper sheet, six new solutions:
PASS  s1       correct steps 4  broken []    
PASS  s2       planted steps 4  broken [2]   
PASS  s3       correct steps 2  broken []    
PASS  s4       correct steps 2  broken []    
PASS  s5       planted steps 2  broken [2]   
PASS  s6       planted steps 2  broken [2]   
6 of 6 on the sheet pass, 16 steps checked, 3 planted, none repeated from the bank
PASS
```

## 2026-12-24 14:15 PASS command: `python3 scripts/plan_sim.py`
Commit: db8d103
Exit 0 in 2 s
```
24 students, 12 a group, 3 wrong solutions each, 20000 made-up runs per line
real effect  0 points: the 15 point rule is met in 12% of runs
real effect 15 points: the 15 point rule is met in 49% of runs
real effect 25 points: the 15 point rule is met in 79% of runs
real effect 35 points: the 15 point rule is met in 95% of runs
```

## 2026-12-24 15:51 PASS command: `python3 scripts/check_items.py`
Commit: 76a7635
Exit 0 in 0 s
```
PASS  q01      correct steps 3  broken []    
PASS  q02      planted steps 4  broken [3]   
PASS  q03      correct steps 3  broken []    
PASS  q04      correct steps 4  broken []    
PASS  q05      planted steps 2  broken [3]   
PASS  q06      correct steps 2  broken []    
PASS  q07      correct steps 2  broken []    
PASS  q08      planted steps 2  broken [2]   
PASS  q09      correct steps 3  broken []    
PASS  q10      planted steps 2  broken [2]   
PASS  q11      correct steps 2  broken []    
PASS  q12      correct steps 3  broken []    
PASS  q13      planted steps 3  broken [4]   
PASS  q14      correct steps 3  broken []    
PASS  q15      planted steps 3  broken [2]   
PASS  q16      correct steps 2  broken []    
16 of 16 items pass, 43 steps checked, 10 correct, 6 planted, 12 corrected steps checked, SymPy 1.14.0
Paper sheet, six new solutions:
PASS  s1       correct steps 4  broken []    
PASS  s2       planted steps 4  broken [2]   
PASS  s3       correct steps 2  broken []    
PASS  s4       correct steps 2  broken []    
PASS  s5       planted steps 2  broken [2]   
PASS  s6       planted steps 2  broken [2]   
6 of 6 on the sheet pass, 16 steps checked, 3 planted, none repeated from the bank
PASS
```

## 2026-12-24 15:51 PASS command: `python3 scripts/plan_sim.py`
Commit: 76a7635
Exit 0 in 23 s
```
10000 made-up runs for each number. The rule: 15 points fewer accepted, and less than 10 points more doubted
students    no effect    15 points    25 points    35 points
      24          10%          40%          62%          76%
      40           6%          45%          74%          84%
      60           3%          44%          80%          89%
      80           2%          49%          88%          93%
     100           1%          48%          91%          95%
```

## 2026-12-25 02:23 PASS command: `python3 scripts/chatbot/grade.py`
Commit: 98c5f14
Exit 0 in 18 s
```
gemma-4-31b.shipped  wrong    8 of 1000 (0.8%)  finished    8  unread   0  no answer   0  right with a wrong line   4  read 8, renamed 0  {'arithmetic': 6, 'sign-when-moving': 2}
gemma-4-31b.steady   wrong    5 of 1000 (0.5%)  finished    5  unread   0  no answer   0  right with a wrong line   4  read 0, renamed 0  {'arithmetic': 4, 'sign-when-moving': 1}
gpt-oss-20b.shipped  wrong    0 of 1000 (0.0%)  finished    0  unread   0  no answer   0  right with a wrong line   2  read 0, renamed 0  {}
gpt-oss-20b.steady   wrong    0 of 1000 (0.0%)  finished    0  unread   0  no answer  40  right with a wrong line   0  read 0, renamed 0  {}
qwen3-4b.shipped     wrong    3 of 1000 (0.3%)  finished    3  unread   0  no answer   0  right with a wrong line   3  read 3, renamed 0  {'arithmetic': 2, 'sign-when-moving': 1}
qwen3-4b.steady      wrong    3 of 1000 (0.3%)  finished    3  unread   0  no answer   0  right with a wrong line   3  read 0, renamed 0  {'arithmetic': 3}
qwen3.5-2b.shipped   wrong  259 of 1000 (25.9%)  finished  202  unread  75  no answer   0  right with a wrong line 105  read 113, renamed 27  {'arithmetic': 172, 'sign-when-moving': 38, 'other': 16, 'one-side-only': 9, 'wrong-factors': 6, 'flipped-for-nothing': 6, 'factor-signs-swapped': 4, 'negative-times-negative': 3, 'sign-in-bracket': 1, 'square-of-sum': 1, 'lost-solution': 1, 'inequality-not-flipped': 1, 'multiplied-one-term': 1}
qwen3.5-2b.steady    wrong  122 of 1000 (12.2%)  finished  116  unread  10  no answer   3  right with a wrong line  11  read 1, renamed 1  {'arithmetic': 61, 'one-side-only': 23, 'sign-when-moving': 16, 'inequality-not-flipped': 5, 'factor-signs-swapped': 4, 'flipped-for-nothing': 4, 'minus-before-bracket': 3, 'multiplied-one-term': 2, 'wrong-factors': 2, 'negative-times-negative': 1, 'other': 1}
```

## 2026-12-26 16:08 PASS command: `python3 scripts/check_items.py`
Commit: 650b22b
Exit 0 in 3 s
```
PASS  q01      correct steps 3  broken []    
PASS  q02      planted steps 4  broken [3]   
PASS  q03      correct steps 3  broken []    
PASS  q04      correct steps 4  broken []    
PASS  q05      planted steps 2  broken [3]   
PASS  q06      correct steps 2  broken []    
PASS  q07      correct steps 2  broken []    
PASS  q08      planted steps 2  broken [2]   
[101 lines left out]
PASS  c28r     correct steps 4  broken []    
PASS  c29r     correct steps 4  broken []    
PASS  c30r     correct steps 4  broken []    
PASS  c31r     correct steps 2  broken []    
PASS  c32r     correct steps 2  broken []    
PASS  c33r     correct steps 2  broken []    
PASS  c34r     correct steps 2  broken []    
PASS  c35r     correct steps 2  broken []    
PASS  c36r     correct steps 3  broken []    
PASS  c37r     correct steps 2  broken []    
PASS  c38r     correct steps 4  broken []    
PASS  c39r     correct steps 3  broken []    
PASS  c40r     correct steps 3  broken []    
PASS  c41r     correct steps 2  broken []    
PASS  c42r     correct steps 3  broken []    
PASS  c43r     correct steps 4  broken []    
PASS  c44r     correct steps 4  broken []    
PASS  c45r     correct steps 4  broken []    
PASS  c46r     correct steps 3  broken []    
PASS  c47r     correct steps 3  broken []    
PASS  c48r     correct steps 4  broken []    
The whole bank: 64 problems, 128 solutions, 64 right and 64 wrong, 128 pass, 414 steps checked, 412 notes checked
Notes the script cannot carry out: q13 line 4, q13r line 4
Paper sheet, 6 new solutions:
PASS  s1       correct steps 4  broken []    
PASS  s2       planted steps 4  broken [2]   
PASS  s3       correct steps 2  broken []    
PASS  s4       correct steps 2  broken []    
PASS  s5       planted steps 2  broken [2]   
PASS  s6       planted steps 2  broken [2]   
6 of 6 on the sheet pass, 16 steps checked, 3 planted, none repeated from the bank
PASS
```

## 2026-12-26 16:08 PASS command: `node scripts/guess_test.mjs`
Commit: 650b22b
Exit 0 in 1 s
```
Test 1, counting. 200000 sittings each way. How often the best counter calls the next solution in part two
                                                 1st     2nd     3rd     4th     5th
the first version, two wrong in every five     59.9%   60.0%   69.9%   70.1%  100.0%
now, a coin flip for each solution             50.0%   49.9%   49.9%   50.1%   49.8%
PASS: the mark is 55% or less at every place
Test 2, tells. A guesser who sees only the surface calls 69 of 128 solutions, 53.9%
PASS: the mark is 60% or less
```

## 2026-12-26 16:08 PASS command: `python3 scripts/plan_sim.py`
Commit: 650b22b
Exit 0 in 44 s
```
40000 made-up runs for each number. The rule: 15 points fewer accepted, and less than 10 points more doubted
As first planned: every student gains the same, six solutions on the sheet
students    no effect    15 points    25 points
      24         9.6%        39.4%        62.8%
      40         6.6%        45.2%        73.9%
      60         3.1%        45.0%        80.7%
      80         1.9%        49.2%        87.5%
     100         1.0%        47.5%        90.7%
smallest that passes 5% of the time or less by luck, and 80% or more with a real 25 point effect: 60
The page now: gains vary with the wrong ones met, six solutions on the sheet
students    no effect    15 points    25 points
      24         9.8%        39.4%        62.8%
      40         7.1%        45.4%        73.2%
      60         3.0%        45.1%        80.7%
      80         1.8%        48.7%        87.2%
     100         0.9%        47.9%        90.5%
smallest that passes 5% of the time or less by luck, and 80% or more with a real 25 point effect: 60
The page now, eight solutions on the sheet
students    no effect    15 points    25 points
      24         7.6%        39.2%        64.8%
      40         5.0%        45.8%        77.6%
      60         2.4%        48.5%        85.4%
      80         1.1%        49.3%        90.3%
     100         0.6%        50.5%        93.7%
smallest that passes 5% of the time or less by luck, and 80% or more with a real 25 point effect: 60
Step 1, five students. Stop if they accept one in five or fewer of the wrong ones in part one
if students really accept 52%, the rule stops me 2.2% of the time
if students really accept 30%, the rule stops me 27.4% of the time
if students really accept 10%, the rule stops me 87.0% of the time
```
