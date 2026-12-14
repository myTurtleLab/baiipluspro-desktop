# PracCalc Financial – functional specification

Version 7 · 13 December 2026 · describes app version 0.1.5 (desktop and web) · Law Sir project · repositories myTurtleLab/baiipluspro-desktop (source, desktop) and myTurtleLab/baiipluspro-html (web)

Internal document: it names the reference device. User-facing text (About, Help, README, faceplate, themes) does not.

## 1. Version history

| Spec | App | Date | Change |
|---|---|---|---|
| 1 | 0.1.0 | 2026-12-13 | First build: fork of FinCalc 1.1.0 as a portable Windows desktop app; tests T-UP, T-FRESH, T-OWN, T-HOST, T-UI |
| 7 | 0.1.5 | 2026-12-13 | Guidebook fidelity: D-01 to D-27 fixed (Section 4A, FR-GDB-01..27); FinCalc's tests unchanged; profile 'pro' for the app; state.json adds appData, dateFormat, sepFormat with migration from 0.1.4; KL-01..05 closed; O-01, O-03, O-04 answered by the guidebook; O-10, O-11 added |
| 6 | 0.1.4 | 2026-12-13 | Tests only, no app change: T-GUIDE added (every worked example and described feature of the guidebook; 80 cases); 27 differences from the guidebook recorded as D-01 to D-27 (Section 11A); KL-01 to KL-05 now point to them; O-06 updated, O-09 added |
| 5 | 0.1.4 | 2026-12-13 | Web version: full screen as in PracCalc scientific (FR-WEB-13..15, new); taller case on tall phone screens (FR-WEB-10 amended); Android and iPhone install steps in both READMEs; T-WEB 16 checks |
| 4 | 0.1.3 | 2026-12-13 | Repositories renamed by the owner: baiipluspro-desktop (was baplusii-desktop) and baiipluspro-html (was baiipluspro); web address https://myturtlelab.github.io/baiipluspro-html/; links follow; no calculator change |
| 3 | 0.1.2 | 2026-12-13 | Web version published from its own repository myTurtleLab/baiipluspro (FR-WEB-02, -03 amended); no calculator change |
| 2 | 0.1.1 | 2026-12-13 | Web version (Section 5A, FR-WEB-01..12) on GitHub Pages; o is also ON/OFF; T-WEB; owner's naming exception for the public README and repository description (Section 8) |

## 2. Scope and non-goals

PracCalc Financial is a free, offline Windows desktop financial calculator. Its keys and two-line prompted worksheets follow the classic two-line financial calculator, which is internally the TI BA II Plus Professional (owner's decision, 13 Dec 2026). It is a fork of FinCalc 1.1.0 by He Ren (imrenhe/ba-ii-plus-emu, commit 26d7391, MIT).

**In scope (0.1.0):**
- the standard calculator with Chn/AOS, parentheses, scientific keys and memories 0–9;
- these worksheets: TVM, CF/NPV/IRR (with NFV), AMORT, BOND, DEPR, DATA/STAT, ICONV, BRKEVN, PROFIT, Δ%, DATE, P/Y, BGN, FORMAT, MEM and RESET;
- the desktop features listed in Section 5;
- the web version in Section 5A (from 0.1.1).

**Non-goals:**
- It is not exam-approved and does not claim to be.
- It does not reproduce the maker's trade dress, name or logo.
- It does not emulate the device's firmware.
- Sci-82's maths power-ups (graph, unit conversion, currency, Benford) are not carried over. {ASSUMPTION: they don't fit a financial calculator — from the plan of 13 Dec 2026}
- Planned for later (P2/P3, Section 12): exact fidelity items such as default DEC 2, the FORMAT date and separator settings, MIRR/PB/DPB/MOD DUR and 32-flow limits; the Memory and History windows; the Amortization schedule window with CSV export (approved 13 Dec 2026).

## 3. Architecture

| Layer | Files | Responsibility | Origin |
|---|---|---|---|
| Desktop host (Python 3.13) | `praccalc_fin/__main__.py`, `host.py`, `store.py`, `screens.py`, `version.py` | Window (pywebview + Edge WebView2), drag, corner resize, keep on top, single instance, settings and memory files, windows-on-screen guard, About/Help | Sci-991CWUK 0.5.3 (owner) |
| Page assembler | `praccalc_fin/assemble.py` | Joins the ES modules of `src/` into one inline classic script (no local server, no esbuild) | new |
| Page | `praccalc_fin/ui/index.html`, `faceplate.css`, `bridge.js`, `fieldguard.js`, `app.js`, `themes.json` | Faceplate, menu, themes, PC keyboard, copy/paste, saving, click-to-change fields | bridge from Sci-991CWUK; rest new |
| Engine (pure JS) | `src/engine/*.js`, `format.js`, `worksheets.js`, `state.js`, `dispatch.js`, `persist.js` | All calculator behaviour; no DOM, files or network | FinCalc 1.1.0; `dispatch.js` moved out of `main.js`; `persist.js` new |
| Display | `src/display.js`, `src/keypad.js` | The LCD and keypad DOM, drawn only from `Calculator.getDisplay()` | FinCalc 1.1.0 (unchanged) |

- **FR-ARC-01** (MUST) The engine MUST NOT read or write the DOM, storage or the host. It is tested in Node without a browser.
- **FR-ARC-02** (MUST) Every key press, from the mouse, the PC keyboard or a paste, goes through `press()` in `app.js`. That function plays the click, calls the dispatcher, catches any exception ("Internal error; the key was ignored.") and schedules a save.
- **FR-ARC-03** (MUST) `assemble.py` accepts only these forms:
  - `import {…} from './x.js'`
  - `export function/const/let/var/class`
  - `export {…}`
  
  Any other form, an import outside `src/` or an import cycle stops the build. The assembled bundle MUST give the same display as the modules for every T-FRESH sequence (test `test_bundle_gives_the_same_answers_as_the_modules`).
- **FR-ARC-04** (MUST) The page's Content Security Policy allows no external load: `default-src 'none'`, with inline script and style only.
- **FR-ARC-05** (MUST) Upstream test files stay byte-identical. The only changed upstream source is `main.js`; the new ones are `dispatch.js` and `persist.js` (checked by `tests/upstream_manifest.json`).

**Third-party runtime** (pinned in `requirements-lock.txt`, notices in `THIRD-PARTY-NOTICES.txt`):
- pywebview 6.2.1 (BSD-3), pythonnet 3.2.1 (MIT), clr_loader 0.3.1 (MIT), cffi 2.1.1 (MIT), pycparser 3.12 (BSD-3), bottle 0.13.5 (MIT), proxy_tools 0.1.0 (MIT), typing_extensions 4.16.0 (PSF).
- Microsoft WebView2 SDK, inside pywebview.
- **Reason:** the same runtime already used for Sci-991 and Sci-991CWUK. The engine stays the JavaScript that the upstream tests check.

## 4. Behaviour – calculator

- **FR-CALC-01** (MUST) The keys, the 2ND layer and the worksheets behave as FinCalc 1.1.0, verified by its 130 tests (T-UP), except where Section 4A follows the guidebook; FinCalc's tests run on FinCalc's defaults (profile 'fincalc') and still pass unchanged.
- **FR-CALC-02** (MUST) The 44 faceplate keys sit in 9 rows × 5 columns, with "=" spanning the last two rows of column 5 (FinCalc layout).
- **FR-CALC-03** (MUST) CPT then a TVM key computes it. A pending CPT, STO or RCL is cancelled by any key that cannot complete it (FinCalc `dispatch.js`).
- **FR-CALC-04** (MUST) Errors show "Error n" in the LCD ink colour (monochrome display), with the codes of the guidebook's table (p.96–97): 1 overflow or ÷0, 2 invalid argument, 3 too many parentheses or pending operations, 4 out of range, 5 no solution, 6 invalid date, 7 iteration limit or no payback.
- **FR-CALC-05** (MUST, amended in v7) The app creates the calculator with profile 'pro' (`src/profiles.js`): DEC 2, P/Y = C/Y = 1, END, Chn, DEG, US dates and separators, dates 12-31-1990, statistics LIN — the guidebook's defaults (pp. 4, 23, 54, 66, 77). RESET returns to these.

## 4A. Guidebook fidelity (from 0.1.5)

Reference: BA II PLUS PROFESSIONAL Guidebook (Texas Instruments, 2004), checked case by case by T-GUIDE. Each requirement fixes the difference of the same number in Section 11A.

- **FR-GDB-01** (MUST) Two decimals by default and after RESET (p.4). Memory saved by 0.1.4 or earlier with DEC 4 (the old default) opens with DEC 2; a DEC chosen in 0.1.5 or later is kept.
- **FR-GDB-02** (MUST) 2ND RESET ENTER shows RST 0.00, without "=" (p.6).
- **FR-GDB-03** (MUST) 2ND QUIT returns to the standard calculator showing 0.00 and drops pending operations (p.7). (CE|C with nothing to clear still leaves a worksheet, keeping a pending standard calculation, as FinCalc does.)
- **FR-GDB-04** (MUST) FORMAT fields in the guidebook order: DEC, angle (DEG/RAD), dates (US/Eur, label DATE), separators (US/Eur, label SEP), method (Chn/AOS) (p.4). European separators show 1.234,50; European dates are keyed DD.MMYY and shown dd-mm-yyyy. Copy turns them into a plain number.
- **FR-GDB-05** (MUST) 2ND CLR WORK in FORMAT restores the default formats (p.5).
- **FR-GDB-06** (MUST) RCL and a TVM key shows the stored value (standard calculator: with its label) and changes nothing; in a worksheet the value is offered for ENTER (p.24).
- **FR-GDB-07** (MUST) 2ND CLR WORK in the Memory worksheet clears all 10 memories (pp. 12, 82).
- **FR-GDB-08** (MUST) Constant calculations: 2ND K while keying "n op c" (before or after c) stores op c at "="; then "n =" repeats it. Forms + − × ÷ yˣ and +c%, −c% (pp. 13–14). Any key other than a digit, ".", +/−, → or "=" clears the constant.
- **FR-GDB-09** (MUST) x! only for integers 0–69, else Error 2; any result beyond ±9.9999999999999E99 is Error 1 (pp. 10, 96).
- **FR-GDB-10** (MUST) Scientific notation shows mantissa, a space, then the exponent, e.g. "1.00 20" (p.11).
- **FR-GDB-11** (MUST) More than 15 parenthesis levels or 8 pending operations is Error 3 (pp. 10, 96).
- **FR-GDB-12** (MUST) AMORT uses the guidebook's algorithm (p.87): balance from RND(PV), each period's interest RND(RND12(−i × bal)), payment RND(PMT), RND = display decimals; PRN = bal(P2) − bal(P1−1); INT = (P2 − P1 + 1) × RND(PMT) − PRN. BGN: the first payment carries no interest. CPT on P1 or P2 moves to the next range of the same length.
- **FR-GDB-13** (MUST) 2ND xP/Y inside a worksheet multiplies the display by P/Y, ready for ENTER (p.40).
- **FR-GDB-14** (MUST) 2ND CLR WORK resets P/Y and C/Y to 1 in the P/Y worksheet, and END in the BGN worksheet (p.23).
- **FR-GDB-15** (MUST) Range errors (p.96): DEC outside 0–9, P/Y or C/Y ≤ 0, P1/P2 outside 1–9,999, frequency outside 0.5–9,999, LIF ≤ 0 (non-integer for SYD/DB/DBX/DBF), M01 outside 1–13, CST or SAL < 0, YR not a positive integer, DB % ≤ 0, CPN < 0, RV or PRI ≤ 0, ICONV C/Y ≤ 0: Error 4; P2 < P1 or SAL > CST when the results are reached: Error 2; a date outside 1950–2049 keyed: Error 6; computed: Error 4; RDT on or before SDT: Error 6.
- **FR-GDB-16** (MUST) NPV worksheet: I, NPV, NFV, PB, DPB (CPT; no payback is Error 7). IRR worksheet: IRR, RI, MOD (MOD computes when shown, with I as finance rate and RI as reinvestment rate, formula p.88). CLR WORK: CF clears CF0 and the flows; NPV clears NPV, NFV, PB, DPB; IRR clears IRR, RI, MOD (p.42).
- **FR-GDB-17** (MUST) Down from the unentered next cash flow reaches its frequency; entering that frequency creates a zero cash flow (p.50). At most 32 cash flows C01–C32 (p.42).
- **FR-GDB-18** (MUST) Bond AI and DUR compute when shown (p.54). DUR = Macaulay duration measured against the quoted price PRI, ÷ (1 + Y/M) (pp. 90–91; the guidebook example gives 1.44). With one coupon period or less to redemption, price and duration use the guidebook's simple-interest formulas (pp. 89, 91). CLR WORK keeps the dates (p.57).
- **FR-GDB-19** (MUST) Depreciation: down after RDV returns to YR; CPT on YR adds one (p.61). Field order: method, DB % (DB, DBX, DBF), LIF, M01 (DT1 for SLF), CST, SAL, YR, DEP, RBV, RDV. CLR WORK keeps the method and DT1 (p.60).
- **FR-GDB-20** (MUST) SLF and DBF are offered only with European dates or separators (p.60). SLF prorates the first year by 30/360 days from DT1. DBF applies DB %/LIF, prorates the first year by whole months from the month of M01, switches to straight line over the whole years left when larger, and ends in year LIF. {ASSUMPTION: the guidebook gives no formula or example for SLF and DBF; these follow the French rules the methods are named after — to confirm on the physical calculator, O-11}
- **FR-GDB-21** (MUST) EXP regression is Y = a·bˣ; b is shown as that base (p.67).
- **FR-GDB-22** (MUST) Statistics methods in the order LIN, Ln, EXP, PWR, 1-V, default LIN (p.65–66); results in the order n, x̄, Sx, σx, ȳ, Sy, σy, a, b, r, X', Y', ΣX, ΣX², ΣY, ΣY², ΣXY (p.66). CLR WORK in DATA clears the data and keeps the method; in STAT it resets the method to LIN and keeps the data (p.66).
- **FR-GDB-23** (MUST) Percent change: #PD defaults to 1, also after CLR WORK (p.72).
- **FR-GDB-24** (MUST) Bond and Date default dates are 12-31-1990 (pp. 54, 77).
- **FR-GDB-25** (MUST) A computed DT1 or DT2 shows its three-letter day of the week until the user moves (p.77). CLR WORK in DATE keeps the dates and the day-count method (p.77). 360 cannot compute a date (p.77). ICONV CLR WORK keeps C/Y (p.75).
- **FR-GDB-26** (MUST) The ÷ key shows the 2ND legend RAND (RAND is 2ND ÷, as in FinCalc). {ASSUMPTION: the guidebook does not show where RAND is printed — to confirm on the physical calculator, O-10}
- **FR-GDB-27** (MUST) After INV or 2ND HYP, the keys under SIN, COS and TAN act as those functions without 2ND, as page 9 prints them (".2 INV SIN"); INV 2ND SIN still works. {ASSUMPTION: as printed; to confirm on the physical calculator, O-09}

## 5. Behaviour – desktop app

- **FR-HOST-01** (MUST) Frameless window in the shape of the case, 390 × 760 logical px at 100 %. It starts centred on the screen, at the saved size.
- **FR-HOST-06** (MUST) Dragging the case anywhere except a key, a grip or the menu moves the window (Windows cursor polling in physical pixels).
- **FR-HOST-18** (MUST) Dragging any of the four corner grips resizes from 45 % to 250 %. The shape is kept and the opposite corner stays put.
- **FR-HOST-19** (MUST) Keep on top uses `SetWindowPos(HWND_TOPMOST)`. It is remembered.
- **FR-HOST-20** (MUST) Single instance. A second start brings the first window forward, or says that another copy (perhaps an older version) is running.
- **FR-HOST-21** (MUST) Windows on screen (Common/Windows on screen requirements v2, WOS-01..05):
  - every 2 s the window is checked against the monitors' work areas;
  - an unreachable window moves to the middle of the primary screen, shrunk to fit with 24 px margins;
  - a reachable window is never moved.
- **FR-HOST-22** (MUST) The title bar text is "PracCalc Financial (0.1.0)". The taskbar identity is `LawSir.PracCalcFinancial`, with its own icon.
- **FR-HOST-23** (MUST) The downloaded-file mark is removed from the app's own .dll and .pyd files at start. The start-failure message names Unblock, WebView2, .NET and the log file.
- **FR-UI-01** (MUST) Own faceplate:
  - "PracCalc" and "FINANCIAL" at the top, an LCD in a bezel, and the keypad;
  - each key's 2ND legend is printed at the top of its cap;
  - small punctuation and arrows (÷ × − + = . ( ) ↑ ↓ →) are drawn as SVG shapes, not font text.
- **FR-UI-02** (MUST) Right-click, the Menu key or Shift+F10 opens the menu:
  - Help (F1), About, Website (pwc.hk), Report a problem (GitHub Issues);
  - Theme: five items with a ✓ on the current one;
  - Keep on top, Key click sound, Show PC keys;
  - Copy display (Ctrl+C), Paste a number (Ctrl+V);
  - a Size slider and Reset size (100 %);
  - Minimise and Exit.
  
  Arrow keys, Tab, Enter and Esc work in the menu.
- **FR-UI-03** (MUST) LCD indicators that are off are not drawn, like LCD segments.
- **FR-UI-05** (MUST) Themes: Original Night (default), Graphite Teal, Mist Light, Powder Blue and Royal Blue, defined only in `themes.json`. Every text colour reaches 4.5:1, checked on the data and on the drawn page.
- **FR-UI-06** (MUST) The lit LCD ink differs from the LCD background by CIEDE2000 ≥ 40 under deutan, then protan simulation. The 2ND legend is told apart from the main label by its place and size, not by colour alone.
- **FR-UI-20..25** (MUST) Click-to-change fields (Common/Click-to-change fields requirements v2, decisions D1–D3 of 29 Nov 2026), built as one document-level mechanism in `fieldguard.js`:
  - **Wheel without a click:** the wheel over an unclicked field never changes it.
  - **Arming:** a click arms the field. It shows bold text and a 2 px blue `#7FB0FF` outline, which reaches 3:1 on the menu.
  - **Disarming:** a click elsewhere, Tab, or the field closing disarms it.
  - **D1:** the keyboard is unchanged.
  - **D2:** read-only text is not a field.
  - **Today's only field:** the Size slider.
- **FR-KEY-01** (MUST) Every faceplate key has a PC key:

  | Keys | PC key |
  |---|---|
  | CPT, ENTER, ↑, ↓, ON/OFF | c, Enter, Up, Down, F12 |
  | 2ND, CF, NPV, IRR, → | s, F2, F3, F4, Backspace or Right |
  | N, I/Y, PV, PMT, FV | F5 to F9 |
  | %, √x, x², 1/x, ÷ | %, r, t, i, / |
  | INV, (, ), yˣ, × | v, (, ), ^, * |
  | LN, STO, RCL | l, m, k |
  | digits, −, +, = | 0–9, -, +, = |
  | CE\|C, ., +/− | Esc, ., n |

  Also: q is 2ND QUIT, F1 is Help, o is ON/OFF as well as F12 (from 0.1.1, because browsers keep F12). "Show PC keys" prints each key's PC key on its cap; the tooltip shows it too.
- **FR-CLP-01** (MUST) Ctrl+C copies the displayed number as plain text, without separators. With an error, OFF or a non-number on the display it says "Nothing to copy."
- **FR-CLP-02** (MUST) Ctrl+V types a pasted number as key presses:
  - spaces and commas are removed; a leading − becomes +/−;
  - it accepts one plain number of at most 10 digits;
  - anything else is refused with a message and types nothing;
  - the clipboard is read only on the user's paste.
- **FR-SND-01** (SHOULD) Key click sound (WebAudio, 12 ms), off by default.

## 5A. Web version (from 0.1.1)

- **FR-WEB-01** (MUST) The folder `web/` is built by `tools/build_web.py` from the same source as the desktop page (`host.build_html(..., web=...)`), with the same version number shown as "0.1.1 (web)". It is never edited by hand. The tests fail when `web/` differs from a fresh build.
- **FR-WEB-02** (MUST, amended in v3) The web files are written to `web/` (kept for the tests) and, with `--out`, to a clone of myTurtleLab/baiipluspro-html. They are:
  - `index.html`, the hosted page with a manifest and a service worker;
  - `praccalc-financial.html`, one file to download, with no manifest and no worker;
  - its `.sha256`;
  - `manifest.webmanifest`, `sw.js`, `icons/icon-180.png`, `icon-192.png`, `icon-512.png`, `.nojekyll` and `README.md`;
  - from v3, also `LICENSE.md` and `THIRD-PARTY-NOTICES.txt`, because the page contains FinCalc's MIT-licensed code.
- **FR-WEB-03** (MUST, amended in v3) The web version is published from its own repository, myTurtleLab/baiipluspro-html, at https://myturtlelab.github.io/baiipluspro-html/, using GitHub Pages from the main branch, root folder. One-time owner set-up in that repository: Settings > Pages > Source: Deploy from a branch, main, / (root). This repository's `.github/workflows/pages.yml` runs only by hand.
- **FR-WEB-04** (MUST) The service worker caches the page, manifest and icons under `praccalc-financial-<version>`. It answers from the cache first and deletes older caches on activation. It is registered only over https or on localhost.
- **FR-WEB-05** (MUST) The web Content Security Policy is the desktop one plus `img-src 'self' data:; manifest-src 'self'; worker-src 'self'` (hosted page only). No external script, style, font or image is loaded.
- **FR-WEB-06** (MUST) `webhost.js` answers the host API in the page:
  - settings go to `localStorage` key `praccalc-financial.settings.v1`, checked field by field;
  - the memory goes to `praccalc-financial.state.v1`, with schema 1 and at most 1 MB, then restored field by field by `persist.restore`;
  - nothing stored is ever executed.
- **FR-WEB-07** (MUST) Help and About open an in-page dialog. Close, Esc or Enter, or a click outside it, closes the dialog. Its text has 4.5:1 contrast. The About text states the web privacy: local storage on the device, and that GitHub Pages may log IP addresses.
- **FR-WEB-08** (MUST) The web menu leaves out Keep on top, Size, Minimise and Exit, and has no drag or corner grips. It adds "Download for offline use (one HTML file)" and "Windows desktop app". Links open only the app's own four addresses.
- **FR-WEB-09** (MUST) A menu button (three dots drawn as a shape) sits at the top right of the case for touch screens. Right-click and Shift+F10 also work.
- **FR-WEB-10** (MUST, amended in v5) The case is centred, at 97 % of the largest size that fits, but never more than 160 %, on a darker shade of the case colour. Taps work, and there is no double-tap zoom on keys. On a screen taller than the 390 × 760 shape (a phone, more so in full screen), the case grows in height to 98.5 % of the screen height, by at most 30 % (988 base pixels), when the gain is more than 3 %; the 9 keypad rows share the extra height, and the LCD and key widths stay as they are. A computer screen keeps the 390 × 760 shape. The desktop app is unchanged.
- **FR-WEB-11** (SHOULD) F-keys that a browser keeps for itself (for example F12) have keyboard or mouse alternatives; Help says so.
- **FR-WEB-12** (MUST) The calculator, keys, themes, copy/paste and click-to-change rules are the same as on the desktop (shared code).
- **FR-WEB-13** (MUST, new in v5) The manifest has `"id": "./"`, `"display": "fullscreen"` and `"display_override": ["fullscreen", "standalone"]`, so the app installed from the hosted page opens without the browser bar and without the phone's status and navigation bars (swipe from the edge shows them for a moment), where the browser supports it (Android Chrome). The 512 px icon is listed once as "any" and once as "maskable". Same as PracCalc scientific.
- **FR-WEB-14** (MUST, new in v5) Where the browser has the Fullscreen API (`document.fullscreenEnabled`: Android Chrome, Samsung Internet, computer browsers, also the downloaded file), the web menu has "Full screen", which calls `requestFullscreen({navigationUI: "hide"})` on the page; while in full screen it reads "Leave full screen". If the browser refuses, a toast says "This browser did not allow full screen." The item is left out when the installed app already opened in full-screen mode (`display-mode: fullscreen` with no full-screen element) and in an iPhone or iPad Home Screen app (`navigator.standalone`). Unlike PracCalc scientific, it is kept in an app installed in standalone mode (installed before 0.1.4, until the browser updates it), so that app can still hide its bars. Full screen is not restored on the next start: browsers allow it only after a tap.
- **FR-WEB-15** (MUST, new in v5) On iPhone and iPad browsers without the Fullscreen API, on the hosted page, the item "Full screen" opens a dialog "Full screen on iPhone" with the Add to Home Screen steps (Chrome or Safari: Share, Add to Home Screen, Add, open from the new icon) and a note that a Home Screen app keeps its own settings and memory.

## 6. Data and files

| File (data folder: `data\` beside the app, else `%LOCALAPPDATA%\PracCalcFinancial`, else `~/.praccalcfinancial`) | Contents |
|---|---|
| `settings.json` | scale, sound, onTop, pckeys, theme |
| `state.json` | schema 1: appData (2 from 0.1.5), mem[10], tvm, py, cy, begin, decimals, calcMode, angleMode, dateFormat, sepFormat, lastAnswer, data (every worksheet's data) |
| `praccalc_fin.log` | messages under pythonw.exe |

- **FR-DATA-01** (MUST) Writes are atomic: a temporary file, fsync, then replace.
- **FR-DATA-02** (MUST) The host validates settings field by field. It checks state for schema 1, a size of at most 1 MB, nesting of at most 40 levels and finite numbers.
- **FR-DATA-03** (MUST) Closing the window saves the memory. The page also saves 500 ms after each key.
- **FR-DATA-04..06** (MUST) `persist.restore()` checks every field against the defaults:
  - numbers must be finite; dates must be valid m/d/y between 1900 and 2099;
  - text settings must come from fixed lists; CF rows are capped at 32 and STAT rows at 999, and frequencies run 1–9,999;
  - numbers with a calculator range (#PD, LIF, M01, YR, DB %, CST, SAL, ICONV C/Y, P1, P2, RV) keep their default when out of range, so memory saved by 0.1.4 with #PD 0 opens with 1 (0.1.5);
  - anything invalid keeps its default, and unknown keys are dropped;
  - nothing loaded is ever executed.

## 7. Privacy

Offline: no account, analytics, ads or network calls. The browser opens only on Website or Report a problem, and only to those two exact addresses (`host.safe_link`). Data stays in the data folder.

## 8. About, identity and public wording

About shows:
- PracCalc Financial and the version; "Desktop financial calculator by Law Sir"; "PracCalc is a brand of Neo Time Consulting, used under licence.";
- the website https://pwc.hk/ and feedback through GitHub Issues (https://github.com/myTurtleLab/baiipluspro-desktop/issues, title "PracCalc Financial 0.1.0"), as the owner decided 13 Dec 2026;
- "as is", not exam-approved, not affiliated with any calculator maker;
- the privacy statement and "© 2026 Law Sir. All rights reserved.";
- the FinCalc MIT credit and the third-party list.

{GAP: GitHub Issues work for other people only while the repository is public}

The owner made an exception to the neutral-wording rule on 13 Dec 2026, for the public README and the GitHub repository description only:
- they may name the TI BA II Plus Professional and the CFA, FRM and CMA exams;
- they must carry a trademark and non-affiliation section.

The app's own texts (About, Help, faceplate, themes, web dialogs) stay neutral, as test `test_user_facing_text_names_no_maker_or_model` checks.

## 9. Tests

| Suite | Checks (0.1.0) | Reference |
|---|---|---|
| T-UP | 130 / 130 | FinCalc's own tests, unchanged |
| T-FRESH | 69 cases + 1 data check pass; 13 listed as not applicable; 0.1.5: key sequences follow the new DEPR and STAT field order, Int3 (negative SAL) replaced by the guidebook's Error 4 | freshtemp-labs/ba2plus-calculator @ 1c77578 (82 tests rewritten as own key sequences; no licence, so no code copied) |
| T-OWN | 32 / 32 (0.1.5) | persist, dispatcher, 22 regression tests for D-01..D-27 (tests/own/guide_fixes.test.js) |
| T-HOST | 49 / 49 | storage, assembly (desktop and web pages), links, launcher, screens, themes, upstream identity |
| T-UI | 24 / 24 (0.1.5) | the assembled page in headless Chromium; adds the drawn RST, RAND legend, European separators and scientific notation, and Copy of both |
| T-WEB | 16 / 16 (0.1.4) | web/ up to date, runs over http, menu, dialogs, local storage, service worker, phone screen, download file; full screen (Android, installed full-screen and standalone, iPhone tip, iPhone Home Screen app, download file); tall-screen case at 369 × 721, 369 × 800, 412 × 915 and 1280 × 900 |
| T-GUIDE | 76 pass, 0 known defect, 5 not applicable (0.1.5) | BA II PLUS PROFESSIONAL Guidebook: 35 worked examples key by key (101 of 101 printed answers, 452 of 452 displayed values), 35 described features, 5 workarounds; statistics against Anscombe (1973). Reports: guidebook test report v1 (0.1.4) and v2 (0.1.5) |

- **Known-defect cases:** a T-GUIDE case that differs from the guidebook because of a defect listed in Section 11A runs as "todo" (tests/guide/known_defects.json): it is shown in every run and does not fail it; any new difference fails the run.
- **Retest:** `python tools/retest.py --coverage` writes `build/retest-<version>-<time>/retest_report.md`.
- **Coverage (0.1.5):**
  - JavaScript `src/`: see the 0.1.5 test report (all Node suites, T-GUIDE included). `display.js` and `keypad.js` are counted, but they are tested through T-UI.
  - Python: 61 % in total; 90 % without the Windows-only launcher, whose window code is in the by-hand checklist.

## 10. Versioning

The version lives only in `praccalc_fin/version.py`. Each amendment raises the last number by 1. The portable zip is `PracCalcFinancial-portable-win64-v<version>.zip`. Each release adds its zip and a testing-records zip to `release/`, plus CHANGELOG notes.

## 11. Known defects and limitations

| ID | Severity | Item |
|---|---|---|
| KL-01 | closed in 0.1.5 | 2ND K (constant) is reserved (does nothing), as in FinCalc; see D-08 — fixed (Section 4A) |
| KL-02 | closed in 0.1.5 | Default is DEC 4; the Professional resets to DEC 2 (P2); see D-01 — fixed (Section 4A) |
| KL-03 | closed in 0.1.5 | FORMAT lacks the date (US/Eur) and separator (US/Eur) settings (P2); see D-04 — fixed (Section 4A) |
| KL-04 | closed in 0.1.5 | Professional items MOD (modified IRR), PB, DPB and bond DUR are not shown; there is no 32-flow limit (P2); see D-16, D-18 — fixed (Section 4A) |
| KL-05 | closed in 0.1.5 | Scientific notation shows as "1.0000e+20"; the guidebook (p.11) shows mantissa, space, exponent; see D-10 — fixed (Section 4A) |
| KL-07 | medium | The web version is not yet checked on real Safari (iOS) or Firefox; tested in headless Chromium only |
| KL-08 | medium until checked | Full screen and the taller case are tested in headless Chromium with simulated screens; not yet checked on a real Android phone (installed app and menu item) or iPhone (tip). An app installed before 0.1.4 keeps opening with the bars until Chrome updates it from the new manifest; removing and installing it again applies the change at once |
| KL-06 | high until checked | Not yet run on real Windows: start, drag, resize, keep on top, DPI scaling, icon, single instance, windows-on-screen guard, WebView2 load |

## 11A. Differences from the guidebook (found by T-GUIDE in 0.1.4, all fixed in 0.1.5)

Severity: high = a wrong or missing answer, or lost data; medium = a described feature that does not work as described; low = a display or error-message difference. All are fixed in 0.1.5 by FR-GDB-nn of the same number (Section 4A); T-GUIDE shows none open.

| ID | Severity | Guidebook pages | Difference (0.1.4) | Cause | Status |
|---|---|---|---|---|---|
| D-06 | high | 24 | RCL then a TVM key stores the displayed value in that variable (data lost) instead of showing it | dispatch.js cancels RCL on any non-digit key, so the TVM key then stores | fixed in 0.1.5 |
| D-12 | high | 24, 87 | AMORT BAL, PRN and INT differ from the calculator by cents (1 cent over 9 payments, 18 cents over 60) | engine/amort.js does not round PMT and each period's interest to the display decimals as the guidebook's algorithm does (p.87) | fixed in 0.1.5 |
| D-16 | high | 41-42, 49 | Cash flow: no PB and DPB (payback, discounted payback), no RI and MOD (modified IRR) | not in FinCalc 1.1.0 (phase P2 item) | fixed in 0.1.5 |
| D-18 | high | 54, 58 | Bond: AI shows 0.00 until CPT (it should compute when shown); no modified duration (DUR) | AI is an output computed on CPT only; DUR not in FinCalc 1.1.0 | fixed in 0.1.5 |
| D-23 | high | 72-74 | Percent change: #PD starts at 0, not 1, so %CH and NEW give Error 5 or a wrong value | worksheets.js delta.PD default 0 | fixed in 0.1.5 |
| D-01 | medium | 4, 5 | Default is 4 decimals, not 2; RESET returns to 4 | state.js sets decimals = 4 (from FinCalc 1.1.0) | fixed in 0.1.5 |
| D-04 | medium | 4 | FORMAT: order DEC, Chn, DEG instead of DEC, DEG, date, separator, Chn; no US/Eur date or separator setting | FORMAT worksheet has three fields only | fixed in 0.1.5 |
| D-07 | medium | 12, 82 | 2ND CLR WORK in the Memory worksheet does not clear the 10 memories | clearWork has no MEM case | fixed in 0.1.5 |
| D-08 | medium | 13-14 | Constant calculations (2ND K) not implemented | dispatch.js: 2ND % is reserved and does nothing | fixed in 0.1.5 |
| D-13 | medium | 40 | 2ND xP/Y does not work inside a worksheet (P2 = 5 xP/Y stays 5) | timesPY acts in standard mode only | fixed in 0.1.5 |
| D-14 | medium | 23 | 2ND CLR WORK does not reset P/Y and C/Y to 1, or BGN to END | clearWork has no PY or BGN case | fixed in 0.1.5 |
| D-17 | medium | 50 | Cash flow: down from an unentered C01 = 0 does not reach F01, so zero flows must be keyed as 0 ENTER | a cash-flow group is created only by ENTER | fixed in 0.1.5 |
| D-19 | medium | 61-62 | Depreciation: down after RDV goes to the method, not YR, and CPT on YR does not add a year | worksheet wraps to its first field; YR has no compute | fixed in 0.1.5 |
| D-21 | medium | 67 | Statistics EXP shows b as the growth exponent (0.07) instead of b in Y = a b^X (1.07) | statistics.js reports the slope of ln(Y) for EXP | fixed in 0.1.5 |
| D-02 | low | 6 | RESET ENTER does not show RST 0.00 | the reset confirm closes to a plain 0 display | fixed in 0.1.5 |
| D-03 | low | 26-40 | 2ND QUIT keeps the last number instead of showing 0.00 | quitWorksheet keeps the x register | fixed in 0.1.5 |
| D-05 | low | 5 | 2ND CLR WORK in FORMAT does not reset the formats | clearWork has no FORMAT case | fixed in 0.1.5 |
| D-09 | low | 10, 96 | 70! gives 1.20e+100 instead of Error 2; results beyond 9.9999999999999E99 are not Error 1 | no range checks on unary results | fixed in 0.1.5 |
| D-10 | low | 11 | Scientific notation shown as 1.00e+11 instead of mantissa, space, exponent | format.js uses toExponential | fixed in 0.1.5 |
| D-11 | low | 10, 96 | No Error 3 above 15 levels of parentheses | no depth limit | fixed in 0.1.5 |
| D-15 | low | 96 | Out-of-range entries are clamped or accepted instead of an error: DEC 10 (Error 4), P/Y = 0 (Error 4), P2 < P1 (Error 2), frequency over 9,999 (Error 4), salvage over cost (Error 2) | field setters clamp values | fixed in 0.1.5 |
| D-20 | low | 59 | Depreciation: French declining balance (DBF) not offered | not in FinCalc 1.1.0 | fixed in 0.1.5 |
| D-22 | low | 66 | Statistics: method after reset is 1-V, not LIN; sums come before a, b, r, X', Y' | field order and default from FinCalc 1.1.0 | fixed in 0.1.5 |
| D-24 | low | 54, 77 | Bond and Date default dates are 01-01-2020, not 12-31-1990 | defaults from FinCalc 1.1.0 | fixed in 0.1.5 |
| D-25 | low | 77 | A computed date shows no day of the week | date display has no weekday | fixed in 0.1.5 |
| D-26 | low | 8 | The 2ND RAND legend is not printed on the faceplate (RAND works as 2ND ÷) | keypad.js gives ÷ no 2nd label | fixed in 0.1.5 |
| D-27 | low (to confirm) | 9 | INV or 2ND HYP followed by the SIN, COS or TAN key without 2ND (as page 9 prints) gives ( ) yˣ, not the inverse or hyperbolic function; INV 2ND SIN works | INV and HYP do not make the next ( ) yˣ key act as SIN COS TAN; to confirm on the physical calculator (O-09) | fixed in 0.1.5 |

## 12. Assumptions and open items

| ID | Item | Owner |
|---|---|---|
| O-01 | Answered by the guidebook p.11 (mantissa, space, exponent), 0.1.5 | closed |
| O-02 | Error code for 10 ÷ 0 = and for overflow | physical check |
| O-03 | Answered by the guidebook p.96: SAL < 0 is Error 4, 0.1.5 | closed |
| O-04 | Answered by the guidebook pp. 4, 23: DEC 2, P/Y 1 after RESET, 0.1.5 | closed |
| O-05 | ENTER in the standard calculator (FinCalc: acts as =) | physical check |
| O-07 | Owner to switch on GitHub Pages in myTurtleLab/baiipluspro-html (Deploy from a branch: main, root) and give hylhk23 Write access | owner |
| O-08 | Owner to check on the Samsung A57: install from the hosted page, opens full screen; menu Full screen in Chrome; keys fill the height | owner |
| O-09 | Owner to check on the physical calculator: .2 INV SIN (no 2ND before SIN, as page 9 prints) gives 11.54, and .5 2ND HYP SIN gives 0.52 (FR-GDB-27, implemented as printed) | owner |
| O-10 | Owner to check on the physical calculator which key carries the RAND legend (the app prints it on ÷, where FinCalc has the function; FR-GDB-26) | owner |
| O-11 | Owner to check SLF and DBF on the physical calculator with European formats, e.g. cost 10,000, LIF 5, DB 175, M01 7: DBF year 1 = 1,750.00, year 4 = 1,742.81 in the app (FR-GDB-20) | owner |
| O-06 | T-GUIDE done (0.1.4); P2 guidebook fixes done (0.1.5). Next, P3: Memory, History, Amortization schedule window | owner go-ahead |

**Assumptions:**
- Click-to-change fields applies from the start (new app); its only field in 0.1.0 is the Size slider.
- The display name is "PracCalc Financial" (from the owner's "PracCalc (Financial)").
