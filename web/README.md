# PracCalc Financial - web version

**Practise the financial calculator before exam day.** PracCalc Financial is a free practice calculator for students preparing for professional exams such as the CFA®, FRM® and CMA® exams. Its keys and two-line prompted worksheets work the same way as mainstream financial calculators such as the TI BA II Plus™ Professional, so students can learn the key sequences and get used to the calculator before they sit the exam with the real one.

<p align="center"><img src="images/web-phones.png" alt="PracCalc Financial on a phone in three themes: a monthly mortgage payment of -1,798.65 in Original Night, the menu with Full screen in Mist Light, and an NPV of 227.65 in Royal Blue" width="760"></p>
<p align="center"><sub>On a phone, full screen. Left: 30-year mortgage of 300,000 at 6 % a year, monthly payment. Middle: the menu (three dots). Right: NPV at 10 % of -1,000 now and 400, 500, 600 over three years.</sub></p>

## Open it
**https://myturtlelab.github.io/baiipluspro-html/** - in any modern browser on a computer, tablet or phone. Tap the menu button (three dots, top right), or right-click on a computer; every key also has a PC-keyboard key (F1 lists them). Windows desktop app: https://github.com/myTurtleLab/baiipluspro-desktop/tree/main/release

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
1. Download [`praccalc-financial.html`](praccalc-financial.html) and save it anywhere.
2. Open it in your browser. On a computer, double-click it. On an Android phone, tap it in your Files or Downloads app and choose Chrome.
3. Optional check that the file is genuine: compare its SHA-256 fingerprint with [`praccalc-financial.html.sha256`](praccalc-financial.html.sha256).
   - Windows (Command Prompt or PowerShell): `certutil -hashfile praccalc-financial.html SHA256`
   - macOS or Linux: `shasum -a 256 praccalc-financial.html`

## What it does
Time value of money (N, I/Y, PV, PMT, FV with CPT), cash flows with NPV, IRR and NFV, amortization, bonds, depreciation, statistics, interest conversion, breakeven, profit margin, percent change and dates, on a two-line display; ten memories; five colour themes.

## Privacy
The calculator runs in your browser. Its settings and memory stay in your browser's local storage on your device; nothing is sent anywhere. GitHub Pages, which hosts this page, may log visitors' IP addresses.

## Version
0.1.5 (web). These files are built from the source in https://github.com/myTurtleLab/baiipluspro-desktop (`tools/build_web.py`); please do not edit them by hand. Feedback: https://github.com/myTurtleLab/baiipluspro-desktop/issues

## Trademarks and disclaimer
PracCalc Financial is an independent practice tool. It is not made, approved or endorsed by Texas Instruments, CFA Institute, the Global Association of Risk Professionals or the Institute of Certified Management Accountants, and it is not approved for use in any examination: candidates must use an authorised physical calculator in the exam. BA II Plus is a trademark of Texas Instruments Incorporated. CFA® is a trademark of CFA Institute. GARP® and FRM® are trademarks of the Global Association of Risk Professionals, Inc. CMA® is a trademark of the Institute of Certified Management Accountants. The app's faceplate, colours, icon and name are its own design.

PracCalc is a brand of Neo Time Consulting, used under licence. © 2026 Law Sir. All rights reserved; portions MIT (see THIRD-PARTY-NOTICES.txt).
