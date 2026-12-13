// Regression tests for bugs found in review (engine, controller and display).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Calculator } from '../src/state.js';
import { irr } from '../src/engine/cashflow.js';
import { amortRange } from '../src/engine/amort.js';
import { depreciationYear, depreciate } from '../src/engine/depreciation.js';
import { accruedInterest, bondPriceDated, bondYieldDated } from '../src/engine/bond.js';
import { parseDeviceDate } from '../src/engine/dates.js';
import { formatDisplay } from '../src/format.js';

const near = (a, b, eps = 1e-2) => assert.ok(Math.abs(a - b) <= eps, `${a} !~ ${b}`);
function type(c, s) { for (const ch of String(s)) c.inputDigit(ch); }
function enter(c, s) { type(c, s); c.wsEnter(); }

test('P/Y: entering P/Y also sets C/Y, so P/Y = 12 gives monthly compounding', () => {
  const c = new Calculator();
  c.openWorksheet('PY'); enter(c, 12); c.quitWorksheet();
  assert.equal(c.cy, 12);
  type(c, 360); c.tvmKey('N'); type(c, 6); c.tvmKey('IY'); type(c, 200000); c.tvmKey('PV');
  c.compute(); c.tvmKey('PMT');
  near(c.x, -1199.10);
  // C/Y can still be set independently afterwards.
  c.openWorksheet('PY'); c.wsNext(); enter(c, 2);
  assert.equal(c.py, 12); assert.equal(c.cy, 2);
});

test('AMORT does not depend on N and can run past it', () => {
  const c = new Calculator();
  type(c, 6); c.tvmKey('IY'); type(c, 1000); c.tvmKey('PV');
  type(c, 100); c.negate(); c.tvmKey('PMT'); // N left at 0
  c.openWorksheet('AMORT');
  const [, , bal, prn, int] = c.ws.fields();
  near(bal.get(), 960); near(prn.get(), -40); near(int.get(), -60);
});

test('AMORT honours BGN: the first payment carries no interest', () => {
  const end = amortRange({ loan: 1000, pmt: 100, iy: 6, p1: 1, p2: 1 });
  const bgn = amortRange({ loan: 1000, pmt: 100, iy: 6, p1: 1, p2: 1, begin: true });
  near(end.interest, 60); near(bgn.interest, 0); near(bgn.balance, 900);
  near(amortRange({ loan: 1000, pmt: 100, iy: 6, p1: 2, p2: 2, begin: true }).interest, 54);
});

test('AMORT keeps the residual balance of a rounded payment (no forced zero)', () => {
  const r = amortRange({ loan: 100000, pmt: 599.55, iy: 6, py: 12, cy: 12, p1: 1, p2: 360 });
  assert.ok(Math.abs(r.balance) > 0.01 && Math.abs(r.balance) < 1, `bal ${r.balance}`);
});

test('IRR: no cash flows / no sign change is an error, not 10%', () => {
  assert.ok(Number.isNaN(irr([0])));
  assert.ok(Number.isNaN(irr([0, 0, 0])));
  assert.ok(Number.isNaN(irr([100, 50])));
  const c = new Calculator();
  c.openWorksheet('IRR'); c.wsCompute();
  assert.equal(c.errorCode, 5);
  assert.equal(c.data.cf.irr, 0); // the failed result is not stored
});

test('depreciation past the asset life rests at salvage', () => {
  const r = depreciationYear({ method: 'SL', cost: 1000, salvage: 100, life: 5, m01: 1 }, 7);
  near(r.rbv, 100, 1e-9); near(r.rdv, 0, 1e-9); assert.equal(r.depreciation, 0);
});

test('depreciation: fractional life works and conserves the depreciable base', () => {
  for (const method of ['SL', 'SYD', 'DB', 'DBX']) {
    const rows = depreciate({ method, cost: 1000, salvage: 100, life: 2.5, m01: 1 });
    assert.equal(rows.length, 3);
    if (method !== 'DB') near(rows[2].rbv, 100, 1e-9);
    assert.ok(rows.every((r) => r.rbv >= 100 - 1e-9));
  }
  near(depreciate({ method: 'SL', cost: 1000, salvage: 0, life: 2.5 })[0].depreciation, 400, 1e-9);
});

test('DEPR worksheet: bad life is rejected; outputs update without CPT', () => {
  const c = new Calculator();
  c.openWorksheet('DEPR');
  c.wsNext(); enter(c, 0);
  assert.equal(c.errorCode, 4);
  assert.equal(c.data.depr.lif, 1);
  c.clearEntry();
  enter(c, 5);
  c.wsNext(); c.wsNext(); enter(c, 1000); // CST
  const dep = c.ws.fields().find((f) => f.label === 'DEP');
  near(dep.get(), 200, 1e-9); // no CPT pressed
});

test('bond: end-of-month maturity keeps its coupon day (8/31 → 2/28 → 8/31)', () => {
  // Settling 15 days after the 8/31/2029 coupon, in a 181-day period.
  const ai = accruedInterest({
    settlement: { m: 9, d: 15, y: 2029 }, redemption: { m: 8, d: 31, y: 2030 }, couponRate: 6,
  });
  near(ai, 3 * (15 / 181), 1e-9);
});

test('bond: settlement on/after redemption is an error', () => {
  const args = { settlement: { m: 1, d: 1, y: 2031 }, redemption: { m: 1, d: 1, y: 2030 }, couponRate: 5 };
  assert.ok(Number.isNaN(bondPriceDated({ ...args, yieldRate: 5 }).price));
  assert.ok(Number.isNaN(bondYieldDated({ ...args, price: 100 })));
  assert.ok(Number.isNaN(accruedInterest(args)));
});

test('dates: impossible days are rejected', () => {
  assert.equal(parseDeviceDate('2.302024'), null);
  assert.equal(parseDeviceDate('4.312024'), null);
  assert.equal(parseDeviceDate('2.292023'), null);
  assert.deepEqual(parseDeviceDate('2.292024'), { m: 2, d: 29, y: 2024 });
  assert.equal(parseDeviceDate('12.31202'), null); // 3-digit year
});

test('DATE worksheet can compute DT1 from DT2 and DBD', () => {
  const c = new Calculator();
  c.openWorksheet('DATE');
  c.wsNext(); enter(c, '1.312024');
  c.wsNext(); enter(c, 30);
  c.wsPrev(); c.wsPrev(); c.wsCompute();
  assert.deepEqual(c.data.date.dt1, { m: 1, d: 1, y: 2024 });
});

test('+/− after ")" negates the parenthesised value', () => {
  const c = new Calculator();
  c.openParen(); type(c, 2); c.setOperator('+'); type(c, 3); c.closeParen();
  c.negate(); c.setOperator('*'); type(c, 2); c.equals();
  assert.equal(c.x, -10);
});

test('display: no negative zero, and at most 10 digits', () => {
  assert.equal(formatDisplay(-0.00001, 2), '0.00');
  assert.equal(formatDisplay(-0.006, 2), '-0.01');
  assert.equal(formatDisplay(1234567890.123456, 9), '1,234,567,890');
  assert.equal(formatDisplay(1234567.12345, 4), '1,234,567.123');
  assert.equal(formatDisplay(0.5, 4), '0.5000');
});

test('entry: 0, +/−, 5 shows -5 (not -05)', () => {
  const c = new Calculator();
  type(c, 0); c.negate(); type(c, 5);
  assert.equal(c.getDisplay().value, '-5');
});

test('a failed worksheet CPT leaves the register unchanged', () => {
  const c = new Calculator();
  c.openWorksheet('BRKEVN'); c.wsPrev(); c.wsCompute(); // Q with P = VC
  assert.equal(c.errorCode, 5);
  assert.equal(c.data.brkevn.Q, 0);
});

test('undefined statistics display as an error, not zero', () => {
  const c = new Calculator();
  c.data.stat.points = [{ x: 1, y: 2 }]; c.data.stat.model = 'LIN';
  c.openWorksheet('STAT');
  const b = c.ws.fields().find((f) => f.label === 'b');
  assert.equal(c.fieldDisplay(b), 'Error');
});

test("STAT: X' can be computed from Y'", () => {
  const c = new Calculator();
  c.data.stat.points = [{ x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 7 }]; // y = 1 + 2x
  c.data.stat.model = 'LIN';
  c.openWorksheet('STAT');
  const fields = c.ws.fields();
  c.wsIndex = fields.findIndex((f) => f.label === "Y'"); enter(c, 11);
  c.wsPrev(); c.wsCompute();
  near(c.data.stat.xp, 5, 1e-9);
});

test('RCL in a worksheet shows a formatted value and ignores output fields', () => {
  const c = new Calculator();
  c.mem[1] = 0.1 + 0.2;
  c.openWorksheet('CF'); c.arm('recall'); c.memoryDigit(1);
  assert.equal(c.getDisplay().value, '0.3000');
  c.openWorksheet('IRR'); c.arm('recall'); c.memoryDigit(1);
  assert.equal(c.getDisplay().value, '0.0000');
});

test('after an error a digit starts fresh instead of continuing the sum', () => {
  const c = new Calculator();
  type(c, 5); c.setOperator('/'); type(c, 0); c.setOperator('+');
  assert.equal(c.error, true);
  type(c, 3);
  assert.equal(c.opStack.length, 0);
  c.setOperator('*'); type(c, 2); c.equals();
  assert.equal(c.x, 6);
});

test('"=" in a worksheet does not store a typed entry; ENTER does', () => {
  const c = new Calculator();
  c.openWorksheet('CF');
  type(c, 42); c.equals();
  assert.equal(c.data.cf.cf0, 0);
  c.enter();
  assert.equal(c.data.cf.cf0, 42);
});

test('memory arithmetic: STO + n, STO × n', () => {
  const c = new Calculator();
  c.mem[3] = 10;
  type(c, 5); c.arm('store'); c.memoryOp('+'); c.memoryDigit(3);
  assert.equal(c.mem[3], 15);
  type(c, 2); c.arm('store'); c.memoryOp('*'); c.memoryDigit(3);
  assert.equal(c.mem[3], 30);
  type(c, 7); c.arm('store'); c.memoryDigit(3); // plain STO still overwrites
  assert.equal(c.mem[3], 7);
});

test('2ND INS inserts a blank cash flow above the current one', () => {
  const c = new Calculator();
  c.data.cf.groups = [{ amount: 10, count: 1 }, { amount: 20, count: 1 }];
  c.openWorksheet('CF'); c.wsNext(); c.wsNext(); c.wsNext(); // C02
  c.wsInsert();
  assert.deepEqual(c.data.cf.groups.map((g) => g.amount), [10, 0, 20]);
  assert.equal(c.currentField().label, 'C02');
});

test('default display format is 4 decimals', () => {
  assert.equal(new Calculator().decimals, 4);
});
