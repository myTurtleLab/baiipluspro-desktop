// Own tests: saving and restoring the calculator's memory (src/persist.js, FR-DATA-04..06).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Calculator } from '../../src/state.js';
import { createDispatcher } from '../../src/dispatch.js';
import { snapshot, restore, MAX_ROWS } from '../../src/persist.js';
import { keysFor } from '../fresh/keys.js';

const run = (seq) => { const c = new Calculator(); const p = createDispatcher(c); for (const k of keysFor(seq)) p(k); return c; };

test('round trip keeps memories, TVM, settings, worksheets and the last answer', () => {
  const a = run('PY 12 ENTER QUIT BGN SET QUIT 360 N 6 IY 200000 PV 0 FV CPT PMT ' +
    '5 STO 3 FORMAT 2 ENTER QUIT CF -100 ENTER DOWN 30 ENTER DOWN 5 ENTER QUIT ' +
    'DATA 1 ENTER DOWN 2 ENTER DOWN QUIT 7 + 8 =');
  const snap = snapshot(a);
  const b = new Calculator();
  assert.equal(restore(b, JSON.parse(JSON.stringify(snap))), true);
  assert.deepEqual(b.tvm, a.tvm);
  assert.equal(b.py, 12); assert.equal(b.cy, 12); assert.equal(b.begin, true);
  assert.equal(b.decimals, 2); assert.equal(b.mem[3], 5);
  assert.deepEqual(b.data.cf.groups, [{ amount: 30, count: 5 }]);
  assert.deepEqual(b.data.stat.points, [{ x: 1, y: 2 }]);
  assert.equal(b.lastAnswer, a.lastAnswer);
  assert.deepEqual(snapshot(b), snap);
});

test('no saved state, wrong schema or junk: fresh calculator', () => {
  for (const raw of [null, undefined, 42, 'x', [], {}, { schema: 2, mem: [1] }]) {
    const c = new Calculator();
    c.mem[0] = 9;
    assert.equal(restore(c, raw), false);
    assert.equal(c.mem[0], 0);
    assert.equal(c.decimals, new Calculator().decimals);
  }
});

test('every field is checked on its own: bad values keep their defaults', () => {
  const bad = {
    schema: 1,
    mem: [1, 'two', null, Infinity, 5, 6, 7, 8, 9, NaN],
    tvm: { N: '10', IY: 5, PV: {}, PMT: -1, FV: 1e309 },
    py: -12, cy: 0, begin: 'yes', decimals: 12, calcMode: 'RPN', angleMode: 'GRAD', lastAnswer: '3',
    data: {
      cf: { cf0: 'x', groups: [{ amount: 1, count: 1 }, { amount: 'a', count: 1 }], rate: 5 },
      bond: { sdt: { m: 13, d: 1, y: 2026 }, rdt: { m: 1, d: 1, y: 2030, z: 1 }, method: 'ACT/365', freq: '1/Y', cpn: 5 },
      depr: { method: 'XX', lif: 5 },
      stat: { points: 'many', model: 'LIN' },
      evil: { code: 'alert(1)' },
    },
  };
  const c = new Calculator();
  assert.equal(restore(c, bad), true);
  assert.deepEqual(c.mem, [1, 0, 0, 0, 5, 6, 7, 8, 9, 0]);
  assert.deepEqual(c.tvm, { N: 0, IY: 5, PV: 0, PMT: -1, FV: 0 });
  assert.equal(c.py, 1); assert.equal(c.cy, 1); assert.equal(c.begin, false);
  assert.equal(c.decimals, new Calculator().decimals);
  assert.equal(c.calcMode, 'Chn'); assert.equal(c.angleMode, 'DEG'); assert.equal(c.lastAnswer, 0);
  assert.equal(c.data.cf.cf0, 0); assert.deepEqual(c.data.cf.groups, []); assert.equal(c.data.cf.rate, 5);
  assert.deepEqual(c.data.bond.sdt, { m: 1, d: 1, y: 2020 });
  assert.deepEqual(c.data.bond.rdt, { m: 1, d: 1, y: 2030 });
  assert.equal(c.data.bond.method, 'ACT'); assert.equal(c.data.bond.freq, '1/Y'); assert.equal(c.data.bond.cpn, 5);
  assert.equal(c.data.depr.method, 'SL'); assert.equal(c.data.depr.lif, 5);
  assert.deepEqual(c.data.stat.points, []); assert.equal(c.data.stat.model, 'LIN');
  assert.equal(c.data.evil, undefined);
});

test('rows are capped (32 cash flows, MAX_ROWS data points) and frequencies at 9999', () => {
  const groups = Array.from({ length: MAX_ROWS + 50 }, (_, i) => ({ amount: i, count: 1 }));
  const c = new Calculator();
  restore(c, { schema: 1, data: { cf: { groups } } });
  assert.equal(c.data.cf.groups.length, 32);            // C01-C32 (guidebook p.42, 0.1.5)
  const points = Array.from({ length: MAX_ROWS + 50 }, (_, i) => ({ x: i, y: 1 }));
  const s = new Calculator();
  restore(s, { schema: 1, data: { stat: { points } } });
  assert.equal(s.data.stat.points.length, MAX_ROWS);
  const d = new Calculator();
  restore(d, { schema: 1, data: { cf: { groups: [{ amount: 1, count: 10000 }] } } });
  assert.deepEqual(d.data.cf.groups, []);
});

test('restored calculator still works: TVM computes from restored registers', () => {
  const a = run('10 N 5 IY -100 PV 0 PMT');
  const b = new Calculator();
  restore(b, snapshot(a));
  const p = createDispatcher(b);
  for (const k of keysFor('CPT FV')) p(k);
  assert.ok(Math.abs(b.tvm.FV - 162.889) < 1e-3);
});
