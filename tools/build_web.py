"""Build the web version of PracCalc Financial into web/ (published on GitHub Pages).

    python tools/build_web.py                  writes web/
    python tools/build_web.py --out DIR        writes the same files to DIR (e.g. a clone of
                                               myTurtleLab/baiipluspro-html, the repository GitHub Pages publishes)
    python tools/build_web.py --check          exits 1 if web/ differs from a fresh build (used by the tests)

From 0.1.2 the web version is published from its own repository, myTurtleLab/baiipluspro-html
(https://myturtlelab.github.io/baiipluspro-html/); web/ here is the same build, kept for the tests.

web/ holds, as the owner's scientific PracCalc web version does:
  index.html                       the hosted page (manifest + service worker: installable, works offline)
  praccalc-financial.html          the same calculator as one file to download (no manifest, no worker)
  praccalc-financial.html.sha256   its SHA-256
  manifest.webmanifest, sw.js, icons/, .nojekyll, README.md, LICENSE.md, THIRD-PARTY-NOTICES.txt
Both pages come from the same source as the desktop app (host.build_html), so the web version
and the desktop version always have the same version number and calculator. Pillow is needed
only for the icons (development only). (c) 2026 Law Sir.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin import host, store, version  # noqa: E402

WEB = ROOT / "web"
CACHE_FILES = ["./", "index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png",
               "icons/icon-512.png"]


def manifest() -> str:
    return json.dumps({
        "name": "PracCalc Financial",
        "short_name": "PracCalc Fin",
        "description": "Practice financial calculator with a two-line display.",
        "id": "./",
        "start_url": "./",
        "scope": "./",
        "display": "fullscreen",
        "display_override": ["fullscreen", "standalone"],
        "orientation": "portrait",
        "background_color": "#23263A",
        "theme_color": "#23263A",
        "icons": [
            {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }, indent=2) + "\n"


def service_worker() -> str:
    return f"""// PracCalc Financial {version.VERSION} (web) - service worker: caches the app when it is installed,
// answers from the cache first (works offline), and removes older caches on activation.
const CACHE = 'praccalc-financial-{version.VERSION}';
const FILES = {json.dumps(CACHE_FILES)};
self.addEventListener('install', (e) => {{
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', (e) => {{
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('praccalc-financial-') && k !== CACHE)
    .map((k) => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener('fetch', (e) => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
}});
"""


def icons() -> dict:
    sys.path.insert(0, str(ROOT / "tools"))
    from gen_icon import draw  # Pillow
    from PIL import Image
    big = draw()
    out = {}
    for size in (180, 192, 512):
        im = big.resize((size, size), Image.LANCZOS)
        if size == 180:                                  # Apple touch icon: no transparency
            bg = Image.new("RGBA", im.size, "#23263A")
            bg.alpha_composite(im)
            im = bg.convert("RGB")
        buf = io.BytesIO()
        im.save(buf, format="PNG")
        out[f"icons/icon-{size}.png"] = buf.getvalue()
    return out


def readme() -> str:
    return f"""# PracCalc Financial - web version

**Practise the financial calculator before exam day.** PracCalc Financial is a free practice calculator for students preparing for professional exams such as the CFA\u00ae, FRM\u00ae and CMA\u00ae exams. Its keys and two-line prompted worksheets work the same way as mainstream financial calculators such as the TI BA II Plus\u2122 Professional, so students can learn the key sequences and get used to the calculator before they sit the exam with the real one.

<p align="center"><img src="images/web-phones.png" alt="PracCalc Financial on a phone in three themes: a monthly mortgage payment of -1,798.65 in Original Night, the menu with Full screen in Mist Light, and an NPV of 227.65 in Royal Blue" width="760"></p>
<p align="center"><sub>On a phone, full screen. Left: 30-year mortgage of 300,000 at 6 % a year, monthly payment. Middle: the menu (three dots). Right: NPV at 10 % of -1,000 now and 400, 500, 600 over three years.</sub></p>

## Open it
**{version.WEB_URL}** - in any modern browser on a computer, tablet or phone. Tap the menu button (three dots, top right), or right-click on a computer; every key also has a PC-keyboard key (F1 lists them). Windows desktop app: {version.DESKTOP_URL}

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
{version.VERSION} (web). These files are built from the source in https://github.com/myTurtleLab/baiipluspro-desktop (`tools/build_web.py`); please do not edit them by hand. Feedback: {version.FEEDBACK_URL}

## Trademarks and disclaimer
PracCalc Financial is an independent practice tool. It is not made, approved or endorsed by Texas Instruments, CFA Institute, the Global Association of Risk Professionals or the Institute of Certified Management Accountants, and it is not approved for use in any examination: candidates must use an authorised physical calculator in the exam. BA II Plus is a trademark of Texas Instruments Incorporated. CFA\u00ae is a trademark of CFA Institute. GARP\u00ae and FRM\u00ae are trademarks of the Global Association of Risk Professionals, Inc. CMA\u00ae is a trademark of the Institute of Certified Management Accountants. The app's faceplate, colours, icon and name are its own design.

PracCalc is a brand of Neo Time Consulting, used under licence. \u00a9 2026 Law Sir. All rights reserved; portions MIT (see THIRD-PARTY-NOTICES.txt).
"""


def build() -> dict:
    files = {}
    hosted = host.build_html(ROOT / "praccalc_fin" / "ui", ROOT / "src", store.DEFAULTS, None, web="hosted")
    single = host.build_html(ROOT / "praccalc_fin" / "ui", ROOT / "src", store.DEFAULTS, None, web="download")
    files["index.html"] = hosted.encode("utf-8")
    files["praccalc-financial.html"] = single.encode("utf-8")
    files["praccalc-financial.html.sha256"] = (hashlib.sha256(files["praccalc-financial.html"]).hexdigest()
                                               + "  praccalc-financial.html\n").encode("ascii")
    files["manifest.webmanifest"] = manifest().encode("utf-8")
    files["sw.js"] = service_worker().encode("utf-8")
    files[".nojekyll"] = b""
    files["README.md"] = readme().encode("utf-8")
    files["LICENSE.md"] = (ROOT / "LICENSE.txt").read_bytes()
    files["THIRD-PARTY-NOTICES.txt"] = (ROOT / "THIRD-PARTY-NOTICES.txt").read_bytes()
    files.update(icons())
    files["images/web-phones.png"] = (ROOT / "docs" / "images" / "web-phones.png").read_bytes()  # tools/web_screenshots.py
    return files


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true", help="only check that web/ is up to date")
    ap.add_argument("--out", default=str(WEB), help="output folder (default: web/)")
    a = ap.parse_args()
    files = build()
    if a.check:
        stale = [n for n, data in files.items() if not (WEB / n).is_file() or (WEB / n).read_bytes() != data]
        if stale:
            print("web/ is out of date:", ", ".join(stale))
            return 1
        print("web/ is up to date")
        return 0
    out = Path(a.out)
    for name, data in files.items():
        dest = out / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    print(f"wrote {len(files)} files to {out}  (version {version.VERSION})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
