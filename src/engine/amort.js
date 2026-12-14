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

/**
 * The AMORT worksheet as the calculator computes it (guidebook p.87, PracCalc Financial 0.1.5):
 * the balance starts at RND(PV); each period's interest is RND(RND12(-i x bal)); the payment used is
 * RND(PMT), where RND rounds to the display decimals. PRN = bal(P2) - bal(P1 - 1) and
 * INT = (P2 - P1 + 1) x RND(PMT) - PRN. With BGN the first payment carries no interest.
 * Signs follow the TVM registers (a loan: PV > 0, PMT < 0 gives BAL > 0, PRN < 0, INT < 0).
 * @returns {{balance:number, principal:number, interest:number}}
 */
export function amortDevice({ pv, pmt, iy, py = 1, cy = py, p1, p2, begin = false, decimals = 2 }) {
  const i = periodicRate(iy, py, cy);
  const d = Math.max(0, Math.min(9, decimals));
  const rnd = (x, places = d) => {
    const f = Math.pow(10, places);
    if (Math.abs(x) * f > 9e15) return x;               // beyond double precision: already exact
    const r = Math.round(Math.abs(x) * f + 1e-9) / f; // half away from zero
    return x < 0 ? -r : r;
  };
  const P = rnd(pmt);
  let bal = rnd(pv);
  let start = bal;
  for (let m = 1; m <= p2; m++) {
    const im = begin && m === 1 ? 0 : rnd(rnd(-i * bal, 12));
    bal = rnd(bal - im + P, 12);
    if (m === p1 - 1) start = bal;
  }
  const principal = bal - start;
  const interest = (p2 - p1 + 1) * P - principal;
  return { balance: bal, principal: rnd(principal, 12), interest: rnd(interest, 12) };
}
