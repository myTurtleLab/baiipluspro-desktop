# PracCalc Financial - version history

## 0.1.0 (2026-12-13) - first build
- Forked from FinCalc 1.1.0 by He Ren (imrenhe/ba-ii-plus-emu, commit 26d7391, MIT): the calculator
  engine, worksheets, LCD and keypad modules (src/), with its 130 tests kept byte-identical (tests/*.test.js).
- Desktop app: portable Windows package (signed python.exe, pywebview + Microsoft Edge WebView2), host
  reused from the owner's Sci-991CWUK 0.5.3: frameless case, drag, corner resize, right-click menu,
  keep on top, key click, size 45-250 %, single instance, windows-on-screen guard.
- Five themes (Original Night, Graphite Teal, Mist Light, Powder Blue, Royal Blue); every text 4.5:1.
- PC keyboard for all 44 keys; Ctrl+C copies the display, Ctrl+V pastes a number.
- The calculator's memory, TVM, settings and worksheets are kept between sessions (validated field by field).
- Click-to-change fields for the Size slider; small punctuation keys drawn as shapes.
- Tests: imrenhe's 130 (T-UP), freshtemp-labs' 82 rewritten as own cases (T-FRESH), own engine, host and
  page tests; see docs/ for the test report.
