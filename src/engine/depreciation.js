// depreciation.js — depreciation schedules for the DEPR worksheet.
//
// Methods: SL (straight line), SYD (sum-of-years'-digits), DB (declining
// balance), DBX (declining balance with automatic crossover to straight line),
// SLF (French straight line, from a start date DT1) and DBF (French declining balance), added in
// PracCalc Financial 0.1.5. Supports a partial first
// year via M01, the month placed in service (1 = full first year).
//
// The per-life-year amounts are computed as if the asset were placed in service
// at the start of a year, then prorated across calendar years by the first-year
// fraction f1 = (13 − M01)/12. This conserves the total depreciable base and
// matches the device's behavior for the common cases.

/** Depreciation amount for each full life-year (index 0 = year 1), before proration. */
function lifeYearAmounts({ method, cost, salvage, life, factor = 200 }) {
  const base = cost - salvage;
  const out = [];
  // A fractional life (e.g. 2.5 years) has a short final life-year.
  const years = Math.ceil(life - 1e-9);
  if (method === 'SL' || method === 'SLF') {
    let left = base;
    for (let i = 0; i < years; i++) {
      const dep = i === years - 1 ? left : base / life;
      out.push(dep);
      left -= dep;
    }
    return out;
  }
  if (method === 'SYD') {
    const sum = (life * (life + 1)) / 2;
    let left = base;
    for (let i = 1; i <= years; i++) {
      const dep = i === years ? left : (base * (life - i + 1)) / sum;
      out.push(dep);
      left -= dep;
    }
    return out;
  }
  if (method === 'DB' || method === 'DBX') {
    const rate = factor / 100 / life;
    let book = cost;
    for (let i = 1; i <= years; i++) {
      const remainingLife = life - i + 1;
      let dep = book * rate;
      if (method === 'DBX') {
        const slDep = (book - salvage) / remainingLife; // crossover candidate
        if (slDep > dep) dep = slDep;
      }
      if (book - dep < salvage) dep = book - salvage; // never below salvage
      if (dep < 0) dep = 0;
      out.push(dep);
      book -= dep;
    }
    return out;
  }
  throw new Error(`Unknown depreciation method: ${method}`);
}

/**
 * Full calendar-year schedule.
 * @returns {{year:number, depreciation:number, rbv:number, rdv:number}[]}
 */
export function depreciate({ method, cost, salvage, life, factor = 200, m01 = 1, dt1 = null }) {
  if (!(life > 0) || !isFinite(life)) return []; // invalid life → no schedule
  if (method === 'DBF') return frenchDecliningBalance({ cost, salvage, life, factor, m01 });
  const amounts = lifeYearAmounts({ method, cost, salvage, life, factor });
  // SLF (French straight line) starts on the date DT1, counted in 30/360 days (guidebook p.59).
  const f1 = method === 'SLF' && dt1 ? slfFirstYear(dt1)
    : Math.min(1, Math.max(0, (13 - m01) / 12));

  // Prorate life-year amounts across calendar years.
  const calYears = f1 >= 1 ? amounts.length : amounts.length + 1;
  const cal = new Array(calYears).fill(0);
  for (let i = 0; i < amounts.length; i++) {
    cal[i] += amounts[i] * f1;
    if (i + 1 < calYears) cal[i + 1] += amounts[i] * (1 - f1);
  }

  const rows = [];
  let book = cost;
  for (let y = 1; y <= calYears; y++) {
    const dep = cal[y - 1];
    book -= dep;
    rows.push({
      year: y,
      depreciation: dep,
      rbv: book,
      rdv: Math.max(0, book - salvage),
    });
  }
  return rows;
}

/** DEP / RBV / RDV for a single calendar year (what the worksheet shows). */
export function depreciationYear(args, year) {
  const rows = depreciate(args);
  if (rows.length === 0) return { year, depreciation: NaN, rbv: NaN, rdv: NaN };
  const row = rows.find((r) => r.year === year);
  if (row) return row;
  // Before the first year nothing has been written off; after the last year
  // the asset sits at whatever book value the schedule ended on.
  if (year < 1) return { year, depreciation: 0, rbv: args.cost, rdv: args.cost - args.salvage };
  const last = rows[rows.length - 1];
  return { year, depreciation: 0, rbv: last.rbv, rdv: last.rdv };
}

// ── French methods (PracCalc Financial 0.1.5) ────────────────────────────────────────────────
// The guidebook names SLF and DBF (p.59) but gives no formula or example. These follow the French
// rules the methods are named after: SLF prorates the first year by days from DT1 (30/360);
// DBF applies the declining-balance rate DB%/LIF, prorates the first year by whole months from the
// month of M01, switches to straight line over the whole years left when that is larger, and ends
// in year LIF (no extra year for a short first year).
// {ASSUMPTION: to be confirmed on the physical calculator, open item O-11}

function slfFirstYear(dt1) {
  let d = Math.min(dt1.d, 30);
  const used = (dt1.m - 1) * 30 + (d - 1);           // 30/360 days before DT1 in its year
  return Math.min(1, Math.max(0, (360 - used) / 360));
}

function frenchDecliningBalance({ cost, salvage, life, factor = 200, m01 = 1 }) {
  const rate = factor / 100 / life;
  const f1 = Math.min(1, Math.max(0, (13 - Math.floor(m01)) / 12));
  const years = Math.ceil(life - 1e-9);                // the plan ends in year LIF (first year short)
  const rows = [];
  let book = cost;
  for (let y = 1; y <= years; y++) {
    const left = years - y + 1;                        // whole years left, this one included
    let dep = book * rate * (y === 1 ? f1 : 1);
    const sl = (book - salvage) / left;                // straight line over the years left
    if (y > 1 && sl > dep) dep = sl;
    if (y === years || book - dep < salvage) dep = book - salvage;
    book -= dep;
    rows.push({ year: y, depreciation: dep, rbv: book, rdv: Math.max(0, book - salvage) });
  }
  return rows;
}
