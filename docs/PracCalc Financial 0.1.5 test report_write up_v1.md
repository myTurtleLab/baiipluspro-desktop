# PracCalc Financial 0.1.5 – test report

13 December 2026 · run on Linux, Node v22, Python 3.13, headless Chromium.

## Result
415 checks were run. 397 passed and 0 failed; 18 are not applicable; 0 known defects.

| Suite | Passed | Failed | Not applicable | Known defect |
|---|---|---|---|---|
| T-UP | 130 | 0 | 0 | 0 |
| T-FRESH | 70 | 0 | 13 | 0 |
| T-OWN | 32 | 0 | 0 | 0 |
| T-GUIDE | 76 | 0 | 5 | 0 |
| T-HOST | 49 | 0 | 0 | 0 |
| T-UI | 24 | 0 | 0 | 0 |
| T-WEB | 16 | 0 | 0 | 0 |
| **Total** | **397** | **0** | **18** | **0** |

Coverage: JavaScript `src/` 96.27 % lines, 89.62 % branches (all Node suites, T-GUIDE included); Python 61 % (the Windows-only launcher is checked by hand).

## What changed and what was checked
- **The 27 guidebook differences (D-01 to D-27) are fixed.** T-GUIDE: 35 of 35 worked examples, 101 of 101 printed answers, 452 of 452 displayed values, 35 of 35 described features (details: guidebook test report v2).
- **FinCalc's 130 tests unchanged:** the SHA-256 manifest check passes; the engine keeps FinCalc's defaults for `new Calculator()`, the app uses the guidebook's ('pro').
- **22 new regression tests** (tests/own/guide_fixes.test.js), one or more per defect, including cases the guidebook has no example for (one-period bond price 100.340513 by the p.89 formula; EXP fit of y = 2·3ˣ; French schedules; persistence migration from 0.1.4).
- **What the page draws** (T-UI): RST 0.00 without "=", the RAND legend on ÷, "1.00 20", "1.234,50", and Copy giving 1.00E20 and 1234.50.
- **Older tests updated for intended changes:** T-UI and T-WEB read 2 decimals; T-FRESH key sequences follow the new DEPR and STAT field order (answers unchanged); freshtemp Int3 (negative salvage) is replaced by the guidebook's Error 4; the T-OWN "silent 2ND key" list loses QUIT and K, which now act.
- **Memory from 0.1.4:** opens with DEC 2 where it had the old default 4, and #PD 1 where it had 0; checked in T-OWN.

## Not covered
Real Windows (KL-06); a real Android phone and iPhone (KL-08); Safari and Firefox (KL-07); the three behaviours to confirm on the physical calculator (O-09, O-10, O-11); the physical-calculator checks O-02 and O-05.

## Packages
| File | Size (bytes) | SHA-256 |
|---|---|---|
| PracCalcFinancial-portable-win64-v0.1.5.zip | 12661471 | 4ad067e8ec9cfb1b2646903819464280dce9284ff94a54e978dccc564d009ddb |
| praccalc-financial.html (web download) | 182198 | e65d777023456734e2e9bfdb19a46eee877dea541bf32917cfedf26826078a15 |
