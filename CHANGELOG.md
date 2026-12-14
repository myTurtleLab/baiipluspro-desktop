# PracCalc Financial - version history

## 0.1.5 (2026-12-13) - follows the BA II Plus Professional guidebook
All 27 differences found by the guidebook tests (T-GUIDE) are fixed; every worked example in the
guidebook now gives the printed answer, key by key.
- Fixed (wrong answers or lost data): RCL with a TVM key overwrote that value, now it shows it;
  amortization BAL, PRN and INT now round as the calculator does (were cents out); percent change
  starts with #PD = 1 (gave Error 5); bond accrued interest shows without CPT.
- New: payback (PB), discounted payback (DPB), reinvestment rate (RI) and modified IRR (MOD) in the
  cash-flow worksheets; modified duration (DUR) in the bond worksheet; constant calculations (2ND K);
  European date and number formats; French depreciation methods SLF and DBF (with European formats);
  the day of the week with a computed date; the 2ND RAND label on the ÷ key.
- Changed to match the calculator: 2 decimals by default and after RESET (memory saved by 0.1.4 with
  the old default of 4 moves to 2); RESET shows RST 0.00; 2ND QUIT shows 0.00 and clears pending
  operations; FORMAT order DEC, angle, dates, separators, method; statistics method LIN by default and
  results in the guidebook order; EXP regression shows b of Y = a·b^X; scientific notation as
  mantissa, space, exponent; default dates 12-31-1990; down after RDV goes to YR and CPT on YR adds a
  year; down from an unentered cash flow reaches its frequency; 2ND xP/Y works inside worksheets;
  INV or 2ND HYP then the SIN, COS or TAN key works without 2ND; CLR WORK clears what the guidebook
  says in every worksheet; out-of-range entries give Errors 2, 3, 4 and 6 as listed on page 96;
  one-period bonds use simple interest; at most 32 cash flows.
- Checked: T-GUIDE 76 of 76 checks as printed (was 33 with 43 known defects); 22 new regression
  tests; FinCalc's 130 tests unchanged and passing; full retest.

## Tests after 0.1.4 (2026-12-13) - no app change
- New test suite T-GUIDE: every worked example of the BA II PLUS PROFESSIONAL Guidebook, key by key,
  and every feature it describes (80 cases). 25 of 35 examples give every printed answer; 75 of 101
  answers reached. 27 differences recorded (5 high: RCL with a TVM key overwrites it, amortization
  cents, no PB/DPB/MOD, bond AI and DUR, percent change #PD default). See
  docs/PracCalc Financial guidebook test report_write up_v1.md.

## 0.1.4 (2026-12-13) - full screen on phones (web version)
- Changed: installed from the web page, the app opens full screen, without the phone's status and
  navigation bars (swipe from the edge to show them), as in PracCalc scientific.
- New: menu item Full screen / Leave full screen where the browser allows it (Android Chrome, Samsung
  Internet, computers, the downloaded file); on iPhone it shows the Add to Home Screen steps instead.
- Changed: on a tall phone screen the case grows taller (by up to 30 %) and the keys share the extra
  height. Computers and the desktop app keep the same shape.
- New: Android and iPhone (Chrome) install steps in both README files.
- Checked: full retest; web tests 7 -> 16 (full screen, installed modes, iPhone tip, four screen sizes).
  No change to the calculator or the desktop window.

## 0.1.3 (2026-12-13) - repositories renamed
- Desktop repository renamed to myTurtleLab/baiipluspro-desktop (feedback: its GitHub Issues); web
  version published from myTurtleLab/baiipluspro-html at https://myturtlelab.github.io/baiipluspro-html/.
  Links in About, the menu, the README files and the web pages follow. No change to the calculator.

## 0.1.2 (2026-12-13) - web version moved to its own repository
- The web version is published from myTurtleLab/baiipluspro at https://myturtlelab.github.io/baiipluspro/
  (GitHub Pages from that repository's main branch); its download link and README follow.
- tools/build_web.py --out DIR writes the web files to any folder (the baiipluspro clone); the published
  folder also carries LICENSE.md and THIRD-PARTY-NOTICES.txt.
- This repository's Pages workflow now runs only by hand; web/ stays as the same build for the tests.
- No change to the calculator.

## 0.1.1 (2026-12-13) - web version
- New web version in web/, published on GitHub Pages (https://myturtlelab.github.io/baplusii-desktop/):
  installable page (manifest + service worker, works offline after the first visit) and one HTML file
  to download (praccalc-financial.html, with its SHA-256). Built by tools/build_web.py from the same
  source as the desktop app; workflow .github/workflows/pages.yml publishes it.
- Web page: settings and memory in the browser's local storage (checked field by field), Help and About
  in an in-page dialog, a menu button for touch screens, no window-only menu items.
- Both versions: o is now also ON/OFF (browsers keep F12).
- Tests: T-WEB (7) added; host tests for the web pages (1 more).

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
