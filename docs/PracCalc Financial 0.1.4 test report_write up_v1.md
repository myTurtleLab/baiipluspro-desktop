# PracCalc Financial 0.1.4 – test report

13 December 2026 · run on Linux, with Node v22.23.5, Python 3.13.18 and headless Chromium.

## Result
311 checks were run. 298 passed and 0 failed; 13 freshtemp tests are not applicable (unchanged).

| Suite | Passed | Failed | Not applicable |
|---|---|---|---|
| T-UP | 130 | 0 | 0 |
| T-FRESH | 70 | 0 | 13 |
| T-OWN | 10 | 0 | 0 |
| T-HOST | 49 | 0 | 0 |
| T-UI | 23 | 0 | 0 |
| T-WEB | 16 | 0 | 0 |
| **Total** | **298** | **0** | **13** |

Coverage: JavaScript `src/` 94.6 % lines, 86.2 % branches (unchanged; the change is in the page code, covered by T-WEB).

## What changed and what was checked
- **Full screen (FR-WEB-13..15), checked against PracCalc scientific 0.3.55 (myTurtleLab/sci50-html: its manifest and its menu rule):**
  - manifest has `display: fullscreen`, `display_override [fullscreen, standalone]`, `id`, and separate "any" and "maskable" icons;
  - Android phone screen: the menu shows Full screen; tapping it puts the page in full screen; the item then reads Leave full screen and returns;
  - installed app opened full screen: no item; installed app opened standalone (installed before 0.1.4): item shown;
  - iPhone without the Fullscreen API: the item opens the Add to Home Screen steps; iPhone Home Screen app: no item;
  - downloaded file (file://): item shown.
- **Taller case on phones (FR-WEB-10 amended):** at 369 × 721 and 369 × 800 (the owner's phone with and without its bars, measured from the owner's screenshot) and 412 × 915 the case fills the height inside the screen and keys still compute 7 × 6 = 42; at 1280 × 900 the shape stays 390 × 760.
- **No calculator or desktop-window change:** T-UP, T-FRESH, T-OWN, T-HOST and T-UI rerun with the same results.

{ASSUMPTION: the real phone behaves like the simulated screens — headless Chromium cannot hide a real phone's system bars, so the screen sizes are set by the test, based on the owner's screenshot}

## Packages
| File | Size (bytes) | SHA-256 |
|---|---|---|
| PracCalcFinancial-portable-win64-v0.1.4.zip | 12652742 | 82756ee3e757e6c20e41bb9ea62184b35ca3422da5cfa8fab181ea1d26823297 |
| praccalc-financial.html (web download) | 159169 | 13dbaca5697ef9c475b9a306e4c47f954ceb48c2529d2a3121d21036ea4e415a |

## Not covered
Full screen on a real Android phone and iPhone (KL-08, O-08), real Windows (KL-06), Safari and Firefox (KL-07), the live Pages address until Pages is switched on (O-07), the guidebook examples, and the physical-calculator checks O-01 to O-05.
