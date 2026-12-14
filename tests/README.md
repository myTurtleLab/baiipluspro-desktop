# PracCalc Financial – tests

Every automated test of PracCalc Financial lives in this folder. Results below are from version 0.1.5, run on 13 December 2026 (Linux, Node 22, Python 3.13, headless Chromium for the page).

## Results summary

| Suite | Folder / file | What it checks | Reference | Checks | Passed | Failed | Not applicable | Known defect |
|---|---|---|---|---|---|---|---|---|
| T-UP | `*.test.js` (10 files) | Calculator engine and worksheets: TVM, NPV/IRR, amortization, dated bonds, depreciation, statistics, interest conversion, breakeven, profit, percent change, dates, scientific keys, key routing, worksheet flows, regressions | FinCalc 1.1.0's own tests (imrenhe/ba-ii-plus-emu, commit 26d7391), files unchanged | 130 | 130 | 0 | 0 | 0 |
| T-FRESH | `fresh/` | The 82 tests of freshtemp-labs/ba2plus-calculator, rewritten as key sequences on this app | freshtemp-labs/ba2plus-calculator, commit 1c77578 | 83 | 70 | 0 | 13 | 0 |
| T-OWN | `own/` | Saving and restoring the calculator's memory (every field checked), the key dispatcher, every key with and without 2ND; 22 regression tests for the guidebook fixes D-01 to D-27 (`own/guide_fixes.test.js`) | This app's specification | 32 | 32 | 0 | 0 | 0 |
| T-GUIDE | `guide/` | Every worked example of the BA II PLUS PROFESSIONAL Guidebook (35), pressed key by key, with each display compared with the page; every feature it describes without an example (35: formats, memories, constants, errors, regressions, depreciation methods, bond yield, dates); 5 workarounds for open defects | BA II PLUS PROFESSIONAL Guidebook (Texas Instruments, 2004); Anscombe (1973) for statistics | 81 | 76 | 0 | 5 | 0 |
| T-HOST | `host/` | Desktop host: settings and memory files (atomic, Unicode and bracket folder names), page assembly (desktop and web pages), links allowed to open, launcher, windows-on-screen rule, theme colours, upstream files unchanged | This app's specification; owner's common requirements | 49 | 49 | 0 | 0 | 0 |
| T-UI | `ui/` | The real page in headless Chromium: drawn LCD, mouse clicks, every PC key, typing, punctuation drawn as shapes, drawn colours in all 5 themes, right-click menu, Size slider click-to-change rule, copy/paste, saving and restoring, drag, resize, zoom | This app's specification | 24 | 24 | 0 | 0 | 0 |
| T-WEB | `web/` | The web version (the same build as myTurtleLab/baiipluspro-html), served over http://localhost: built from the current source, starts without errors, computes, menu without window-only items, Help/About dialogs, memory and theme kept in local storage across a reload (bad stored values refused), service worker installs and caches, fits and works by touch on a phone screen, the download file is the same calculator; full screen (Android menu item and back, installed full-screen and standalone modes, iPhone Add to Home Screen tip, iPhone Home Screen app, download file); the case grows taller on phone screens (369 × 721, 369 × 800, 412 × 915) and keeps its shape on a computer (1280 × 900) | This app's specification; PracCalc scientific 0.3.55 for the full-screen rule | 16 | 16 | 0 | 0 | 0 |
| **Total** | | | | **415** | **397** | **0** | **18** | **0** |

**Code coverage**

| Code | Lines | Branches |
|---|---|---|
| JavaScript `src/` (all Node suites) | 96.27 % | 89.62 % |
| Python `praccalc_fin/` | 61 % overall; 90 % without the Windows-only launcher | – |

## What each suite does

### T-UP – upstream tests, unchanged
The 130 tests that came with FinCalc 1.1.0. They are kept byte for byte: `upstream_manifest.json` holds their SHA-256 values, and `host/test_assemble_themes_upstream.py` checks them on every run. They test the same JavaScript modules that the app ships.

### T-FRESH – freshtemp-labs cases, rewritten
The source repository has no licence, so none of its code is copied. Each of its 82 tests is rewritten as a key sequence on this app. The source test's name, its expected answer and its tolerance are recorded for each one in `fresh/freshtemp_cases.json`, which is made by `tools/make_fresh_cases.py`. Each case presses keys on a fresh calculator, then checks two things: the stored value, and the label and number the display shows.

| Group | Count | Result | Notes |
|---|---|---|---|
| Calculation cases | 56 | 56 passed | TVM (12), bonds (8), cash flow NPV/IRR (7), depreciation (6), statistics (8), interest conversion (4), dates (6), arithmetic (5) |
| Tests of the source's code that match the device | 10 | 10 passed | ÷0 error, large and small numbers, negative salvage, bond priced per 100, CLR TVM, BGN on/off, FV display, pending operator, chain calculation |
| Tests that contradict the device, replaced by device behaviour | 3 | 3 passed | Overflow shows an error, not ∞; IRR with no change of sign shows Error 5, not 10 %; P/Y is typed in (and sets C/Y), not toggled between 1 and 12 |
| Tests of the source's own helper functions | 13 | not applicable | Text formatting, date-string parsing and internal defaults that cannot be reached from the keypad; each reason is in the data file |

These inputs are translated to the device's way of working:
- TVM3 and TVM12 enter N in years with P/Y 12. On the device, N is the number of payments: `30 2ND xP/Y N` = 360.
- The 8 bond cases price a bond without dates. On the device they use the BOND worksheet with dates exactly N years apart, RV 100, and the price × 10.

One error in the source is logged: Date3 is named "366 days" but expects 365. 365 is correct, because 1 Jan to 31 Dec 2024 is 365 days apart.

### T-OWN – own engine tests
- `own/persist.test.js`:
  - the memory round trip keeps memories, TVM, P/Y, BGN, FORMAT, cash flows, statistics and the last answer;
  - junk, a wrong schema and bad fields fall back to defaults field by field;
  - rows are capped;
  - a restored calculator still computes.
- `own/dispatch.test.js`:
  - there are 44 keys;
  - every key, with and without 2ND, runs without an exception;
  - every 2ND legend acts;
  - ON/OFF sleeps and wakes.

### T-GUIDE – the guidebook, example by example
`guide/guide_cases.js` holds 80 cases, each with the guidebook page:
- **35 worked examples:** every "To / Press / Display" table in the guidebook. The keys are the ones printed, and after each step the label and number the display shows are compared with the page. Each example also lists the guidebook's answers (101 values in all), which the report counts separately.
- **35 features:** things the guidebook describes without an example (formats, memory arithmetic, constants, error messages, the five statistics methods, SYD, DB and DBX depreciation, bond yield, date from days). The expected values come from the guidebook's own rules and formulas (appendix pp. 85–95), or for statistics from Anscombe's published data set I (The American Statistician, 1973). The other values were computed separately in Python.
- **5 workarounds:** another way to reach the guidebook's answer while a defect is open.
- **5 not applicable:** automatic power down, hard reset, Errors 7 and 8, battery, press-and-hold scrolling.

Each case runs on a calculator created as the app creates it (the Professional defaults). The guidebook assumes two decimals (p.5), so each case also sets DEC 2 with the keys first.

Field order the guidebook does not fix: some feature cases use `GOTO:<field>`, `FIND:<setting>` and `SETTO:<option>`, which press ↓ or 2ND SET until that field or option shows, as the guidebook's own steps say ("press ↓ until YLD appears"). The field order itself is checked in separate cases (G1-06, G6-05).

Differences from the guidebook are recorded in `guide/known_defects.json` with their pages, severity and cause. Version 0.1.4 had 27 (D-01 to D-27); all are fixed in 0.1.5, so the list of open cases is empty and every case must pass. A case with a newly recorded defect would run as "todo", visible without failing the run. Any other difference fails the run. `tools/guide_report.mjs` writes the case-by-case results; `retest.py` runs it into `build/retest-…/guide/`. The write-ups are `docs/PracCalc Financial guidebook test report_write up_v1.md` (0.1.4, 27 differences found) and `_v2.md` (0.1.5, all fixed).

### T-HOST – desktop host tests (pytest)
- `host/test_store_host.py`:
  - settings and memory validation, atomic writes, and Unicode / `[ ]` folder names;
  - page assembly: no external loads, and saved data cannot break out of the script;
  - only the app's own two links can open;
  - the About text names no calculator maker or model.
- `host/test_screens.py`: the windows-on-screen rule, tests T1–T5.
- `host/test_launcher.py`:
  - corner-resize maths and the window outline;
  - downloaded-file marks are removed only inside the app;
  - the log under pythonw.exe.
- `host/test_assemble_themes_upstream.py`:
  - the module assembler refuses unsupported forms;
  - the joined script gives the same display as the modules for all T-FRESH sequences;
  - every theme colour reaches 4.5:1 and passes the red/green colour-vision checks;
  - the upstream files are unchanged.

### T-UI – the page in headless Chromium (pytest + Playwright)
`ui/test_page.py` builds the page exactly as the app does and checks what it draws:
- the LCD after mouse clicks;
- 8 T-FRESH cases clicked key by key on the faceplate;
- all 44 PC keys;
- the punctuation keys drawn as shapes;
- the text colours measured on screen in all 5 themes;
- the menu and changing theme;
- the Size slider changing with the wheel only after a click, with its blue outline found in a screenshot;
- copy and paste;
- memory saved and restored;
- drag, corner resize and zoom.

### T-WEB – the web version (pytest + Playwright)
`web/test_web.py` serves `web/` on localhost and checks:
- that `web/` matches a fresh `tools/build_web.py` build;
- the files: manifest, service worker, icons, and the checksum of the download file;
- a TVM calculation by keyboard;
- that the menu has no desktop-only items;
- the About and Help dialogs;
- that memory and theme are kept across a reload, and bad stored values are refused;
- that the service worker installs and caches the page;
- a phone-sized screen with taps;
- that the single download file works on its own.

## Not covered by these tests
- **Real Windows:** the WebView2 window, drag, corner resize, keep on top, display scaling, taskbar icon, single instance and the windows-on-screen guard on real monitors. These are checked by hand on a Windows PC.
- **Behaviours to confirm on the physical calculator:** in `docs/PracCalc Financial physical calculator checks_write up_v1.md`, and three the guidebook does not settle: the page 9 trigonometry keys (O-09), where RAND is printed (O-10), the French depreciation methods (O-11).

## How to run
```
pip install -r requirements-dev.txt
playwright install chromium        # or use Microsoft Edge on Windows
python tools/retest.py --coverage   # needs Node.js 20 or later
```
This writes `build/retest-<version>-<date-time>/retest_report.md`, with one log per suite.

The full 0.1.5 run, including logs, scripts and data, is in `release/PracCalc Financial 0.1.5 testing records_test data_v1.zip` (earlier versions' are kept beside it).
