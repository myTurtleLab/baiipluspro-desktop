"""Take the README screenshots of the web version (from web/, served over http://localhost, in
headless Chromium), so they can be taken again after a change:

    python tools/build_web.py
    python tools/web_screenshots.py          writes docs/images/web-phones.png

Three phone screens (Android full screen, 369 x 800 CSS px at 3x, the size of a common phone with its
bars hidden): a mortgage payment in the Original Night theme, the menu with Full screen in Mist Light,
and an NPV in Royal Blue. Only invented example figures are used.
(c) 2026 Law Sir."""
import functools
import http.server
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tests.conftest import launch_chromium  # noqa: E402

from PIL import Image  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

OUT = ROOT / "docs" / "images"
W, H, DPR = 369, 800, 3


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=str(ROOT / "web"))
    httpd = http.server.ThreadingHTTPServer(("localhost", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://localhost:{httpd.server_address[1]}/"


def tap(page, codes):
    for c in codes:
        page.tap(f'.key[data-code="{c}"]')
        page.wait_for_timeout(30)


def digits(text):
    return [{".": "dot"}.get(ch, ch) for ch in text]


def shot(browser, url, theme, keys, menu=False):
    ctx = browser.new_context(viewport={"width": W, "height": H}, device_scale_factor=DPR,
                              has_touch=True, is_mobile=True)
    page = ctx.new_page()
    page.goto(url)
    page.wait_for_timeout(300)
    page.evaluate(f"window.__calc.setTheme('{theme}')")
    tap(page, keys)
    page.mouse.move(-10, -10)
    if menu:
        page.tap("#web-menu-btn")
        page.wait_for_timeout(200)
    page.wait_for_timeout(200)
    png = OUT / f"_web-{theme}.png"
    page.screenshot(path=str(png))
    ctx.close()
    return png


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    httpd, url = serve()
    # 30-year mortgage of 300,000 at 6 % a year, monthly: PMT = -1,798.65 (P/Y 1, so N 360 and I/Y 0.5)
    mortgage = ["2nd", "FV"] + digits("360") + ["N"] + digits("0.5") + ["IY"] + digits("300000") + ["PV"] \
        + ["0", "FV", "cpt", "PMT"]
    # NPV at 10 % of -1,000 now, then 400, 500, 600: CF, CF0, then C01..C03, NPV, I = 10, CPT
    npv = ["CF", "2nd", "onc"] + digits("1000") + ["neg", "enter", "down"] \
        + digits("400") + ["enter", "down", "down"] + digits("500") + ["enter", "down", "down"] \
        + digits("600") + ["enter", "NPV"] + digits("10") + ["enter", "down", "cpt"]
    with sync_playwright() as p:
        b = launch_chromium(p)
        pngs = [shot(b, url, "original", mortgage), shot(b, url, "mist", digits("1234.56"), menu=True),
                shot(b, url, "royal", npv)]
        b.close()
    httpd.shutdown()
    ims = [Image.open(f) for f in pngs]
    gap = 24 * DPR // 2
    out = Image.new("RGBA", (sum(i.width for i in ims) + gap * (len(ims) - 1), ims[0].height), (0, 0, 0, 0))
    x = 0
    for i in ims:
        out.paste(i, (x, 0))
        x += i.width + gap
    out = out.resize((out.width // 2, out.height // 2), Image.LANCZOS)
    out.save(OUT / "web-phones.png")
    for f in pngs:
        f.unlink()
    print(OUT / "web-phones.png", out.size)


if __name__ == "__main__":
    main()
