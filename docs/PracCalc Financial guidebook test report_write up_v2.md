# PracCalc Financial – guidebook test report v2 (T-GUIDE, 0.1.5)

13 December 2026 · app version 0.1.5 · reference: BA II PLUS™ PROFESSIONAL Guidebook, Texas Instruments, 2004 edition (116 pages). Version 1 of this report (0.1.4) found the 27 differences fixed here.

## Answer

- **Worked examples:** 35 of 35 match the guidebook on every step (0.1.4: 14).
- **Guidebook answers:** 101 of 101 (0.1.4: 75).
- **Displayed values:** 452 of 452 as printed (0.1.4: 349 of 452).
- **Features without a worked example:** 35 of 35 work as described (0.1.4: 13).
- **Defects:** all 27 fixed (5 high, 9 medium, 13 low); none open. Three behaviours rest on an assumption because the guidebook does not settle them, and are listed for the physical calculator: the page 9 trigonometry keystrokes (O-09), where RAND is printed (O-10), and the French depreciation formulas (O-11).
- **All suites:** 397 passed, 0 failed, 18 skipped (13 freshtemp helper tests, 5 guidebook items not applicable), 0 known defect. FinCalc's 130 tests are unchanged and pass. JavaScript coverage 96.27 % lines, 89.62 % branches.

## How FinCalc's tests stay unchanged

FinCalc's own tests check three of its defaults that the guidebook changes (4 decimals, dates 01-01-2020, one-variable statistics, and its unrounded amortization function). The engine now takes a profile: `new Calculator()` keeps FinCalc's defaults, which those tests use, and the app creates `new Calculator({ profile: 'pro' })` with the guidebook's defaults (`src/profiles.js`). The unrounded `amortRange()` stays for FinCalc's tests; the AMORT worksheet uses the new `amortDevice()`. T-GUIDE and the page tests run the 'pro' profile, as the app does.

## Fixes

Why the earlier tests missed all of them: FinCalc's tests check FinCalc's own design, and the freshtemp-labs cases check another emulator's model. No suite compared the app with the calculator's guidebook until T-GUIDE (0.1.4). Each fix has a T-GUIDE case and a direct regression test in `tests/own/guide_fixes.test.js`.

| Defect | Severity | What was wrong (0.1.4) | Root cause | Fixed in | Regression tests |
|---|---|---|---|---|---|
| D-06 | high | RCL then a TVM key stores the displayed value in that variable (data lost) instead of showing it (p.24) | dispatch.js cancels RCL on any non-digit key, so the TVM key then stores | dispatch.js RCL + TVM key; state.js recallTVM() | G2-14; guide_fixes D-06 |
| D-12 | high | AMORT BAL, PRN and INT differ from the calculator by cents (1 cent over 9 payments, 18 cents over 60) (p.24, 87) | engine/amort.js does not round PMT and each period's interest to the display decimals as the guidebook's algorithm does (p.87) | engine/amort.js amortDevice(); worksheets.js AMORT | G2-12, G2-13; guide_fixes D-12 |
| D-16 | high | Cash flow: no PB and DPB (payback, discounted payback), no RI and MOD (modified IRR) (p.41-42, 49) | not in FinCalc 1.1.0 (phase P2 item) | engine/cashflow.js mirr(); worksheets.js NPV and IRR | G3-01; guide_fixes D-16 |
| D-18 | high | Bond: AI shows 0.00 until CPT (it should compute when shown); no modified duration (DUR) (p.54, 58) | AI is an output computed on CPT only; DUR not in FinCalc 1.1.0 | engine/bond.js bondModDuration(), one-period price; worksheets.js BOND | G4-01, G4-02; guide_fixes D-18 |
| D-23 | high | Percent change: #PD starts at 0, not 1, so %CH and NEW give Error 5 or a wrong value (p.72-74) | worksheets.js delta.PD default 0 | worksheets.js defaultData delta.PD; persist.js range | G7-01, G7-03; guide_fixes D-23 |
| D-01 | medium | Default is 4 decimals, not 2; RESET returns to 4 (p.4, 5) | state.js sets decimals = 4 (from FinCalc 1.1.0) | profiles.js; state.js reset(); persist.js migration | G1-14, G2-03..13; guide_fixes D-01 |
| D-04 | medium | FORMAT: order DEC, Chn, DEG instead of DEC, DEG, date, separator, Chn; no US/Eur date or separator setting (p.4) | FORMAT worksheet has three fields only | worksheets.js FORMAT; state.js _sep(); dates.js order; app.js Copy | G1-06, G1-10, G1-11; guide_fixes D-04; T-UI |
| D-07 | medium | 2ND CLR WORK in the Memory worksheet does not clear the 10 memories (p.12, 82) | clearWork has no MEM case | state.js clearWork MEM | G1-17; guide_fixes D-07 |
| D-08 | medium | Constant calculations (2ND K) not implemented (p.13-14) | dispatch.js: 2ND % is reserved and does nothing | state.js armConstant(), equals(), percent(); dispatch.js 2ND K and clearing | G1-18, G1-19; guide_fixes D-08 |
| D-13 | medium | 2ND xP/Y does not work inside a worksheet (P2 = 5 xP/Y stays 5) (p.40) | timesPY acts in standard mode only | state.js timesPY() in worksheets | G2-13; guide_fixes D-13 |
| D-14 | medium | 2ND CLR WORK does not reset P/Y and C/Y to 1, or BGN to END (p.23) | clearWork has no PY or BGN case | state.js clearWork PY, BGN | G2-15; guide_fixes D-07 |
| D-17 | medium | Cash flow: down from an unentered C01 = 0 does not reach F01, so zero flows must be keyed as 0 ENTER (p.50) | a cash-flow group is created only by ENTER | worksheets.js CF trailing frequency, 32 limit; state.js wsInsert | G3-02, G3-03; guide_fixes D-17 |
| D-19 | medium | Depreciation: down after RDV goes to the method, not YR, and CPT on YR does not add a year (p.61-62) | worksheet wraps to its first field; YR has no compute | worksheets.js DEPR wrapTo YR, YR compute; state.js wsNext | G5-01, G5-02; guide_fixes D-19 |
| D-21 | medium | Statistics EXP shows b as the growth exponent (0.07) instead of b in Y = a b^X (1.07) (p.67) | statistics.js reports the slope of ln(Y) for EXP | engine/statistics.js EXP | G6-02; guide_fixes D-21 |
| D-02 | low | RESET ENTER does not show RST 0.00 (p.6) | the reset confirm closes to a plain 0 display | worksheets.js RESET confirm sets label RST; state.js flags | G1-13; guide_fixes D-02; T-UI display test |
| D-03 | low | 2ND QUIT keeps the last number instead of showing 0.00 (p.26-40) | quitWorksheet keeps the x register | state.js quit(); dispatch.js 2ND QUIT | G2-02, G2-04; guide_fixes D-03 |
| D-05 | low | 2ND CLR WORK in FORMAT does not reset the formats (p.5) | clearWork has no FORMAT case | state.js clearWork FORMAT | G1-12; guide_fixes D-04 |
| D-09 | low | 70! gives 1.20e+100 instead of Error 2; results beyond 9.9999999999999E99 are not Error 1 (p.10, 96) | no range checks on unary results | state.js unary() factorial range, MAX_ABS | G1-21; guide_fixes D-09 |
| D-10 | low | Scientific notation shown as 1.00e+11 instead of mantissa, space, exponent (p.11) | format.js uses toExponential | format.js formatDisplay() | G1-22; guide_fixes D-10; T-UI |
| D-11 | low | No Error 3 above 15 levels of parentheses (p.10, 96) | no depth limit | state.js openParen(), setOperator() limits | G1-25; guide_fixes D-09 |
| D-15 | low | Out-of-range entries are clamped or accepted instead of an error: DEC 10 (Error 4), P/Y = 0 (Error 4), P2 < P1 (Error 2), frequency over 9,999 (Error 4), salvage over cost (Error 2) (p.96) | field setters clamp values | worksheets.js setters; state.js wsEnter, _afterMove checks | G1-08, G2-16, G2-17, G3-04, G5-04; guide_fixes D-15 |
| D-20 | low | Depreciation: French declining balance (DBF) not offered (p.59) | not in FinCalc 1.1.0 | engine/depreciation.js SLF, DBF; worksheets.js DEPR methods | G5-03; guide_fixes D-20 |
| D-22 | low | Statistics: method after reset is 1-V, not LIN; sums come before a, b, r, X', Y' (p.66) | field order and default from FinCalc 1.1.0 | worksheets.js STAT order, methods; state.js clearWork DATA/STAT | G6-05; guide_fixes D-22 |
| D-24 | low | Bond and Date default dates are 01-01-2020, not 12-31-1990 (p.54, 77) | defaults from FinCalc 1.1.0 | profiles.js dates | G4-01, G7-06; guide_fixes D-01 |
| D-25 | low | A computed date shows no day of the week (p.77) | date display has no weekday | dates.js weekday(); state.js fieldDisplay, wsCompute | G7-07; guide_fixes D-25 |
| D-26 | low | The 2ND RAND legend is not printed on the faceplate (RAND works as 2ND ÷) (p.8) | keypad.js gives ÷ no 2nd label | keypad.js ÷ legend | guide_fixes D-26; T-UI display test |
| D-27 | low | INV or 2ND HYP followed by the SIN, COS or TAN key without 2ND (as page 9 prints) gives ( ) yˣ, not the inverse or hyperbolic function; INV 2ND SIN works (p.9) | INV and HYP do not make the next ( ) yˣ key act as SIN COS TAN; to confirm on the physical calculator (O-09) | dispatch.js INV/HYP then ( ) yˣ | G1-27; guide_fixes D-26/D-27 |

## All cases

| Case | Page | Kind | What | Result | Steps as printed | Answers |
|---|---|---|---|---|---|---|
| G1-01 | 7 | example | Correcting an entry error (3 x 1234.56) | pass | 5/5 | 1/1 |
| G1-02 | 8 | example | Math operations needing = | pass | 14/14 | 14/14 |
| G1-03 | 8 | example | Math operations not needing = (x², √x, 1/x, x!, LN, eˣ, ROUND) | pass | 7/7 | 7/7 |
| G1-04 | 9 | example | Trigonometric and hyperbolic functions (degrees) | pass | 12/12 | 12/12 |
| G1-27 | 9 | feature | Inverse and hyperbolic trigonometry keyed as printed: INV SIN, 2ND HYP SIN (no 2ND before SIN) | pass | 5/5 |  |
| G1-05 | 9 | feature | Random number between 0 and 1, repeatable from a stored seed | pass | 3/3 |  |
| G1-06 | 5 | example | Chain (Chn) and AOS calculation methods: 3 + 2 x 4 | pass | 7/7 | 2/2 |
| G1-07 | 11 | feature | AOS: 3 x 10 ^ 3 enters 3 x 10³ | pass | 2/2 |  |
| G1-08 | 4 | feature | Decimal places 0-9 (9 = floating) and DEC outside 0-9 | pass | 4/4 |  |
| G1-09 | 4 | feature | Angle units: radians (RAD) for trigonometry | pass | 2/2 |  |
| G1-10 | 4 | feature | European number separators (1.000,00) | pass | 2/2 |  |
| G1-11 | 4 | feature | European date format (dd-mm-yyyy) in the Date worksheet | pass | 2/2 |  |
| G1-12 | 5 | feature | Reset formats to defaults (2ND CLR WORK in FORMAT) | pass | 1/1 |  |
| G1-13 | 6 | example | Reset: 2ND RESET shows RST ?, ENTER resets to defaults | pass | 3/3 | 1/1 |
| G1-14 | 4 | feature | Defaults after reset: two decimals (DEC=2), Chn, DEG | pass | 2/2 |  |
| G1-15 | 12 | example | Memory: store, recall, clear by storing zero | pass | 2/2 | 1/1 |
| G1-16 | 13 | feature | Memory arithmetic: STO + - x ÷ yˣ | pass | 5/5 |  |
| G1-17 | 12 | feature | Clear all 10 memories (2ND MEM 2ND CLR WORK) | pass | 1/1 |  |
| G1-18 | 13 | example | Constant calculation: 3, 7 and 45 times 8 (2ND K) | pass | 6/6 | 3/3 |
| G1-19 | 14 | feature | Constant forms: + - ÷ yˣ +% -% (n op 2ND K c =, then n =) | pass | 12/12 |  |
| G1-20 | 14 | example | Last answer (2ND ANS): 2 ^ ANS after 3 + 1 | pass | 4/4 | 1/1 |
| G1-21 | 10 | feature | Factorial only for integers 0-69; 69! in scientific notation | pass | 2/2 |  |
| G1-22 | 11 | feature | Results over 10 digits shown in scientific notation (mantissa, space, exponent) | pass | 1/1 |  |
| G1-23 | 10 | feature | Rounding: the rounded value is used afterwards (2/3 ROUND x 3) | pass | 1/1 |  |
| G1-24 | 98 | example | Accuracy: 1 ÷ 3 x 3 displays 1 | pass | 1/1 | 1/1 |
| G1-25 | 96 | feature | Errors 1-3: divide by zero, LN of 0, square root of a negative, 16 parentheses | pass | 5/5 |  |
| G1-26 | 98 | feature | AOS order: x² before yˣ before x before + | pass | 2/2 |  |
| G2-01 | 26 | example | Basic loan interest: $75,000, 30 years, $425.84 a month | pass | 6/6 | 1/1 |
| G2-02 | 27 | example | Basic loan payments: monthly, then quarterly | pass | 10/10 | 2/2 |
| G2-03 | 28 | example | Value in savings: future value of $5,000, present value of $10,000 | pass | 7/7 | 2/2 |
| G2-04 | 29 | example | Present value in annuities: ordinary annuity and annuity due | pass | 8/8 | 2/2 |
| G2-05 | 30 | example | Perpetual annuities: ordinary and due | pass | 2/2 | 2/2 |
| G2-06 | 31 | example | Present value of variable cash flows (TVM and memory arithmetic) | pass | 20/20 | 2/2 |
| G2-07 | 33 | example | Present value of a lease with residual value | pass | 9/9 | 1/1 |
| G2-08 | 34 | example | Other monthly payments: $525 at 20% APR for two years | pass | 7/7 | 1/1 |
| G2-09 | 35 | example | Saving with monthly deposits (annuity due) | pass | 8/8 | 1/1 |
| G2-10 | 36 | example | Amount to borrow and down payment | pass | 8/8 | 2/2 |
| G2-11 | 37 | example | Regular deposits for a future amount (P/Y 12, C/Y 4) | pass | 9/9 | 1/1 |
| G2-12 | 38 | example | Mortgage payment and amortization schedule (3 years) | pass | 23/23 | 10/10 |
| G2-13 | 39 | example | Payment, interest and balloon after five years | pass | 11/11 | 3/3 |
| G2-14 | 24 | feature | Recall a TVM value (RCL N) and clear TVM (2ND CLR TVM) | pass | 3/3 |  |
| G2-15 | 23 | feature | Reset P/Y and C/Y, END/BGN and AMORT with 2ND CLR WORK; P/Y sets C/Y | pass | 7/7 |  |
| G2-16 | 97 | feature | Error 5: I/Y with PV, PMT and FV all the same sign; Error 4: P/Y = 0 | pass | 2/2 |  |
| G2-17 | 96 | feature | Error 2: AMORT with P2 < P1 | pass | 2/2 |  |
| G3-01 | 47 | example | Unequal cash flows: enter, edit (delete/insert), NPV, NFV, PB, DPB, IRR, MOD | pass | 26/26 | 6/6 |
| G3-02 | 49 | example | Value of a lease with uneven payments (36 months, grouped flows) | pass | 17/17 | 1/1 |
| G3-03 | 42 | feature | Clear cash flows (CF 2ND CLR WORK); 32 cash flows C01-C32 | pass | 2/2 |  |
| G3-04 | 97 | feature | Error 5: IRR with no sign change; Error 4: frequency outside 0.5-9,999 | pass | 2/2 |  |
| G4-01 | 58 | example | Bond price, accrued interest and modified duration (30/360, 2/Y) | pass | 11/11 | 3/3 |
| G4-02 | 57 | feature | Bond yield from price (the guidebook example in reverse); 1/Y and ACT settings exist | pass | 4/4 |  |
| G4-03 | 97 | feature | Error 6: invalid date (January 32) | pass | 1/1 |  |
| G5-01 | 62 | example | Straight-line depreciation, building, 31.5 years, from mid-March | pass | 14/14 | 5/5 |
| G5-02 | 91 | feature | SYD, DB (200 %) and DBX: cost 10,000, salvage 1,000, 5 years, from January | pass | 8/8 |  |
| G5-03 | 59 | feature | French methods SLF and DBF offered after choosing European dates | pass | 2/2 |  |
| G5-04 | 96 | feature | Error 2: salvage value greater than cost | pass | 1/1 |  |
| G6-01 | 65 | feature | LIN regression and 2-variable statistics (Anscombe 1973, data set I) | pass | 19/19 |  |
| G6-02 | 67 | feature | Ln, EXP and PWR regressions (Anscombe data set I), predicted Y' at X' = 10 | pass | 13/13 |  |
| G6-03 | 67 | feature | One-variable statistics with frequencies (Y = number of occurrences) | pass | 7/7 |  |
| G6-04 | 69 | feature | X' from Y' (Anscombe set I: Y' = 8 gives X' = 10.00) | pass | 3/3 |  |
| G6-05 | 66 | feature | Method after reset is LIN; results in the guidebook order (n, x̄, Sx, σx, ȳ, Sy, σy, a, b, r, X', Y', ΣX ...) | pass | 9/9 |  |
| G7-01 | 73 | example | Percent change: $658 to $700, and 7 % below $658 | pass | 6/6 | 2/2 |
| G7-02 | 73 | example | Compound interest: $500 to $750 in five years | pass | 5/5 | 1/1 |
| G7-03 | 74 | example | Cost-sell-markup: cost $100, price $125 | pass | 5/5 | 1/1 |
| G7-04 | 76 | example | Interest conversion: 15 % nominal, quarterly, to effective | pass | 4/4 | 1/1 |
| G7-05 | 75 | feature | Interest conversion: effective 10 %, monthly, to nominal | pass | 1/1 |  |
| G7-06 | 78 | example | Days between dates: Sep 4 to Nov 1, 2003 | pass | 5/5 | 1/1 |
| G7-07 | 77 | feature | Date from date + days, with day of week; 30/360 days between dates | pass | 3/3 |  |
| G7-08 | 79 | example | Profit margin: price $125, margin 20 %, find cost | pass | 4/4 | 1/1 |
| G7-09 | 81 | example | Breakeven quantity: paddles at $20, variable cost $15, fixed $3,000 | pass | 6/6 | 1/1 |
| G7-10 | 83 | example | Memory worksheet: store and memory arithmetic in M4 | pass | 9/9 | 5/5 |
| W-01 | 50 | workaround | Lease with uneven payments: zero cash flows entered as 0 ENTER | pass | 2/2 |  |
| W-02 | 58 | workaround | Bond accrued interest: press CPT on AI | pass | 2/2 |  |
| W-03 | 63 | workaround | Depreciation year 2: key YR = 2 instead of CPT | pass | 3/3 |  |
| W-04 | 72 | workaround | Percent change: key #PD = 1 first | pass | 2/2 |  |
| W-05 | 24 | workaround | See a stored TVM value without changing it: 2ND QUIT, then CPT is not needed; use RCL on a memory copy | pass | 1/1 |  |
| G0-01 | 2 | n/a | Automatic Power Down after about five minutes | not applicable | | |
| G0-02 | 6 | n/a | Hard reset with a paper clip | not applicable | | |
| G0-03 | 97 | n/a | Error 7 and Error 8 (iteration limit; ON pressed during an iterative calculation) | not applicable | | |
| G0-04 | 99 | n/a | Battery replacement and precautions | not applicable | | |
| G0-05 | 2 | n/a | Press and hold up/down to scroll | not applicable | | |

## Assumptions and what is not covered

- {ASSUMPTION: page 9's ".2 INV SIN" means no 2ND before SIN; implemented as printed, INV 2ND SIN still works — O-09}
- {ASSUMPTION: RAND is printed on ÷, where FinCalc has the function; the guidebook does not show the keyboard — O-10}
- {ASSUMPTION: SLF and DBF follow the French rules (guidebook gives no formula or example) — O-11}
- {ASSUMPTION: modified duration uses the quoted price PRI, as the guidebook's one-period formula does; this reproduces the guidebook's 1.44 (with price plus accrued interest it would be 1.39)}
- {GAP: statistics has no worked example in the guidebook; checked against Anscombe (1973) data set I and Python}
- Not run: automatic power down, hard reset, Errors 7 and 8 as interrupts, battery, press-and-hold scrolling.

## How to rerun

```
node --test tests/guide/guide.test.js tests/own/guide_fixes.test.js
node tools/guide_report.mjs build/guide
python tools/retest.py --coverage
```
The run behind this report is in `release/PracCalc Financial 0.1.5 testing records_test data_v1.zip`.
