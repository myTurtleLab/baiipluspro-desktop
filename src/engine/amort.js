// amort.js — amortization schedule derived from a solved TVM loan.
//
// Mirrors the BA II Plus AMORT worksheet: given a loan (PV), a periodic
// payment (PMT), and the per-period rate (i), report principal paid, interest
// paid, and remaining balance over a range of payments P1..P2.

import { periodicRate } from './tvm.js';

/**
 * Remaining balance after `period` payments.
 * @param {number} balance0  starting principal (positive)
 * @param {number} pmt       payment per period (positive magnitude)
 * @param {number} i         per-period rate (decimal)
 * @param {number} period    number of payments made
 */
export function balanceAfter(balance0, pmt, i, period) {
  let bal = balance0;
  for (let k = 0; k < period; k++) {
    const interest = bal * i;
    bal = bal + interest - pmt;
  }
  return bal;
}

/**
 * Full per-payment amortization schedule.
 * @returns {{period:number, payment:number, interest:number, principal:number, balance:number}[]}
 */
export function schedule({ loan, pmt, iy, py = 1, cy = py, periods }) {
  const i = periodicRate(iy, py, cy);
  const rows = [];
  let bal = loan;
  const n = periods ?? 0;
  for (let p = 1; p <= n; p++) {
    const interest = bal * i;
    let principal = pmt - interest;
    // Final payment: clear any residual so the balance lands exactly on zero.
    if (p === n && Math.abs(bal - principal) < pmt) principal = bal;
    bal = bal - principal;
    rows.push({
      period: p,
      payment: interest + principal,
      interest,
      principal,
      balance: bal,
    });
  }
  return rows;
}

/**
 * Aggregate interest, principal, and ending balance for the payment range
 * P1..P2 inclusive — the numbers the AMORT worksheet displays.
 */
export function amortRange({ loan, pmt, iy, py = 1, cy = py, p1, p2, begin = false }) {
  // Like the device, the schedule depends only on PV, PMT, I/Y and the range —
  // not on N — so it simply runs through payment P2.
  const i = periodicRate(iy, py, cy);
  let interest = 0;
  let principal = 0;
  let bal = loan;
  for (let p = 1; p <= p2; p++) {
    // BGN (annuity due): the first payment is made at time 0, before any
    // interest has accrued.
    const int = begin && p === 1 ? 0 : bal * i;
    const prn = pmt - int;
    bal -= prn;
    if (p >= p1) { interest += int; principal += prn; }
  }
  return { p1, p2, principal, interest, balance: bal };
}
