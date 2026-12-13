# PracCalc Financial – functional specification

Version 5 · 13 December 2026 · describes app version 0.1.4 (desktop and web) · Law Sir project · repositories myTurtleLab/baiipluspro-desktop (source, desktop) and myTurtleLab/baiipluspro-html (web)

Internal document: it names the reference device. User-facing text (About, Help, README, faceplate, themes) does not.

## 1. Version history

| Spec | App | Date | Change |
|---|---|---|---|
| 1 | 0.1.0 | 2026-12-13 | First build: fork of FinCalc 1.1.0 as a portable Windows desktop app; tests T-UP, T-FRESH, T-OWN, T-HOST, T-UI |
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

- **FR-CALC-01** (MUST) The keys, the 2ND layer and the worksheets behave as FinCalc 1.1.0, verified by its 130 tests (T-UP).
- **FR-CALC-02** (MUST) The 44 faceplate keys sit in 9 rows × 5 columns, with "=" spanning the last two rows of column 5 (FinCalc layout).
- **FR-CALC-03** (MUST) CPT then a TVM key computes it. A pending CPT, STO or RCL is cancelled by any key that cannot complete it (FinCalc `dispatch.js`).
- **FR-CALC-04** (MUST) Errors show "Error n" in the LCD ink colour (monochrome display). The codes used are 1 (overflow, ÷0), 4 (bad life), 5 (no solution: IRR without a sign change, TVM) and 6 (invalid date). {GAP: the device's code for ÷0 not confirmed – O-02}
- **FR-CALC-05** (SHOULD) Defaults are FinCalc's in 0.1.0: DEC 4, P/Y = C/Y = 1, END, Chn, DEG. The Professional's DEC default of 2 is an open item for P2 (O-04).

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
| `state.json` | schema 1: mem[10], tvm, py, cy, begin, decimals, calcMode, angleMode, lastAnswer, data (every worksheet's data) |
| `praccalc_fin.log` | messages under pythonw.exe |

- **FR-DATA-01** (MUST) Writes are atomic: a temporary file, fsync, then replace.
- **FR-DATA-02** (MUST) The host validates settings field by field. It checks state for schema 1, a size of at most 1 MB, nesting of at most 40 levels and finite numbers.
- **FR-DATA-03** (MUST) Closing the window saves the memory. The page also saves 500 ms after each key.
- **FR-DATA-04..06** (MUST) `persist.restore()` checks every field against the defaults:
  - numbers must be finite; dates must be valid m/d/y between 1900 and 2099;
  - text settings must come from fixed lists; CF and STAT rows are capped at 999, and frequencies run 0–9999;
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
| T-FRESH | 69 cases + 1 data check pass; 13 listed as not applicable | freshtemp-labs/ba2plus-calculator @ 1c77578 (82 tests rewritten as own key sequences; no licence, so no code copied) |
| T-OWN | 10 / 10 | persist, dispatcher |
| T-HOST | 49 / 49 | storage, assembly (desktop and web pages), links, launcher, screens, themes, upstream identity |
| T-UI | 23 / 23 | the assembled page in headless Chromium |
| T-WEB | 16 / 16 (0.1.4) | web/ up to date, runs over http, menu, dialogs, local storage, service worker, phone screen, download file; full screen (Android, installed full-screen and standalone, iPhone tip, iPhone Home Screen app, download file); tall-screen case at 369 × 721, 369 × 800, 412 × 915 and 1280 × 900 |

- **Retest:** `python tools/retest.py --coverage` writes `build/retest-<version>-<time>/retest_report.md`.
- **Coverage (0.1.1):**
  - JavaScript `src/`: 94.6 % lines, 86.2 % branches. `display.js` and `keypad.js` are counted, but they are tested through T-UI.
  - Python: 61 % in total; 90 % without the Windows-only launcher, whose window code is in the by-hand checklist.

## 10. Versioning

The version lives only in `praccalc_fin/version.py`. Each amendment raises the last number by 1. The portable zip is `PracCalcFinancial-portable-win64-v<version>.zip`. Each release adds its zip and a testing-records zip to `release/`, plus CHANGELOG notes.

## 11. Known defects and limitations

| ID | Severity | Item |
|---|---|---|
| KL-01 | low | 2ND K (constant) is reserved (does nothing), as in FinCalc |
| KL-02 | medium | Defaults are DEC 4 and P/Y 1; the Professional resets to DEC 2 (P2) |
| KL-03 | medium | FORMAT lacks the date (US/Eur) and separator (US/Eur) settings (P2) |
| KL-04 | medium | Professional items MIRR, PB, DPB and MOD DUR are not shown; there is no 32-flow limit (P2) |
| KL-05 | low | Scientific notation shows as "1.0000e+20"; the device's look is to be checked (O-01) |
| KL-07 | medium | The web version is not yet checked on real Safari (iOS) or Firefox; tested in headless Chromium only |
| KL-08 | medium until checked | Full screen and the taller case are tested in headless Chromium with simulated screens; not yet checked on a real Android phone (installed app and menu item) or iPhone (tip). An app installed before 0.1.4 keeps opening with the bars until Chrome updates it from the new manifest; removing and installing it again applies the change at once |
| KL-06 | high until checked | Not yet run on real Windows: start, drag, resize, keep on top, DPI scaling, icon, single instance, windows-on-screen guard, WebView2 load |

## 12. Assumptions and open items

| ID | Item | Owner |
|---|---|---|
| O-01 | How the device shows 10^20 and 10^-10 | physical check |
| O-02 | Error code for 10 ÷ 0 = and for overflow | physical check |
| O-03 | Does DEPR accept a negative SAL? | physical check |
| O-04 | Model and defaults after RESET (DEC, P/Y) on the owner's unit | physical check |
| O-05 | ENTER in the standard calculator (FinCalc: acts as =) | physical check |
| O-07 | Owner to switch on GitHub Pages in myTurtleLab/baiipluspro-html (Deploy from a branch: main, root) and give hylhk23 Write access | owner |
| O-08 | Owner to check on the Samsung A57: install from the hosted page, opens full screen; menu Full screen in Chrome; keys fill the height | owner |
| O-06 | Phase P2 (fidelity against the guidebook, T-GUIDE) and P3 (Memory, History, Amortization schedule window) | owner go-ahead |

**Assumptions:**
- Click-to-change fields applies from the start (new app); its only field in 0.1.0 is the Size slider.
- The display name is "PracCalc Financial" (from the owner's "PracCalc (Financial)").
