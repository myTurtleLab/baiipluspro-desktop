# PracCalc Financial – tests

Every automated test of PracCalc Financial lives in this folder. Results below are from version 0.1.4, run on 13 December 2026 (Linux, Node 22, Python 3.13, headless Chromium for the page).

## Results summary

| Suite | Folder / file | What it checks | Reference | Checks | Passed | Failed | Not applicable |
|---|---|---|---|---|---|---|---|
| T-UP | `*.test.js` (10 files) | Calculator engine and worksheets: TVM, NPV/IRR, amortization, dated bonds, depreciation, statistics, interest conversion, breakeven, profit, percent change, dates, scientific keys, key routing, worksheet flows, regressions | FinCalc 1.1.0's own tests (imrenhe/ba-ii-plus-emu, commit 26d7391), files unchanged | 130 | 130 | 0 | 0 |
| T-FRESH | `fresh/` | The 82 tests of freshtemp-labs/ba2plus-calculator, rewritten as key sequences on this app | freshtemp-labs/ba2plus-calculator, commit 1c77578 | 83 | 70 | 0 | 13 |
| T-OWN | `own/` | Saving and restoring the calculator's memory (every field checked), the key dispatcher, every key with and without 2ND | This app's specification | 10 | 10 | 0 | 0 |
| T-HOST | `host/` | Desktop host: settings and memory files (atomic, Unicode and bracket folder names), page assembly (desktop and web pages), links allowed to open, launcher, windows-on-screen rule, theme colours, upstream files unchanged | This app's specification; owner's common requirements | 49 | 49 | 0 | 0 |
| T-UI | `ui/` | The real page in headless Chromium: drawn LCD, mouse clicks, every PC key, typing, punctuation drawn as shapes, drawn colours in all 5 themes, right-click menu, Size slider click-to-change rule, copy/paste, saving and restoring, drag, resize, zoom | This app's specification | 23 | 23 | 0 | 0 |
| T-WEB | `web/` | The web version (the same build as myTurtleLab/baiipluspro-html), served over http://localhost: built from the current source, starts without errors, computes, menu without window-only items, Help/About dialogs, memory and theme kept in local storage across a reload (bad stored values refused), service worker installs and caches, fits and works by touch on a phone screen, the download file is the same calculator; full screen (Android menu item and back, installed full-screen and standalone modes, iPhone Add to Home Screen tip, iPhone Home Screen app, download file); the case grows taller on phone screens (369 × 721, 369 × 800, 412 × 915) and keeps its shape on a computer (1280 × 900) | This app's specification; PracCalc scientific 0.3.55 for the full-screen rule | 16 | 16 | 0 | 0 |
| **Total** | | | | **311** | **298** | **0** | **13** |

**Code coverage**

| Code | Lines | Branches |
|---|---|---|
| JavaScript `src/` (all Node suites) | 94.6 % | 86.2 % |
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
- **The calculator's guidebook examples:** planned for phase 2 (T-GUIDE).
- **Five behaviours to confirm on the physical calculator:** see `docs/PracCalc Financial physical calculator checks_write up_v1.md`.

## How to run
```
pip install -r requirements-dev.txt
playwright install chromium        # or use Microsoft Edge on Windows
python tools/retest.py --coverage   # needs Node.js 20 or later
```
This writes `build/retest-<version>-<date-time>/retest_report.md`, with one log per suite.

The full 0.1.4 run, including logs, scripts and data, is in `release/PracCalc Financial 0.1.4 testing records_test data_v1.zip` (earlier versions' are kept beside it).
