PracCalc Financial  (by Law Sir)
================================

A portable Windows desktop financial calculator with a two-line display:
time value of money, cash flows (NPV, IRR), amortization, bonds, depreciation,
statistics, interest conversion, breakeven, profit margin, percent change and
dates. Not made by or affiliated with any calculator maker. Not approved for
any examination. PracCalc is a brand of Neo Time Consulting, used under licence.

Requirements
------------
- Windows 10 or 11, 64-bit.
- Microsoft Edge WebView2 Runtime (part of Windows 11 and up-to-date Windows 10;
  otherwise install it from https://developer.microsoft.com/microsoft-edge/webview2/).
- .NET Framework 4.6.2 or later (part of Windows 10/11).
- No installation, no admin rights.

Start
-----
1. Right-click the zip > Properties > tick "Unblock" > OK (if the box is shown).
2. Unzip it anywhere you can write to.
3. Open the PracCalcFinancial folder and double-click run.bat.
4. Optional: create-shortcut.bat makes Desktop and Start-menu shortcuts
   (create-shortcut.bat /remove deletes them).
If it does not start, run "Start PracCalc Financial (show messages).bat" to see why.

Using it
--------
- Click the keys, or use the PC keyboard (F1 shows the key list).
- Drag the case to move the window; drag a corner to change the size.
- Right-click for Help, About, Website, Report a problem, Theme, Keep on top,
  key click sound, Show PC keys, Copy, Paste, a Size slider, Minimise and Exit.
- Ctrl+C copies the number on the display; Ctrl+V types a copied number.
- The memories, TVM values, settings and worksheet data are kept when you exit.

Update
------
Exit the app (right-click > Exit), unzip the new version over the old folder and
choose Replace. The data folder (your settings and memory) is kept.

Files
-----
data\settings.json    window size, theme and host options
data\state.json       calculator memory
data\praccalc_fin.log messages (for troubleshooting)
Delete the data folder to start fresh.

Feedback: GitHub Issues, https://github.com/myTurtleLab/baiipluspro-desktop/issues
Privacy: works offline; no account, analytics, ads or network calls.
(c) 2026 Law Sir. All rights reserved. See THIRD-PARTY-NOTICES.txt.
