// T-GUIDE runner: presses a guidebook example's keys on a fresh calculator, step by step, and after
// each step compares what the LCD shows (label and value) with what the guidebook prints.
//
// Key notation: the T-FRESH notation (tests/fresh/keys.js) plus the 2ND keys below.
// Expected display, as printed in the guidebook:
//   'PMT=-425.84'   label and value          'RST 0.00'  label and value without "="
//   '3,703.68'      value only (label not checked)   'BGN'  a setting
//   '/regex/'       value must match the regular expression       null  not checked
// Steps may also use GOTO:<label> (press down until that field shows), FIND:<a|b> (press down until a
// setting shows a or b) and SETTO:<option> (press SET until it shows), for features whose field order
// the guidebook does not fix; the order itself is checked in its own cases.
// Values compare as numbers when both sides are numbers (commas ignored), as dates when both are
// m-d-yyyy dates, otherwise as text.
//
// The calculator is created as the app creates it: new Calculator({ profile: 'pro' }) — the BA II PLUS
// PROFESSIONAL defaults (two decimals, dates 12-31-1990, statistics LIN). The guidebook assumes two
// decimals (p.5), so each case also presses 2ND FORMAT 2 ENTER 2ND QUIT first. Should RESET ever leave
// a value other than 2, the runner sets 2 again after the RESET step and reports it (decReapplied).
// (c) 2026 Law Sir.
import { Calculator } from '../../src/state.js';
import { createDispatcher } from '../../src/dispatch.js';
import { keysFor as baseKeys } from '../fresh/keys.js';

const EXTRA_SECOND = { K: 'pct', FACT: 'mul', NCR: 'add', NPR: 'sub', SIN: 'lparen', COS: 'rparen', TAN: 'pow', RAND: 'div' };
const PRELUDE = 'FORMAT 2 ENTER QUIT';
const LABEL_ALIAS = { CFo: 'CF0' };

export function keysFor(seq) {
  const out = [];
  for (const tok of String(seq).trim().split(/\s+/).filter(Boolean)) {
    if (Object.prototype.hasOwnProperty.call(EXTRA_SECOND, tok)) out.push('2nd', EXTRA_SECOND[tok]);
    else out.push(...baseKeys(tok));
  }
  return out;
}

export function parseExpect(e) {
  if (e === null || e === undefined) return null;
  const s = String(e).trim();
  if (s.startsWith('/') && s.endsWith('/') && s.length > 1) return { re: new RegExp(s.slice(1, -1)) };
  if (/^Error \d$/.test(s)) return { value: s };
  let m = s.match(/^([^=]*?)\s*=\s*(.+)$/);
  if (m && m[1] !== '') return { label: m[1].trim(), value: m[2].trim() };
  m = s.match(/^([A-Z][A-Za-z/%#]*)\s+(-?[\d.,]+)$/);
  if (m) return { label: m[1], value: m[2] };
  return { value: s };
}

// Labels compare exactly (σx and ΣX differ only in case), apart from the guidebook's CFo for CF0.
const normLabel = (l) => {
  const k = String(l || '').replace(/[\s=]/g, '');
  return LABEL_ALIAS[k] || k;
};
const asNumber = (v) => {
  const t = String(v).replace(/[,\s]/g, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
};
const asDate = (v) => {
  const m = String(v).trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})(\s+\w{3})?$/);
  return m ? `${+m[1]}-${+m[2]}-${m[3]}${m[4] ? ' ' + m[4].trim().toUpperCase() : ''}` : null;
};

export function sameValue(expected, got) {
  const a = asNumber(expected), b = asNumber(got);
  if (a !== null && b !== null) return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));
  const da = asDate(expected), db = asDate(got);
  if (da && db) return da === db;
  return String(expected).trim().toUpperCase() === String(got).trim().toUpperCase();
}

function check(exp, shown) {
  if (!exp) return true;
  if (exp.re) return exp.re.test(shown.value);
  if (exp.label !== undefined && normLabel(exp.label) !== normLabel(shown.label)) return false;
  return sameValue(exp.value, shown.value);
}

/** Run one case. Returns { id, ok, steps: [{ keys, expect, shown, ok, error }], decReapplied }. */
export function runCase(c) {
  const calc = new Calculator({ profile: 'pro' });
  const press = createDispatcher(calc);
  // SETTO:<option> presses 2ND SET until the setting shows <option> (at most 8 times), as the guidebook
  // says for the statistics and depreciation methods ("press SET repeatedly until ... is displayed").
  const pressSeq = (seq) => {
    for (const tok of String(seq).trim().split(/\s+/).filter(Boolean)) {
      const g = tok.match(/^GOTO:(.+)$/);
      if (g) {   // press down (then up) until the field label shows, as in "press # until YLD appears"
        const want = normLabel(g[1]);
        const at = () => calc.error || normLabel(calc.getDisplay().label) === want;   // stop at an error
        for (let i = 0; i < 25 && !at(); i++) press('down');
        for (let i = 0; i < 25 && !at(); i++) press('up');
        if (!at()) throw new Error(`field ${g[1]} not found`);
        continue;
      }
      const f = tok.match(/^FIND:(.+)$/);
      if (f) {   // press down until a setting shows one of its options, e.g. FIND:DEG|RAD (any field order)
        const opts = f[1].toUpperCase().split('|');
        const at = () => opts.includes(String(calc.getDisplay().value).trim().toUpperCase());
        for (let i = 0; i < 12 && !at(); i++) press('down');
        if (!at()) throw new Error(`setting ${f[1]} not found`);
        continue;
      }
      const m = tok.match(/^SETTO:(.+)$/);
      if (!m) { for (const k of keysFor(tok)) press(k); continue; }
      let n = 0;
      while (String(calc.getDisplay().value).trim().toUpperCase() !== m[1].toUpperCase()) {
        if (++n > 8) throw new Error(`setting ${m[1]} not offered`);
        press('2nd'); press('enter');
      }
    }
  };
  let decReapplied = false;
  if (c.prelude !== false) pressSeq(PRELUDE);
  const steps = [];
  for (const [keys, expect] of c.steps) {
    let error = null;
    try { pressSeq(keys); } catch (e) { error = String(e.message || e); }
    const d = calc.getDisplay();
    const shown = { label: String(d.label || '').trim(), value: String(d.value).trim() };
    const exp = parseExpect(expect);
    steps.push({ keys, expect, shown, ok: !error && check(exp, shown), error });
    if (/\bRESET\s+ENTER\b/.test(keys) && c.prelude !== false && calc.decimals !== 2) {
      pressSeq(PRELUDE); decReapplied = true;
    }
  }
  const extra = typeof c.after === 'function' ? c.after({ steps }) : null;
  if (extra) steps.push({ keys: '(check)', expect: extra, shown: { label: '', value: '' }, ok: false, error: extra });
  return { id: c.id, ok: steps.every((s) => s.ok), steps, decReapplied, calc };
}

export function describeFailures(r) {
  return r.steps.filter((s) => !s.ok).map((s) =>
    `  [${s.keys}] expected ${JSON.stringify(s.expect)}, shown ${JSON.stringify(s.shown.label ? s.shown.label + '=' + s.shown.value : s.shown.value)}${s.error ? ' (' + s.error + ')' : ''}`).join('\n');
}
