# PracCalc Financial – checks on your physical calculator

13 December 2026 · for app 0.1.0 · open items O-01 to O-05 of the spec.

Please write down what the screen shows at each step marked **Write down**. Start each check with a reset so the calculator is in a known state. Pressing 2ND then a key means the yellow label above that key.

## Check A – which model, and its defaults (O-04)

| Step | Press | Screen should show |
|---|---|---|
| 1 | ON/OFF | 0.00 (or 0. with more decimals) |
| 2 | 2ND | 2nd indicator lit |
| 3 | +/− (RESET) | RST ? and ENTER indicator |
| 4 | ENTER | RST 0.00 |
| 5 | 2ND | 2nd indicator lit |
| 6 | . (FORMAT) | DEC= 2.00 (**Write down** the number) |
| 7 | 2ND | 2nd lit |
| 8 | CPT (QUIT) | 0.00 |
| 9 | 2ND | 2nd lit |
| 10 | I/Y (P/Y) | P/Y= 1.00 on the Professional, 12.00 on the plain model (**Write down**) |
| 11 | 2ND | 2nd lit |
| 12 | CPT (QUIT) | 0.00 |

Also **write down** the model name printed on the calculator.

## Check B – scientific notation (O-01)

| Step | Press | Screen should show |
|---|---|---|
| 1 | 1 | 1 |
| 2 | 0 | 10 |
| 3 | yˣ | 10.00 |
| 4 | 2 | 2 |
| 5 | 0 | 20 |
| 6 | = | **Write down** exactly how 10^20 is shown (spaces, E, digits) |
| 7 | CE\|C | 0.00 |
| 8 | 1 | 1 |
| 9 | ÷ | 1.00 |
| 10 | 1 | 1 |
| 11 | 0 | 10 |
| 12 | yˣ | 10.00 |
| 13 | 1 | 1 |
| 14 | 0 | 10 |
| 15 | = | **Write down** how 10^-10 is shown |
| 16 | CE\|C | 0.00 |

## Check C – error codes (O-02)

| Step | Press | Screen should show |
|---|---|---|
| 1 | 1 | 1 |
| 2 | 0 | 10 |
| 3 | ÷ | 10.00 |
| 4 | 0 | 0 |
| 5 | = | Error and a number (**Write down** the number) |
| 6 | CE\|C | 0.00 |
| 7 | 1 | 1 |
| 8 | 0 | 10 |
| 9 | yˣ | 10.00 |
| 10 | 4 | 4 |
| 11 | 0 | 40 |
| 12 | 0 | 400 |
| 13 | = | Error and a number (**Write down**) |
| 14 | CE\|C | 0.00 |

## Check D – negative salvage in depreciation (O-03)

| Step | Press | Screen should show |
|---|---|---|
| 1 | 2ND | 2nd lit |
| 2 | 4 (DEPR) | SL (method) |
| 3 | ↓ | LIF= |
| 4 | 1 | 1 |
| 5 | 0 | 10 |
| 6 | ENTER | LIF= 10.00 |
| 7 | ↓ | M01= 1.00 |
| 8 | ↓ | CST= |
| 9 | 1 0 0 0 0 (one key at a time) | 10,000 |
| 10 | ENTER | CST= 10,000.00 |
| 11 | ↓ | SAL= |
| 12 | 1 0 0 0 (one key at a time) | 1,000 |
| 13 | +/− | -1,000 |
| 14 | ENTER | SAL= -1,000.00, or an Error (**Write down**) |
| 15 | ↓ | YR= 1.00 |
| 16 | ↓ | DEP= 1,100.00 if accepted (**Write down**) |
| 17 | 2ND | 2nd lit |
| 18 | CPT (QUIT) | 0.00 |

## Check E – ENTER outside a worksheet (O-05)

| Step | Press | Screen should show |
|---|---|---|
| 1 | 2 | 2 |
| 2 | + | 2.00 |
| 3 | 3 | 3 |
| 4 | ENTER | **Write down**: 5.00 (acts as =), or 3 with no change |
| 5 | CE\|C | 0.00 |

Send me the written-down values and I'll make the app match them and add each one as a regression test.
