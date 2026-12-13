# PracCalc Financial 0.1.3 – test report

13 December 2026 · run on Linux, with Node v22.23.5, Python 3.13.18 and headless Chromium.

## Result
302 checks were run. 289 passed and 0 failed; 13 freshtemp tests are not applicable (unchanged).

| Suite | Passed | Failed | Not applicable |
|---|---|---|---|
| T-UP | 130 | 0 | 0 |
| T-FRESH | 70 | 0 | 13 |
| T-OWN | 10 | 0 | 0 |
| T-HOST | 49 | 0 | 0 |
| T-UI | 23 | 0 | 0 |
| T-WEB | 7 | 0 | 0 |
| **Total** | **289** | **0** | **13** |

## What changed and what was checked
- **Repositories renamed:** baiipluspro-desktop (source and desktop app) and baiipluspro-html (web version, https://myturtlelab.github.io/baiipluspro-html/). These tests now use the new addresses:
  - T-UI checks that "Report a problem" opens the new Issues page;
  - T-WEB checks the new download link;
  - T-HOST checks that only the app's own links open.
- **No calculator change.**

## Packages
| File | Size (bytes) | SHA-256 |
|---|---|---|
| PracCalcFinancial-portable-win64-v0.1.3.zip | 12651136 | 77d3eff9ec1caca517417798ecb72e8de0c005c2903656656eadb92182a74cda |
| praccalc-financial.html (web download) | 155921 | 05b3f4a547028b0e591bac14da8632874ef66d6c75bad91294ca9b213b29e4f8 |

## Not covered
Real Windows (KL-06), Safari and Firefox (KL-07), the live Pages address until Pages is switched on (O-07), the guidebook examples, and the physical-calculator checks O-01 to O-05.
