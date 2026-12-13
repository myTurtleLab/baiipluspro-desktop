# PracCalc Financial (Law Sir)

A portable Windows desktop financial calculator with a two-line prompted display: TVM, cash flows (NPV, IRR, NFV), amortization, bonds, depreciation, statistics, interest conversion, breakeven, profit margin, percent change and dates. Offline, no account, no installer, no admin rights. PracCalc is a brand of Neo Time Consulting, used under licence.

## Status
Version 0.1.0 (2026-12-13): first build. 281 automated checks pass (see the test report in docs/). Not yet run on real Windows; see the known limitations in the spec.

## Download and run
1. Download `release/PracCalcFinancial-portable-win64-v0.1.0.zip`; right-click > Properties > Unblock.
2. Unzip, open `PracCalcFinancial`, double-click `run.bat`.

Needs Windows 10/11 64-bit with the Microsoft Edge WebView2 Runtime (built into Windows 11).

## How it is built
| Part | Where | Origin |
|---|---|---|
| Calculator engine, worksheets, LCD, keypad | `src/` | FinCalc 1.1.0 by He Ren (MIT), commit 26d7391; `dispatch.js`, `persist.js` added |
| Desktop host (Python + pywebview) | `praccalc_fin/` | owner's Sci-991CWUK 0.5.3 host |
| Page (faceplate, menu, themes, keyboard) | `praccalc_fin/ui/` | own |
| Module assembler | `praccalc_fin/assemble.py` | own (joins `src/` ES modules into the page; no server, no bundler) |

## Tests
`python tools/retest.py --coverage` runs every suite and writes a dated report in `build/`:
- T-UP: FinCalc's 130 tests, unchanged
- T-FRESH: freshtemp-labs/ba2plus-calculator's 82 tests rewritten as own key sequences
- T-OWN, T-HOST, T-UI: own engine, host and headless-page tests

Needs Node.js 20+ and `pip install -r requirements-dev.txt` (+ `playwright install chromium`, or Microsoft Edge on Windows).

## Build the portable zip
`python tools/build_portable.py` → `dist/PracCalcFinancial-portable-win64-v<version>.zip` (official python.org embeddable Python + pinned wheels).

## Feedback
GitHub Issues: please put "PracCalc Financial <version>" in the title.

(c) 2026 Law Sir. All rights reserved. Portions MIT – see THIRD-PARTY-NOTICES.txt.
