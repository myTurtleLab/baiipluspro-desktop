"""Shared pytest set-up: the project root on sys.path, and a Chromium for the page tests
(Playwright's own browser, else Microsoft Edge on Windows, else Google Chrome)."""
import shutil
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


def launch_chromium(p):
    errors = []
    for kwargs in ({}, {"channel": "msedge"}, {"channel": "chrome"}):
        try:
            return p.chromium.launch(**kwargs)
        except Exception as exc:  # noqa: BLE001
            errors.append(str(exc).splitlines()[0])
    for exe in ("google-chrome", "chromium", "chromium-browser"):
        path = shutil.which(exe)
        if path:
            try:
                return p.chromium.launch(executable_path=path, args=["--no-sandbox"])
            except Exception as exc:  # noqa: BLE001
                errors.append(str(exc).splitlines()[0])
    pytest.skip("no Chromium browser for the page tests: " + "; ".join(errors))
