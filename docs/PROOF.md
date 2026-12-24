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
