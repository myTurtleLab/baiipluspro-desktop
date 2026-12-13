// persist.js — save and restore the calculator's memory (PracCalc Financial, new in 0.1.0).
//
// What the device keeps while it is off (Constant Memory): the ten memories, the TVM
// registers and their settings, the FORMAT settings, every worksheet's data and the last
// answer. snapshot() turns that into plain JSON; restore() reads it back FIELD BY FIELD
// against the defaults, so a damaged or hand-edited file can never inject code, change a
// type, or grow without limit. Anything not valid keeps its default value.
// Pure module: no DOM, files or network (the host stores the JSON).

import { defaultData } from './worksheets.js';
import { DEG, RAD } from './engine/sci.js';

export const SCHEMA = 1;
export const MAX_ROWS = 999;          // CF groups / STAT points kept at most

const CHOICES = {
  'bond.method': ['ACT', '360'],
  'bond.freq': ['2/Y', '1/Y'],
  'depr.method': ['SL', 'SYD', 'DB', 'DBX', 'SLF'],
  'date.method': ['ACT', '360'],
  'stat.model': ['1-V', 'LIN', 'Ln', 'EXP', 'PWR'],
};

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

function isDateObj(o) {
  return o && typeof o === 'object' && !Array.isArray(o) &&
    Object.keys(o).length === 3 && 'm' in o && 'd' in o && 'y' in o;
}
function validDate(v) {
  return isDateObj(v) && int(v.m, 1, 12) && int(v.d, 1, 31) && int(v.y, 1900, 2099);
}

function rows(path, v) {
  if (!Array.isArray(v)) return null;
  const out = [];
  for (const r of v.slice(0, MAX_ROWS)) {
    if (!r || typeof r !== 'object') return null;
    if (path === 'cf.groups') {
      if (!num(r.amount) || !int(r.count, 0, 9999)) return null;
      out.push({ amount: r.amount, count: r.count });
    } else if (path === 'stat.points') {
      if (!num(r.x) || !num(r.y)) return null;
      out.push({ x: r.x, y: r.y });
    } else {
      return null;
    }
  }
  return out;
}

/** Copy `saved` onto a copy of `def`, keeping only values of the right kind. */
function merge(def, saved, path) {
  const out = Array.isArray(def) ? [] : {};
  for (const key of Object.keys(def)) {
    const p = path ? `${path}.${key}` : key;
    const d = def[key];
    const s = saved && typeof saved === 'object' ? saved[key] : undefined;
    if (Array.isArray(d)) {
      const r = rows(p, s);
      out[key] = r === null ? d.slice() : r;
    } else if (isDateObj(d)) {
      out[key] = validDate(s) ? { m: s.m, d: s.d, y: s.y } : { ...d };
    } else if (d && typeof d === 'object') {
      out[key] = merge(d, s, p);
    } else if (typeof d === 'number') {
      out[key] = num(s) ? s : d;
    } else if (typeof d === 'string') {
      const allowed = CHOICES[p];
      out[key] = allowed && allowed.includes(s) ? s : d;
    } else if (typeof d === 'boolean') {
      out[key] = typeof s === 'boolean' ? s : d;
    } else {
      out[key] = d;
    }
  }
  return out;
}

/** The calculator's memory as plain JSON (schema 1). */
export function snapshot(calc) {
  return JSON.parse(JSON.stringify({
    schema: SCHEMA,
    mem: calc.mem,
    tvm: calc.tvm,
    py: calc.py,
    cy: calc.cy,
    begin: calc.begin,
    decimals: calc.decimals,
    calcMode: calc.calcMode,
    angleMode: calc.angleMode,
    lastAnswer: calc.lastAnswer,
    data: calc.data,
  }));
}

/**
 * Load a snapshot into calc (after calc.reset()). Returns true when the snapshot had
 * the right schema; invalid fields keep their defaults either way.
 */
export function restore(calc, raw) {
  calc.reset();
  if (!raw || typeof raw !== 'object' || raw.schema !== SCHEMA) return false;
  if (Array.isArray(raw.mem) && raw.mem.length === 10) {
    calc.mem = raw.mem.map((v) => (num(v) ? v : 0));
  }
  if (raw.tvm && typeof raw.tvm === 'object') {
    for (const k of ['N', 'IY', 'PV', 'PMT', 'FV']) if (num(raw.tvm[k])) calc.tvm[k] = raw.tvm[k];
  }
  if (num(raw.py) && raw.py > 0) calc.py = raw.py;
  if (num(raw.cy) && raw.cy > 0) calc.cy = raw.cy;
  if (typeof raw.begin === 'boolean') calc.begin = raw.begin;
  if (int(raw.decimals, 0, 9)) calc.decimals = raw.decimals;
  if (raw.calcMode === 'Chn' || raw.calcMode === 'AOS') calc.calcMode = raw.calcMode;
  if (raw.angleMode === DEG || raw.angleMode === RAD) calc.angleMode = raw.angleMode;
  if (num(raw.lastAnswer)) calc.lastAnswer = raw.lastAnswer;
  calc.data = merge(defaultData(), raw.data, '');
  calc.emit();
  return true;
}
