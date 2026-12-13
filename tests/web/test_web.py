"""T-WEB: the web version in web/ (GitHub Pages), served over http://localhost in headless
Chromium: it is up to date with the source, starts without errors, computes, opens its menu
and dialogs, keeps its memory and settings in local storage across a reload, installs its
service worker, works on a phone-sized screen, and the download file is the same calculator."""
import functools
import hashlib
import http.server
import json
import subprocess
import sys
import threading
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin import version  # noqa: E402
from tests.conftest import launch_chromium  # noqa: E402

pw = pytest.importorskip("playwright.sync_api")
WEB = ROOT / "web"


@pytest.fixture(scope="module")
def server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(WEB))
    handler.log_message = lambda *a, **k: None
    httpd = http.server.ThreadingHTTPServer(("localhost", 0), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    yield f"http://localhost:{httpd.server_address[1]}/"
    httpd.shutdown()


@pytest.fixture(scope="module")
def browser():
    with pw.sync_playwright() as p:
        b = launch_chromium(p)
        yield b
        b.close()


def open_page(ctx, url):
    page = ctx.new_page()
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.on("console", lambda m: page.errors.append(m.text) if m.type == "error" else None)
    page.goto(url)
    page.wait_for_timeout(300)
    return page


def lcd(page):
    return page.evaluate("[document.querySelector('.lcd-label').textContent, document.querySelector('.lcd-value').textContent]")


def test_web_folder_is_built_from_the_current_source():
    r = subprocess.run([sys.executable, str(ROOT / "tools" / "build_web.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_files_manifest_and_checksum():
    for name in ("index.html", "praccalc-financial.html", "praccalc-financial.html.sha256", "manifest.webmanifest",
                 "sw.js", ".nojekyll", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
                 "README.md", "LICENSE.md", "THIRD-PARTY-NOTICES.txt"):
        assert (WEB / name).is_file(), name
    m = json.loads((WEB / "manifest.webmanifest").read_text(encoding="utf-8"))
    assert m["display"] == "standalone" and {i["sizes"] for i in m["icons"]} == {"192x192", "512x512"}
    sha = (WEB / "praccalc-financial.html.sha256").read_text().split()[0]
    assert sha == hashlib.sha256((WEB / "praccalc-financial.html").read_bytes()).hexdigest()
    single = (WEB / "praccalc-financial.html").read_text(encoding="utf-8")
    hosted = (WEB / "index.html").read_text(encoding="utf-8")
    assert "manifest.webmanifest" not in single and "serviceWorker" not in single
    assert 'rel="manifest"' in hosted and "serviceWorker" in hosted
    assert f"praccalc-financial-{version.VERSION}" in (WEB / "sw.js").read_text(encoding="utf-8")
    for bad in ("<script src", "http://"):
        assert bad not in hosted
    assert version.WEB_URL + "praccalc-financial.html" in hosted
    assert "MIT License" in (WEB / "THIRD-PARTY-NOTICES.txt").read_text(encoding="utf-8")


def test_hosted_page_runs_computes_and_has_no_window_items(browser, server):
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    page = open_page(ctx, server)
    assert page.errors == []
    assert lcd(page) == ["", "0.0000"]
    page.keyboard.type("10")
    for k in ["F5", "5", "F6", "1", "0", "0", "n", "F7", "0", "F8", "c", "F9"]:
        page.keyboard.press(k)
    assert lcd(page) == ["FV =", "162.8895"]
    page.click("#web-menu-btn")
    items = page.evaluate("[...document.querySelectorAll('#sci-menu button')].map(b => b.textContent)")
    assert any("Download for offline use" in i for i in items) and any("Windows desktop app" in i for i in items)
    for desktop_only in ("Keep on top", "Minimise", "Exit", "Reset size"):
        assert not any(desktop_only in i for i in items), desktop_only
    assert page.evaluate("document.querySelectorAll('.sci-grip').length") == 0
    page.click("#sci-menu button:has-text('About')")
    text = page.evaluate("document.querySelector('.web-dialog-text').textContent")
    assert f"version {version.VERSION} (web)" in text and "local storage" in text and "© 2026 Law Sir" in text
    page.keyboard.press("Escape")
    assert page.evaluate("document.getElementById('web-dialog')") is None
    page.keyboard.press("F1")
    assert "Help" in page.evaluate("document.querySelector('#web-dialog h2').textContent")
    ctx.close()


def test_memory_and_theme_survive_a_reload(browser, server):
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    page = open_page(ctx, server)
    page.keyboard.type("25")
    page.keyboard.press("F5")                                      # N = 25
    page.evaluate("window.__calc.setTheme('mist')")
    page.wait_for_timeout(700)
    page.reload()
    page.wait_for_timeout(300)
    assert page.evaluate("window.__calc.calc.tvm.N") == 25
    assert page.evaluate("document.documentElement.dataset.theme") == "mist"
    ctx.close()
    bad = browser.new_context()
    bad.add_init_script("localStorage.setItem('praccalc-financial.state.v1', JSON.stringify({schema: 1, tvm: {N: '<b>x</b>', IY: 5}}));"
                        "localStorage.setItem('praccalc-financial.settings.v1', '{not json');")
    page = open_page(bad, server)
    assert page.errors == []
    assert page.evaluate("window.__calc.calc.tvm.N") == 0, "a bad stored value is refused"
    assert page.evaluate("window.__calc.calc.tvm.IY") == 5, "the good ones are kept"
    assert page.evaluate("document.documentElement.dataset.theme") == "original"
    bad.close()


def test_service_worker_installs_and_caches(browser, server):
    ctx = browser.new_context()
    page = open_page(ctx, server)
    page.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller !== undefined", timeout=5000)
    page.evaluate("navigator.serviceWorker.ready")
    keys = page.evaluate("caches.keys()")
    assert f"praccalc-financial-{version.VERSION}" in keys
    ctx.close()


def test_phone_screen_fits_and_taps_work(browser, server):
    ctx = browser.new_context(viewport={"width": 375, "height": 740}, has_touch=True, is_mobile=True)
    page = open_page(ctx, server)
    box = page.evaluate("(() => { const r = document.getElementById('case').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()")
    assert box[0] >= 0 and box[1] >= 0 and box[2] <= 375 and box[3] <= 740, box
    for code in ["7", "mul", "6", "eq"]:
        page.tap(f'.key[data-code="{code}"]')
    assert lcd(page)[1] == "42.0000"
    page.tap("#web-menu-btn")
    assert page.evaluate("!!document.getElementById('sci-menu')")
    ctx.close()


def test_download_file_is_the_same_calculator(browser):
    ctx = browser.new_context()
    page = open_page(ctx, (WEB / "praccalc-financial.html").as_uri())
    assert page.errors == []
    for code in ["1", "2", "add", "3", "eq"]:
        page.click(f'.key[data-code="{code}"]')
    assert lcd(page)[1] == "15.0000"
    ctx.close()
