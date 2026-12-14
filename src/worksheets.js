// worksheets.js — definitions of every on-device worksheet as an ordered list
// of prompt "fields". No DOM here: a worksheet is data + closures over the
// calculator's shared state (calc.data / calc settings). The controller
// (state.js) drives navigation, entry, SET and CPT against these fields.
//
// Field shape:
//   { label, kind: 'num'|'date'|'setting'|'output',
//     editable, computable, options?,
//     get(), set(v), compute?(), cycle?() }

import { flatten, npv, irr, nfv, payback, mirr } from './engine/cashflow.js';
import { amortDevice } from './engine/amort.js';
import { bondPriceDated, bondYieldDated, accruedInterest, bondModDuration } from './engine/bond.js';
import { depreciationYear } from './engine/depreciation.js';
import { nomToEff, effToNom, breakeven, profit, deltaPct } from './engine/worksheet-math.js';
import { oneVarStats, twoVarStats } from './engine/statistics.js';
import { daysBetween, addDays, inDeviceRange } from './engine/dates.js';
import { profileOf } from './profiles.js';

// PracCalc Financial 0.1.5: worksheets follow the BA II PLUS PROFESSIONAL guidebook — field order,
// range errors (p.96), PB/DPB/RI/MOD, bond DUR, French depreciation, CLR WORK per worksheet.
const MAX_CF = 32;                     // cash flows C01-C32 (guidebook p.42)

const pad2 = (n) => String(n).padStart(2, '0');

// ── field factories ──────────────────────────────────────────────────────────
const numF = (label, get, set, opts = {}) => ({
  label, kind: 'num', editable: opts.editable !== false, computable: !!opts.compute,
  get, set, compute: opts.compute, format: opts.format, errCode: opts.errCode,
});
const outF = (label, get, compute, opts = {}) => ({
  label, kind: 'output', editable: false, computable: true, get, compute, format: opts.format,
  errCode: opts.errCode, check: opts.check,
});
const dateF = (label, get, set, opts = {}) => ({
  label, kind: 'date', editable: true, computable: !!opts.compute, get, set, compute: opts.compute,
  errCode: opts.errCode,
});
const setF = (label, options, get, set, opts = {}) => ({
  label, kind: 'setting', editable: false, computable: false, options, get, set, showLabel: !!opts.showLabel,
  cycle() { set(options[(options.indexOf(get()) + 1) % options.length]); },
});
const confirmF = (label, onEnter) => ({
  label, kind: 'confirm', editable: false, computable: false, onEnter,
});

// ── the worksheet registry ───────────────────────────────────────────────────
export function getWorksheet(id, calc) {
  const d = calc.data;
  switch (id) {
    // Cash-flow entry (CF key)
    case 'CF':
      return {
        id, title: 'CF',
        fields() {
          const cf = d.cf;
          // Frequencies 1-9,999; outside 0.5-9,999 is Error 4 (guidebook p.96).
          const freq = (v, apply) => {
            if (!(v >= 0.5 && v <= 9999)) { calc.raiseError(4); return; }
            apply(Math.max(1, Math.round(v)));
          };
          const arr = [numF('CF0', () => cf.cf0, (v) => { cf.cf0 = v; })];
          cf.groups.forEach((g, i) => {
            arr.push(numF('C' + pad2(i + 1), () => g.amount, (v) => { g.amount = v; }));
            arr.push(numF('F' + pad2(i + 1), () => g.count, (v) => freq(v, (n) => { g.count = n; })));
          });
          const n = cf.groups.length;
          // The next cash flow and its frequency: entering either (even 0) creates it, so a zero
          // cash flow can be skipped with down to set only its frequency (guidebook p.50).
          if (n < MAX_CF) {
            arr.push(numF('C' + pad2(n + 1), () => 0, (v) => {
              cf.groups.push({ amount: v, count: 1 });
            }));
            arr.push(numF('F' + pad2(n + 1), () => 1, (v) => freq(v, (c) => {
              cf.groups.push({ amount: 0, count: c });
            })));
          }
          return arr;
        },
      };

    // NPV (NPV key): discount rate then NPV/NFV outputs, over the CF data
    case 'NPV':
      return {
        id, title: 'NPV',
        fields() {
          const flows = flatten(d.cf.cf0, d.cf.groups);
          // PB and DPB (guidebook pp. 45, 49): no payback is Error 7 (p.97).
          return [
            numF('I', () => d.cf.rate, (v) => { d.cf.rate = v; }),
            outF('NPV', () => d.cf.npv, () => (d.cf.npv = npv(d.cf.rate, flows))),
            outF('NFV', () => d.cf.nfv, () => (d.cf.nfv = nfv(d.cf.rate, flows))),
            outF('PB', () => d.cf.pb, () => (d.cf.pb = payback(flows, 0)), { errCode: 7 }),
            outF('DPB', () => d.cf.dpb, () => (d.cf.dpb = payback(flows, d.cf.rate)), { errCode: 7 }),
          ];
        },
      };

    // IRR (IRR key)
    case 'IRR':
      return {
        id, title: 'IRR',
        fields() {
          const flows = flatten(d.cf.cf0, d.cf.groups);
          // RI and MOD (guidebook pp. 46, 88): MOD uses I (NPV worksheet) as the finance rate and
          // RI as the reinvestment rate, and computes when shown.
          const modNow = () => (d.cf.mod = mirr(flows, d.cf.rate, d.cf.ri));
          return [
            outF('IRR', () => d.cf.irr, () => (d.cf.irr = irr(flows))),
            numF('RI', () => d.cf.ri, (v) => { d.cf.ri = v; }),
            outF('MOD', () => modNow(), () => modNow(), { errCode: 7 }),
          ];
        },
      };

    // Amortization (2nd AMORT) — reads the live TVM registers
    case 'AMORT':
      return {
        id, title: 'AMORT',
        fields() {
          const a = d.amort;
          // The calculator's algorithm (guidebook p.87): PMT and each period's interest rounded to
          // the display decimals. P2 < P1 is Error 2 when the results are shown (p.96).
          const run = () => {
            if (a.p2 < a.p1) { a.bal = a.prn = a.int = NaN; return; }
            const r = amortDevice({
              pv: calc.tvm.PV, pmt: calc.tvm.PMT, iy: calc.tvm.IY, py: calc.py, cy: calc.cy,
              p1: Math.round(a.p1), p2: Math.round(a.p2), begin: calc.begin, decimals: calc.decimals,
            });
            a.bal = r.balance; a.prn = r.principal; a.int = r.interest;
          };
          const order = () => (a.p2 < a.p1 ? 2 : 0);
          const range = (v) => (v >= 1 && v <= 9999 ? Math.round(v) : (calc.raiseError(4), null));
          // BAL/PRN/INT auto-compute when displayed (getter runs the schedule),
          // matching the device — no need to press CPT on each.
          return [
            // CPT on P1 or P2 moves both to the next range of the same length (guidebook p.26).
            numF('P1', () => a.p1, (v) => { const n = range(v); if (n !== null) a.p1 = n; },
              { compute: () => { const len = a.p2 - a.p1 + 1; a.p1 = a.p2 + 1; a.p2 = a.p1 + len - 1; return a.p1; } }),
            numF('P2', () => a.p2, (v) => { const n = range(v); if (n !== null) a.p2 = n; },
              { compute: () => { const len = a.p2 - a.p1 + 1; a.p1 = a.p2 + 1; a.p2 = a.p1 + len - 1; return a.p2; } }),
            outF('BAL', () => { run(); return a.bal; }, () => { run(); return a.bal; }, { check: order }),
            outF('PRN', () => { run(); return a.prn; }, () => { run(); return a.prn; }, { check: order }),
            outF('INT', () => { run(); return a.int; }, () => { run(); return a.int; }, { check: order }),
          ];
        },
      };

    // Bond (2nd BOND) — full date fidelity
    case 'BOND':
      return {
        id, title: 'BOND',
        fields() {
          const b = d.bond;
          const args = () => ({
            settlement: b.sdt, redemption: b.rdt, couponRate: b.cpn,
            redemptionValue: b.rv, freq: b.freq === '1/Y' ? 1 : 2, method: b.method,
          });
          // RDT on or before SDT is Error 6; CPN < 0, RV or PRI <= 0 is Error 4 (guidebook p.96-97).
          const dates = () => (daysBetween(b.sdt, b.rdt, 'ACT') <= 0 ? 6 : 0);
          const aiNow = () => (dates() ? NaN : (b.ai = accruedInterest(args())));
          const durNow = () => (dates() ? NaN : (b.dur = bondModDuration({ ...args(), yieldRate: b.yld })));
          return [
            dateF('SDT', () => b.sdt, (v) => { b.sdt = v; }),
            numF('CPN', () => b.cpn, (v) => { if (v < 0) calc.raiseError(4); else b.cpn = v; }),
            dateF('RDT', () => b.rdt, (v) => { b.rdt = v; }),
            numF('RV', () => b.rv, (v) => { if (v <= 0) calc.raiseError(4); else b.rv = v; }),
            setF('DCM', ['ACT', '360'], () => b.method, (v) => { b.method = v; }),
            setF('CF', ['2/Y', '1/Y'], () => b.freq, (v) => { b.freq = v; }),
            numF('YLD', () => b.yld, (v) => { b.yld = v; },
              { compute: () => (dates() ? NaN : (b.yld = bondYieldDated({ ...args(), price: b.pri }))) }),
            numF('PRI', () => b.pri, (v) => { if (v <= 0) calc.raiseError(4); else b.pri = v; },
              { compute: () => (dates() ? NaN : (b.pri = bondPriceDated({ ...args(), yieldRate: b.yld }).price)) }),
            // AI and DUR compute when shown (guidebook p.54).
            outF('AI', () => aiNow(), () => aiNow(), { check: dates, errCode: 6 }),
            outF('DUR', () => durNow(), () => durNow(), { check: dates, errCode: 6 }),
          ];
        },
      };

    // Depreciation (2nd DEPR)
    case 'DEPR':
      return {
        id, title: 'DEPR', wrapTo: 'YR',   // down after RDV returns to YR (guidebook p.61)
        fields() {
          const p = d.depr;
          const argsFor = () => ({
            method: p.method, cost: p.cst, salvage: p.sal, life: p.lif,
            factor: p.factor, m01: p.m01, dt1: p.dt1,
          });
          // SAL > CST is Error 2 when results are shown (guidebook p.96).
          const year = () => (p.sal > p.cst ? { depreciation: NaN, rbv: NaN, rdv: NaN }
            : depreciationYear(argsFor(), Math.round(p.yr)));
          const salCheck = () => (p.sal > p.cst ? 2 : 0);
          // SLF and DBF only with European dates or separators (guidebook p.60).
          const methods = calc.dateFormat === 'Eur' || calc.sepFormat === 'Eur'
            ? ['SL', 'SLF', 'SYD', 'DB', 'DBX', 'DBF'] : ['SL', 'SYD', 'DB', 'DBX'];
          const whole = p.method !== 'SL' && p.method !== 'SLF';   // LIF must be an integer (p.61)
          const arr = [
            setF('MTH', methods, () => p.method, (v) => { p.method = v; }),
          ];
          if (p.method === 'DB' || p.method === 'DBX' || p.method === 'DBF') {
            arr.push(numF('DB', () => p.factor, (v) => { if (v > 0) p.factor = v; else calc.raiseError(4); }));
          }
          arr.push(
            numF('LIF', () => p.lif, (v) => {
              if (v > 0 && (!whole || Number.isInteger(v))) p.lif = v; else calc.raiseError(4);
            }),
            p.method === 'SLF'
              ? dateF('DT1', () => p.dt1, (v) => { p.dt1 = v; })
              : numF('M01', () => p.m01, (v) => { if (v >= 1 && v < 13) p.m01 = v; else calc.raiseError(4); }),
            numF('CST', () => p.cst, (v) => { if (v >= 0) p.cst = v; else calc.raiseError(4); }),
            numF('SAL', () => p.sal, (v) => { if (v >= 0) p.sal = v; else calc.raiseError(4); }),
            // CPT on YR adds a year (guidebook p.61).
            numF('YR', () => p.yr, (v) => { if (v >= 1 && Number.isInteger(v)) p.yr = v; else calc.raiseError(4); },
              { compute: () => (p.yr = Math.round(p.yr) + 1) }),
            // DEP/RBV/RDV recompute whenever they are shown (as on the device),
            // so they never lag behind an edited input.
            outF('DEP', () => (p.dep = year().depreciation), () => (p.dep = year().depreciation), { check: salCheck }),
            outF('RBV', () => (p.rbv = year().rbv), () => (p.rbv = year().rbv), { check: salCheck }),
            outF('RDV', () => (p.rdv = year().rdv), () => (p.rdv = year().rdv), { check: salCheck }),
          );
          return arr;
        },
      };

    // Interest conversion (2nd ICONV)
    case 'ICONV':
      return {
        id, title: 'ICONV',
        fields() {
          const c = d.iconv;
          return [
            numF('NOM', () => c.nom, (v) => { c.nom = v; },
              { compute: () => (c.nom = effToNom(c.eff, c.cy)) }),
            numF('EFF', () => c.eff, (v) => { c.eff = v; },
              { compute: () => (c.eff = nomToEff(c.nom, c.cy)) }),
            numF('C/Y', () => c.cy, (v) => { if (v > 0) c.cy = v; else calc.raiseError(4); }),
          ];
        },
      };

    // Breakeven (2nd BRKEVN)
    case 'BRKEVN':
      return {
        id, title: 'BRKEVN',
        fields() {
          const b = d.brkevn;
          const solve = (k) => numF(k, () => b[k], (v) => { b[k] = v; },
            { compute: () => (b[k] = breakeven[k](b)) });
          return [solve('FC'), solve('VC'), solve('P'), solve('PFT'), solve('Q')];
        },
      };

    // Profit margin (2nd PROFIT)
    case 'PROFIT':
      return {
        id, title: 'PROFIT',
        fields() {
          const p = d.profit;
          const solve = (k) => numF(k, () => p[k], (v) => { p[k] = v; },
            { compute: () => (p[k] = profit[k](p)) });
          return [solve('CST'), solve('SEL'), solve('MAR')];
        },
      };

    // Percent change / compound interest (2nd Δ%)
    case 'DELTA':
      return {
        id, title: 'Δ%',
        fields() {
          const p = d.delta;
          const solve = (k, label) => numF(label, () => p[k], (v) => { p[k] = v; },
            { compute: () => (p[k] = deltaPct[k](p)) });
          return [solve('OLD', 'OLD'), solve('NEW', 'NEW'), solve('CH', '%CH'), solve('PD', '#PD')];
        },
      };

    // Date (2nd DATE)
    case 'DATE':
      return {
        id, title: 'DATE',
        fields() {
          const dt = d.date;
          const inRange = (r, put) => {
            if (dt.method === '360' || !inDeviceRange(r)) return NaN;
            put(r); return r;
          };
          return [
            // A computed date outside 1950-2049 is Error 4 (guidebook p.96); 360 cannot compute a
            // date (p.77). The day of the week shows with a computed date.
            dateF('DT1', () => dt.dt1, (v) => { dt.dt1 = v; },
              { compute: () => inRange(addDays(dt.dt2, -Math.round(dt.dbd)), (r) => { dt.dt1 = r; }), errCode: 4 }),
            dateF('DT2', () => dt.dt2, (v) => { dt.dt2 = v; },
              { compute: () => inRange(addDays(dt.dt1, Math.round(dt.dbd)), (r) => { dt.dt2 = r; }), errCode: 4 }),
            numF('DBD', () => dt.dbd, (v) => { dt.dbd = v; },
              { compute: () => (dt.dbd = daysBetween(dt.dt1, dt.dt2, dt.method)) }),
            setF('DCM', ['ACT', '360'], () => dt.method, (v) => { dt.method = v; }),
          ];
        },
      };

    // Statistics data entry (2nd DATA)
    case 'DATA':
      return {
        id, title: 'DATA',
        fields() {
          const st = d.stat;
          const arr = [];
          st.points.forEach((pt, i) => {
            arr.push(numF('X' + pad2(i + 1), () => pt.x, (v) => { pt.x = v; }));
            arr.push(numF('Y' + pad2(i + 1), () => pt.y, (v) => { pt.y = v; }));
          });
          const n = st.points.length;
          arr.push(numF('X' + pad2(n + 1), () => 0, (v) => {
            st.points.push({ x: v, y: 1 });
          }));
          return arr;
        },
      };

    // Statistics results (2nd STAT)
    case 'STAT':
      return {
        id, title: 'STAT',
        fields() {
          const st = d.stat;
          const model = st.model;
          // Guidebook order of the methods (p.65): LIN, Ln, EXP, PWR, 1-V.
          const modelField = setF('MOD', calc.profile === 'pro' ? ['LIN', 'Ln', 'EXP', 'PWR', '1-V']
            : ['1-V', 'LIN', 'Ln', 'EXP', 'PWR'], () => st.model, (v) => { st.model = v; });
          if (model === '1-V') {
            const s = oneVarStats(st.points.map((p) => ({ x: p.x, freq: p.y })));
            return [
              modelField,
              outF('n', () => s.n, () => s.n),
              outF('x̄', () => s.mean, () => s.mean),
              outF('Sx', () => s.sampleStdDev, () => s.sampleStdDev),
              outF('σx', () => s.popStdDev, () => s.popStdDev),
              outF('ΣX', () => s.sumX, () => s.sumX),
              outF('ΣX²', () => s.sumX2, () => s.sumX2),
            ];
          }
          const s = twoVarStats(st.points, model);
          return [
            modelField,
            outF('n', () => s.n, () => s.n),
            outF('x̄', () => s.meanX, () => s.meanX),
            outF('Sx', () => s.sampleStdDevX, () => s.sampleStdDevX),
            outF('σx', () => s.popStdDevX, () => s.popStdDevX),
            outF('ȳ', () => s.meanY, () => s.meanY),
            outF('Sy', () => s.sampleStdDevY, () => s.sampleStdDevY),
            outF('σy', () => s.popStdDevY, () => s.popStdDevY),
            // Guidebook order (p.66): a, b, r, X', Y' before the sums.
            outF('a', () => s.a, () => s.a),
            outF('b', () => s.b, () => s.b),
            outF('r', () => s.r, () => s.r),
            numF("X'", () => st.xp, (v) => { st.xp = v; },
              { compute: () => (st.xp = s.predictX(st.yp)) }),
            numF("Y'", () => st.yp, (v) => { st.yp = v; },
              { compute: () => (st.yp = s.predictY(st.xp)) }),
            outF('ΣX', () => s.sumX, () => s.sumX),
            outF('ΣX²', () => s.sumX2, () => s.sumX2),
            outF('ΣY', () => s.sumY, () => s.sumY),
            outF('ΣY²', () => s.sumY2, () => s.sumY2),
            outF('ΣXY', () => s.sumXY, () => s.sumXY),
          ];
        },
      };

    // ── settings worksheets ──────────────────────────────────────────────────
    case 'FORMAT':
      return {
        id, title: 'FORMAT',
        fields() {
          // Guidebook order (p.4): DEC, angle, dates, separators, method. DEC outside 0-9 is Error 4.
          return [
            numF('DEC', () => calc.decimals, (v) => {
              if (Number.isInteger(v) && v >= 0 && v <= 9) calc.setDecimals(v); else calc.raiseError(4);
            }),
            setF('ANG', ['DEG', 'RAD'], () => calc.angleMode, (v) => { calc.angleMode = v; }),
            setF('DATE', ['US', 'Eur'], () => calc.dateFormat, (v) => { calc.dateFormat = v; }, { showLabel: true }),
            setF('SEP', ['US', 'Eur'], () => calc.sepFormat, (v) => { calc.sepFormat = v; }, { showLabel: true }),
            setF('MTH', ['Chn', 'AOS'], () => calc.calcMode, (v) => { calc.calcMode = v; }),
          ];
        },
      };

    case 'PY':
      return {
        id, title: 'P/Y',
        fields() {
          return [
            // P/Y or C/Y <= 0 is Error 4 (guidebook p.96).
            numF('P/Y', () => calc.py, (v) => (v > 0 ? calc.setPY(v) : calc.raiseError(4))),
            numF('C/Y', () => calc.cy, (v) => (v > 0 ? calc.setCY(v) : calc.raiseError(4))),
          ];
        },
      };

    case 'BGN':
      return {
        id, title: 'BGN',
        fields() {
          return [setF('MODE', ['END', 'BGN'], () => (calc.begin ? 'BGN' : 'END'),
            (v) => calc.setBegin(v === 'BGN'))];
        },
      };

    case 'MEM':
      return {
        id, title: 'MEM',
        fields() {
          return calc.mem.map((_, i) =>
            numF('M' + i, () => calc.mem[i], (v) => { calc.mem[i] = v; }));
        },
      };

    // Reset-all confirmation (2ND RESET): shows "RST ?", ENTER confirms.
    case 'RESET':
      return {
        id, title: 'RST',
        // After ENTER the display reads RST 0.00 (guidebook p.6).
        fields() { return [confirmF('RST', () => { calc.reset(); calc.label = 'RST'; calc.emit(); })]; },
      };

    default:
      return null;
  }
}

/** Fresh default data for all worksheets (used by reset and CLR WORK). */
export function defaultData(profile = 'fincalc') {
  const pr = profileOf(profile);
  return {
    cf: { cf0: 0, groups: [], rate: 0, npv: 0, nfv: 0, irr: 0, pb: 0, dpb: 0, ri: 0, mod: 0 },
    amort: { p1: 1, p2: 1, bal: 0, prn: 0, int: 0 },
    bond: {
      sdt: { ...pr.date }, cpn: 0, rdt: { ...pr.rdt },
      rv: 100, method: 'ACT', freq: '2/Y', yld: 0, pri: 0, ai: 0, dur: 0,
    },
    depr: {
      method: 'SL', lif: 1, m01: 1, factor: 200, cst: 0, sal: 0, yr: 1,
      dep: 0, rbv: 0, rdv: 0, dt1: { ...pr.date },
    },
    iconv: { nom: 0, eff: 0, cy: 1 },
    brkevn: { FC: 0, VC: 0, P: 0, PFT: 0, Q: 0 },
    profit: { CST: 0, SEL: 0, MAR: 0 },
    delta: { OLD: 0, NEW: 0, CH: 0, PD: 1 },              // #PD defaults to 1 (guidebook p.72)
    date: { dt1: { ...pr.date }, dt2: { ...pr.date }, dbd: 0, method: 'ACT' },
    stat: { points: [], model: pr.statModel, xp: 0, yp: 0 },
  };
}

/** Which data key a worksheet's CLR WORK resets (null = don't reset settings). */
export const WORKSHEET_DATA_KEY = {
  CF: 'cf', NPV: 'cf', IRR: 'cf', AMORT: 'amort', BOND: 'bond', DEPR: 'depr',
  ICONV: 'iconv', BRKEVN: 'brkevn', PROFIT: 'profit', DELTA: 'delta', DATE: 'date',
  DATA: 'stat', STAT: 'stat',
};
