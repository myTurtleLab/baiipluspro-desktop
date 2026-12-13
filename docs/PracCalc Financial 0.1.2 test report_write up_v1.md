# PracCalc Financial 0.1.2 – test report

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
- **Web version moved** to its own repository, myTurtleLab/baiipluspro (https://myturtlelab.github.io/baiipluspro/). T-WEB now also checks:
  - the download link names the new address;
  - the published files include README.md, LICENSE.md and THIRD-PARTY-NOTICES.txt, the last with FinCalc's MIT licence.
- **No calculator change.** All engine, host and page suites pass as in 0.1.1.

## Packages
| File | Size (bytes) | SHA-256 |
|---|---|---|
| PracCalcFinancial-portable-win64-v0.1.2.zip | 12651043 | 68e60d67cac4da5dd6911867bac63889c7abcd9510a5211022214e1d62483d81 |
| praccalc-financial.html (web download) | 155896 | 1a0a5ee2a059ce1b411e4e8a777ea3c3650db185a6f95b688813cd1e1930dace |

## Not covered
- Real Windows (KL-06).
- Safari on iOS and Firefox (KL-07).
- The live Pages address, until Pages is switched on in baiipluspro (O-07).
- The guidebook examples, and the physical-calculator checks O-01 to O-05.
