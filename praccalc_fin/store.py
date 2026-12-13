"""Settings and calculator memory storage (FR-DATA-01..06).

Two files in the data folder (portable `data` beside the app, else
%LOCALAPPDATA%\\PracCalcFinancial, else ~/.praccalcfinancial):
  settings.json  host settings (size, keep on top, sound, PC key labels, theme)
  state.json     the calculator's memory, as written by the page (src/persist.js snapshot)

Host settings are validated field by field here. The calculator state is checked here for
type, size and nesting only; the page validates every field again when it loads it
(persist.restore). Files are written atomically (temporary file, fsync, replace) and are
never executed. Reused from the owner's Sci-991CWUK 0.5.3 store.py (myTurtleLab/fx911cwuk).
"""

from __future__ import annotations

import json
import math
import os
import tempfile
import threading
from pathlib import Path

MIN_SCALE = 0.45
MAX_SCALE = 2.50

THEME_IDS = ("original", "teal", "mist", "powder", "royal")
DEFAULTS: dict = {"scale": 1.0, "sound": False, "onTop": False, "pckeys": False, "theme": "original"}
_BOOLS = ("sound", "onTop", "pckeys")

DATA_NAME = "PracCalcFinancial"
SETTINGS_FILE = "settings.json"
STATE_FILE = "state.json"
MAX_SETTINGS_BYTES = 64 * 1024
MAX_STATE_BYTES = 1024 * 1024
MAX_DEPTH = 40


def clamp_scale(value, max_scale: float = MAX_SCALE) -> float:
    hi = max(MIN_SCALE, min(MAX_SCALE, float(max_scale)))
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        value = 1.0
    return round(max(MIN_SCALE, min(hi, float(value))), 4)


def sanitize_settings(raw) -> dict:
    out = dict(DEFAULTS)
    if not isinstance(raw, dict):
        return out
    for key in _BOOLS:
        if isinstance(raw.get(key), bool):
            out[key] = raw[key]
    if "scale" in raw:
        out["scale"] = clamp_scale(raw.get("scale"))
    if raw.get("theme") in THEME_IDS:
        out["theme"] = raw["theme"]
    return out


def _depth_ok(value, depth=0) -> bool:
    if depth > MAX_DEPTH:
        return False
    if isinstance(value, dict):
        return all(isinstance(k, str) and _depth_ok(v, depth + 1) for k, v in value.items())
    if isinstance(value, list):
        return all(_depth_ok(v, depth + 1) for v in value)
    return value is None or isinstance(value, (str, int, float, bool))


def sanitize_calc_state(raw):
    """Keep the calculator state only if it is a JSON object of the expected schema,
    small enough and not too deeply nested; otherwise None (the calculator starts fresh)."""
    if not isinstance(raw, dict) or raw.get("schema") != 1:
        return None
    try:
        text = json.dumps(raw, ensure_ascii=False, allow_nan=False)
    except (TypeError, ValueError):
        return None
    if len(text.encode("utf-8")) > MAX_STATE_BYTES or not _depth_ok(raw):
        return None
    return raw


def _writable(folder: Path) -> bool:
    try:
        folder.mkdir(parents=True, exist_ok=True)
        fd, probe = tempfile.mkstemp(dir=folder, prefix=".probe-")
        os.close(fd)
        os.remove(probe)
        return True
    except OSError:
        return False


def choose_data_dir(app_root: Path) -> Path:
    candidates = [Path(app_root) / "data"]
    local = os.environ.get("LOCALAPPDATA")
    if local:
        candidates.append(Path(local) / DATA_NAME)
    candidates.append(Path.home() / ("." + DATA_NAME.lower()))
    for c in candidates:
        if _writable(c):
            return c
    return candidates[-1]


def _read_json(path: Path, limit: int):
    try:
        if path.stat().st_size > limit:
            print(f"{path.name} is too large; using defaults")
            return None
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def atomic_write(path: Path, text: str) -> bool:
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=path.parent, prefix="." + path.stem + "-", suffix=".tmp")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                f.write(text)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, path)
        except BaseException:
            try:
                os.remove(tmp)
            except OSError:
                pass
            raise
        return True
    except OSError:
        return False


class Store:
    def __init__(self, data_dir: Path):
        self.dir = Path(data_dir)
        self._lock = threading.Lock()
        self._settings = sanitize_settings(_read_json(self.dir / SETTINGS_FILE, MAX_SETTINGS_BYTES))
        self._state = sanitize_calc_state(_read_json(self.dir / STATE_FILE, MAX_STATE_BYTES))
        self._dirty = False

    @property
    def settings(self) -> dict:
        return dict(self._settings)

    def set_settings(self, raw) -> dict:
        with self._lock:
            self._settings = sanitize_settings(raw)
            atomic_write(self.dir / SETTINGS_FILE, json.dumps(self._settings, indent=2))
        return self.settings

    @property
    def calc_state(self):
        return self._state

    def set_calc_state(self, raw) -> bool:
        st = sanitize_calc_state(raw)
        if st is None:
            return False
        with self._lock:
            self._state = st
            self._dirty = True
        return self.flush()

    def flush(self) -> bool:
        with self._lock:
            if not self._dirty or self._state is None:
                return True
            ok = atomic_write(self.dir / STATE_FILE, json.dumps(self._state, ensure_ascii=False))
            if ok:
                self._dirty = False
            return ok
