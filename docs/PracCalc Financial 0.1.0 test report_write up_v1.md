# PracCalc Financial 0.1.0 – test report

13 December 2026 · run on Linux (headless Chromium for the page) · Node v22.23.5 · Python 3.13.18

## Result

281 checks run: 281 passed, 0 failed. 13 freshtemp tests are not applicable (listed below). No known defect found by the suites; known limitations KL-01 to KL-06 are in the spec.

| Suite | What it checks | Passed | Failed | Skipped | Reference |
|---|---|---|---|---|---|
| T-UP | imrenhe's own tests, files byte-identical (SHA-256 manifest) | 130 | 0 | 0 | FinCalc 1.1.0, commit 26d7391 |
| T-FRESH | freshtemp-labs' 82 tests rewritten as this app's key sequences | 70 | 0 | 13 | ba2plus-calculator, commit 1c77578 |
| T-OWN | memory save/restore validation, the dispatcher, every key with and without 2ND | 10 | 0 | 0 | spec FR-DATA, FR-CALC |
| T-HOST | storage, page assembly, links, launcher, screens rule, themes, upstream identity | 48 | 0 | 0 | spec FR-HOST, FR-UI, Common/ requirements |
| T-UI | the assembled page in headless Chromium: drawn LCD, keys, every PC key, menu, drawn colours, Size slider, copy/paste, saving, drag, zoom | 23 | 0 | 0 | spec |

## T-FRESH in detail

The source repository has no licence, so no code was copied: each of its 82 tests was rewritten as a key sequence on this app, with the source test's name and expected answer recorded (`tests/fresh/freshtemp_cases.json`).

| Group | Count | Result |
|---|---|---|
| Calculation cases (TVM, bond, CF/NPV/IRR, depreciation, statistics, ICONV, date, arithmetic) | 56 | 56 passed, within the source's tolerance, both as the stored value and as the number the display shows |
| Tests of the source's code that match the device (÷0, large/small numbers, negative salvage, bond per 100, CLR TVM, BGN, FV display, pending operator, chain) | 10 | 10 passed |
| Tests that contradict the device, replaced by device behaviour (∞ → Error; IRR of one flow → Error 5; P/Y toggle → P/Y typed in) | 3 | 3 passed |
| Tests of the source's own helpers (formatter strings, date-string parsing, internal defaults, unknown operator) | 13 | not applicable; reasons in the data file |

Input translations (device way of working): TVM3 and TVM12 enter N in years with P/Y 12 → `30 2ND xP/Y N`; the 8 bond cases price without dates → BOND worksheet with dates exactly N years apart, RV 100, price × 10.
Source error logged: Date3 is named "366 days" but expects 365, which is right (1 Jan – 31 Dec 2024).
A sample of 8 calculation cases is also clicked key by key on the drawn faceplate (T-UI), with the LCD label and number checked.

## Coverage

| Code | Lines | Branches |
|---|---|---|
| JavaScript `src/` (c8, Node suites) | 94.6 % | 86.2 % |
| Python `praccalc_fin/` (coverage.py) | 59 % (90 % without the Windows-only launcher) | – |

Feature coverage: all 44 keys pressed with and without 2ND; every key's PC key; all 5 themes' drawn text colours; every worksheet reached by T-UP and T-FRESH; settings BGN/END, P/Y 1 and 12, Chn (AOS by T-UP), DEC 2 and 4, ACT and 30/360.

## Checked against the reference vs assumptions

- **Against published answers:** FinCalc's known-answer tests and freshtemp's CFA-style cases (both third-party; values re-checked by closed-form formulas in T-FRESH's pre-check).
- **Not yet against the device:** the guidebook examples (T-GUIDE, phase P2) and the open items O-01 to O-05, for which key-by-key steps are in "PracCalc Financial physical calculator checks_write up_v1.md".
- **Not tested here (needs real Windows):** the WebView2 window, drag, corner resize, keep on top, DPI, taskbar icon, single instance, the windows-on-screen guard on real monitors, create-shortcut.bat.

## Package

`PracCalcFinancial-portable-win64-v0.1.0.zip` – 12,645,637 bytes, SHA-256 cc0c4360c5a85877cf0f8e1faa8883759c54372680798b93d0134782d6c0e742.
Static checks passed: the only .exe files are python.exe and pythonw.exe, signed by the Python Software Foundation; the standard-library modules the app imports are present. The page was assembled and run from the unzipped package.

## Retest

`python tools/retest.py --coverage` (Node 20+, `pip install -r requirements-dev.txt`, `playwright install chromium` or Microsoft Edge on Windows).
