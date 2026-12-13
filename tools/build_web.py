"""Build the web version of PracCalc Financial into web/ (published on GitHub Pages).

    python tools/build_web.py           writes web/
    python tools/build_web.py --check   exits 1 if web/ differs from a fresh build (used by the tests)

web/ holds, as the owner's scientific PracCalc web version does:
  index.html                       the hosted page (manifest + service worker: installable, works offline)
  praccalc-financial.html          the same calculator as one file to download (no manifest, no worker)
  praccalc-financial.html.sha256   its SHA-256
  manifest.webmanifest, sw.js, icons/, .nojekyll, README.md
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
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "orientation": "portrait",
        "background_color": "#23263A",
        "theme_color": "#23263A",
        "icons": [
            {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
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
    return f"""# PracCalc Financial - web version {version.VERSION}

Open it at **{version.WEB_URL}**. It works in any modern browser on a computer, tablet or phone, and can be installed as an app from the browser's menu. After the first visit it works offline.

To use it with no internet at all, download [`praccalc-financial.html`](praccalc-financial.html) (one file, SHA-256 in `praccalc-financial.html.sha256`) and open it in a browser.

These files are built by `tools/build_web.py` from the same source as the Windows desktop app; do not edit them by hand.
Settings and the calculator's memory stay in your browser's local storage on your device. GitHub Pages, which hosts the page, may log visitors' IP addresses.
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
    files.update(icons())
    return files


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true", help="only check that web/ is up to date")
    a = ap.parse_args()
    files = build()
    if a.check:
        stale = [n for n, data in files.items() if not (WEB / n).is_file() or (WEB / n).read_bytes() != data]
        if stale:
            print("web/ is out of date:", ", ".join(stale))
            return 1
        print("web/ is up to date")
        return 0
    for name, data in files.items():
        dest = WEB / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    print(f"wrote {len(files)} files to {WEB}  (version {version.VERSION})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
