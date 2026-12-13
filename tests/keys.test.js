// Key routing in main.js (2ND layer, CPT/STO cancelling, physical keyboard),
// driven through a minimal DOM stub.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';

const buttons = {};
let keydown;
function el() {
  const e = {
    children: [], dataset: {}, textContent: '', innerHTML: '', className: '',
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, appendChild(c) { this.children.push(c); },
    querySelector() { return el(); }, querySelectorAll() { return []; },
    addEventListener(type, fn) { if (type === 'click') this.click = fn; },
  };
  return e;
}
let calc;
before(async () => {
  globalThis.document = {
    documentElement: el(), getElementById: () => el(), querySelector: () => null,
    createElement: (tag) => {
      const e = el();
      if (tag === 'button') {
        Object.defineProperty(e.dataset, 'code', { set(v) { buttons[v] = e; }, get() { return undefined; } });
      }
      return e;
    },
  };
  globalThis.window = { addEventListener: (t, fn) => { if (t === 'keydown') keydown = fn; } };
  await import('../src/main.js');
  calc = globalThis.window.__calc;
});

const press = (...codes) => { for (const c of codes) buttons[c].click(); };
const key = (k, mods = {}) => {
  let prevented = false;
  keydown({ key: k, target: { matches: () => false }, preventDefault() { prevented = true; }, ...mods });
  return prevented;
};
const fresh = () => { calc.reset(); };

test('2ND pressed twice cancels 2ND', () => {
  fresh(); press('2nd'); assert.equal(calc.second, true);
  press('2nd'); assert.equal(calc.second, false);
});

test('CPT is cancelled by a non-TVM key: CPT 5 N stores 5', () => {
  fresh(); press('cpt', '5');
  assert.equal(calc.computeArmed, false);
  assert.equal(calc.getDisplay().label, '');
  press('N');
  assert.equal(calc.tvm.N, 5);
  assert.equal(calc.error, false);
});

test('CPT then a TVM key still computes', () => {
  fresh(); press('1', '0', 'N', '5', 'IY', '1', '0', '0', 'PV', 'cpt', 'FV');
  assert.ok(Math.abs(calc.tvm.FV + 162.889) < 1e-2, `FV ${calc.tvm.FV}`);
  assert.equal(calc.computeArmed, false);
});

test('STO is cancelled by a non-digit key; STO + n does memory arithmetic', () => {
  fresh(); press('9', 'sto', 'sqrt', '4');
  assert.equal(calc.mem[4], 0);
  assert.equal(calc.storeArmed, false);
  fresh(); press('5', 'sto', '1', '3', 'sto', 'add', '1');
  assert.equal(calc.mem[1], 8);
  press('rcl', '1'); assert.equal(calc.x, 8);
});

test('2ND xP/Y does nothing inside a worksheet', () => {
  fresh(); press('7', 'N', 'CF', '2nd', 'N');
  assert.equal(calc.tvm.N, 7);
});

test('worksheet: 2 + 3 = then ENTER via the keys', () => {
  fresh(); press('CF', '2', 'add', '3', 'eq');
  assert.equal(calc.getDisplay().value, '5.0000');
  assert.equal(calc.data.cf.cf0, 0);
  press('enter');
  assert.equal(calc.data.cf.cf0, 5);
  press('onc'); // nothing pending → leaves the worksheet
  assert.equal(calc.ws, null);
});

test('keyboard: Shift is not 2ND, so "+" and "*" type operators', () => {
  fresh();
  assert.equal(key('Shift', { shiftKey: true }), false);
  assert.equal(calc.second, false);
  key('2'); key('+', { shiftKey: true }); key('3'); key('*', { shiftKey: true }); key('4'); key('=');
  assert.equal(calc.x, 20); // chain mode: (2 + 3) × 4
  key('s'); assert.equal(calc.second, true); key('s');
});

test('keyboard: Ctrl/Cmd shortcuts are left to the browser', () => {
  fresh();
  assert.equal(key('c', { metaKey: true }), false);
  assert.equal(calc.computeArmed, false);
  assert.equal(key('-', { ctrlKey: true }), false);
  assert.equal(calc.opStack.length, 0);
});
