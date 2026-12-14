"""T-UI: the real page as the host builds it, in headless Chromium, with a fake
window.pywebview.api. Checks what the page DRAWS: the LCD text, the keys, the menu, the
themes' computed colours, the Size slider's click-to-change rule, copy/paste and saving."""
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin import host, store  # noqa: E402
from praccalc_fin.contrast import contrast  # noqa: E402
from tests.conftest import launch_chromium  # noqa: E402

pw = pytest.importorskip("playwright.sync_api")

FAKE_API = """
window.__calls = [];
window.pywebview = { api: new Proxy({}, { get: function (t, name) { if (name === 'then') return undefined;
  return function () { window.__calls.push([name, Array.prototype.slice.call(arguments)]);
    if (name === 'setScale') return Promise.resolve({ scale: arguments[0] });
    if (name === 'getLimits') return Promise.resolve({ min: 0.45, max: 2.5, fit: 1.3 });
    return Promise.resolve({ ok: true }); }; } }) };
"""
CASES = json.loads((ROOT / "tests" / "fresh" / "freshtemp_cases.json").read_text(encoding="utf-8"))["cases"]


@pytest.fixture(scope="module")
def browser():
    with pw.sync_playwright() as p:
        b = launch_chromium(p)
        yield b
        b.close()


def open_page(browser, tmp_path, settings=None, state=None, size=(390, 760), name="page.html"):
    html = host.build_html(ROOT / "praccalc_fin" / "ui", ROOT / "src", settings or store.DEFAULTS, state)
    html = html.replace("<script>window.__hostSettings", "<script>" + FAKE_API + "</script><script>window.__hostSettings", 1)
    f = tmp_path / name
    f.write_text(html, encoding="utf-8")
    page = browser.new_page(viewport={"width": size[0], "height": size[1]})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(f.as_uri())
    page.wait_for_timeout(150)
    page.errors = errors
    return page


def lcd(page):
    return page.evaluate("[document.querySelector('.lcd-label').textContent, document.querySelector('.lcd-value').textContent]")


def calls(page, name):
    return [c[1] for c in page.evaluate("window.__calls") if c[0] == name]


def test_page_starts_without_errors_and_shows_zero(browser, tmp_path):
    page = open_page(browser, tmp_path)
    assert page.errors == []
    assert lcd(page) == ["", "0.00"]
    assert page.evaluate("document.querySelectorAll('.key').length") == 44
    assert page.evaluate("document.title") == "PracCalc Financial"


def test_mouse_clicks_on_keys_drive_the_display(browser, tmp_path):
    page = open_page(browser, tmp_path)
    for code in ["1", "2", "add", "3", "eq"]:
        page.click(f'.key[data-code="{code}"]')
    assert lcd(page) == ["", "15.00"]
    page.click('.key[data-code="2nd"]')
    flags = page.evaluate("[...document.querySelectorAll('.flag.on')].map(e => e.textContent)")
    assert "2ND" in flags, "the 2ND indicator is drawn"
    hidden = page.evaluate("getComputedStyle([...document.querySelectorAll('.flag')].find(e => e.textContent==='BGN')).visibility")
    assert hidden == "hidden", "an indicator that is off is not drawn"


@pytest.mark.parametrize("case", [c for c in CASES if c["group"] == "calc"][::7], ids=lambda c: c["id"])
def test_fresh_cases_clicked_on_the_faceplate_draw_the_right_answer(browser, tmp_path, case):
    """T-FRESH through the UI: a sample of the calculation cases, clicked key by key on the
    page; the drawn label and number must match the expected answer."""
    page = open_page(browser, tmp_path)
    keys = page.evaluate("""(seq) => {
      const S = {CPT:'cpt',ENTER:'enter',UP:'up',DOWN:'down','2ND':'2nd',CF:'CF',NPV:'NPV',IRR:'IRR',N:'N',IY:'IY',PV:'PV',PMT:'PMT',FV:'FV','+':'add','-':'sub','*':'mul','/':'div','^':'pow','=':'eq'};
      const D = {QUIT:'cpt',SET:'enter',xPY:'N',PY:'IY',BGN:'PMT',CLRTVM:'FV',DATA:'7',STAT:'8',BOND:'9',DEPR:'4',DATE:'1',ICONV:'2',FORMAT:'dot'};
      const out = [];
      for (const t of seq.trim().split(/\\s+/)) {
        if (/^-?(\\d+\\.?\\d*|\\.\\d+)$/.test(t)) { const n = t.startsWith('-'); for (const ch of (n ? t.slice(1) : t)) out.push(ch === '.' ? 'dot' : ch); if (n) out.push('neg'); }
        else if (S[t]) out.push(S[t]); else if (D[t]) out.push('2nd', D[t]); else throw new Error(t);
      }
      return out; }""", "FORMAT 4 ENTER QUIT " + case["keys"])   # 4 decimals, as the cases' tolerances need
    for k in keys:
        page.click(f'.key[data-code="{k}"]')
    label, value = lcd(page)
    if case["label"]:
        assert label == case["label"] + " ="
    shown = float(value.replace(",", "")) * (case["scale"] or 1)
    assert abs(shown - case["expected"]) <= max(case["tol"], 0.5e-4 * (case["scale"] or 1)), (value, case["expected"])


PC_KEY_EVENTS = {"↑": "ArrowUp", "↓": "ArrowDown", "Bksp": "Backspace", "Esc": "Escape"}


def test_every_faceplate_key_has_a_pc_key_that_presses_it(browser, tmp_path):
    page = open_page(browser, tmp_path)
    pc = page.evaluate("window.__calc.PC_KEYS")
    codes = page.evaluate("[...document.querySelectorAll('.key')].map(b => b.dataset.code)")
    assert sorted(pc) == sorted(codes) and len(codes) == 44
    page.evaluate("""() => { window.__pressed = []; const orig = window.__calc.press;
       window.__calc.press = function (c) { window.__pressed.push(c); return orig(c); }; }""")
    # The page calls press() through its own closure, so watch the flash instead.
    for code in codes:
        key = PC_KEY_EVENTS.get(pc[code], pc[code])
        page.evaluate("(c) => document.querySelector('.key[data-code=\"' + c + '\"]').classList.remove('pressed')", code)
        page.keyboard.press(key)
        flashed = page.evaluate("(c) => document.querySelector('.key[data-code=\"' + c + '\"]').classList.contains('pressed')", code)
        assert flashed, f"{pc[code]} should press {code}"
        page.evaluate("window.__calc.calc.reset()")


def test_typing_on_the_pc_keyboard(browser, tmp_path):
    page = open_page(browser, tmp_path)
    page.keyboard.type("12*3=")
    assert lcd(page)[1] == "36.00"
    for k in ["1", "0", "F5", "5", "F6", "1", "0", "0", "n", "F7", "0", "F8", "c", "F9"]:
        page.keyboard.press(k)
    assert lcd(page) == ["FV =", "162.89"]
    page.keyboard.press("q")                                   # 2ND QUIT shortcut
    page.keyboard.press("Escape")
    assert lcd(page)[1] == "0.00"


def test_punctuation_keys_are_drawn_as_shapes(browser, tmp_path):
    page = open_page(browser, tmp_path)
    res = page.evaluate("""() => ['div','mul','sub','add','eq','dot','lparen','rparen','up','down','right'].map(c => {
        const m = document.querySelector('.key[data-code="' + c + '"] .key-main');
        return [c, !!m.querySelector('svg.glyph'), m.textContent.trim()]; })""")
    for code, has_svg, text in res:
        assert has_svg and text == "", code


@pytest.mark.parametrize("tid", ["original", "teal", "mist", "powder", "royal"])
def test_drawn_colours_reach_4_5_to_1_in_every_theme(browser, tmp_path, tid):
    s = dict(store.DEFAULTS, theme=tid)
    page = open_page(browser, tmp_path, settings=s, name=f"{tid}.html")
    page.click('.key[data-code="1"]')
    page.click('.key[data-code="PV"]')                    # a label and a value on the LCD
    pairs = page.evaluate("""() => {
      const hex = (c) => { const m = c.match(/\\d+(\\.\\d+)?/g).map(Number); return '#' + m.slice(0,3).map(v => Math.round(v).toString(16).padStart(2,'0')).join(''); };
      const bg = (el) => { while (el && getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)') el = el.parentElement; return hex(getComputedStyle(el).backgroundColor); };
      const out = [];
      for (const b of document.querySelectorAll('.key')) {
        out.push([b.dataset.code + ' label', hex(getComputedStyle(b).color), hex(getComputedStyle(b).backgroundColor)]);
        const l = b.querySelector('.key-2nd-label');
        if (l.textContent) out.push([b.dataset.code + ' 2nd', hex(getComputedStyle(l).color), hex(getComputedStyle(b).backgroundColor)]);
      }
      for (const sel of ['.lcd-value', '.lcd-label', '.brand-name', '.brand-sub']) {
        const e = document.querySelector(sel); out.push([sel, hex(getComputedStyle(e).color), bg(e)]);
      }
      return out; }""")
    low = [(n, f, b, round(contrast(f, b), 2)) for n, f, b in pairs if contrast(f, b) < 4.5]
    assert low == [], low
    assert page.evaluate("document.documentElement.dataset.theme") == tid


def test_right_click_menu_items_and_theme_change(browser, tmp_path):
    page = open_page(browser, tmp_path)
    page.click("#case", button="right", position={"x": 200, "y": 30})
    items = page.evaluate("[...document.querySelectorAll('#sci-menu button')].map(b => b.textContent)")
    for want in ("Help (F1)", "About", "Website (pwc.hk)", "Report a problem (GitHub Issues)", "Keep on top",
                 "Key click sound", "Show PC keys", "Copy display (Ctrl+C)", "Paste a number (Ctrl+V)",
                 "Reset size (100 %)", "Minimise", "Exit", "Original Night", "Mist Light"):
        assert any(want in i for i in items), want
    page.click("#sci-menu button:has-text('Mist Light')")
    assert page.evaluate("document.documentElement.dataset.theme") == "mist"
    assert calls(page, "setSettings")[-1][0]["theme"] == "mist"
    page.click("#case", button="right", position={"x": 200, "y": 30})
    page.click("#sci-menu button:has-text('Report a problem')")
    page.wait_for_timeout(50)
    assert calls(page, "openLink")[-1] == ["https://github.com/myTurtleLab/baiipluspro-desktop/issues"]


def test_size_slider_follows_click_to_change_rule(browser, tmp_path):
    """Click-to-change fields v2: wheel without a click changes nothing; a click arms the
    slider (bold value text, 2 px blue outline drawn); then the wheel changes it; a click
    elsewhere or Tab disarms; arrow keys work without a click (D1)."""
    page = open_page(browser, tmp_path)
    page.click("#case", button="right", position={"x": 200, "y": 30})
    rng = page.locator("#sci-size-range")
    box = rng.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.wheel(0, -100)
    page.wait_for_timeout(50)
    assert rng.input_value() == "100", "wheel without a click leaves the size alone"
    rng.click(position={"x": box["width"] / 2, "y": box["height"] / 2})
    v0 = int(rng.input_value())
    armed = page.evaluate("""() => { const r = document.getElementById('sci-size-range'), s = getComputedStyle(r),
        v = getComputedStyle(r.nextElementSibling);
        return [r.classList.contains('armed'), s.outlineWidth, s.outlineColor, v.fontWeight]; }""")
    assert armed[0] and armed[1] == "2px" and armed[2] == "rgb(127, 176, 255)" and int(armed[3]) >= 700
    # what is drawn: blue outline pixels around the slider
    shot = page.screenshot(clip={"x": box["x"] - 6, "y": box["y"] - 6, "width": box["width"] + 12, "height": box["height"] + 12})
    from io import BytesIO
    from PIL import Image
    im = Image.open(BytesIO(shot)).convert("RGB")
    blue = sum(1 for p in im.get_flattened_data() if abs(p[0] - 127) < 30 and abs(p[1] - 176) < 30 and p[2] > 225)
    assert blue > 40, f"outline drawn ({blue} blue pixels)"
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.wheel(0, -100)
    page.wait_for_timeout(50)
    assert int(rng.input_value()) == min(v0 + 5, int(rng.get_attribute("max")))
    page.click("#sci-size-lbl")                                     # a label: not a field
    assert not page.evaluate("document.getElementById('sci-size-range').classList.contains('armed')")
    v1 = int(rng.input_value())
    page.mouse.wheel(0, -100)
    page.wait_for_timeout(50)
    assert int(rng.input_value()) == v1, "disarmed again"
    rng.focus()
    page.keyboard.press("ArrowLeft")                               # D1: keyboard unchanged
    assert int(rng.input_value()) == v1 - 5


def test_copy_and_paste(browser, tmp_path):
    page = open_page(browser, tmp_path)
    page.keyboard.type("7*6=")
    assert page.evaluate("window.__calc.resultText()") == "42.00"
    page.keyboard.press("Control+c")
    page.wait_for_timeout(30)
    assert page.evaluate("document.getElementById('toast').textContent").startswith(("Copied 42", "Could not copy"))
    paste = """(t) => { const e = new Event('paste', { bubbles: true, cancelable: true });
        e.clipboardData = { getData: () => t }; document.dispatchEvent(e); return document.getElementById('toast').textContent; }"""
    page.keyboard.press("Escape")
    assert page.evaluate(paste, " -1,234.5 ") == "Pasted."
    assert lcd(page)[1] == "-1,234.5"
    page.keyboard.press("Escape")
    for bad, why in (("12+3", "one plain number"), ("12345678901", "more than 10 digits"), ("", "empty")):
        assert why in page.evaluate(paste, bad)
    assert lcd(page)[1] == "0.00", "a refused paste types nothing"


def test_memory_is_saved_and_restored(browser, tmp_path):
    page = open_page(browser, tmp_path)
    page.keyboard.type("25")
    page.keyboard.press("F5")                                      # N = 25
    page.wait_for_timeout(700)
    saved = calls(page, "setState")[-1][0]
    assert saved["schema"] == 1 and saved["tvm"]["N"] == 25
    page2 = open_page(browser, tmp_path, state=saved, name="restored.html")
    assert page2.evaluate("window.__calc.restored") is True
    assert page2.evaluate("window.__calc.calc.tvm.N") == 25
    bad = open_page(browser, tmp_path, state={"schema": 1, "tvm": {"N": "<img src=x onerror=alert(1)>"}}, name="bad.html")
    assert bad.errors == [] and bad.evaluate("window.__calc.calc.tvm.N") == 0


def test_drag_resize_and_zoom(browser, tmp_path):
    page = open_page(browser, tmp_path, size=(585, 1140))
    assert abs(page.evaluate("Number(document.getElementById('scale-root').style.zoom)") - 1.5) < 1e-6
    page.mouse.move(60, 40)
    page.mouse.down()
    page.mouse.up()
    page.wait_for_timeout(50)
    assert calls(page, "beginDrag"), "dragging the case moves the window"
    page.locator(".sci-grip.se").dispatch_event("mousedown", {"button": 0})
    page.wait_for_timeout(50)
    assert calls(page, "beginResize")[-1] == ["se"]
    page.click('.key[data-code="5"]')
    assert len(calls(page, "beginDrag")) == 1, "a key click is not a drag"


def test_guidebook_display_details_are_drawn(browser, tmp_path):
    """0.1.5 (D-02, D-04, D-10, D-26): what the LCD and faceplate draw — RST 0.00 with no "=", the
    2ND RAND legend on ÷, European separators, scientific notation as mantissa, space, exponent, and
    Copy turning both back into plain numbers."""
    page = open_page(browser, tmp_path)
    div_legend = page.evaluate("document.querySelector('.key[data-code=\"div\"]').textContent")
    assert "RAND" in div_legend
    clicks = lambda codes: [page.click(f'.key[data-code="{k}"]') for k in codes]
    clicks(["5", "2nd", "neg", "enter"])                       # 2ND RESET ENTER
    assert lcd(page) == ["RST", "0.00"]
    clicks(["1", "0", "pow", "2", "0", "eq"])                    # 10 ^ 20 =
    assert lcd(page)[1] == "1.00 20"
    assert page.evaluate("window.__calc.resultText()") == "1.00E20"
    clicks(["2nd", "dot", "down", "down", "down", "2nd", "enter", "2nd", "cpt"])  # FORMAT: separators Eur
    clicks(["1", "2", "3", "4", "dot", "5", "eq"])
    assert lcd(page)[1] == "1.234,50"
    assert page.evaluate("window.__calc.resultText()") == "1234.50"
    assert page.errors == []
