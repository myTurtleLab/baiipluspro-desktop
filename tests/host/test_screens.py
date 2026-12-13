"""T-HOST screens: the windows-on-screen rule (Common/Windows on screen requirements v2, T1-T5)."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin.screens import keep_on_screen, place_main, reachable  # noqa: E402

LAPTOP = (0, 0, 1920, 1040)
RIGHT = (1920, 0, 2560, 1400)        # external display to the right
ABOVE = (0, -1440, 2560, 1400)       # external display above


def test_t1_window_on_one_screen_is_reachable():
    assert reachable((100, 100, 390, 760), [LAPTOP])


def test_t2_window_left_on_an_unplugged_display_comes_back_to_primary():
    win = (2500, 200, 390, 760)
    assert reachable(win, [LAPTOP, RIGHT])
    new = keep_on_screen(win, [LAPTOP], LAPTOP)
    assert new == ((1920 - 390) // 2, (1040 - 760) // 2, 390, 760)
    assert reachable(new, [LAPTOP])


def test_t3_reachable_window_on_external_display_is_never_moved():
    assert keep_on_screen((2500, 200, 390, 760), [LAPTOP, RIGHT], LAPTOP) is None
    assert keep_on_screen((300, -900, 390, 760), [LAPTOP, ABOVE], LAPTOP) is None


def test_t4_half_off_screen_or_title_strip_off_screen():
    assert reachable((1700, 100, 390, 760), [LAPTOP])               # 220 of 390 px on: more than half
    assert not reachable((1800, 100, 390, 760), [LAPTOP])            # less than half on screen
    assert not reachable((100, -30, 390, 760), [LAPTOP])             # top strip above the screen
    assert reachable((100, 500, 390, 760), [LAPTOP])                 # 540 of 760 px rows on screen
    assert not reachable((100, 700, 390, 760), [LAPTOP])             # 340 of 760: under half on


def test_t5_window_larger_than_the_screen_is_shrunk_keeping_its_shape():
    x, y, w, h = place_main((0, 0, 975, 1900), (0, 0, 1366, 728))
    assert h <= 728 - 48 and w <= 1366 - 48
    assert abs(w / h - 975 / 1900) < 0.01
    assert reachable((x, y, w, h), [(0, 0, 1366, 728)])


def test_narrow_window_needs_half_its_width_of_title_strip():
    assert reachable((1800, 10, 200, 100), [LAPTOP, (1920, 400, 1000, 800)])   # 120 px of 200 on: >= 100
    assert not reachable((1830, 10, 200, 100), [LAPTOP, (1920, 400, 1000, 800)])  # 90 px: under half
    assert not reachable((10, 10, 0, 0), [LAPTOP])
    assert not reachable((10, 10, 100, 100), [])
