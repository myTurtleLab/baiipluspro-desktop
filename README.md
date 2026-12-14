# PracCalc Financial (Law Sir)

**Practise the financial calculator before exam day.** PracCalc Financial is a free desktop calculator for students preparing for professional exams such as the CFA®, FRM® and CMA® exams. Its keys and two-line prompted worksheets work the same way as mainstream financial calculators such as the TI BA II Plus™ Professional, so students can learn the key sequences and get used to the calculator's operation on their own computer, before they sit the exam with the real one.

- **Same way of working:** time value of money (N, I/Y, PV, PMT, FV with CPT), cash flows with NPV, IRR and NFV, amortization, bonds, depreciation, statistics, interest conversion, breakeven, profit margin, percent change and dates, all on the two-line display.
- **Made for practice:** every key has a PC-keyboard shortcut, results copy with Ctrl+C, the memory and worksheet values are kept between sessions, and five colour themes are easy on the eyes.
- **Private and simple:** works offline, no account, no ads, no installer and no admin rights. Unzip and run.

**Try it now in your browser: https://myturtlelab.github.io/baiipluspro-html/** (computer, tablet or phone; installable, works offline after the first visit). Or download the Windows desktop app from [`release/`](release/).

PracCalc is a brand of Neo Time Consulting, used under licence.

<p align="center"><img src="docs/images/praccalc-financial-original.png" alt="PracCalc Financial showing a monthly mortgage payment of -1,199.10" width="300"></p>

<p align="center"><em>A 30-year, 6 % mortgage of 200,000: <code>2ND P/Y 12 ENTER 2ND QUIT 360 N 6 I/Y 200000 PV 0 FV CPT PMT</code> gives PMT = -1,199.10 a month.</em></p>

<p align="center"><img src="docs/images/praccalc-financial-themes.png" alt="The five themes: Original Night, Graphite Teal, Mist Light, Powder Blue, Royal Blue" width="760"><br>
<em>Five themes (right-click &gt; Theme): Original Night, Graphite Teal, Mist Light, Powder Blue, Royal Blue. Every text reaches 4.5:1 contrast.</em></p>

## Status
Version 0.1.5 (2026-12-13): desktop app and web version. 397 automated checks pass (see the test report in docs/). Every worked example in the BA II Plus Professional guidebook gives the printed answer, key by key (35 of 35; [guidebook test report](docs/PracCalc%20Financial%20guidebook%20test%20report_write%20up_v2.md)). Not yet run on real Windows; see the known limitations in the spec.

## Web version
The browser version is published from its own repository, [myTurtleLab/baiipluspro-html](https://github.com/myTurtleLab/baiipluspro-html), at **https://myturtlelab.github.io/baiipluspro-html/**. It is built by `tools/build_web.py` from the same source as the desktop app, so both have the same calculator and version number; the [`web/`](web/) folder here is the same build, kept for the tests.

<p align="center"><img src="docs/images/web-phones.png" alt="PracCalc Financial web version on a phone in three themes: a mortgage payment, the menu with Full screen, and an NPV" width="720"><br>
<sub>Web version on a phone, full screen (0.1.4). Left: 30-year mortgage of 300,000 at 6 % a year, monthly payment. Middle: the menu. Right: NPV at 10 %. Retake with <code>tools/web_screenshots.py</code>.</sub></p>

- **Menu:** on a phone or tablet, tap the menu button (three dots, top right); on a computer, right-click.
- **Privacy:** settings and the calculator's memory stay in your browser's local storage on your device. GitHub Pages may log visitors' IP addresses.

## Add it to your phone (Android and iPhone, with Chrome)
Once added, PracCalc Financial opens from its own icon, like an app, and works without internet. On Android it fills the whole screen: the phone's status and navigation bars are hidden (swipe up from the bottom edge to show them for a moment).

**Android (Chrome)**
1. Open **https://myturtlelab.github.io/baiipluspro-html/** in Chrome.
2. Tap **⋮** (top right of Chrome) and choose **Add to home screen**. If Chrome shows an **Install app** bar at the bottom of the page, you can tap that instead.
3. Choose **Install**, then tap **Install** again to confirm.
4. The **PracCalc Fin** icon appears on your home screen and in your app list. Tap it to open the calculator.

**iPhone or iPad (Chrome; iOS or iPadOS 16.4 or later)**
1. Open **https://myturtlelab.github.io/baiipluspro-html/** in Chrome.
2. Tap the **Share** icon (a square with an arrow) in the address bar, at the top right.
3. Scroll down the list and tap **Add to Home Screen**.
4. Keep the name **PracCalc Fin** or type your own. If an **Open as Web App** switch is shown, leave it on.
5. Tap **Add** (top right). The icon appears on your home screen.

In Safari on iPhone or iPad, the same works: tap **Share**, then **Add to Home Screen**.

**Tips**
- Open the new icon once while you are online, so the calculator saves its offline copy.
- **Full screen without installing:** in Chrome on Android, tap the calculator's own menu button (three dots on the case) and choose **Full screen**. On iPhone, the Home Screen icon gives the most room; that menu item shows the steps.
- Added before version 0.1.4 and still showing the phone's bars? Remove the icon and add it again.
- Your settings and memory stay on that phone, inside the app. Adding the app on another device starts it fresh.
- **Update:** the app updates itself. After a new version is published, open it once while online, then close and reopen it.
- **Remove:** touch and hold the icon, then choose **Uninstall** (Android) or **Remove App** (iPhone). This also removes its saved settings and memory.

**Use it with no internet at all (computers and Android phones)**
1. Download [`praccalc-financial.html`](https://myturtlelab.github.io/baiipluspro-html/praccalc-financial.html) and save it anywhere.
2. Open it in your browser. On a computer, double-click it. On an Android phone, tap it in your Files or Downloads app and choose Chrome.
3. Optional check that the file is genuine: compare its SHA-256 fingerprint with `praccalc-financial.html.sha256`.
   - Windows (Command Prompt or PowerShell): `certutil -hashfile praccalc-financial.html SHA256`
   - macOS or Linux: `shasum -a 256 praccalc-financial.html`

## Download and run (Windows desktop)
1. Download `release/PracCalcFinancial-portable-win64-v0.1.5.zip`; right-click > Properties > Unblock.
2. Unzip, open `PracCalcFinancial`, double-click `run.bat`.

Needs Windows 10/11 64-bit with the Microsoft Edge WebView2 Runtime (built into Windows 11).

## How a calculation works

The app is two parts: a small **Python host** that owns the window and the files, and a **web page** (shown by Microsoft Edge WebView2) that holds the whole calculator. The calculator itself is plain JavaScript with no screen, file or network code, so the same modules are tested in Node and shipped in the page.

```mermaid
flowchart TB
    subgraph HOST["Python host  (praccalc_fin/)"]
        MAIN["__main__.py<br/>window, drag, corner resize,<br/>keep on top, single instance,<br/>windows-on-screen guard"]
        HOSTPY["host.py<br/>builds the page, API for the page,<br/>About / Help, safe links"]
        ASM["assemble.py<br/>joins src/ modules<br/>into one script"]
        STORE["store.py<br/>settings.json, state.json<br/>(atomic writes, validated)"]
    end

    subgraph PAGE["Page in WebView2  (praccalc_fin/ui/)"]
        FACE["Faceplate + LCD<br/>faceplate.css, themes.json"]
        APP["app.js<br/>press(code): every key goes here<br/>PC keys, copy / paste, themes, saving"]
        BRIDGE["bridge.js<br/>right-click menu, drag, resize,<br/>calls to the host"]
        GUARD["fieldguard.js<br/>click-to-change fields"]
    end

    subgraph ENGINE["Calculator engine  (src/, pure JavaScript)"]
        DISP["dispatch.js<br/>2ND layer, key routing,<br/>CPT / STO / RCL rules"]
        STATE["state.js  Calculator<br/>number entry, Chn / AOS arithmetic,<br/>memories, TVM registers, errors,<br/>getDisplay()"]
        WS["worksheets.js<br/>prompts of every worksheet<br/>(fields, ENTER, CPT, SET)"]
        MATH["engine/*.js<br/>tvm, cashflow, amort, bond,<br/>depreciation, statistics, dates,<br/>worksheet-math, sci, util"]
        FMT["format.js<br/>10-digit display, decimals,<br/>separators"]
        PERSIST["persist.js<br/>snapshot / restore<br/>(field-by-field checks)"]
        LCD["display.js + keypad.js<br/>draw the LCD and the keys"]
    end

    HOSTPY --> ASM
    ASM -- "one page" --> PAGE
    FACE -- "click" --> APP
    APP -- "key code" --> DISP
    DISP --> STATE
    STATE <--> WS
    WS --> MATH
    STATE --> MATH
    STATE --> FMT
    STATE -- "getDisplay()" --> LCD
    LCD --> FACE
    APP -- "snapshot" --> PERSIST
    PERSIST -- "setState()" --> BRIDGE
    BRIDGE -- "pywebview API" --> HOSTPY
    HOSTPY --> STORE
    HOSTPY --> MAIN
```

### One key press, step by step: `CPT` then `PMT`

```mermaid
sequenceDiagram
    actor U as You
    participant K as Faceplate / PC keyboard
    participant A as app.js
    participant D as dispatch.js
    participant C as state.js (Calculator)
    participant T as engine/tvm.js
    participant L as display.js (LCD)
    participant H as Python host

    U->>K: click CPT (or press c)
    K->>A: press('cpt')
    A->>D: dispatch('cpt')
    D->>C: compute()  → arms CPT, LCD shows the CPT indicator
    U->>K: click PMT (or press F8)
    K->>A: press('PMT')
    A->>D: dispatch('PMT')
    D->>C: tvmKey('PMT') → CPT is armed
    C->>T: computeTVM('PMT', N, I/Y, PV, FV, P/Y, C/Y, BGN/END)
    T-->>C: -1199.1010…  (closed form, N and I/Y by root finding)
    C->>C: store in the PMT register, label "PMT"
    C->>L: getDisplay() → "PMT =  -1,199.1011" (format.js, 4 decimals)
    A-->>H: 0.5 s later: snapshot of the memory → state.json
```

The other worksheets work the same way: the key opens a worksheet in `worksheets.js`, ↑/↓ move between its fields, `ENTER` stores a value, and `CPT` calls the matching function in `engine/`, for example `npv()` / `irr()` in `cashflow.js`, `bondPriceDated()` in `bond.js` or `depreciationYear()` in `depreciation.js`.

### Major modules

| Module | Role |
|---|---|
| `src/engine/tvm.js` | Time value of money: PV, PMT and FV in closed form; N and I/Y by root finding; P/Y and C/Y conversion; BGN/END |
| `src/engine/cashflow.js` | NPV, NFV, IRR (with a sign-change check, so no solution gives Error 5), payback |
| `src/engine/amort.js` | Amortization: balance, principal and interest over payments P1 to P2 |
| `src/engine/bond.js` | Bond price and yield with dates, ACT or 30/360, 1 or 2 coupons a year, accrued interest |
| `src/engine/depreciation.js` | SL, SYD, DB, DBX, SLF, with a partial first year |
| `src/engine/statistics.js` | One-variable statistics; LIN, Ln, EXP and PWR regression; X′ and Y′ prediction |
| `src/engine/dates.js`, `worksheet-math.js`, `sci.js`, `util.js` | Day counts; interest conversion, breakeven, profit, percent change; trigonometry, factorials; root finders and rounding |
| `src/state.js` | The calculator: entry, chain or algebraic order, parentheses, memories, worksheets, errors, what the display shows |
| `src/worksheets.js` | The fields of every worksheet and what ENTER, CPT and SET do on each |
| `src/dispatch.js` | Turns each key (and its 2ND layer) into a calculator action |
| `src/persist.js` | Saves and restores the calculator's memory, checking every field |
| `src/profiles.js` | Default settings: the app uses the BA II Plus Professional defaults (2 decimals, dates 12-31-1990, LIN) |
| `praccalc_fin/assemble.py` | Joins the `src/` modules into the page (no web server, no bundler) |
| `praccalc_fin/host.py`, `__main__.py`, `store.py`, `screens.py` | Window, menu actions, files, keeping the window on screen |

## Where the code comes from
| Part | Where | Origin |
|---|---|---|
| Calculator engine, worksheets, LCD, keypad | `src/` | FinCalc 1.1.0 by He Ren (MIT), commit 26d7391; `dispatch.js`, `persist.js`, `profiles.js` added; worksheets and engine changed in 0.1.5 to follow the guidebook (FinCalc's tests unchanged) |
| Desktop host (Python + pywebview) | `praccalc_fin/` | owner's Sci-991CWUK 0.5.3 host |
| Page (faceplate, menu, themes, keyboard) | `praccalc_fin/ui/` | own |
| Module assembler | `praccalc_fin/assemble.py` | own (joins `src/` ES modules into the page; no server, no bundler) |

## Tests
`python tools/retest.py --coverage` runs every suite and writes a dated report in `build/`:
- T-UP: FinCalc's 130 tests, unchanged
- T-FRESH: freshtemp-labs/ba2plus-calculator's 82 tests rewritten as own key sequences
- T-GUIDE: every worked example and described feature of the BA II Plus Professional guidebook, key by key; all pass since 0.1.5 ([report](docs/PracCalc%20Financial%20guidebook%20test%20report_write%20up_v2.md))
- T-OWN, T-HOST, T-UI, T-WEB: own engine, host, headless-page and web-version tests

Needs Node.js 20+ and `pip install -r requirements-dev.txt` (+ `playwright install chromium`, or Microsoft Edge on Windows).

## Build the portable zip
`python tools/build_portable.py` → `dist/PracCalcFinancial-portable-win64-v<version>.zip` (official python.org embeddable Python + pinned wheels).


## Trademarks and disclaimer
PracCalc Financial is an independent practice tool. It is not made, approved or endorsed by Texas Instruments, CFA Institute, the Global Association of Risk Professionals or the Institute of Certified Management Accountants, and it is not approved for use in any examination: candidates must use an authorised physical calculator in the exam. BA II Plus is a trademark of Texas Instruments Incorporated. CFA® is a trademark of CFA Institute. GARP® and FRM® are trademarks of the Global Association of Risk Professionals, Inc. CMA® is a trademark of the Institute of Certified Management Accountants. The app's faceplate, colours, icon and name are its own design.

## Feedback
GitHub Issues: please put "PracCalc Financial <version>" in the title.

(c) 2026 Law Sir. All rights reserved. Portions MIT – see THIRD-PARTY-NOTICES.txt.
