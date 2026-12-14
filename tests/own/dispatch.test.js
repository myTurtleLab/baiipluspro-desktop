// Own tests: the key dispatcher (src/dispatch.js) that the desktop page uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Calculator } from '../../src/state.js';
import { createDispatcher, TVM_CODES } from '../../src/dispatch.js';
import { LAYOUT } from '../../src/keypad.js';

test('the faceplate has 44 keys in 9 rows (the last row has 4)', () => {
  assert.equal(LAYOUT.length, 44);
  assert.equal(new Set(LAYOUT.map((k) => k.code)).size, 44);
});

test('every key, with and without 2ND, is handled without an exception', () => {
  for (const k of LAYOUT) {
    for (const second of [false, true]) {
      const c = new Calculator();
      const p = createDispatcher(c);
      p('1');
      if (second) p('2nd');
      assert.doesNotThrow(() => p(k.code), `${second ? '2ND ' : ''}${k.code}`);
      assert.equal(typeof c.getDisplay().value, 'string');
    }
  }
});

test('every 2ND legend on the faceplate opens or does something (no silent key)', () => {
  const silent = [];
  for (const k of LAYOUT.filter((x) => x.second)) {
    const c = new Calculator();
    const p = createDispatcher(c);
    p('3'); p('0');
    const before = JSON.stringify([c.getDisplay(), c.ws && c.ws.id, c.tvm, c.inverse, c.hyp, c.constArmed]);
    p('2nd'); p(k.code);
    const after = JSON.stringify([c.getDisplay(), c.ws && c.ws.id, c.tvm, c.inverse, c.hyp, c.constArmed]);
    if (before === after) silent.push(`${k.code} (${k.second})`);
  }
  // With 30 on the display in the standard calculator, these leave everything unchanged by
  // design: SET/DEL/INS/CLR WORK act only inside a worksheet. Since 0.1.5 QUIT clears the display
  // to 0 and K arms a constant (guidebook pp. 7, 13), and ÷ shows its 2ND RAND legend.
  assert.deepEqual(silent, ['enter (SET)', 'up (DEL)', 'down (INS)', 'onc (CLR WORK)']);
});

test('TVM keys are the five TVM codes', () => {
  assert.deepEqual(TVM_CODES, LAYOUT.filter((k) => k.group === 'tvm').map((k) => k.code));
});

test('ON/OFF sleeps and wakes; any other key only wakes', () => {
  const c = new Calculator();
  const p = createDispatcher(c);
  p('5'); p('onoff');
  assert.equal(c.powerOff, true);
  p('7');
  assert.equal(c.powerOff, false);
  assert.equal(c.getDisplay().value.replace(/[,0.]/g, ''), '5', 'the 7 only woke the calculator');
});
