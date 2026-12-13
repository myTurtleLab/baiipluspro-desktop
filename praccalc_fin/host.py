"""Desktop host logic, free of pywebview so it can be tested headless.

`build_html` assembles one page from ui/index.html by replacing five placeholders, each
exactly once: the start-up state, the faceplate CSS, the bridge, the calculator modules
(joined by assemble.py) and the page scripts. `Api` is exposed to JavaScript as
`window.pywebview.api`; the window is reached only through an adapter, so tests use a fake.
Pattern reused from the owner's Sci-991CWUK 0.5.3 host.py (myTurtleLab/fx911cwuk).
"""

from __future__ import annotations

import json
import re
import webbrowser
from pathlib import Path
from urllib.parse import urlsplit

from . import version
from .assemble import bundle
from .store import MIN_SCALE, MAX_SCALE, THEME_IDS, Store, clamp_scale

FACE_W = 390
FACE_H = 760
EDGE = 16

# The only addresses the app may hand to the browser, and only when the user asks
# (right-click > Website / Report a problem).
LINKS = (version.WEBSITE, version.FEEDBACK_URL)
_LINK_CHARS = re.compile(r"^[A-Za-z0-9_./:+-]+$")

PLACEHOLDERS = ("/*__STATE__*/", "/*__STYLES__*/", "/*__BRIDGE__*/", "/*__ENGINE__*/", "/*__APP__*/")
# Calculator modules in src/ (the web bootstrap main.js is not used by the desktop page).
ENGINE_ENTRIES = ("state.js", "dispatch.js", "persist.js", "display.js", "keypad.js")
APP_FILES = ("fieldguard.js", "app.js")

WEB_CSP = ("default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; "
           "manifest-src 'self'; worker-src 'self'")
SW_REGISTER = ("if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) "
               "{ window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); }")


def safe_link(url) -> str | None:
    """Return url if it is exactly one of the app's own links, else None."""
    if not isinstance(url, str) or len(url) > 200 or not _LINK_CHARS.match(url):
        return None
    parts = urlsplit(url)
    if parts.scheme != "https" or parts.query or parts.fragment or "@" in parts.netloc:
        return None
    return url if url in LINKS else None


def _safe_json_for_script(value) -> str:
    """JSON that cannot close a <script> element or break out of it."""
    text = json.dumps(value, ensure_ascii=False)
    return text.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026") \
               .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def load_themes(ui_dir: Path) -> dict:
    data = json.loads((Path(ui_dir) / "themes.json").read_text(encoding="utf-8"))
    if tuple(data.get("order", ())) != THEME_IDS:
        raise ValueError("themes.json order must match store.THEME_IDS")
    return data


def build_html(ui_dir: Path, src_dir: Path, settings: dict, calc_state=None, web: str | None = None) -> str:
    """The page. web=None: the desktop page. web="hosted": the GitHub Pages page (manifest,
    service worker). web="download": the single offline HTML file. The web pages take their
    settings and memory from the browser's local storage (webhost.js), not from the host."""
    ui_dir, src_dir = Path(ui_dir), Path(src_dir)

    def read(name: str) -> str:
        return (ui_dir / name).read_text(encoding="utf-8")

    page = read("index.html")
    for ph in PLACEHOLDERS:
        if page.count(ph) != 1:
            raise ValueError(f"index.html must contain {ph} exactly once")
    info = {"name": version.APP_NAME, "version": version.VERSION, "face": [FACE_W, FACE_H],
            "website": version.WEBSITE, "feedback": version.FEEDBACK_URL}
    if web:
        if web not in ("hosted", "download"):
            raise ValueError("web must be None, 'hosted' or 'download'")
        info.update({"version": version.VERSION + " (web)", "download": version.DOWNLOAD_URL,
                     "desktop": version.DESKTOP_URL})
        links = [version.WEBSITE, version.FEEDBACK_URL, version.DOWNLOAD_URL, version.DESKTOP_URL]
        state = (f"window.__web=true; "
                 f"window.__themes={_safe_json_for_script(load_themes(ui_dir))}; "
                 f"window.__appInfo={_safe_json_for_script(info)}; "
                 f"window.__webTexts={_safe_json_for_script({'help': help_text(web=True), 'about': about_text(web=True)})}; "
                 f"window.__webLinks={_safe_json_for_script(links)};\n" + read("webhost.js"))
        styles = read("faceplate.css") + "\n" + read("web.css")
    else:
        state = (f"window.__hostSettings={_safe_json_for_script(settings)}; "
                 f"window.__savedState={_safe_json_for_script(calc_state)}; "
                 f"window.__themes={_safe_json_for_script(load_themes(ui_dir))}; "
                 f"window.__appInfo={_safe_json_for_script(info)};")
        styles = read("faceplate.css")
    app = "\n".join(read(f) for f in APP_FILES)
    if web == "hosted":
        app += "\n" + SW_REGISTER
    parts = {
        "/*__STATE__*/": state,
        "/*__STYLES__*/": styles,
        "/*__BRIDGE__*/": read("bridge.js"),
        "/*__ENGINE__*/": bundle(src_dir, ENGINE_ENTRIES),
        "/*__APP__*/": app,
    }
    out, rest = [], page
    while True:
        hits = [(rest.find(ph), ph) for ph in parts if rest.find(ph) >= 0]
        if not hits:
            out.append(rest)
            break
        idx, ph = min(hits)
        out.append(rest[:idx])
        out.append(parts.pop(ph))
        rest = rest[idx + len(ph):]
    html = "".join(out)
    if web:
        old_csp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:"
        if old_csp not in html:
            raise ValueError("index.html CSP changed; update host.WEB_CSP")
        html = html.replace(old_csp, WEB_CSP if web == "hosted" else old_csp)
        head = ['<meta name="viewport" content="width=device-width, initial-scale=1">',
                '<meta name="description" content="PracCalc Financial: free practice financial calculator with a two-line '
                'display - TVM, cash flows, NPV, IRR, amortization, bonds, depreciation, statistics.">',
                '<meta name="theme-color" content="#23263A">']
        if web == "hosted":
            head += ['<link rel="manifest" href="manifest.webmanifest">',
                     '<link rel="icon" href="icons/icon-192.png">',
                     '<link rel="apple-touch-icon" href="icons/icon-180.png">']
        html = html.replace("<title>", "\n".join(head) + "\n<title>", 1)
    return html


def max_scale_for(work_area) -> float:
    if not work_area:
        return MAX_SCALE
    _, _, w, h = work_area
    if w <= 0 or h <= 0:
        return MAX_SCALE
    fit = min((w - EDGE) / FACE_W, (h - EDGE) / FACE_H)
    return max(MIN_SCALE, min(MAX_SCALE, fit))


def centred_position(work_area, width: int, height: int):
    if not work_area:
        return None
    x, y, w, h = work_area
    return (x + max(0, (w - width) // 2), y + max(0, (h - height) // 2))


def window_size(scale: float):
    return (round(FACE_W * scale), round(FACE_H * scale))


def help_text(web: bool = False) -> str:
    if web:
        mouse = ("Mouse or touch\n"
                 "  Click or tap a key. The menu button (three dots, top right) or a right-click opens\n"
                 "  Help, About, Website, Report a problem, Theme, key click sound, PC key labels,\n"
                 "  Copy, Paste, Full screen, Download for offline use and the Windows desktop app.\n"
                 "  Full screen hides the browser and phone bars; installed on a phone, the app opens\n"
                 "  full screen by itself (swipe from the edge to show the phone's bars).\n\n")
    else:
        mouse = ("Mouse\n"
                 "  Click a key. Drag the case to move the window; drag a corner to resize.\n"
                 "  Right-click: Help, About, Website, Report a problem, Theme, Keep on top,\n"
                 "  key click sound, PC key labels, Copy, Paste, Size, Minimise, Exit.\n\n")
    note = ("  Some browsers keep an F-key for themselves (F12 opens developer tools):\n"
            "  use o for ON/OFF, or the mouse.\n\n") if web else ""
    return (
        f"{version.APP_NAME} {version.VERSION}{' (web)' if web else ''} - Help\n\n"
        "A two-line financial calculator: time value of money, cash flows (NPV, IRR),\n"
        "amortization, bonds, depreciation, statistics, interest conversion, breakeven,\n"
        "profit margin, percent change and dates. Worksheets are shown on the display:\n"
        "up/down arrows move between fields, ENTER stores a value, CPT computes,\n"
        "2ND SET changes a setting, 2ND QUIT leaves the worksheet.\n\n"
        + mouse +
        "PC keyboard (every key has one)\n"
        "  0-9 .   + - * /   ( )   ^ (y to the x)   = (equals)   %\n"
        "  Enter: ENTER   c: CPT   Up/Down: arrows   Backspace or Right: the right arrow\n"
        "  s: 2ND   q: 2ND QUIT   Esc: CE/C   n: +/-   F12 or o: ON/OFF\n"
        "  F2 CF   F3 NPV   F4 IRR   F5 N   F6 I/Y   F7 PV   F8 PMT   F9 FV\n"
        "  r: square root   t: x squared   i: 1/x   v: INV   l: LN   m: STO   k: RCL\n"
        "  Ctrl+C copy the display   Ctrl+V paste a number   F1 this help\n"
        "  Shift+F10 or the Menu key: the right-click menu\n\n"
        + note
        + ("The calculator's memory is kept in this browser between visits." if web else
           "Exit from the right-click menu or Alt+F4; the calculator's memory is kept.")
    )


def about_text(web: bool = False) -> str:
    v = version
    if web:
        privacy = ("Privacy: the calculator runs in your browser. It keeps its settings and memory in\n"
                   "this browser's local storage on this device and sends nothing anywhere. GitHub\n"
                   "Pages, which hosts this page, may log visitors' IP addresses. Website, Report a\n"
                   "problem and Download open a page only when you choose them.\n\n")
        third = ("Third-party: none in the page. Hosted on GitHub Pages.\n"
                 "See THIRD-PARTY-NOTICES.txt in the repository.")
    else:
        privacy = ("Privacy: PracCalc Financial works offline. It stores its settings and calculator\n"
                   "memory only in its data folder on this PC and sends nothing anywhere. The\n"
                   "Website and Report a problem menu items open your browser only when you choose them.\n\n")
        third = ("Third-party: pywebview (BSD-3-Clause), pythonnet (MIT), clr_loader (MIT),\n"
                 "cffi (MIT), pycparser (BSD-3-Clause), bottle (MIT), proxy_tools (MIT),\n"
                 "typing_extensions (PSF-2.0), Microsoft WebView2, Python (PSF).\n"
                 "See THIRD-PARTY-NOTICES.txt.")
    return (
        f"{v.APP_NAME}  version {v.VERSION}{' (web)' if web else ''}\n"
        f"{'Financial calculator for the browser' if web else 'Desktop financial calculator'} by {v.DEVELOPER}.\n"
        f"{v.BRAND_NOTE}\n\n"
        f"Website: {v.WEBSITE}\n"
        f"Feedback: GitHub Issues, {v.FEEDBACK_URL}\n"
        f"(please put \"{v.APP_NAME} {v.VERSION}\" in the title)\n\n"
        "Provided \"as is\", without warranty of any kind. Not approved for any\n"
        "examination. Not made by, approved by or affiliated with any calculator maker.\n\n"
        + privacy +
        f"{v.COPYRIGHT}\n"
        "Calculator engine adapted from FinCalc by He Ren (MIT licence).\n"
        + third
    )


class Api:
    """Methods callable from JavaScript (window.pywebview.api.<name>)."""

    def __init__(self, store: Store, window_adapter, opener=None):
        self._store = store
        self._win = window_adapter
        self._open = opener or (lambda u: webbrowser.open(u, new=2))

    def ready(self):
        self._win.show()
        return {"ok": True}

    def minimize(self):
        self._win.minimize()
        return {"ok": True}

    def close(self):
        self._store.flush()
        self._win.close()
        return {"ok": True}

    def beginResize(self, corner="se"):
        corner = corner if corner in ("nw", "ne", "sw", "se") else "se"
        return {"ok": bool(self._win.begin_resize(corner))}

    def beginDrag(self):
        return {"ok": bool(self._win.begin_drag())}

    def setOnTop(self, on=False):
        on = bool(on)
        self._win.set_on_top(on)
        return {"onTop": on}

    def help(self):
        self._win.show_message(f"{version.APP_NAME} Help", help_text())
        return {"ok": True}

    def about(self):
        self._win.show_message(f"About {version.APP_NAME}", about_text())
        return {"ok": True}

    def openLink(self, url=""):
        """Open the website or the feedback page in the default browser; anything else is refused."""
        u = safe_link(url)
        if not u:
            return {"ok": False}
        try:
            return {"ok": bool(self._open(u))}
        except Exception:  # noqa: BLE001 - no browser registered
            return {"ok": False}

    def getSettings(self):
        return {"settings": self._store.settings}

    def setSettings(self, settings=None):
        return {"ok": True, "settings": self._store.set_settings(settings)}

    def getState(self):
        return {"state": self._store.calc_state}

    def setState(self, state=None):
        return {"ok": self._store.set_calc_state(state)}

    def getLimits(self):
        return {"min": MIN_SCALE, "max": MAX_SCALE, "fit": max_scale_for(self._win.work_area())}

    def setScale(self, scale=1.0):
        scale = clamp_scale(scale, MAX_SCALE)
        w, h = window_size(scale)
        self._win.resize(w, h)
        pos = centred_position(self._win.work_area(), w, h)
        if pos:
            self._win.move(*pos)
        return {"scale": scale, "min": MIN_SCALE, "max": MAX_SCALE}

    def log(self, message=""):
        print("JSLOG", str(message)[:2000])
        return {"ok": True}

    def startup_size(self):
        return window_size(clamp_scale(self._store.settings.get("scale", 1.0)))
