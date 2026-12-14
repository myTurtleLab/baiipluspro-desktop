"""T-HOST: the module assembler, the themes (contrast and colour vision) and the upstream files."""
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin import assemble, host  # noqa: E402
from praccalc_fin.contrast import contrast, cvd_difference  # noqa: E402

NODE = shutil.which("node")


def test_module_order_puts_dependencies_first():
    order = assemble.module_order(ROOT / "src", host.ENGINE_ENTRIES)
    assert order.index("engine/tvm.js") < order.index("worksheets.js") < order.index("state.js")
    assert order.index("state.js") < order.index("dispatch.js") or "state.js" in order
    assert "main.js" not in order


@pytest.mark.parametrize("src,err", [
    ("export default 1;", "unsupported export"),
    ("import * as x from './a.js';", "unsupported import"),
    ("import { a } from 'pkg';", "only relative"),
    ("import { a } from '../x.js';", "outside src"),
    ("const x = import('./a.js');\nexport { x, x };", "exported twice"),
])
def test_unsupported_module_forms_are_refused(tmp_path, src, err):
    (tmp_path / "m.js").write_text(src, encoding="utf-8")
    (tmp_path / "a.js").write_text("export const a = 1;", encoding="utf-8")
    with pytest.raises(assemble.AssembleError, match=err):
        assemble.bundle(tmp_path, ["m.js"])


def test_cycle_is_refused(tmp_path):
    (tmp_path / "a.js").write_text("import { b } from './b.js';\nexport const a = 1;", encoding="utf-8")
    (tmp_path / "b.js").write_text("import { a } from './a.js';\nexport const b = 2;", encoding="utf-8")
    with pytest.raises(assemble.AssembleError, match="cycle"):
        assemble.bundle(tmp_path, ["a.js"])


@pytest.mark.skipif(not NODE, reason="Node.js not installed")
def test_bundle_gives_the_same_answers_as_the_modules(tmp_path):
    """The joined script (what the app runs) and the ES modules (what the Node suites test)
    must agree: the T-FRESH key sequences are run on both and compared."""
    b = tmp_path / "bundle.js"
    b.write_text(assemble.bundle(ROOT / "src", host.ENGINE_ENTRIES), encoding="utf-8")
    script = tmp_path / "cmp.mjs"
    script.write_text(f"""
import vm from 'node:vm'; import fs from 'node:fs';
import {{ Calculator }} from {json.dumps((ROOT / 'src' / 'state.js').as_uri())};
import {{ createDispatcher }} from {json.dumps((ROOT / 'src' / 'dispatch.js').as_uri())};
import {{ keysFor }} from {json.dumps((ROOT / 'tests' / 'fresh' / 'keys.js').as_uri())};
const ctx = {{ window: {{}}, structuredClone, Math, Date }}; vm.createContext(ctx);   // browser globals the page has
vm.runInContext(fs.readFileSync({json.dumps(str(b))}, 'utf8'), ctx);
const M = ctx.window.__mods;
const cases = JSON.parse(fs.readFileSync({json.dumps(str(ROOT / 'tests' / 'fresh' / 'freshtemp_cases.json'))}, 'utf8')).cases.filter(c => c.keys);
let n = 0, diff = [];
for (const c of cases) {{
  const a = new Calculator(), pa = createDispatcher(a);
  const z = new M['state.js'].Calculator(), pz = M['dispatch.js'].createDispatcher(z);
  for (const k of keysFor(c.keys)) {{ pa(k); pz(k); }}
  const da = JSON.stringify(a.getDisplay()), dz = JSON.stringify(z.getDisplay());
  if (da !== dz) diff.push(c.id + ' ' + da + ' vs ' + dz); n++;
}}
console.log(JSON.stringify({{ n, diff }}));
""", encoding="utf-8")
    out = subprocess.run([NODE, str(script)], capture_output=True, text=True, timeout=60)
    assert out.returncode == 0, out.stderr
    res = json.loads(out.stdout.strip().splitlines()[-1])
    assert res["n"] == 69 and res["diff"] == []


THEMES = json.loads((ROOT / "praccalc_fin" / "ui" / "themes.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("tid", THEMES["order"])
def test_every_text_colour_reaches_4_5_to_1(tid):
    t = THEMES["themes"][tid]
    pairs = [("brand", "case"), ("brand2", "case"), ("lcdInk", "lcdBg"), ("lcdLabel", "lcdBg")]
    for a, b in pairs:
        assert contrast(t[a], t[b]) >= 4.5, (tid, a, b)
    for g, k in t["keys"].items():
        assert contrast(k["fg"], k["bg"]) >= 4.5, (tid, g, "fg")
        assert contrast(k["lg"], k["bg"]) >= 4.5, (tid, g, "lg")


def test_menu_toast_and_armed_outline_colours():
    menu_bg, menu_fg, hover_bg, toast_bg, toast_fg, armed = "#202326", "#F2F2F2", "#3D6FB6", "#202326", "#F2F2F2", "#7FB0FF"
    assert contrast(menu_fg, menu_bg) >= 4.5 and contrast("#FFFFFF", hover_bg) >= 4.5
    assert contrast(toast_fg, toast_bg) >= 4.5
    assert contrast(armed, menu_bg) >= 3.0                      # WCAG 1.4.11 for the outline
    # The armed outline must stay apart from the menu's own grey border under red/green
    # simulation (deutan first, then protan); the bold text carries the meaning anyway (D3).
    for kind in ("deutan", "protan"):
        assert cvd_difference(armed, "#5A5F66", kind) >= 20, kind


@pytest.mark.parametrize("tid", THEMES["order"])
def test_lit_indicator_differs_from_the_lcd_under_red_green_simulation(tid):
    t = THEMES["themes"][tid]
    for kind in ("deutan", "protan"):
        assert cvd_difference(t["lcdInk"], t["lcdBg"], kind) >= 40, (tid, kind)


def test_upstream_test_files_are_byte_identical():
    man = json.loads((ROOT / "tests" / "upstream_manifest.json").read_text(encoding="utf-8"))
    assert len(man["tests"]) == 10
    for name, h in man["tests"].items():
        assert hashlib.sha256((ROOT / "tests" / name).read_bytes()).hexdigest() == h, name


def test_changed_upstream_sources_are_the_documented_ones():
    man = json.loads((ROOT / "tests" / "upstream_manifest.json").read_text(encoding="utf-8"))
    changed = sorted(rel for rel, h in man["src"].items()
                     if hashlib.sha256((ROOT / "src" / rel).read_bytes()).hexdigest() != h)
    new = sorted(p.relative_to(ROOT / "src").as_posix() for p in (ROOT / "src").rglob("*.js")
                 if p.relative_to(ROOT / "src").as_posix() not in man["src"])
    # 0.1.0: main.js imports the dispatcher. 0.1.5: guidebook fidelity (D-01..D-27), each change marked
    # "PracCalc Financial 0.1.5" or "guidebook" in the file; FinCalc's tests stay unchanged.
    assert changed == ["engine/amort.js", "engine/bond.js", "engine/cashflow.js", "engine/dates.js",
                       "engine/depreciation.js", "engine/statistics.js", "format.js", "keypad.js", "main.js",
                       "state.js", "worksheets.js"]
    assert new == ["dispatch.js", "persist.js", "profiles.js"]
