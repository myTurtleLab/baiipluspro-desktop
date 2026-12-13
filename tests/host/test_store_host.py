"""T-HOST: settings and memory storage, page assembly, host API (fake window), links."""
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin import host, store, version  # noqa: E402


class FakeWin:
    def __init__(self):
        self.calls = []

    def __getattr__(self, name):
        def f(*a):
            self.calls.append((name, a))
            return True if name.startswith("begin") else None
        return f

    def work_area(self):
        return (0, 0, 1920, 1040)


def test_version_single_source():
    assert version.WINDOW_TITLE == f"{version.APP_NAME} ({version.VERSION})"
    assert version.VERSION.count(".") == 2
    pkg = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    assert "version" not in pkg, "the version lives only in praccalc_fin/version.py"
    assert version.VERSION in (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")


def test_settings_sanitised_field_by_field():
    s = store.sanitize_settings({"scale": 9, "sound": "yes", "onTop": True, "pckeys": 1,
                                 "theme": "neon", "evil": "x"})
    assert s == {"scale": store.MAX_SCALE, "sound": False, "onTop": True, "pckeys": False, "theme": "original"}
    assert store.sanitize_settings({"theme": "mist", "scale": 0.1})["theme"] == "mist"
    assert store.sanitize_settings({"scale": 0.1})["scale"] == store.MIN_SCALE
    assert store.sanitize_settings({"scale": float("nan")})["scale"] == 1.0
    assert store.sanitize_settings("junk") == store.DEFAULTS


def test_calc_state_checked_for_schema_size_and_depth():
    assert store.sanitize_calc_state({"schema": 1, "mem": [0] * 10}) is not None
    assert store.sanitize_calc_state({"schema": 2}) is None
    assert store.sanitize_calc_state([1]) is None
    deep = {"schema": 1}
    cur = deep
    for _ in range(60):
        cur["a"] = {}
        cur = cur["a"]
    assert store.sanitize_calc_state(deep) is None
    assert store.sanitize_calc_state({"schema": 1, "big": "x" * (store.MAX_STATE_BYTES + 1)}) is None
    assert store.sanitize_calc_state({"schema": 1, "n": float("inf")}) is None


@pytest.mark.parametrize("folder", ["data", "\u8a08\u6578\u6a5f [Calculators] d\u00e9j\u00e0"])
def test_store_round_trip_atomic_unicode_and_bracket_paths(tmp_path, folder):
    d = tmp_path / folder
    st = store.Store(d)
    st.set_settings({"theme": "royal", "scale": 1.25})
    assert st.set_calc_state({"schema": 1, "mem": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]})
    again = store.Store(d)
    assert again.settings["theme"] == "royal" and again.settings["scale"] == 1.25
    assert again.calc_state["mem"][9] == 10
    assert not list(d.glob("*.tmp")), "no temporary file left behind"


def test_damaged_files_give_defaults(tmp_path):
    (tmp_path / "settings.json").write_text("{not json", encoding="utf-8")
    (tmp_path / "state.json").write_text('{"schema": 1, "mem": ', encoding="utf-8")
    st = store.Store(tmp_path)
    assert st.settings == store.DEFAULTS and st.calc_state is None


def test_data_dir_prefers_portable_folder(tmp_path):
    assert store.choose_data_dir(tmp_path) == tmp_path / "data"


def test_build_html_has_every_part_once_and_no_external_loads():
    html = host.build_html(ROOT / "praccalc_fin" / "ui", ROOT / "src", store.DEFAULTS, None)
    for ph in host.PLACEHOLDERS:
        assert ph not in html
    assert "window.__mods = __m;" in html
    assert "default-src 'none'" in html
    for bad in ("http://", "<script src", "<link ", "import(", "fetch("):
        assert bad not in html.replace("https://pwc.hk/", "").replace(version.FEEDBACK_URL, ""), bad
    assert html.count("__m['state.js'] = (function") == 1


def test_saved_state_cannot_close_the_script_tag():
    html = host.build_html(ROOT / "praccalc_fin" / "ui", ROOT / "src", store.DEFAULTS,
                           {"schema": 1, "x": "</script><script>alert(1)</script>"})
    assert "</script><script>alert(1)" not in html


def test_index_placeholders_must_be_unique(tmp_path):
    ui = tmp_path / "ui"
    ui.mkdir()
    for f in (ROOT / "praccalc_fin" / "ui").iterdir():
        (ui / f.name).write_bytes(f.read_bytes())
    (ui / "index.html").write_text("<html>/*__STATE__*/</html>", encoding="utf-8")
    with pytest.raises(ValueError):
        host.build_html(ui, ROOT / "src", store.DEFAULTS)


def test_only_the_apps_own_links_open():
    opened = []
    api = host.Api(store.Store(ROOT / "build" / "tmp-data-test"), FakeWin(), opener=lambda u: opened.append(u) or True)
    assert api.openLink(version.WEBSITE)["ok"] and api.openLink(version.FEEDBACK_URL)["ok"]
    for bad in ("https://evil.example/", "javascript:alert(1)", "file:///C:/Windows", version.WEBSITE + "?q=1",
                "https://user@pwc.hk/", version.FEEDBACK_URL + "/../x", 42, None):
        assert not api.openLink(bad)["ok"], bad
    assert opened == [version.WEBSITE, version.FEEDBACK_URL]


def test_api_window_calls(tmp_path):
    win = FakeWin()
    api = host.Api(store.Store(tmp_path), win)
    r = api.setScale(1.5)
    assert r["scale"] == 1.5
    assert ("resize", (585, 1140)) in win.calls
    assert api.setScale(99)["scale"] == store.MAX_SCALE
    assert api.beginResize("bad")["ok"] and ("begin_resize", ("se",)) in win.calls
    assert api.setOnTop(1) == {"onTop": True}
    lim = api.getLimits()
    assert lim["min"] == store.MIN_SCALE and 1.3 < lim["fit"] < 1.4      # 1040 px high work area
    assert api.setState({"schema": 1, "mem": [0] * 10})["ok"] and not api.setState({"schema": 9})["ok"]
    api.about()
    api.help()
    texts = [a[1] for n, a in win.calls if n == "show_message"]
    assert any("PracCalc is a brand of Neo Time Consulting, used under licence." in t for t in texts)
    assert any("\u00a9 2026 Law Sir" in t for t in texts)


def test_user_facing_text_names_no_maker_or_model():
    """IP rule: no calculator maker or model in About, Help, the page or the themes."""
    page = host.build_html(ROOT / "praccalc_fin" / "ui", ROOT / "src", store.DEFAULTS)
    visible = (host.about_text() + host.help_text() + host.about_text(web=True) + host.help_text(web=True)
               + (ROOT / "praccalc_fin" / "ui" / "index.html").read_text(encoding="utf-8"))
    visible += (ROOT / "praccalc_fin" / "ui" / "themes.json").read_text(encoding="utf-8")
    for word in ("Texas", "TI ", "BA II", "BAII", "BA-II", "BA2", "Instruments"):
        assert word not in visible, word
    assert "Texas Instruments" not in page


def test_startup_size_follows_saved_scale(tmp_path):
    st = store.Store(tmp_path)
    st.set_settings({"scale": 0.5})
    assert host.Api(st, FakeWin()).startup_size() == (195, 380)


def test_web_pages_build_and_differ_only_where_they_should():
    ui, src = ROOT / "praccalc_fin" / "ui", ROOT / "src"
    hosted = host.build_html(ui, src, store.DEFAULTS, None, web="hosted")
    single = host.build_html(ui, src, store.DEFAULTS, None, web="download")
    assert "window.__web=true" in hosted and "window.__web=true" in single
    assert "manifest-src 'self'; worker-src 'self'" in hosted and "worker-src" not in single
    assert "localStorage" in hosted and "window.__hostSettings={" not in hosted
    assert "(web)" in host.about_text(web=True) and "local storage" in host.about_text(web=True)
    with pytest.raises(ValueError):
        host.build_html(ui, src, store.DEFAULTS, None, web="other")
