# PracCalc Financial – guidebook test report (T-GUIDE)

13 December 2026 · app version 0.1.4 (no app change in this report) · reference: BA II PLUS™ PROFESSIONAL Guidebook, Texas Instruments, 2004 edition ("ba2plus.book", 116 pages), supplied by the owner

## Answer

The earlier tests (T-UP, T-FRESH, T-OWN, T-HOST, T-UI, T-WEB) did not include the guidebook; it was an open item for phase 2 (O-06). T-GUIDE now tests every worked example and every described feature, key by key.

- **Worked examples:** 35. 25 give every answer the guidebook prints; 14 of them match every display step as well, and 11 differ only in a display detail (the RST label after reset, 0.00 after 2ND QUIT, a default date, or the FORMAT order). 10 examples miss at least one answer.
- **Guidebook answers:** 75 of 101 values reached exactly.
- **Displayed values checked:** 349 of 452 as printed.
- **Features without a worked example:** 35; 13 work as described, 22 differ.
- **Defects found:** 27: 5 high (D-06, D-12, D-16, D-18, D-23), 9 medium, 13 low. None is fixed in this change; fixing them changes behaviour the specification defines, so it waits for the owner's decision.
- **Workarounds:** 5 of 5 reach the guidebook's answer another way while the defect is open.

All other suites still pass: 331 passed, 0 failed, 18 skipped (13 freshtemp helper tests and 5 guidebook items not applicable), 43 known-defect cases (T-GUIDE).

## Examples that miss an answer

| Case | Page | Example | Answers | Missed | Cause |
|---|---|---|---|---|---|
| G1-13 | 6 | Reset: 2ND RESET shows RST ?, ENTER resets to defaults | 0/1 | RST 0.00 | D-02 RST not shown |
| G1-18 | 13 | Constant calculation: 3, 7 and 45 times 8 (2ND K) | 1/3 | 56.00; 360.00 | D-08 no constant K |
| G2-12 | 38 | Mortgage payment and amortization schedule (3 years) | 1/10 | BAL=118,928.63; PRN=-1,071.37; INT=-5,490.80; BAL=117,421.60; PRN=-1,507.03; INT=-7,242.53; BAL=115,819.62; PRN=-1,601.98; INT=-7,147.58 | D-02, D-12 amortization cents |
| G2-13 | 39 | Payment, interest and balloon after five years | 1/3 | BAL=77,187.72; INT=-27,920.72 | D-02, D-13 xP/Y in AMORT, D-12 |
| G3-01 | 47 | Unequal cash flows: enter, edit (delete/insert), NPV, NFV, PB, DPB, IRR, MOD | 3/6 | PB=2.00; DPB=2.60; MOD=35.12 | D-16 no PB DPB RI MOD |
| G3-02 | 49 | Value of a lease with uneven payments (36 months, grouped flows) | 0/1 | NPV=-138,088.44 | D-02, D-17 zero cash flow |
| G4-01 | 58 | Bond price, accrued interest and modified duration (30/360, 2/Y) | 1/3 | AI=3.15; DUR=1.44 | D-24, D-18 AI 0.00 and no DUR |
| G5-01 | 62 | Straight-line depreciation, building, 31.5 years, from mid-March | 2/5 | DEP=31,746.03; RBV=943,121.69; RDV=943,121.69 | D-19 YR after RDV |
| G7-01 | 73 | Percent change: $658 to $700, and 7 % below $658 | 0/2 | %CH=6.38; NEW=611.94 | D-23 #PD default 0 |
| G7-03 | 74 | Cost-sell-markup: cost $100, price $125 | 0/1 | %CH=25.00 | D-23 #PD default 0 |

## Method

- **Cases** (`tests/guide/guide_cases.js`): one per worked example, with the keys printed in its "To / Press / Display" table and the display after each step; one per feature the guidebook describes without an example. Feature values come from the guidebook's rules and formulas (appendix pp. 85–95), or for statistics from Anscombe (1973), *Graphs in Statistical Analysis*, The American Statistician 27(1):17–21, data set I (mean x 9, mean y 7.50, y = 3.00 + 0.500x, r = 0.816). The remaining values were computed separately in Python (statistics module, and the guidebook's amortization algorithm on p.87).
- **Runner** (`tests/guide/runner.js`): a fresh calculator per case; DEC 2 set with the keys first, as the guidebook assumes (p.5); the label and number the display shows compared with the page after each step. Numbers compare as numbers, so a missing comma in the guidebook ("-1071.37") is not a difference.
- **What is checked is what the page draws:** the display text comes from the same `getDisplay()` the LCD draws from; T-HOST already checks that the assembled page computes the same as the modules.
- **Expected values checked against the rendered pages:** pages 9, 38–39 and 49 were read as images as well as text, because the text layer drops key symbols (that is how the page 9 keystrokes and the page 49 MOD step were caught).
- **Pass rule:** a case passes when every step shows what the guidebook prints. Cases with a recorded defect run as "todo" with the defect number, so they show in every run without failing it; a new difference fails the run.

## All cases

| Case | Page | Kind | What | Result | Steps as printed | Answers | Defects |
|---|---|---|---|---|---|---|---|
| G1-01 | 7 | example | Correcting an entry error (3 x 1234.56) | pass | 5/5 | 1/1 |  |
| G1-02 | 8 | example | Math operations needing = | pass | 14/14 | 14/14 |  |
| G1-03 | 8 | example | Math operations not needing = (x², √x, 1/x, x!, LN, eˣ, ROUND) | pass | 7/7 | 7/7 |  |
| G1-04 | 9 | example | Trigonometric and hyperbolic functions (degrees) | pass | 12/12 | 12/12 |  |
| G1-27 | 9 | feature | Inverse and hyperbolic trigonometry keyed as printed: INV SIN, 2ND HYP SIN (no 2ND before SIN) | known defect | 0/5 |  | D-27 to confirm on the calculator |
| G1-05 | 9 | feature | Random number between 0 and 1, repeatable from a stored seed | pass | 3/3 |  |  |
| G1-06 | 5 | example | Chain (Chn) and AOS calculation methods: 3 + 2 x 4 | known defect | 4/7 | 2/2 | D-04 FORMAT order |
| G1-07 | 11 | feature | AOS: 3 x 10 ^ 3 enters 3 x 10³ | pass | 2/2 |  |  |
| G1-08 | 4 | feature | Decimal places 0-9 (9 = floating) and DEC outside 0-9 | known defect | 3/4 |  | D-15 DEC 10 accepted as 9 |
| G1-09 | 4 | feature | Angle units: radians (RAD) for trigonometry | pass | 2/2 |  |  |
| G1-10 | 4 | feature | European number separators (1.000,00) | known defect | 0/2 |  | D-04 no separator format |
| G1-11 | 4 | feature | European date format (dd-mm-yyyy) in the Date worksheet | known defect | 1/2 |  | D-04 no date format |
| G1-12 | 5 | feature | Reset formats to defaults (2ND CLR WORK in FORMAT) | known defect | 0/1 |  | D-05 |
| G1-13 | 6 | example | Reset: 2ND RESET shows RST ?, ENTER resets to defaults | known defect | 2/3 | 0/1 | D-02 RST not shown |
| G1-14 | 4 | feature | Defaults after reset: two decimals (DEC=2), Chn, DEG | known defect | 0/2 |  | D-01 DEC 4 after reset |
| G1-15 | 12 | example | Memory: store, recall, clear by storing zero | pass | 2/2 | 1/1 |  |
| G1-16 | 13 | feature | Memory arithmetic: STO + - x ÷ yˣ | pass | 5/5 |  |  |
| G1-17 | 12 | feature | Clear all 10 memories (2ND MEM 2ND CLR WORK) | known defect | 0/1 |  | D-07 |
| G1-18 | 13 | example | Constant calculation: 3, 7 and 45 times 8 (2ND K) | known defect | 4/6 | 1/3 | D-08 no constant K |
| G1-19 | 14 | feature | Constant forms: + - ÷ yˣ +% -% (n op 2ND K c =, then n =) | known defect | 6/12 |  | D-08 no constant K |
| G1-20 | 14 | example | Last answer (2ND ANS): 2 ^ ANS after 3 + 1 | pass | 4/4 | 1/1 |  |
| G1-21 | 10 | feature | Factorial only for integers 0-69; 69! in scientific notation | known defect | 1/2 |  | D-09 |
| G1-22 | 11 | feature | Results over 10 digits shown in scientific notation (mantissa, space, exponent) | known defect | 0/1 |  | D-10 |
| G1-23 | 10 | feature | Rounding: the rounded value is used afterwards (2/3 ROUND x 3) | pass | 1/1 |  |  |
| G1-24 | 98 | example | Accuracy: 1 ÷ 3 x 3 displays 1 | pass | 1/1 | 1/1 |  |
| G1-25 | 96 | feature | Errors 1-3: divide by zero, LN of 0, square root of a negative, 16 parentheses | known defect | 4/5 |  | D-11 |
| G1-26 | 98 | feature | AOS order: x² before yˣ before x before + | pass | 2/2 |  |  |
| G2-01 | 26 | example | Basic loan interest: $75,000, 30 years, $425.84 a month | pass | 6/6 | 1/1 |  |
| G2-02 | 27 | example | Basic loan payments: monthly, then quarterly | known defect | 9/10 | 2/2 | D-03 QUIT keeps last number |
| G2-03 | 28 | example | Value in savings: future value of $5,000, present value of $10,000 | known defect | 6/7 | 2/2 | D-02 RST not shown |
| G2-04 | 29 | example | Present value in annuities: ordinary annuity and annuity due | known defect | 6/8 | 2/2 | D-02, D-03 |
| G2-05 | 30 | example | Perpetual annuities: ordinary and due | pass | 2/2 | 2/2 |  |
| G2-06 | 31 | example | Present value of variable cash flows (TVM and memory arithmetic) | known defect | 19/20 | 2/2 | D-02 RST not shown |
| G2-07 | 33 | example | Present value of a lease with residual value | known defect | 8/9 | 1/1 | D-02 RST not shown |
| G2-08 | 34 | example | Other monthly payments: $525 at 20% APR for two years | known defect | 6/7 | 1/1 | D-02 RST not shown |
| G2-09 | 35 | example | Saving with monthly deposits (annuity due) | known defect | 7/8 | 1/1 | D-02 RST not shown |
| G2-10 | 36 | example | Amount to borrow and down payment | known defect | 7/8 | 2/2 | D-02 RST not shown |
| G2-11 | 37 | example | Regular deposits for a future amount (P/Y 12, C/Y 4) | known defect | 8/9 | 1/1 | D-02 RST not shown |
| G2-12 | 38 | example | Mortgage payment and amortization schedule (3 years) | known defect | 11/23 | 1/10 | D-02, D-12 amortization cents |
| G2-13 | 39 | example | Payment, interest and balloon after five years | known defect | 7/11 | 1/3 | D-02, D-13 xP/Y in AMORT, D-12 |
| G2-14 | 24 | feature | Recall a TVM value (RCL N) and clear TVM (2ND CLR TVM) | known defect | 2/3 |  | D-06 RCL N overwrites N |
| G2-15 | 23 | feature | Reset P/Y and C/Y, END/BGN and AMORT with 2ND CLR WORK; P/Y sets C/Y | known defect | 4/7 |  | D-14 |
| G2-16 | 97 | feature | Error 5: I/Y with PV, PMT and FV all the same sign; Error 4: P/Y = 0 | known defect | 1/2 |  | D-15 |
| G2-17 | 96 | feature | Error 2: AMORT with P2 < P1 | known defect | 1/2 |  | D-15 |
| G3-01 | 47 | example | Unequal cash flows: enter, edit (delete/insert), NPV, NFV, PB, DPB, IRR, MOD | known defect | 21/26 | 3/6 | D-16 no PB DPB RI MOD |
| G3-02 | 49 | example | Value of a lease with uneven payments (36 months, grouped flows) | known defect | 4/17 | 0/1 | D-02, D-17 zero cash flow |
| G3-03 | 42 | feature | Clear cash flows (CF 2ND CLR WORK); 32 cash flows C01-C32 | pass | 2/2 |  |  |
| G3-04 | 97 | feature | Error 5: IRR with no sign change; Error 4: frequency outside 0.5-9,999 | known defect | 1/2 |  | D-15 |
| G4-01 | 58 | example | Bond price, accrued interest and modified duration (30/360, 2/Y) | known defect | 8/11 | 1/3 | D-24, D-18 AI 0.00 and no DUR |
| G4-02 | 57 | feature | Bond yield from price (the guidebook example in reverse); 1/Y and ACT settings exist | pass | 4/4 |  |  |
| G4-03 | 97 | feature | Error 6: invalid date (January 32) | pass | 1/1 |  |  |
| G5-01 | 62 | example | Straight-line depreciation, building, 31.5 years, from mid-March | known defect | 9/14 | 2/5 | D-19 YR after RDV |
| G5-02 | 91 | feature | SYD, DB (200 %) and DBX: cost 10,000, salvage 1,000, 5 years, from January | known defect | 6/8 |  | D-19 CPT on YR |
| G5-03 | 59 | feature | French methods SLF and DBF offered after choosing European dates | known defect | 1/2 |  | D-20 no DBF |
| G5-04 | 96 | feature | Error 2: salvage value greater than cost | known defect | 0/1 |  | D-15 |
| G6-01 | 65 | feature | LIN regression and 2-variable statistics (Anscombe 1973, data set I) | pass | 19/19 |  |  |
| G6-02 | 67 | feature | Ln, EXP and PWR regressions (Anscombe data set I), predicted Y' at X' = 10 | known defect | 12/13 |  | D-21 EXP b |
| G6-03 | 67 | feature | One-variable statistics with frequencies (Y = number of occurrences) | pass | 7/7 |  |  |
| G6-04 | 69 | feature | X' from Y' (Anscombe set I: Y' = 8 gives X' = 10.00) | pass | 3/3 |  |  |
| G6-05 | 66 | feature | Method after reset is LIN; results in the guidebook order (n, x̄, Sx, σx, ȳ, Sy, σy, a, b, r, X', Y', ΣX ...) | known defect | 3/9 |  | D-22 |
| G7-01 | 73 | example | Percent change: $658 to $700, and 7 % below $658 | known defect | 4/6 | 0/2 | D-23 #PD default 0 |
| G7-02 | 73 | example | Compound interest: $500 to $750 in five years | pass | 5/5 | 1/1 |  |
| G7-03 | 74 | example | Cost-sell-markup: cost $100, price $125 | known defect | 4/5 | 0/1 | D-23 #PD default 0 |
| G7-04 | 76 | example | Interest conversion: 15 % nominal, quarterly, to effective | pass | 4/4 | 1/1 |  |
| G7-05 | 75 | feature | Interest conversion: effective 10 %, monthly, to nominal | pass | 1/1 |  |  |
| G7-06 | 78 | example | Days between dates: Sep 4 to Nov 1, 2003 | known defect | 4/5 | 1/1 | D-24 default date |
| G7-07 | 77 | feature | Date from date + days, with day of week; 30/360 days between dates | known defect | 2/3 |  | D-25 no weekday |
| G7-08 | 79 | example | Profit margin: price $125, margin 20 %, find cost | pass | 4/4 | 1/1 |  |
| G7-09 | 81 | example | Breakeven quantity: paddles at $20, variable cost $15, fixed $3,000 | pass | 6/6 | 1/1 |  |
| G7-10 | 83 | example | Memory worksheet: store and memory arithmetic in M4 | pass | 9/9 | 5/5 |  |
| W-01 | 50 | workaround | Lease with uneven payments: zero cash flows entered as 0 ENTER | pass | 2/2 |  | D-17 |
| W-02 | 58 | workaround | Bond accrued interest: press CPT on AI | pass | 2/2 |  | D-18 |
| W-03 | 63 | workaround | Depreciation year 2: key YR = 2 instead of CPT | pass | 3/3 |  | D-19 |
| W-04 | 72 | workaround | Percent change: key #PD = 1 first | pass | 2/2 |  | D-23 |
| W-05 | 24 | workaround | See a stored TVM value without changing it: 2ND QUIT, then CPT is not needed; use RCL on a memory copy | pass | 1/1 |  | D-06 |
| G0-01 | 2 | n/a | Automatic Power Down after about five minutes | not applicable | | | No battery; the app saves its state on every change (T-OWN persist tests). |
| G0-02 | 6 | n/a | Hard reset with a paper clip | not applicable | | | No hardware; 2ND RESET ENTER (G1-13) does the same. |
| G0-03 | 97 | n/a | Error 7 and Error 8 (iteration limit; ON pressed during an iterative calculation) | not applicable | | | Computations finish at once; Error 7 is not reachable with ordinary inputs and ON cannot interrupt. |
| G0-04 | 99 | n/a | Battery replacement and precautions | not applicable | | | No battery. |
| G0-05 | 2 | n/a | Press and hold up/down to scroll | not applicable | | | A keyboard behaviour, not a calculation; not checked here. |

## Defects

Severity: **high** = a wrong or missing answer, or lost data; **medium** = a described feature that does not work as described; **low** = a display or error-message difference.

| Defect | Severity | Pages | What differs from the guidebook | Cause | Cases | Workaround |
|---|---|---|---|---|---|---|
| D-06 | high | 24 | RCL then a TVM key stores the displayed value in that variable (data lost) instead of showing it | dispatch.js cancels RCL on any non-digit key, so the TVM key then stores | G2-14, W-05 | W-05: See a stored TVM value without changing it: 2ND QUIT, then CPT is not needed; use RCL on a memory copy |
| D-12 | high | 24, 87 | AMORT BAL, PRN and INT differ from the calculator by cents (1 cent over 9 payments, 18 cents over 60) | engine/amort.js does not round PMT and each period's interest to the display decimals as the guidebook's algorithm does (p.87) | G2-12, G2-13 | – |
| D-16 | high | 41-42, 49 | Cash flow: no PB and DPB (payback, discounted payback), no RI and MOD (modified IRR) | not in FinCalc 1.1.0 (phase P2 item) | G3-01 | – |
| D-18 | high | 54, 58 | Bond: AI shows 0.00 until CPT (it should compute when shown); no modified duration (DUR) | AI is an output computed on CPT only; DUR not in FinCalc 1.1.0 | G4-01, W-02 | W-02: Bond accrued interest: press CPT on AI |
| D-23 | high | 72-74 | Percent change: #PD starts at 0, not 1, so %CH and NEW give Error 5 or a wrong value | worksheets.js delta.PD default 0 | G7-01, G7-03, W-04 | W-04: Percent change: key #PD = 1 first |
| D-01 | medium | 4, 5 | Default is 4 decimals, not 2; RESET returns to 4 | state.js sets decimals = 4 (from FinCalc 1.1.0) | G1-14 | – |
| D-04 | medium | 4 | FORMAT: order DEC, Chn, DEG instead of DEC, DEG, date, separator, Chn; no US/Eur date or separator setting | FORMAT worksheet has three fields only | G1-06, G1-10, G1-11 | – |
| D-07 | medium | 12, 82 | 2ND CLR WORK in the Memory worksheet does not clear the 10 memories | clearWork has no MEM case | G1-17 | – |
| D-08 | medium | 13-14 | Constant calculations (2ND K) not implemented | dispatch.js: 2ND % is reserved and does nothing | G1-18, G1-19 | – |
| D-13 | medium | 40 | 2ND xP/Y does not work inside a worksheet (P2 = 5 xP/Y stays 5) | timesPY acts in standard mode only | G2-13 | – |
| D-14 | medium | 23 | 2ND CLR WORK does not reset P/Y and C/Y to 1, or BGN to END | clearWork has no PY or BGN case | G2-15 | – |
| D-17 | medium | 50 | Cash flow: down from an unentered C01 = 0 does not reach F01, so zero flows must be keyed as 0 ENTER | a cash-flow group is created only by ENTER | G3-02, W-01 | W-01: Lease with uneven payments: zero cash flows entered as 0 ENTER |
| D-19 | medium | 61-62 | Depreciation: down after RDV goes to the method, not YR, and CPT on YR does not add a year | worksheet wraps to its first field; YR has no compute | G5-01, G5-02, W-03 | W-03: Depreciation year 2: key YR = 2 instead of CPT |
| D-21 | medium | 67 | Statistics EXP shows b as the growth exponent (0.07) instead of b in Y = a b^X (1.07) | statistics.js reports the slope of ln(Y) for EXP | G6-02 | – |
| D-02 | low | 6 | RESET ENTER does not show RST 0.00 | the reset confirm closes to a plain 0 display | G1-13, G2-03, G2-04, G2-06, G2-07, G2-08, G2-09, G2-10, G2-11, G2-12, G2-13, G3-02 | – |
| D-03 | low | 26-40 | 2ND QUIT keeps the last number instead of showing 0.00 | quitWorksheet keeps the x register | G2-02, G2-04 | – |
| D-05 | low | 5 | 2ND CLR WORK in FORMAT does not reset the formats | clearWork has no FORMAT case | G1-12 | – |
| D-09 | low | 10, 96 | 70! gives 1.20e+100 instead of Error 2; results beyond 9.9999999999999E99 are not Error 1 | no range checks on unary results | G1-21 | – |
| D-10 | low | 11 | Scientific notation shown as 1.00e+11 instead of mantissa, space, exponent | format.js uses toExponential | G1-22 | – |
| D-11 | low | 10, 96 | No Error 3 above 15 levels of parentheses | no depth limit | G1-25 | – |
| D-15 | low | 96 | Out-of-range entries are clamped or accepted instead of an error: DEC 10 (Error 4), P/Y = 0 (Error 4), P2 < P1 (Error 2), frequency over 9,999 (Error 4), salvage over cost (Error 2) | field setters clamp values | G1-08, G2-16, G2-17, G3-04, G5-04 | – |
| D-20 | low | 59 | Depreciation: French declining balance (DBF) not offered | not in FinCalc 1.1.0 | G5-03 | – |
| D-22 | low | 66 | Statistics: method after reset is 1-V, not LIN; sums come before a, b, r, X', Y' | field order and default from FinCalc 1.1.0 | G6-05 | – |
| D-24 | low | 54, 77 | Bond and Date default dates are 01-01-2020, not 12-31-1990 | defaults from FinCalc 1.1.0 | G4-01, G7-06 | – |
| D-25 | low | 77 | A computed date shows no day of the week | date display has no weekday | G7-07 | – |
| D-26 | low | 8 | The 2ND RAND legend is not printed on the faceplate (RAND works as 2ND ÷) | keypad.js gives ÷ no 2nd label | – | – |
| D-27 | low (to confirm) | 9 | INV or 2ND HYP followed by the SIN, COS or TAN key without 2ND (as page 9 prints) gives ( ) yˣ, not the inverse or hyperbolic function; INV 2ND SIN works | INV and HYP do not make the next ( ) yˣ key act as SIN COS TAN; to confirm on the physical calculator (O-09) | G1-27 | – |

## Steps that differ

Each line gives the keys, what the guidebook prints, and what the app shows.

**G1-27** Inverse and hyperbolic trigonometry keyed as printed: INV SIN, 2ND HYP SIN (no 2ND before SIN) (p.9)
- `.2 INV (`: guidebook `11.54`, app `0.20`
- `CE .5 HYP (`: guidebook `0.52`, app `0.50`
- `CE 5 HYP INV (`: guidebook `2.31`, app `5.00`
- `CE .5 NEG INV )`: guidebook `120.00`, app `-0.50`
- `CE 4 INV ^`: guidebook `75.96`, app `4.00`

**G1-06** Chain (Chn) and AOS calculation methods: 3 + 2 x 4 (p.5)
- `FORMAT DOWN`: guidebook `DEG`, app `Chn`
- `DOWN`: guidebook `US`, app `DEG`
- `DOWN`: guidebook `US`, app `DEC=2.00`

**G1-08** Decimal places 0-9 (9 = floating) and DEC outside 0-9 (p.4)
- `FORMAT 10 ENTER`: guidebook `Error 4`, app `DEC=9.000000000`

**G1-10** European number separators (1.000,00) (p.4)
- `FORMAT DOWN DOWN DOWN SET`: guidebook `Eur`, app `DEC=2.00`
- `QUIT 1234.5 =`: guidebook `1.234,50`, app `1,234.50`

**G1-11** European date format (dd-mm-yyyy) in the Date worksheet (p.4)
- `FORMAT DOWN DOWN SET`: guidebook `Eur`, app `RAD`

**G1-12** Reset formats to defaults (2ND CLR WORK in FORMAT) (p.5)
- `FORMAT 5 ENTER CLRWORK`: guidebook `DEC=2.00`, app `DEC=5.00000`

**G1-13** Reset: 2ND RESET shows RST ?, ENTER resets to defaults (p.6)
- `ENTER`: guidebook `RST 0.00`, app `0.0000`

**G1-14** Defaults after reset: two decimals (DEC=2), Chn, DEG (p.4)
- `RESET ENTER 2 / 3 =`: guidebook `0.67`, app `0.6667`
- `FORMAT`: guidebook `DEC=2.00`, app `DEC=4.0000`

**G1-17** Clear all 10 memories (2ND MEM 2ND CLR WORK) (p.12)
- `7 STO 2 MEM CLRWORK QUIT RCL 2`: guidebook `0.00`, app `M2=7.00`

**G1-18** Constant calculation: 3, 7 and 45 times 8 (2ND K) (p.13)
- `7 =`: guidebook `56.00`, app `7.00`
- `45 =`: guidebook `360.00`, app `45.00`

**G1-19** Constant forms: + - ÷ yˣ +% -% (n op 2ND K c =, then n =) (p.14)
- `20 =`: guidebook `25.00`, app `20.00`
- `20 =`: guidebook `15.00`, app `20.00`
- `20 =`: guidebook `5.00`, app `20.00`
- `3 =`: guidebook `27.00`, app `3.00`
- `50 =`: guidebook `55.00`, app `50.00`
- `50 =`: guidebook `45.00`, app `50.00`

**G1-21** Factorial only for integers 0-69; 69! in scientific notation (p.10)
- `CE 70 FACT`: guidebook `Error 2`, app `1.20e+100`

**G1-22** Results over 10 digits shown in scientific notation (mantissa, space, exponent) (p.11)
- `9999999999 * 10 =`: guidebook `/^1\.00 11$/`, app `1.00e+11`

**G1-25** Errors 1-3: divide by zero, LN of 0, square root of a negative, 16 parentheses (p.96)
- `CE CE 1 + ( ( ( ( ( ( ( ( ( ( ( ( ( ( ( (`: guidebook `Error 3`, app `1.00`

**G2-02** Basic loan payments: monthly, then quarterly (p.27)
- `QUIT`: guidebook `0.00`, app `-425.84`

**G2-03** Value in savings: future value of $5,000, present value of $10,000 (p.28)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`

**G2-04** Present value in annuities: ordinary annuity and annuity due (p.29)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`
- `QUIT`: guidebook `0.00`, app `122,891.34`

**G2-06** Present value of variable cash flows (TVM and memory arithmetic) (p.31)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`

**G2-07** Present value of a lease with residual value (p.33)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`

**G2-08** Other monthly payments: $525 at 20% APR for two years (p.34)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`

**G2-09** Saving with monthly deposits (annuity due) (p.35)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`

**G2-10** Amount to borrow and down payment (p.36)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`

**G2-11** Regular deposits for a future amount (P/Y 12, C/Y 4) (p.37)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`

**G2-12** Mortgage payment and amortization schedule (3 years) (p.38)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`
- `DOWN`: guidebook `BAL=118,928.63`, app `BAL=118,928.62`
- `DOWN`: guidebook `PRN=-1,071.37`, app `PRN=-1,071.38`
- `DOWN`: guidebook `INT=-5,490.80`, app `INT=-5,490.81`
- `DOWN`: guidebook `BAL=117,421.60`, app `BAL=117,421.56`
- `DOWN`: guidebook `PRN=-1,507.03`, app `PRN=-1,507.05`
- `DOWN`: guidebook `INT=-7,242.53`, app `INT=-7,242.54`
- `DOWN CPT`: guidebook `P1=22.00`, app `P1=10.00`
- `DOWN`: guidebook `P2=33.00`, app `P2=21.00`
- `DOWN`: guidebook `BAL=115,819.62`, app `BAL=117,421.56`
- `DOWN`: guidebook `PRN=-1,601.98`, app `PRN=-1,507.05`
- `DOWN`: guidebook `INT=-7,147.58`, app `INT=-7,242.54`

**G2-13** Payment, interest and balloon after five years (p.39)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`
- `DOWN 5 xPY ENTER`: guidebook `P2=60.00`, app `P2=5.00`
- `DOWN`: guidebook `BAL=77,187.72`, app `BAL=81,659.98`
- `DOWN DOWN`: guidebook `INT=-27,920.72`, app `INT=-2,387.72`

**G2-14** Recall a TVM value (RCL N) and clear TVM (2ND CLR TVM) (p.24)
- `360 N 5 IY CE RCL N`: guidebook `N=360.00`, app `N=0.00`

**G2-15** Reset P/Y and C/Y, END/BGN and AMORT with 2ND CLR WORK; P/Y sets C/Y (p.23)
- `UP`: guidebook `P/Y=1.00`, app `C/Y=12.00`
- `DOWN`: guidebook `C/Y=1.00`, app `P/Y=12.00`
- `CLRWORK`: guidebook `END`, app `BGN`

**G2-16** Error 5: I/Y with PV, PMT and FV all the same sign; Error 4: P/Y = 0 (p.97)
- `CE CE PY 0 ENTER`: guidebook `Error 4`, app `P/Y=1.00`

**G2-17** Error 2: AMORT with P2 < P1 (p.96)
- `AMORT 10 ENTER DOWN 5 ENTER DOWN`: guidebook `Error 2`, app `BAL=810.68`

**G3-01** Unequal cash flows: enter, edit (delete/insert), NPV, NFV, PB, DPB, IRR, MOD (p.47)
- `DOWN CPT`: guidebook `PB=2.00`, app `I=20.00`
- `DOWN CPT`: guidebook `DPB=2.60`, app `NPV=7,266.44`
- `DOWN`: guidebook `RI=0.00`, app `IRR=52.71`
- `20 ENTER`: guidebook `RI=20.00`, app `IRR=52.71`
- `DOWN CPT`: guidebook `MOD=35.12`, app `IRR=52.71`

**G3-02** Value of a lease with uneven payments (36 months, grouped flows) (p.49)
- `RESET ENTER`: guidebook `RST 0.00`, app `0.0000`
- `DOWN 3 ENTER`: guidebook `F01=3.00`, app `CF0=3.00`
- `DOWN 5000 NEG ENTER`: guidebook `C02=-5,000.00`, app `C01=-5,000.00`
- `DOWN 8 ENTER`: guidebook `F02=8.00`, app `F01=8.00`
- `DOWN`: guidebook `C03=0.00`, app `C02=0.00`
- `DOWN 3 ENTER`: guidebook `F03=3.00`, app `CF0=3.00`
- `DOWN 6000 NEG ENTER`: guidebook `C04=-6,000.00`, app `C01=-6,000.00`
- `DOWN 9 ENTER`: guidebook `F04=9.00`, app `F01=9.00`
- `DOWN`: guidebook `C05=0.00`, app `C02=0.00`
- `DOWN 2 ENTER`: guidebook `F05=2.00`, app `CF0=2.00`
- `DOWN 7000 NEG ENTER`: guidebook `C06=-7,000.00`, app `C01=-7,000.00`
- `DOWN 10 ENTER`: guidebook `F06=10.00`, app `F01=10.00`
- `DOWN CPT`: guidebook `NPV=-138,088.44`, app `NPV=-66,893.78`

**G3-04** Error 5: IRR with no sign change; Error 4: frequency outside 0.5-9,999 (p.97)
- `CE CE CF DOWN DOWN 10000 ENTER`: guidebook `Error 4`, app `F01=10,000.00`

**G4-01** Bond price, accrued interest and modified duration (30/360, 2/Y) (p.58)
- `BOND`: guidebook `SDT=12-31-1990`, app `SDT=01-01-2020`
- `DOWN`: guidebook `AI=3.15`, app `AI=0.00`
- `DOWN`: guidebook `DUR=1.44`, app `SDT=06-12-2006`

**G5-01** Straight-line depreciation, building, 31.5 years, from mid-March (p.62)
- `DOWN`: guidebook `YR=1.00`, app `SL`
- `CPT`: guidebook `YR=2.00`, app `SL`
- `DOWN`: guidebook `DEP=31,746.03`, app `LIF=31.50`
- `DOWN`: guidebook `RBV=943,121.69`, app `M01=3.50`
- `DOWN`: guidebook `RDV=943,121.69`, app `CST=1,000,000.00`

**G5-02** SYD, DB (200 %) and DBX: cost 10,000, salvage 1,000, 5 years, from January (p.91)
- `GOTO:YR CPT GOTO:DEP`: guidebook `DEP=2,400.00`, app `DEP=3,000.00`
- `GOTO:YR CPT GOTO:DEP`: guidebook `DEP=2,400.00`, app `DEP=4,000.00`

**G5-03** French methods SLF and DBF offered after choosing European dates (p.59)
- `SETTO:DBF`: guidebook `DBF`, app `DB (setting DBF not offered)`

**G5-04** Error 2: salvage value greater than cost (p.96)
- `DEPR GOTO:LIF 5 ENTER GOTO:CST 100 ENTER GOTO:SAL 200 ENTER GOTO:DEP`: guidebook `Error 2`, app `DEP=-20.00`

**G6-02** Ln, EXP and PWR regressions (Anscombe data set I), predicted Y' at X' = 10 (p.67)
- `GOTO:b`: guidebook `b=1.07`, app `b=0.07`

**G6-05** Method after reset is LIN; results in the guidebook order (n, x̄, Sx, σx, ȳ, Sy, σy, a, b, r, X', Y', ΣX ...) (p.66)
- `STAT`: guidebook `LIN`, app `1-V`
- `DOWN DOWN DOWN`: guidebook `a=3.00`, app `ΣX=99.00`
- `DOWN DOWN`: guidebook `r=0.82`, app `ΣY=82.51`
- `DOWN`: guidebook `X'=0.00`, app `ΣY²=660.17`
- `DOWN DOWN`: guidebook `ΣX=99.00`, app `a=3.00`
- `DOWN DOWN DOWN DOWN`: guidebook `ΣXY=797.60`, app `Y'=0.00`

**G7-01** Percent change: $658 to $700, and 7 % below $658 (p.73)
- `DOWN CPT`: guidebook `%CH=6.38`, app `Error 5`
- `UP CPT`: guidebook `NEW=611.94`, app `NEW=658.00`

**G7-03** Cost-sell-markup: cost $100, price $125 (p.74)
- `DOWN CPT`: guidebook `%CH=25.00`, app `Error 5`

**G7-06** Days between dates: Sep 4 to Nov 1, 2003 (p.78)
- `DATE`: guidebook `DT1=12-31-1990`, app `DT1=01-01-2020`

**G7-07** Date from date + days, with day of week; 30/360 days between dates (p.77)
- `DATE 9.0403 ENTER DOWN DOWN 58 ENTER UP CPT`: guidebook `/^11-0?1-2003\s+SAT$/i`, app `DT2=11-01-2003`

## Guidebook misprints

Found while checking the expected values; the cases use the corrected value or key.

- **p.40:** the text gives the five-year interest as $27,790.72; the table on the same page and the arithmetic (60 × 545.55 − (82,000 − 77,187.72)) give 27,920.72.
- **p.49:** "Compute internal rate of return" shows ↓; the key is CPT (p.46, step 2).
- **p.38:** P1 shows 0 on opening AMORT after a reset; P1 defaults to 1 (p.23).
- **p.49, p.50:** RI shows "20.0" and C02 "-5000.00" (one decimal, no comma); the cases compare the numbers.

## Assumptions and what is not covered

- {ASSUMPTION: the guidebook's displays match the calculator the owner has — the 2004 guidebook is for the BA II PLUS PROFESSIONAL, the reference model chosen for this app}
- {ASSUMPTION: page 9 means INV SIN and 2ND HYP SIN without a 2ND before SIN, as printed — to confirm on the physical calculator (O-09); until then D-27 is "to confirm"}
- {GAP: Statistics has no worked example in the guidebook; it is checked against Anscombe's published data instead, and against Python for values that paper does not give}
- {GAP: the random-number value 0.86 depends on the generator; only 0 < x < 1 and a repeatable seed are checked}
- Not run: automatic power down, hard reset, Errors 7 and 8, battery, press-and-hold scrolling (they do not apply to a software calculator).
- Not run on a real Windows PC or a real phone: T-GUIDE tests the calculator, which is the same code on every platform.

## How to rerun

```
node --test tests/guide/guide.test.js        # the suite (Node 20 or later)
node tools/guide_report.mjs build/guide      # case-by-case results (guide_results.md / .json)
python tools/retest.py --coverage            # every suite, T-GUIDE included
```
The run behind this report is in `release/PracCalc Financial 0.1.4 testing records_test data_v2.zip`.
