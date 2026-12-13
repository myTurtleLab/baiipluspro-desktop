"""Start PracCalc Financial:  pythonw.exe -m praccalc_fin   (or python -m praccalc_fin to see messages).

Launcher reused from the owner's Sci-991CWUK 0.5.3 (myTurtleLab/fx911cwuk, Law Sir), with the
windows-on-screen guard (screens.py, WOS-01..05) added."""

from __future__ import annotations

import os
import sys
import threading
from pathlib import Path

from . import version


def app_root() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(os.path.abspath(__file__)).parent.parent


PKG_DIR = Path(os.path.abspath(__file__)).parent
IS_WIN = sys.platform == "win32"


def redirect_output(data_dir: Path) -> None:
    """Under pythonw.exe stdout/stderr are None; send them to a log file."""
    if sys.stdout is not None and sys.stderr is not None:
        return
    try:
        log = open(Path(data_dir) / "praccalc_fin.log", "a", encoding="utf-8", buffering=1)
    except OSError:
        log = open(os.devnull, "w", encoding="utf-8")
    sys.stdout = sys.stdout or log
    sys.stderr = sys.stderr or log


# --- Windows helpers (ctypes, standard library only) ------------------------------
def _user32():
    import ctypes
    return ctypes.windll.user32


def message_box(text: str, title: str, owner: int = 0, icon: int = 0x40) -> None:
    if IS_WIN:
        _user32().MessageBoxW(owner, text, title, icon | 0x10000)  # MB_SETFOREGROUND
    else:
        print(f"{title}\n{text}")


def set_app_id() -> None:
    if IS_WIN:
        try:
            import ctypes
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(version.APP_USER_MODEL_ID)
        except (AttributeError, OSError):
            pass


_mutex = None


def single_instance() -> bool:
    """True if this is the only running copy. Otherwise focus or report the other copy."""
    global _mutex
    if not IS_WIN:
        return True
    import ctypes
    kernel32 = ctypes.windll.kernel32
    kernel32.CreateMutexW.restype = ctypes.c_void_p
    _mutex = kernel32.CreateMutexW(None, False, "Local\\LawSir_PracCalcFinancial_SingleInstance")
    if not _mutex or kernel32.GetLastError() != 183:  # ERROR_ALREADY_EXISTS
        return True
    user32 = _user32()
    hwnd = user32.FindWindowW(None, version.WINDOW_TITLE)
    if hwnd:
        user32.ShowWindow(hwnd, 9)  # SW_RESTORE
        user32.SetForegroundWindow(hwnd)
    else:
        message_box(f"Another copy of {version.APP_NAME} (perhaps an older version) is already "
                    f"running.\n\nClose it first: right-click it and choose Exit.", version.APP_NAME, icon=0x30)
    return False


def resize_scale(width_px, height_px, face_w_px, face_h_px, lo, hi) -> float:
    """Scale for a corner drag: the larger of the two ratios, so the case follows the
    cursor on either axis; rounded to 1 % and clamped to [lo, hi] (FR-HOST-18)."""
    s = max(width_px / face_w_px, height_px / face_h_px)
    s = round(s * 100) / 100
    return max(lo, min(hi, s))


class WindowAdapter:
    """What host.Api needs from the window, on top of pywebview."""

    def __init__(self, window):
        self.w = window
        self._shown = False

    def _hwnd(self) -> int:
        try:
            return int(self.w.native.Handle.ToInt64())
        except Exception:
            return 0

    def show(self):
        if not self._shown:
            self._shown = True
            apply_round_region(self._hwnd())
            self.w.show()

    def minimize(self):
        self.w.minimize()

    def close(self):
        self.w.destroy()

    def set_on_top(self, on: bool):
        """Keep on top (FR-HOST-19). Done with SetWindowPos(HWND_TOPMOST / HWND_NOTOPMOST,
        SWP_ASYNCWINDOWPOS) rather than pywebview's on_top, which sets the WinForms TopMost
        property from the API thread and hung the window on the owner's PC (1.0.6 test)."""
        hwnd = self._hwnd() if IS_WIN else 0
        if not hwnd:
            self.w.on_top = bool(on)
            return
        import ctypes
        user32 = _user32()
        user32.SetWindowPos.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_int,
                                        ctypes.c_int, ctypes.c_int, ctypes.c_uint]
        after = ctypes.c_void_p(-1 if on else -2)            # HWND_TOPMOST / HWND_NOTOPMOST
        flags = 0x0001 | 0x0002 | 0x0010 | 0x4000           # NOSIZE|NOMOVE|NOACTIVATE|ASYNCWINDOWPOS
        user32.SetWindowPos(ctypes.c_void_p(hwnd), after, 0, 0, 0, 0, flags)

    def resize(self, width: int, height: int):
        self.w.resize(int(width), int(height))
        apply_round_region(self._hwnd())

    def move(self, x: int, y: int):
        self.w.move(int(x), int(y))

    def begin_drag(self) -> bool:
        """Drag the window with the mouse (FR-HOST-06).

        Polls the cursor in screen pixels until the left button is up and moves the
        window by the same distance with SetWindowPos. Works in physical pixels, so it
        does not depend on the page's mouse events or on display scaling."""
        if not IS_WIN or getattr(self, "_dragging", False):
            return False
        hwnd = self._hwnd()
        if not hwnd:
            return False
        self._dragging = True
        threading.Thread(target=self._drag_loop, args=(hwnd,), daemon=True).start()
        return True

    def begin_resize(self, corner: str) -> bool:
        """Resize from a corner of the case (FR-HOST-18): the opposite corner stays put,
        the size follows the cursor with the case's aspect ratio, 45 % to 250 %."""
        if not IS_WIN or getattr(self, "_dragging", False):
            return False
        hwnd = self._hwnd()
        if not hwnd:
            return False
        self._dragging = True
        threading.Thread(target=self._resize_loop, args=(hwnd, corner), daemon=True).start()
        return True

    def _resize_loop(self, hwnd: int, corner: str) -> None:
        import ctypes
        import time
        from ctypes import wintypes
        from .host import FACE_W, FACE_H
        from .store import MIN_SCALE, MAX_SCALE
        user32 = _user32()
        user32.GetWindowRect.argtypes = [ctypes.c_void_p, ctypes.POINTER(wintypes.RECT)]
        user32.SetWindowPos.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_int,
                                        ctypes.c_int, ctypes.c_int, ctypes.c_uint]
        SWP = 0x0004 | 0x0010   # NOZORDER | NOACTIVATE
        try:
            dpi = 96
            try:
                dpi = user32.GetDpiForWindow(ctypes.c_void_p(hwnd)) or 96
            except Exception:
                pass
            f = dpi / 96.0
            rect = wintypes.RECT()
            user32.GetWindowRect(ctypes.c_void_p(hwnd), ctypes.byref(rect))
            ax = rect.right if "w" in corner else rect.left      # fixed (opposite) corner
            ay = rect.bottom if "n" in corner else rect.top
            # Keep the grab point under the cursor: the moving corner is offset from the
            # cursor by where the grip was pressed (otherwise the cursor sits on the
            # clipped-off corner and the release lands outside the window).
            start = wintypes.POINT()
            user32.GetCursorPos(ctypes.byref(start))
            ox = (rect.left if "w" in corner else rect.right) - start.x
            oy = (rect.top if "n" in corner else rect.bottom) - start.y
            last = None
            deadline = time.monotonic() + 120
            while user32.GetAsyncKeyState(0x01) & 0x8000 and time.monotonic() < deadline:
                cur = wintypes.POINT()
                user32.GetCursorPos(ctypes.byref(cur))
                rw, rh = abs(cur.x + ox - ax), abs(cur.y + oy - ay)
                scale = resize_scale(rw, rh, FACE_W * f, FACE_H * f, MIN_SCALE, MAX_SCALE)
                w, h = round(FACE_W * f * scale), round(FACE_H * f * scale)
                if (w, h) != last:
                    last = (w, h)
                    x = ax - w if "w" in corner else ax
                    y = ay - h if "n" in corner else ay
                    user32.SetWindowPos(ctypes.c_void_p(hwnd), None, x, y, w, h, SWP)
                    apply_round_region(hwnd)
                time.sleep(0.016)
        except Exception as exc:  # noqa: BLE001
            print("resize failed:", exc)
        finally:
            self._dragging = False

    def _drag_loop(self, hwnd: int) -> None:
        import ctypes
        import time
        from ctypes import wintypes
        user32 = _user32()
        user32.GetWindowRect.argtypes = [ctypes.c_void_p, ctypes.POINTER(wintypes.RECT)]
        user32.SetWindowPos.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_int,
                                        ctypes.c_int, ctypes.c_int, ctypes.c_uint]
        SWP = 0x0001 | 0x0004 | 0x0010   # NOSIZE | NOZORDER | NOACTIVATE
        try:
            start, rect = wintypes.POINT(), wintypes.RECT()
            user32.GetCursorPos(ctypes.byref(start))
            user32.GetWindowRect(ctypes.c_void_p(hwnd), ctypes.byref(rect))
            last = (start.x, start.y)
            deadline = time.monotonic() + 120
            while user32.GetAsyncKeyState(0x01) & 0x8000 and time.monotonic() < deadline:
                cur = wintypes.POINT()
                user32.GetCursorPos(ctypes.byref(cur))
                if (cur.x, cur.y) != last:
                    last = (cur.x, cur.y)
                    user32.SetWindowPos(ctypes.c_void_p(hwnd), None, rect.left + cur.x - start.x,
                                        rect.top + cur.y - start.y, 0, 0, SWP)
                time.sleep(0.008)
        except Exception as exc:  # noqa: BLE001
            print("drag failed:", exc)
        finally:
            self._dragging = False

    def work_area(self):
        """Work area of the window's monitor in logical pixels, or None."""
        if not IS_WIN:
            return None
        try:
            import ctypes
            from ctypes import wintypes

            class MONITORINFO(ctypes.Structure):
                _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT),
                            ("rcWork", wintypes.RECT), ("dwFlags", wintypes.DWORD)]

            user32 = _user32()
            user32.MonitorFromWindow.restype = ctypes.c_void_p
            user32.MonitorFromWindow.argtypes = [ctypes.c_void_p, wintypes.DWORD]
            user32.GetMonitorInfoW.argtypes = [ctypes.c_void_p, ctypes.POINTER(MONITORINFO)]
            hwnd = self._hwnd()
            mon = user32.MonitorFromWindow(hwnd, 2)  # MONITOR_DEFAULTTONEAREST
            info = MONITORINFO()
            info.cbSize = ctypes.sizeof(MONITORINFO)
            if not user32.GetMonitorInfoW(mon, ctypes.byref(info)):
                return None
            dpi = 96
            try:
                dpi = user32.GetDpiForWindow(ctypes.c_void_p(hwnd)) or 96
            except AttributeError:
                pass
            s = dpi / 96.0
            r = info.rcWork
            return (round(r.left / s), round(r.top / s),
                    round((r.right - r.left) / s), round((r.bottom - r.top) / s))
        except Exception:
            return None

    def show_message(self, title: str, text: str):
        threading.Thread(target=message_box, args=(text, title, self._hwnd()), daemon=True).start()


ZONE_STREAM = ":Zone.Identifier"


def unblock_own_files(root: Path) -> int:
    """Remove Windows' "downloaded from the internet" mark (the Zone.Identifier stream)
    from the app's own .dll and .pyd files, as PowerShell's Unblock-File does.

    .NET Framework refuses to load a marked assembly, so pythonnet failed with
    "Failed to resolve Python.Runtime.Loader.Initialize" when the zip was unzipped
    without Unblock (1.0.0 defect D-01). Only files inside the app folder are touched.
    Returns the number of marks removed.
    """
    removed = 0
    for sub in ("python", "praccalc_fin"):
        base = Path(root) / sub
        if not base.is_dir():
            continue
        for dirpath, _dirs, files in os.walk(base):
            for name in files:
                if not name.lower().endswith((".dll", ".pyd")):
                    continue
                try:
                    os.remove(os.path.join(dirpath, name) + ZONE_STREAM)
                    removed += 1
                except OSError:
                    pass  # no mark, or read-only folder
    return removed


START_FAILED = (
    "{app} could not start.\n\n{error}\n\n"
    "Try:\n"
    "1. Right-click the downloaded zip > Properties > tick Unblock > OK, then unzip it again.\n"
    "2. Install the Microsoft Edge WebView2 Runtime and .NET Framework 4.8 if they are missing.\n\n"
    "Details are in {log}."
)


# Case outline at 100 % (390 x 760 logical px): ui/faceplate.css .case has radius 26 px.
CASE_RADIUS_TOP = 26 / 390
CASE_RADIUS_BOTTOM = 26 / 390


def round_region_spec(width: int, height: int):
    """Two rounded rectangles (top corners, bottom corners) whose union is the case
    outline, in the window's physical pixels: [(x0, y0, x1, y1, ellipse_w, ellipse_h), ...]."""
    rt = max(1, round(width * CASE_RADIUS_TOP))
    rb = max(1, round(width * CASE_RADIUS_BOTTOM))
    mid = height // 2
    return [(0, 0, width + 1, mid + rb + 1, 2 * rt, 2 * rt),
            (0, mid - rt, width + 1, height + 1, 2 * rb, 2 * rb)]


def apply_round_region(hwnd: int) -> bool:
    """Clip the frameless window to the case outline, so the corners outside the rounded
    case are neither drawn nor clickable (1.0.1 showed white corners, D-03).
    A colour key (TransparencyKey) was tried first and made the whole window click-through,
    because WebView2 draws in a child window over a form filled with the key colour."""
    if not IS_WIN or not hwnd:
        return False
    import ctypes
    from ctypes import wintypes
    user32, gdi32 = ctypes.windll.user32, ctypes.windll.gdi32
    gdi32.CreateRoundRectRgn.restype = ctypes.c_void_p
    gdi32.CombineRgn.argtypes = [ctypes.c_void_p] * 3 + [ctypes.c_int]
    gdi32.DeleteObject.argtypes = [ctypes.c_void_p]
    user32.SetWindowRgn.argtypes = [ctypes.c_void_p, ctypes.c_void_p, wintypes.BOOL]
    rect = wintypes.RECT()
    if not user32.GetWindowRect(ctypes.c_void_p(hwnd), ctypes.byref(rect)):
        return False
    w, h = rect.right - rect.left, rect.bottom - rect.top
    a, b = (gdi32.CreateRoundRectRgn(*spec) for spec in round_region_spec(w, h))
    gdi32.CombineRgn(a, a, b, 2)  # RGN_OR
    gdi32.DeleteObject(b)
    # The system owns the region after a successful SetWindowRgn.
    if not user32.SetWindowRgn(ctypes.c_void_p(hwnd), a, True):
        gdi32.DeleteObject(a)
        return False
    return True


def set_window_icon(window, ico: Path) -> None:
    try:
        from System.Drawing import Icon  # pythonnet, present with the WinForms backend
        window.native.Icon = Icon(str(ico))
    except Exception:
        pass


def patch_pywebview_glob() -> bool:
    """Make pywebview find its own JavaScript when the app folder name has [ ] * or ?
    (FR-HOST-17, 1.0.5).

    pywebview's util.load_js_files() looks for webview/js/**/*.js with glob(), which reads
    "[Calculators]" in a path as a character class and finds nothing. Without those files
    window.pywebview is never created, so every call from the page to the host (About,
    close, drag, settings, ownership) silently does nothing. The folder part of the
    pattern is escaped; the wildcards after it are kept."""
    import glob as _glob
    try:
        import webview.util as wu
    except Exception:
        return False
    if getattr(wu, "_calc_glob_patched", False):
        return True

    def safe_glob(pattern, *args, **kwargs):
        js_dir = wu.get_js_dir()
        if isinstance(pattern, str) and pattern.startswith(js_dir):
            pattern = _glob.escape(js_dir) + pattern[len(js_dir):]
        return _glob.glob(pattern, *args, **kwargs)

    wu.glob = safe_glob
    wu._calc_glob_patched = True
    return True


# --- Windows on screen (FR-HOST-21; Common/Windows on screen requirements v2) -------------
def monitor_work_areas():
    """[(x, y, w, h) work area of every monitor] and the primary one, in physical pixels."""
    import ctypes
    from ctypes import wintypes

    class MONITORINFO(ctypes.Structure):
        _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT),
                    ("rcWork", wintypes.RECT), ("dwFlags", wintypes.DWORD)]

    user32 = _user32()
    areas, primary = [], None
    proc_type = ctypes.WINFUNCTYPE(wintypes.BOOL, ctypes.c_void_p, ctypes.c_void_p,
                                   ctypes.POINTER(wintypes.RECT), ctypes.c_void_p)
    user32.GetMonitorInfoW.argtypes = [ctypes.c_void_p, ctypes.POINTER(MONITORINFO)]
    user32.EnumDisplayMonitors.argtypes = [ctypes.c_void_p, ctypes.c_void_p, proc_type, ctypes.c_void_p]

    def cb(hmon, _hdc, _rect, _data):
        nonlocal primary
        info = MONITORINFO()
        info.cbSize = ctypes.sizeof(MONITORINFO)
        if user32.GetMonitorInfoW(hmon, ctypes.byref(info)):
            r = info.rcWork
            a = (r.left, r.top, r.right - r.left, r.bottom - r.top)
            areas.append(a)
            if info.dwFlags & 1:            # MONITORINFOF_PRIMARY
                primary = a
        return True

    user32.EnumDisplayMonitors(None, None, proc_type(cb), None)
    return areas, primary


def start_screen_guard(adapter, every: float = 2.0) -> None:
    """Every 2 s (WOS-03, as the owner's Tk apps), move the window back to the primary
    screen when it is no longer reachable (WOS-01, -04, -05). Windows only."""
    if not IS_WIN:
        return
    import time
    from .screens import keep_on_screen

    def loop():
        import ctypes
        from ctypes import wintypes
        user32 = _user32()
        user32.GetWindowRect.argtypes = [ctypes.c_void_p, ctypes.POINTER(wintypes.RECT)]
        user32.SetWindowPos.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_int,
                                        ctypes.c_int, ctypes.c_int, ctypes.c_uint]
        while True:
            time.sleep(every)
            try:
                hwnd = adapter._hwnd()
                if not hwnd or getattr(adapter, "_dragging", False):
                    continue
                rect = wintypes.RECT()
                if not user32.GetWindowRect(ctypes.c_void_p(hwnd), ctypes.byref(rect)):
                    continue
                cur = (rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top)
                areas, primary = monitor_work_areas()
                new = keep_on_screen(cur, areas, primary)
                if new:
                    print("window moved back on screen:", cur, "->", new)
                    user32.SetWindowPos(ctypes.c_void_p(hwnd), None, new[0], new[1], new[2], new[3],
                                        0x0004 | 0x0010)        # NOZORDER | NOACTIVATE
                    apply_round_region(hwnd)
            except Exception as exc:  # noqa: BLE001
                print("screen guard:", exc)

    threading.Thread(target=loop, daemon=True).start()


def main() -> int:
    from .store import choose_data_dir

    data_dir = choose_data_dir(app_root())
    redirect_output(data_dir)
    if not single_instance():
        return 0
    set_app_id()
    if IS_WIN:
        n = unblock_own_files(app_root())
        if n:
            print(f"Removed the downloaded-file mark from {n} files.")
    try:
        return _run(data_dir)
    except Exception as exc:  # show the user something instead of failing silently
        import traceback
        traceback.print_exc()
        message_box(START_FAILED.format(app=version.APP_NAME, error=f"{type(exc).__name__}: {exc}",
                                        log=Path(data_dir) / "praccalc_fin.log"),
                    version.APP_NAME, icon=0x10)
        return 1


def _run(data_dir: Path) -> int:
    from .store import Store

    import webview  # third-party: pywebview
    patch_pywebview_glob()
    from .host import Api, FACE_W, FACE_H, build_html, centred_position

    store = Store(data_dir)
    html = build_html(PKG_DIR / "ui", app_root() / "src", store.settings, store.calc_state)

    holder = {}

    class LazyAdapter:
        def __getattr__(self, name):
            return getattr(holder["adapter"], name)

    api = Api(store, LazyAdapter())
    width, height = api.startup_size()

    window = webview.create_window(
        version.WINDOW_TITLE, html=html, js_api=api,
        width=width, height=height, min_size=(int(FACE_W * 0.45), int(FACE_H * 0.45)),
        resizable=False, frameless=True, easy_drag=False, transparent=True,
        hidden=True, zoomable=False, text_select=False, shadow=False,
        background_color="#000000",
    )
    adapter = WindowAdapter(window)
    holder["adapter"] = adapter

    def on_before_show():
        set_window_icon(window, PKG_DIR / "assets" / "app.ico")

    def on_loaded():
        pos = centred_position(adapter.work_area(), width, height)
        if pos:
            adapter.move(*pos)
        if store.settings.get("onTop"):          # FR-HOST-19: Keep on top is remembered
            api.setOnTop(True)
        start_screen_guard(adapter)              # FR-HOST-21: windows on screen (WOS-03)
        # Safety net, as upstream: show after 1.5 s even if the page never says "ready".
        threading.Timer(1.5, adapter.show).start()

    window.events.before_show += on_before_show
    window.events.loaded += on_loaded

    def on_closing():
        store.flush()               # FR-DATA-03: closing saves the memory

    window.events.closing += on_closing
    webview.start(gui="edgechromium" if IS_WIN else None, private_mode=True, debug=False)
    store.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
