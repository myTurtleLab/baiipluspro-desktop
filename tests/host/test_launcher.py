"""T-HOST launcher: the parts of __main__.py that run without Windows (the rest is in the
by-hand checklist: window, drag, resize, keep on top, single instance on a real PC)."""
import io
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
import praccalc_fin.__main__ as launcher  # noqa: E402
from praccalc_fin import host, store  # noqa: E402


def test_app_root_is_the_folder_above_the_package():
    assert launcher.app_root() == ROOT
    assert (launcher.app_root() / "src" / "state.js").is_file(), "the page modules sit beside the package"


def test_corner_resize_keeps_shape_and_limits():
    w, h = host.FACE_W, host.FACE_H
    assert launcher.resize_scale(w * 1.5, h, w, h, store.MIN_SCALE, store.MAX_SCALE) == 1.5
    assert launcher.resize_scale(10, 10, w, h, store.MIN_SCALE, store.MAX_SCALE) == store.MIN_SCALE
    assert launcher.resize_scale(w * 9, h * 9, w, h, store.MIN_SCALE, store.MAX_SCALE) == store.MAX_SCALE


def test_round_region_covers_the_case():
    a, b = launcher.round_region_spec(390, 760)
    assert a[0] == 0 and a[2] == 391 and b[3] == 761
    assert a[4] == 2 * round(390 * 26 / 390)


def test_downloaded_file_marks_removed_only_inside_the_app(tmp_path):
    (tmp_path / "python").mkdir()
    (tmp_path / "praccalc_fin").mkdir()
    (tmp_path / "other").mkdir()
    marks = [tmp_path / "python" / "x.dll:Zone.Identifier", tmp_path / "praccalc_fin" / "y.pyd:Zone.Identifier",
             tmp_path / "python" / "z.txt:Zone.Identifier", tmp_path / "other" / "w.dll:Zone.Identifier"]
    for m in marks:
        Path(str(m).split(":")[0]).write_text("x")
        m.write_text("[ZoneTransfer]")
    assert launcher.unblock_own_files(tmp_path) == 2
    assert not marks[0].exists() and not marks[1].exists() and marks[2].exists() and marks[3].exists()


def test_output_goes_to_a_log_under_pythonw(tmp_path, monkeypatch):
    monkeypatch.setattr(sys, "stdout", None)
    monkeypatch.setattr(sys, "stderr", io.StringIO())
    launcher.redirect_output(tmp_path)
    print("hello log")
    sys.stdout.flush()
    assert "hello log" in (tmp_path / "praccalc_fin.log").read_text(encoding="utf-8")


def test_non_windows_paths_do_nothing_harmful(capsys):
    if launcher.IS_WIN:
        return
    assert launcher.single_instance() is True
    launcher.set_app_id()
    launcher.start_screen_guard(object())
    launcher.message_box("text", "title")
    assert "title" in capsys.readouterr().out
    assert launcher.apply_round_region(0) is False


def test_start_failure_message_names_the_fixes():
    msg = launcher.START_FAILED.format(app="PracCalc Financial", error="X", log="L")
    assert "Unblock" in msg and "WebView2" in msg and "L" in msg
