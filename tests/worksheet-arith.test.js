// Arithmetic inside worksheet fields (e.g. typing 2 + 3 = on C03, then ENTER).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Calculator } from '../src/state.js';

function type(c, s) { for (const ch of String(s)) c.inputDigit(ch); }
function cfWith(c, flows) {
  c.openWorksheet('CF');
  for (const v of flows) { type(c, v); c.wsEnter(); c.wsNext(); if (c.currentField().label.startsWith('F')) c.wsNext(); }
}

test('CF: 2 + 3 = shows 5 on C03 without storing, ENTER stores it', () => {
  const c = new Calculator();
  cfWith(c, [100, 10, 20]); // CF0, C01, C02 → now on C03
  assert.equal(c.currentField().label, 'C03');
  type(c, 2); c.setOperator('+'); type(c, 3); c.equals();
  assert.equal(c.getDisplay().label, 'C03');
  assert.equal(c.getDisplay().value, '5.0000');
  assert.equal(c.data.cf.groups.length, 2); // not stored yet
  c.enter();
  assert.equal(c.data.cf.groups[2].amount, 5);
  assert.equal(c.getDisplay().value, '5.0000');
});

test('CF: ENTER finishes an open calculation and stores the result', () => {
  const c = new Calculator();
  c.openWorksheet('CF');
  type(c, 1000); c.setOperator('*'); type(c, 1.05); c.enter();
  assert.equal(c.data.cf.cf0, 1050);
});

test('worksheet math uses the stored field value as the left operand', () => {
  const c = new Calculator();
  c.openWorksheet('CF');
  type(c, 200); c.wsEnter();
  c.setOperator('/'); type(c, 4); c.equals();
  assert.equal(c.getDisplay().value, '50.0000');
  c.enter();
  assert.equal(c.data.cf.cf0, 50);
});

test('worksheet math: unary keys, percent, parentheses and AOS', () => {
  const c = new Calculator();
  c.openWorksheet('CF');
  type(c, 9); c.unary('sqrt'); c.enter();
  assert.equal(c.data.cf.cf0, 3);
  type(c, 200); c.setOperator('+'); type(c, 5); c.percent(); c.enter();
  assert.equal(c.data.cf.cf0, 210);
  type(c, 2); c.setOperator('*'); c.openParen(); type(c, 3); c.setOperator('+'); type(c, 4); c.closeParen(); c.enter();
  assert.equal(c.data.cf.cf0, 14);
  c.calcMode = 'AOS';
  type(c, 2); c.setOperator('+'); type(c, 3); c.setOperator('*'); type(c, 4); c.enter();
  assert.equal(c.data.cf.cf0, 14);
});

test('moving to another field or CE|C abandons an unstored calculation', () => {
  const c = new Calculator();
  c.openWorksheet('CF');
  type(c, 7); c.wsEnter();
  type(c, 2); c.setOperator('+'); type(c, 3); c.equals();
  c.wsNext(); c.wsPrev();
  assert.equal(c.data.cf.cf0, 7);
  assert.equal(c.getDisplay().value, '7.0000');
  type(c, 2); c.setOperator('+'); type(c, 3); c.equals();
  c.clearEntry();
  assert.equal(c.getDisplay().value, '7.0000');
  assert.ok(c.ws); // still in the worksheet
});

test('worksheet math leaves a pending standard-mode calculation intact', () => {
  const c = new Calculator();
  type(c, 5); c.setOperator('+');
  c.openWorksheet('CF');
  type(c, 2); c.setOperator('*'); type(c, 3); c.enter();
  assert.equal(c.data.cf.cf0, 6);
  c.quitWorksheet();
  type(c, 1); c.equals();
  assert.equal(c.x, 6); // 5 + 1
});

test('math keys are ignored on output, date and setting fields', () => {
  const c = new Calculator();
  c.openWorksheet('DATE');
  c.setOperator('+'); c.unary('sqrt');
  assert.equal(c.wsCalc, false);
  assert.equal(c.getDisplay().value, '01-01-2020');
  c.openWorksheet('IRR');
  c.setOperator('+');
  assert.equal(c.wsCalc, false);
});

test('worksheet math: divide by zero raises an error and stores nothing', () => {
  const c = new Calculator();
  c.openWorksheet('CF');
  type(c, 5); c.setOperator('/'); type(c, 0); c.enter();
  assert.equal(c.error, true);
  assert.equal(c.data.cf.cf0, 0);
  c.clearEntry();
  assert.equal(c.error, false);
  assert.equal(c.getDisplay().value, '0.0000');
});
