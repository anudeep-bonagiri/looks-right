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
