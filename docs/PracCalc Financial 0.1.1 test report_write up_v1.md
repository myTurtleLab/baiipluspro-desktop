# PracCalc Financial 0.1.1 – test report

13 December 2026 · desktop app and web version · run on Linux, with Node v22.23.5, Python 3.13.18 and headless Chromium.

## Result
302 checks were run. 289 passed and 0 failed; 13 freshtemp tests are not applicable (the same ones as in 0.1.0).

| Suite | What it checks | Passed | Failed | Not applicable |
|---|---|---|---|---|
| T-UP | imrenhe's tests, files unchanged | 130 | 0 | 0 |
| T-FRESH | freshtemp-labs' 82 tests, rewritten as key sequences | 70 | 0 | 13 |
| T-OWN | memory save/restore, the dispatcher, every key | 10 | 0 | 0 |
| T-HOST | storage, page assembly (desktop and web pages), links, launcher, screens, themes, upstream identity | 49 | 0 | 0 |
| T-UI | the desktop page in headless Chromium | 23 | 0 | 0 |
| T-WEB | the web version, served over http://localhost | 7 | 0 | 0 |
| **Total** | | **289** | **0** | **13** |

**Coverage:**
- JavaScript `src/`: 94.6 % lines, 86.2 % branches.
- Python: 61 %, or 90 % without the Windows-only launcher.

## What changed and what was checked
- **New web version** (spec v2, Section 5A). T-WEB checks:
  - `web/` equals a fresh build;
  - the files, manifest, service worker and checksum;
  - a TVM calculation;
  - that the menu has no desktop-only items;
  - the About and Help dialogs;
  - that memory and theme survive a reload, and bad stored values are refused;
  - that the service worker caches the page;
  - phone-sized taps;
  - that the single download file works offline from disk.
- **o as ON/OFF:** all 44 PC keys are still checked in T-UI. The new key is covered by the key map, and the web Help names it.
- **Desktop behaviour unchanged:** T-UI 23/23 and T-HOST pass. The desktop-only menu items are present on the desktop page and absent on the web page.

## Not covered
- Real Windows for the desktop app (KL-06).
- Real Safari on iOS and Firefox for the web version (KL-07).
- The live GitHub Pages address, until you switch on Pages (O-07).
- The guidebook examples (phase 2) and the physical-calculator checks O-01 to O-05.

## Packages
| File | Size (bytes) | SHA-256 |
|---|---|---|
| PracCalcFinancial-portable-win64-v0.1.1.zip | 12650797 | 2df28bbde32940e42519778e5cc9ec07a7c2a5b79a4cd142fa655320304a3bdd |
| web/praccalc-financial.html | 155906 | 06a30b4659b8d5ecf62c5413da7692277cde45e89f2794c129a7d8e4d7141db8 |
