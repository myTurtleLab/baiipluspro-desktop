"""Keep the window on a connected screen (owner's rule: hylhk23/app-specs, Common/
Windows on screen requirements v2, WOS-01..07). Pure functions on (x, y, w, h) tuples,
so the rule is tested without real displays; the Windows part in __main__ only reads
the monitors' work areas and moves the window. (c) 2026 Law Sir.

WOS-01  reachable: at least half of the window's area is on the screens' work areas, and
        its top strip (40 px) lies on one screen over at least 120 px (or half the
        window's width if it is narrower than 240 px).
WOS-04  a reachable window is never moved.
WOS-05  an unreachable main window goes to the middle of the primary screen; one larger
        than that screen is made smaller to fit with 24 px margins.
"""

from __future__ import annotations

TITLE_STRIP = 40
MIN_TITLE_RUN = 120
MARGIN = 24


def _overlap(a, b) -> int:
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    w = min(ax + aw, bx + bw) - max(ax, bx)
    h = min(ay + ah, by + bh) - max(ay, by)
    return w * h if w > 0 and h > 0 else 0


def reachable(rect, work_areas) -> bool:
    x, y, w, h = rect
    if w <= 0 or h <= 0 or not work_areas:
        return False
    on = sum(_overlap(rect, a) for a in work_areas)      # monitors never overlap
    if on * 2 < w * h:
        return False
    need = MIN_TITLE_RUN if w >= 2 * MIN_TITLE_RUN else w / 2
    sh = min(TITLE_STRIP, h)
    for ax, ay, aw, ah in work_areas:
        if y < ay or y + sh > ay + ah:          # the strip must lie on this screen's height
            continue
        run = min(x + w, ax + aw) - max(x, ax)
        if run >= need:
            return True
    return False


def place_main(rect, primary, aspect_locked: bool = True):
    """Rectangle for an unreachable main window: centred on the primary work area,
    shrunk (keeping its shape when aspect_locked) to fit inside 24 px margins."""
    _, _, w, h = rect
    px, py, pw, ph = primary
    maxw, maxh = max(1, pw - 2 * MARGIN), max(1, ph - 2 * MARGIN)
    if w > maxw or h > maxh:
        if aspect_locked:
            f = min(maxw / w, maxh / h)
            w, h = int(w * f), int(h * f)
        else:
            w, h = min(w, maxw), min(h, maxh)
    return (px + (pw - w) // 2, py + (ph - h) // 2, w, h)


def keep_on_screen(rect, work_areas, primary):
    """None when the window is reachable (WOS-04), else its new rectangle (WOS-05)."""
    if reachable(rect, work_areas):
        return None
    return place_main(rect, primary or (work_areas[0] if work_areas else rect))
