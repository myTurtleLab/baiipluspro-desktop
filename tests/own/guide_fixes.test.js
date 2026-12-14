// Regression tests for the 27 guidebook differences fixed in 0.1.5 (D-01 to D-27, see
// tests/guide/known_defects.json). T-GUIDE checks each one through the guidebook's own examples;
// these check the code paths directly, including cases the guidebook has no example for.
// Expected values: the guidebook (page given) or computed independently (formula named).
// (c) 2026 Law Sir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Calculator } from '../../src/state.js';
import { createDispatcher } from '../../src/dispatch.js';
import { snapshot, restore } from '../../src/persist.js';
import { amortDevice, amortRange } from '../../src/engine/amort.js';
import { bondPriceDated, bondModDuration } from '../../src/engine/bond.js';
import { mirr } from '../../src/engine/cashflow.js';
import { twoVarStats } from '../../src/engine/statistics.js';
import { depreciate } from '../../src/engine/depreciation.js';
import { parseDeviceDate, formatDate, weekday } from '../../src/engine/dates.js';
import { formatDisplay } from '../../src/format.js';
import { LAYOUT } from '../../src/keypad.js';
import { keysFor } from '../guide/runner.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
function app(seq = '') {
  const c = new Calculator({ profile: 'pro' });
  const p = createDispatcher(c);
  for (const k of keysFor(seq)) p(k);
  return { c, p, keys: (s) => { for (const k of keysFor(s)) p(k); return c; } };
}
const shown = (c) => c.getDisplay().value;

test('D-01/D-22/D-24: the app profile has the guidebook defaults; FinCalc defaults unchanged', () => {
  const { c } = app();
  assert.equal(c.decimals, 2);
  assert.deepEqual(c.data.date.dt1, { m: 12, d: 31, y: 1990 });
  assert.deepEqual(c.data.bond.sdt, { m: 12, d: 31, y: 1990 });
  assert.equal(c.data.stat.model, 'LIN');
  c.decimals = 5; c.reset();
  assert.equal(c.decimals, 2, 'RESET returns to 2 decimals');
  const f = new Calculator();
  assert.equal(f.decimals, 4); assert.equal(f.data.stat.model, '1-V');
});

test('D-02/D-03: RESET shows RST 0.00 without "="; 2ND QUIT shows 0 and drops pending operations', () => {
  const { c, keys } = app('5 + 3 RESET ENTER');
  assert.equal(c.getDisplay().label, 'RST'); assert.equal(shown(c), '0.00'); assert.equal(c.flags().noEquals, true);
  keys('7 + 2 PY QUIT');
  assert.equal(shown(c), '0.00'); assert.equal(c.opStack.length, 0);
  keys('4 ='); assert.equal(shown(c), '4.00', 'the dropped "7 +" is not resumed');
});

test('D-04/D-05: FORMAT order, European separators and dates, CLR WORK restores formats', () => {
  const { c, keys } = app('FORMAT');
  const labels = c.ws.fields().map((f) => f.label);
  assert.deepEqual(labels, ['DEC', 'ANG', 'DATE', 'SEP', 'MTH']);
  keys('DOWN DOWN SET DOWN SET QUIT 1234.5 =');
  assert.equal(shown(c), '1.234,50');
  keys('DATE 4.0903 ENTER');
  assert.equal(shown(c), '04-09-2003');
  assert.deepEqual(c.data.date.dt1, { m: 9, d: 4, y: 2003 });
  keys('QUIT FORMAT 5 ENTER DOWN SET CLRWORK');
  assert.equal(c.decimals, 2); assert.equal(c.angleMode, 'DEG'); assert.equal(c.dateFormat, 'US'); assert.equal(c.sepFormat, 'US');
  assert.deepEqual(parseDeviceDate('4.0903', 'Eur'), { m: 9, d: 4, y: 2003 });
  assert.equal(formatDate({ m: 9, d: 4, y: 2003 }, 'Eur'), '04-09-2003');
});

test('D-06: RCL and a TVM key shows the value and changes nothing (standard and worksheet)', () => {
  const { c, keys } = app('360 N 6 IY CE RCL N');
  assert.equal(c.tvm.N, 360); assert.equal(c.getDisplay().label, 'N'); assert.equal(shown(c), '360.00');
  keys('RCL IY'); assert.equal(c.tvm.IY, 6); assert.equal(shown(c), '6.00');
  keys('CF RCL N ENTER'); assert.equal(c.data.cf.cf0, 360, 'in a worksheet the recalled value can be stored with ENTER');
  assert.equal(c.tvm.N, 360);
});

test('D-07/D-14: CLR WORK clears memories, P/Y and C/Y, and BGN', () => {
  const { c, keys } = app('7 STO 2 MEM CLRWORK');
  assert.deepEqual(c.mem, Array(10).fill(0));
  keys('QUIT PY 12 ENTER DOWN 4 ENTER CLRWORK'); assert.equal(c.py, 1); assert.equal(c.cy, 1);
  keys('QUIT BGN SET CLRWORK'); assert.equal(c.begin, false);
});

test('D-08: constant calculations, including +% and the constant clearing on another key', () => {
  const { c, keys } = app('3 * 8 K =');
  assert.equal(c.x, 24); keys('7 ='); assert.equal(c.x, 56);
  keys('CE 100 + K 10 % ='); assert.equal(c.x, 110); keys('50 ='); assert.equal(c.x, 55);
  keys('LN'); assert.equal(c.constant, null, 'any key other than a digit or = clears the constant');
});

test('D-09/D-11: factorial range, overflow and parenthesis depth', () => {
  const { c, keys } = app('69 FACT');
  near(c.x, 1.711224524281413e98, 1e86);
  keys('CE 70 FACT'); assert.equal(shown(c), 'Error 2');
  keys('CE CE 3.5 FACT'); assert.equal(shown(c), 'Error 2');
  keys('CE CE 10 ^ 99 * 10 ='); assert.equal(shown(c), 'Error 1');
  keys('CE CE ' + '( '.repeat(15)); assert.equal(c.error, false);
  keys('('); assert.equal(shown(c), 'Error 3');
});

test('D-10: scientific notation is mantissa, space, exponent', () => {
  assert.equal(formatDisplay(1e20, 2), '1.00 20');
  assert.equal(formatDisplay(-1.5e-12, 4), '-1.5000 -12');
});

test('D-12: AMORT follows the guidebook algorithm (p.87) and still honours BGN', () => {
  const r = amortDevice({ pv: 82000, pmt: -545.5523, iy: 7, py: 12, p1: 1, p2: 60 });
  near(r.balance, 77187.72, 1e-6); near(r.interest, -27920.72, 1e-6); near(r.principal, -4812.28, 1e-6);
  const bgn = amortDevice({ pv: 1000, pmt: -100, iy: 6, p1: 1, p2: 1, begin: true });
  near(bgn.interest, 0); near(bgn.balance, 900);
  // The unrounded engine function FinCalc's tests use is unchanged.
  near(amortRange({ loan: 1000, pmt: 100, iy: 6, p1: 1, p2: 1 }).interest, 60);
});

test('D-13: xP/Y inside a worksheet multiplies the display by P/Y', () => {
  const { c } = app('PY 12 ENTER QUIT 360 N 7 IY 82000 PV CPT PMT AMORT DOWN 5 xPY ENTER');
  assert.equal(c.data.amort.p2, 60);
});

test('D-15: out-of-range entries give the guidebook errors', () => {
  const cases = [
    ['FORMAT 10 ENTER', 'Error 4'], ['PY 0 ENTER', 'Error 4'], ['ICONV DOWN DOWN 0 ENTER', 'Error 4'],
    ['AMORT 10000 ENTER', 'Error 4'], ['CF DOWN 1 ENTER DOWN 10000 ENTER', 'Error 4'],
    ['DEPR DOWN 5 ENTER DOWN 13 ENTER', 'Error 4'], ['DEPR DOWN DOWN DOWN -5 ENTER', 'Error 4'],
    ['BOND DOWN DOWN DOWN 0 ENTER', 'Error 4'], ['DATE 1.012050 ENTER', 'Error 6'],
  ];
  for (const [keys, want] of cases) assert.equal(shown(app(keys).c), want, keys);
  const { c } = app('DATE 1.0103 ENTER DOWN DOWN 20000 ENTER UP CPT');
  assert.equal(shown(c), 'Error 4', 'a computed date after 2049');
});

test('D-16: PB, DPB and MOD (guidebook pp. 49, 88)', () => {
  near(mirr([-7000, 3000, 4000, 5000, 5000, 5000, 5000], 20, 20), 35.1193, 1e-4);
  assert.ok(Number.isNaN(mirr([100, 50], 10, 10)));
  const { c, keys } = app('CF 100 NEG ENTER DOWN 10 ENTER NPV 10 ENTER DOWN DOWN DOWN CPT');
  assert.equal(shown(c), 'Error 7', 'no payback is Error 7 (p.97)');
  keys('CE CE CLRWORK'); assert.equal(c.data.cf.cf0, -100, 'NPV CLR WORK keeps the cash flows');
});

test('D-17: a zero cash flow is skipped with down; at most 32 cash flows', () => {
  const { c, keys } = app('CF DOWN DOWN 3 ENTER');
  assert.deepEqual(c.data.cf.groups, [{ amount: 0, count: 3 }]);
  for (let i = 0; i < 40; i++) keys('DOWN DOWN 1 ENTER');
  assert.equal(c.data.cf.groups.length, 32);
  assert.ok(!c.ws.fields().some((f) => f.label === 'C33'));
});

test('D-18: bond AI and DUR compute when shown; one-period price uses simple interest (p.89)', () => {
  const a = { settlement: { m: 6, d: 12, y: 2006 }, redemption: { m: 12, d: 31, y: 2007 }, couponRate: 7, yieldRate: 8, freq: 2, method: '360' };
  near(bondModDuration(a), 1.4386, 1e-4);
  // One coupon left: 30/360, SDT 8-15-2026, RDT 12-31-2026, 6 %, yield 5 %: formula p.89 → 100.340513.
  const one = { settlement: { m: 8, d: 15, y: 2026 }, redemption: { m: 12, d: 31, y: 2026 }, couponRate: 6, yieldRate: 5, freq: 2, method: '360' };
  near(bondPriceDated(one).price, 100.340513, 1e-6);
  near(bondModDuration(one), 0.373546, 1e-6);
  const { c } = app('BOND 6.1206 ENTER DOWN 7 ENTER DOWN 12.3107 ENTER DOWN DOWN SET DOWN DOWN 8 ENTER DOWN CPT DOWN');
  assert.equal(shown(c), '3.15');
});

test('D-19: depreciation down after RDV goes to YR; CPT on YR adds a year', () => {
  const { c, keys } = app('DEPR DOWN 5 ENTER DOWN DOWN 1000 ENTER DOWN DOWN DOWN DOWN DOWN DOWN');
  assert.equal(c.currentField().label, 'YR');
  keys('CPT'); assert.equal(c.data.depr.yr, 2);
});

test('D-20: French methods SLF (from DT1) and DBF (French declining balance), with European formats', () => {
  // SLF from 1 July: half a year in year 1 (30/360).
  assert.deepEqual(depreciate({ method: 'SLF', cost: 10000, salvage: 0, life: 5, dt1: { m: 7, d: 1, y: 2026 } })
    .map((r) => Math.round(r.depreciation)), [1000, 2000, 2000, 2000, 2000, 1000]);
  // DBF, coefficient 1.75 (DB 175 %), from July: 6/12 of 35 % first, then 35 %, then straight line, ends in year 5.
  assert.deepEqual(depreciate({ method: 'DBF', cost: 10000, salvage: 0, life: 5, factor: 175, m01: 7 })
    .map((r) => r.depreciation.toFixed(2)), ['1750.00', '2887.50', '1876.87', '1742.81', '1742.81']);
  const us = app('DEPR').c.ws.fields()[0].options;
  assert.deepEqual(us, ['SL', 'SYD', 'DB', 'DBX']);
  const eur = app('FORMAT DOWN DOWN SET QUIT DEPR').c.ws.fields()[0].options;
  assert.deepEqual(eur, ['SL', 'SLF', 'SYD', 'DB', 'DBX', 'DBF']);
});

test('D-21: EXP regression is Y = a·b^X', () => {
  const s = twoVarStats([{ x: 1, y: 6 }, { x: 2, y: 18 }, { x: 3, y: 54 }], 'EXP'); // y = 2·3^x
  near(s.a, 2, 1e-9); near(s.b, 3, 1e-9); near(s.predictY(4), 162, 1e-6); near(s.predictX(162), 4, 1e-9);
});

test('D-22: STAT order and CLR WORK (DATA keeps the method; STAT keeps the data)', () => {
  const { c, keys } = app('DATA 1 ENTER DOWN 2 ENTER DOWN 2 ENTER DOWN 4 ENTER STAT');
  assert.deepEqual(c.ws.fields().map((f) => f.label).slice(0, 14),
    ['MOD', 'n', 'x̄', 'Sx', 'σx', 'ȳ', 'Sy', 'σy', 'a', 'b', 'r', "X'", "Y'", 'ΣX']);
  keys('SET SET CLRWORK'); assert.equal(c.data.stat.model, 'LIN'); assert.equal(c.data.stat.points.length, 2);
  keys('QUIT STAT SET SET SET QUIT DATA CLRWORK'); assert.equal(c.data.stat.points.length, 0); assert.equal(c.data.stat.model, 'PWR');
});

test('D-23: #PD defaults to 1, also after CLR WORK', () => {
  const { c } = app('DELTA 658 ENTER DOWN 700 ENTER DOWN CPT');
  assert.equal(shown(c), '6.38');
  assert.equal(app('DELTA 5 ENTER CLRWORK').c.data.delta.PD, 1);
});

test('D-25: a computed date shows its day of the week; CLR WORK keeps dates and the day-count method', () => {
  const { c, keys } = app('DATE 9.0403 ENTER DOWN DOWN 58 ENTER UP CPT');
  assert.equal(shown(c), '11-01-2003 SAT');
  keys('DOWN UP'); assert.equal(shown(c), '11-01-2003', 'the day goes once you move');
  assert.equal(weekday({ m: 12, d: 13, y: 2026 }), 'SUN');
  keys('DOWN DOWN SET CLRWORK'); assert.equal(c.data.date.method, '360'); assert.deepEqual(c.data.date.dt1, { m: 9, d: 4, y: 2003 });
});

test('D-26/D-27: RAND legend on ÷; INV and HYP make ( ) yˣ act as SIN COS TAN', () => {
  assert.equal(LAYOUT.find((k) => k.code === 'div').second, 'RAND');
  near(app('.5 INV (').c.x, 30, 1e-9);
  near(app('1 HYP )').c.x, Math.cosh(1), 1e-12);
  assert.equal(app('2 * ( 3 + 1 ) =').c.x, 8, 'without INV/HYP the keys are parentheses');
});

test('persist: formats saved; 0.1.4 data gets DEC 2 and #PD 1; out-of-range values refused', () => {
  const { c } = app('FORMAT DOWN DOWN SET DOWN SET QUIT');
  const d = new Calculator({ profile: 'pro' });
  restore(d, snapshot(c));
  assert.equal(d.dateFormat, 'Eur'); assert.equal(d.sepFormat, 'Eur');
  const old = new Calculator({ profile: 'pro' });
  restore(old, { schema: 1, decimals: 4, data: { delta: { PD: 0 }, depr: { m01: 20 } } });
  assert.equal(old.decimals, 2); assert.equal(old.data.delta.PD, 1); assert.equal(old.data.depr.m01, 1);
  const chosen = new Calculator({ profile: 'pro' });
  restore(chosen, { schema: 1, appData: 2, decimals: 4 });
  assert.equal(chosen.decimals, 4, 'a DEC 4 chosen in 0.1.5 or later is kept');
});
