// T-FRESH: freshtemp-labs/ba2plus-calculator's 82 tests (commit 1c77578), rewritten as this
// app's own key sequences (tests/fresh/freshtemp_cases.json, made by tools/make_fresh_cases.py).
// Each case presses keys on a fresh calculator, as a user would, then reads the value back
// from the calculator AND from what the display shows. The 13 'na' cases are listed, not run.
// (c) 2026 Law Sir. No code of the source repository is copied (it has no licence).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Calculator } from '../../src/state.js';
import { createDispatcher } from '../../src/dispatch.js';
import { keysFor } from './keys.js';

const DATA = JSON.parse(readFileSync(new URL('./freshtemp_cases.json', import.meta.url), 'utf8'));

function run(seq) {
  const calc = new Calculator();
  const press = createDispatcher(calc);
  for (const k of keysFor(seq)) press(k);
  return calc;
}

function readPath(calc, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), calc);
}

function shownNumber(calc) {
  // Scientific notation shows as mantissa, space, exponent ("1.0000 20", guidebook p.11).
  const v = String(calc.getDisplay().value).replace(/,/g, '').trim();
  const sci = v.match(/^(-?\d+(?:\.\d+)?) (-?\d+)$/);
  return sci ? Number(sci[1]) * Math.pow(10, Number(sci[2])) : Number(v);
}

test('T-FRESH data: 82 cases, groups as documented', () => {
  assert.equal(DATA.cases.length, 82);
  assert.deepEqual(DATA.counts, { calc: 56, device: 9, na: 13, replaced: 4 });
});

for (const c of DATA.cases) {
  if (c.group === 'na') {
    test(`${c.id} [n/a] ${c.source}`, { skip: c.note }, () => {});
    continue;
  }
  test(`${c.id} [${c.group}] ${c.source}`, () => {
    const calc = run(c.keys);
    if (c.read === 'error') {
      assert.equal(calc.error, true, 'an error is shown');
      const shown = calc.getDisplay().value;
      if (c.expected === 'Error') assert.match(shown, /^Error \d+$/);
      else assert.equal(shown, c.expected);
      return;
    }
    if (c.read === 'clrtvm') {
      assert.deepEqual(calc.tvm, { N: 0, IY: 0, PV: 0, PMT: 0, FV: 0 });
      assert.equal(calc.begin, true, 'BGN unchanged');
      assert.equal(calc.py, 12, 'P/Y unchanged');
      return;
    }
    if (c.read === 'flag.begin') {
      assert.equal(calc.begin, true);
      const press = createDispatcher(calc);
      press('2nd'); press('enter');               // 2ND SET again: back to END
      assert.equal(calc.begin, false);
      return;
    }
    if (c.read === 'py') {
      assert.equal(calc.py, 12);
      assert.equal(calc.cy, 12, 'entering P/Y also sets C/Y');
      return;
    }
    assert.equal(calc.error, false, `no error (shows ${calc.getDisplay().value})`);
    const scale = c.scale || 1;
    const tol = c.tol ?? 1e-9;
    const exp = c.expected;
    if (c.read !== 'display') {
      const v = readPath(calc, c.read) * scale;
      assert.ok(Math.abs(v - exp) <= tol, `${c.read} x${scale} = ${v}, expected ${exp} ±${tol}`);
    }
    // What the display shows: the field's label and the same value at the shown decimals.
    if (c.label) assert.equal(calc.getDisplay().label, c.label, 'display label');
    const shown = shownNumber(calc) * scale;
    const showTol = Math.max(tol, Math.abs(exp) < 1e-6 ? 1e-15 : 0.5 * 10 ** -calc.decimals * scale);
    if (Math.abs(exp) >= 1e10 || (exp !== 0 && Math.abs(exp) < 1e-9)) {
      assert.ok(Math.abs(shown / exp - 1) < 1e-4, `display ${calc.getDisplay().value} ≈ ${exp}`);
    } else {
      assert.ok(Math.abs(shown - exp) <= showTol, `display ${calc.getDisplay().value} (x${scale}), expected ${exp}`);
    }
  });
}
