// state.js — the calculator controller. Two operating contexts:
//
//   • STD  — the standard calculator: number entry, arithmetic, scientific
//            functions, memory, and the direct TVM keys (N/I/Y/PV/PMT/FV/CPT).
//   • Worksheet — a prompt-driven mode where the LCD shows one labelled field at
//            a time (e.g. "CF0", "SDT", "DEC"); ↓/↑ move between fields, digits +
//            ENTER store, SET cycles options, CPT computes. Field definitions
//            live in ./worksheets.js; the pure math lives in ./engine.
//
// No DOM here. The UI subscribes with onChange() and reads getDisplay().

import { computeTVM } from './engine/tvm.js';
import { trig, factorial, nPr, nCr, DEG, RAD } from './engine/sci.js';
import { parseDeviceDate, formatDate, weekday, inDeviceRange } from './engine/dates.js';
import { profileOf } from './profiles.js';
import { formatDisplay, formatEntry, parseEntry } from './format.js';
import { flatten, hasSignChange } from './engine/cashflow.js';
import { getWorksheet, defaultData, WORKSHEET_DATA_KEY } from './worksheets.js';

const TVM_KEYS = ['N', 'IY', 'PV', 'PMT', 'FV'];
// Calculator range and limits (guidebook pp. 10, 96).
const MAX_ABS = 9.9999999999999e99;
const MAX_PARENS = 15;
const MAX_PENDING = 8;

export class Calculator {
  /** @param {{profile?: 'fincalc'|'pro'}} [opts] 'pro' = BA II PLUS PROFESSIONAL defaults (the app). */
  constructor(opts = {}) {
    this.listeners = [];
    this.profile = opts.profile === 'pro' ? 'pro' : 'fincalc';
    this.reset();
  }

  reset() {
    this.x = 0;
    this.entryStr = null;
    // Arithmetic evaluator (supports both Chn chain and AOS order-of-operations,
    // plus parentheses) via an operand stack + operator stack.
    this.valStack = [];
    this.opStack = []; // operators; '(' marks a parenthesis
    this.awaitingOperand = false; // an operator/'(' was just pressed, no operand yet
    this.operandPushed = false;   // this.x is already represented on valStack
    this.justEvaluated = false;   // last action was '=' (enables repeated "=")
    this.lastOp = null;           // for repeated "="
    this.lastOperand = null;
    this.lastAnswer = 0;
    this.calcMode = 'Chn';        // 'Chn' (chain) or 'AOS' (algebraic order of ops)
    // Worksheet arithmetic: true while this.x holds a calculated value (e.g.
    // "2 + 3 =" typed on C03) that is shown in place of the field's stored
    // value until ENTER stores it or the user moves on.
    this.wsCalc = false;
    this._stdArith = null;        // STD arithmetic state parked while a worksheet is open

    this.second = false;
    this.inverse = false; // INV prefix for trig
    this.hyp = false; // HYP prefix for trig
    this.computeArmed = false;
    this.storeArmed = false;
    this.recallArmed = false;
    this.storeOp = null; // pending memory arithmetic: STO + 3 adds the display to M3

    this.label = '';
    this.error = false;
    this.errorCode = 0; // BA II-style error number (see raiseError)

    this.mem = Array(10).fill(0);
    this.tvm = { N: 0, IY: 0, PV: 0, PMT: 0, FV: 0 };
    this.py = 1;
    this.cy = 1;
    this.begin = false;
    this.decimals = profileOf(this.profile).decimals;
    this.angleMode = DEG;
    this.dateFormat = 'US';       // FORMAT dates: 'US' mm-dd-yyyy or 'Eur' dd-mm-yyyy (guidebook p.4)
    this.sepFormat = 'US';        // FORMAT separators: 'US' 1,000.00 or 'Eur' 1.000,00
    // Constant calculations, 2ND K (guidebook pp. 13-14).
    this.constArmed = false;
    this.constant = null;         // { op, operand } or { op, pct }
    this._constPct = null;
    this._dowField = null;        // DATE field showing a computed date with its day of the week

    this.data = defaultData(this.profile);

    this.ws = null; // active worksheet object
    this.wsIndex = 0;

    // Power / easter egg.
    this.powerOff = false;
    this.themeIndex = 0;
    this._powerStreak = 0;
    this._lastPowerPress = 0;

    this.emit();
  }

  // ── power button (with a hidden theme-cycle easter egg) ────────────────────
  static get LCD_THEMES() { return ['green', 'amber', 'blue']; }
  get lcdTheme() { return Calculator.LCD_THEMES[this.themeIndex]; }

  /** ON/OFF: a single press sleeps/wakes; 7 rapid presses cycle the LCD theme. */
  powerButton() {
    const now = Date.now();
    this._powerStreak = now - this._lastPowerPress < 600 ? this._powerStreak + 1 : 1;
    this._lastPowerPress = now;
    if (this._powerStreak >= 7) {
      this._powerStreak = 0;
      this.themeIndex = (this.themeIndex + 1) % Calculator.LCD_THEMES.length;
      this.powerOff = false; // make sure the new theme is visible
      this.emit();
      return;
    }
    this.powerOff = !this.powerOff;
    this.emit();
  }

  /** Wake from sleep on any other key; returns true if it consumed the press. */
  wake() {
    if (this.powerOff) { this.powerOff = false; this.emit(); return true; }
    return false;
  }

  // ── subscription ────────────────────────────────────────────────────────
  onChange(fn) { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((f) => f !== fn); }; }
  emit() { for (const fn of this.listeners) fn(this); }

  // ── display ──────────────────────────────────────────────────────────────
  getDisplay() {
    if (this.error) return { label: '', value: this.errorString(), flags: this.flags() };
    if (this.ws) {
      const field = this.currentField();
      let value;
      if (this.entryStr !== null) {
        // Dates are typed as MM.DDYYYY — don't group those; group plain numbers.
        value = field && field.kind === 'date' ? this.entryStr : formatEntry(this.entryStr);
      } else if (this.wsCalc) {
        value = formatDisplay(this.x, this.decimals); // pending calculated value
      } else {
        value = this.fieldDisplay(field);
      }
      // Settings show their value directly (no label); confirm keeps its label
      // (e.g. "RST ?"); both suppress the "=" via flags.noEquals.
      const label = !field ? this.ws.title
        : field.kind === 'setting' ? (field.showLabel ? field.label : '') : field.label;
      const isText = field && (field.kind === 'date' || field.kind === 'setting' || field.kind === 'confirm');
      return { label, value: isText ? value : this._sep(value), flags: this.flags() };
    }
    const value = this.entryStr !== null ? formatEntry(this.entryStr) : formatDisplay(this.x, this.decimals);
    return { label: this.label, value: this._sep(value), flags: this.flags() };
  }

  /** European separators 1.000,00 (guidebook p.4): swap the comma and the point. */
  _sep(v) {
    if (this.sepFormat !== 'Eur' || typeof v !== 'string' || /^Error/.test(v)) return v;
    return v.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.'));
  }

  flags() {
    const f = this.ws ? this.currentField() : null;
    return {
      second: this.second,
      inverse: this.inverse,
      hyp: this.hyp,
      begin: this.begin,
      rad: this.angleMode === RAD,
      compute: this.computeArmed,
      // ENTER indicator: lit when the current field is one you store with ENTER
      // (editable inputs, or the RESET confirm) — off for outputs/settings/STD.
      enter: !!(f && (f.editable || f.kind === 'confirm')),
      worksheet: this.ws ? this.ws.title : '',
      nav: !!this.ws,
      set: !!(f && f.kind === 'setting'),
      noEquals: !!(f && (f.kind === 'setting' || f.kind === 'confirm')) || (!f && this.label === 'RST'),
    };
  }

  fieldDisplay(field) {
    if (!field) return '';
    if (field.kind === 'confirm') return '?';
    if (field.kind === 'date') {
      const shown = formatDate(field.get(), this.dateFormat);
      return this._dowField === field.label && this.ws && this.ws.id === 'DATE'
        ? `${shown} ${weekday(field.get())}` : shown;
    }
    if (field.kind === 'setting') return field.get();
    const v = field.get();
    if (v === null || v === undefined) return formatDisplay(0, this.decimals);
    // An undefined result (e.g. a regression slope from one data point) is an
    // error, not zero.
    if (typeof v === 'number' && !isFinite(v)) return 'Error';
    return formatDisplay(v, this.decimals);
  }

  currentField() {
    if (!this.ws) return null;
    const fields = this.ws.fields();
    if (this.wsIndex >= fields.length) this.wsIndex = fields.length - 1;
    if (this.wsIndex < 0) this.wsIndex = 0;
    return fields[this.wsIndex];
  }

  currentValue() {
    return this.entryStr !== null ? parseEntry(this.entryStr) : this.x;
  }

  // ── number entry ─────────────────────────────────────────────────────────
  inputDigit(d) {
    if (this.error) {
      // A digit clears the error and starts fresh — the calculation that
      // failed is dropped rather than carried on.
      this.clearError();
      this._resetArith();
      this.entryStr = null;
      if (!this.ws) this.x = 0;
    }
    if (this.ws && !(this.currentField() && this.currentField().editable)) return;
    if (this.entryStr === null || this.entryStr === '0') {
      this.entryStr = d === '.' ? '0.' : d;
    } else if (this.entryStr === '-0') {
      this.entryStr = d === '.' ? '-0.' : '-' + d;
    } else if (d === '.') {
      if (!this.entryStr.includes('.')) this.entryStr += '.';
    } else if (this.entryStr.replace(/[-.]/g, '').length < 12) {
      this.entryStr += d;
    }
    if (!this.ws) { this.x = parseEntry(this.entryStr); this.label = ''; this._freshOperand(); }
    this.emit();
  }

  /** Mark this.x as a newly-entered operand (not yet folded into the stacks). */
  _freshOperand() { this.operandPushed = false; this.awaitingOperand = false; this.justEvaluated = false; }

  negate() {
    if (this.entryStr !== null) {
      this.entryStr = this.entryStr.startsWith('-') ? this.entryStr.slice(1) : '-' + this.entryStr;
      if (!this.ws) this.x = parseEntry(this.entryStr);
    } else if (this.ws && !this.wsCalc) {
      // Negate the stored value of the current numeric field.
      const f = this.currentField();
      if (f && f.editable && f.kind === 'num') f.set(-(f.get() || 0));
    } else {
      this.x = -this.x;
      // If the value is already on the operand stack (after ")" or a result
      // carried into a chain), negate that copy too so the sign isn't lost.
      if (this.operandPushed && !this.awaitingOperand && this.valStack.length) {
        this.valStack[this.valStack.length - 1] = this.x;
      }
    }
    this.emit();
  }

  backspace() {
    if (this.entryStr === null) return;
    this.entryStr = this.entryStr.length > 1 ? this.entryStr.slice(0, -1) : null;
    if (!this.ws) this.x = this.entryStr === null ? 0 : parseEntry(this.entryStr);
    this.emit();
  }

  clearEntry() {
    // CE|C. In a worksheet, clears the entry; twice quits nothing (CLR WORK handles data).
    if (this.entryStr !== null) {
      this.entryStr = null;
      if (!this.ws) this.x = 0; // clear the displayed number to 0 (device behavior)
    } else if (!this.ws) {
      this.x = 0; this.label = '';
      this._resetArith();
    } else {
      this._resetArith(); // abandon a worksheet calculation; the field shows its stored value again
    }
    if (this.ws && this.error) this._resetArith();
    this.clearError();
    this.emit();
  }

  commitEntry() {
    if (this.entryStr !== null && !this.ws) { this.x = parseEntry(this.entryStr); this.entryStr = null; }
  }

  /** Drop any in-progress arithmetic (operand/operator stacks and flags). */
  _resetArith() {
    this.valStack = []; this.opStack = [];
    this.awaitingOperand = false; this.operandPushed = false; this.justEvaluated = false;
    this.wsCalc = false;
  }

  /**
   * Gate for the math keys. In STD mode it is always ready. In a worksheet,
   * math is allowed on editable numeric fields: the operand is whatever is on
   * the display — the typed entry, the running calculation, or the field's
   * stored value — and the result stays pending (wsCalc) until ENTER stores it.
   */
  _mathReady() {
    if (!this.ws) return true;
    const f = this.currentField();
    if (!f || !f.editable || f.kind !== 'num') return false;
    if (this.entryStr !== null) {
      this.x = parseEntry(this.entryStr);
      this.entryStr = null;
      this._freshOperand();
    } else if (!this.wsCalc) {
      const v = f.get();
      this.x = typeof v === 'number' && isFinite(v) ? v : 0;
      this._freshOperand();
    }
    this.wsCalc = true;
    return true;
  }

  // ── arithmetic (Chn chain, or AOS order-of-operations, with parentheses) ────
  /** Operator precedence. In Chn mode every operator is equal (left-to-right). */
  _prec(op) {
    if (this.calcMode === 'Chn') return 1;
    switch (op) {
      case '+': case '-': return 1;
      case '*': case '/': return 2;
      case '^pow': case 'nPr': case 'nCr': return 3;
      default: return 0;
    }
  }

  _top() { return this.opStack[this.opStack.length - 1]; }

  _reduceTop() {
    const op = this.opStack.pop();
    const b = this.valStack.pop();
    const a = this.valStack.pop();
    this.lastOp = op; this.lastOperand = b;
    this.valStack.push(this.applyOp(a, b, op));
  }

  setOperator(op) {
    if (this.error || !this._mathReady()) return;
    this.commitEntry();
    this.justEvaluated = false;
    if (this.awaitingOperand) {
      // Two operators in a row → just replace the pending one.
      if (this._top() !== undefined && this._top() !== '(') this.opStack[this.opStack.length - 1] = op;
      else this.opStack.push(op);
    } else {
      if (!this.operandPushed) this.valStack.push(this.x);
      while (this.opStack.length && this._top() !== '(' && this._prec(this._top()) >= this._prec(op)) {
        this._reduceTop();
      }
      // More than 8 pending operations is Error 3 (guidebook p.96).
      if (this.opStack.filter((o) => o !== '(').length >= MAX_PENDING) { this.raiseError(3); return; }
      this.x = this.valStack[this.valStack.length - 1];
      this.opStack.push(op);
      this.operandPushed = true;
      this.awaitingOperand = true;
    }
    this.entryStr = null;
    this.label = '';
    this._checkResult();
    this.emit();
  }

  openParen() {
    if (this.error || !this._mathReady()) return;
    this.commitEntry();
    // More than 15 levels of parentheses is Error 3 (guidebook pp. 10, 96).
    if (this.opStack.filter((o) => o === '(').length >= MAX_PARENS) { this.raiseError(3); return; }
    this.opStack.push('(');
    this.awaitingOperand = true;
    this.operandPushed = false;
    this.justEvaluated = false;
    this.entryStr = null;
    this.emit();
  }

  closeParen() {
    if (this.error || !this._mathReady()) return;
    this.commitEntry();
    this.justEvaluated = false;
    // Push the current operand, including when an operator is dangling ("(2+)")
    // so it repeats rather than folding a missing operand.
    if (this.awaitingOperand || !this.operandPushed) this.valStack.push(this.x);
    while (this.opStack.length && this._top() !== '(') this._reduceTop();
    if (this._top() === '(') this.opStack.pop();
    if (this.valStack.length) this.x = this.valStack[this.valStack.length - 1];
    this.awaitingOperand = false;
    this.operandPushed = true;
    this.entryStr = null;
    this._checkResult();
    this.emit();
  }

  /** The ENTER key: store in a worksheet, otherwise the same as "=". */
  enter() {
    if (this.ws) return this.wsEnter();
    return this.equals();
  }

  equals() {
    // In a worksheet "=" only finishes a pending calculation (2 + 3 = → 5,
    // shown but not yet stored); storing is ENTER's job, as on the device.
    if (this.ws && this.opStack.length === 0) return;
    if (this.error || !this._mathReady()) return;
    this.commitEntry();
    if (this.opStack.length === 0 && this.constant && !this.constArmed) {
      this.x = this._applyConstant(this.x);                     // n = with a stored constant (2ND K)
    } else if (this.opStack.length === 0 && this.justEvaluated && this.lastOp !== null) {
      this.x = this.applyOp(this.x, this.lastOperand, this.lastOp); // repeated "="
    } else {
      // Push the current operand; when an operator is dangling ("5 + ="), repeat
      // it as the right operand (→ 10) instead of folding a missing operand.
      if (this.awaitingOperand || !this.operandPushed) this.valStack.push(this.x);
      while (this.opStack.length) {
        if (this._top() === '(') this.opStack.pop();
        else this._reduceTop();
      }
      if (this.valStack.length) this.x = this.valStack.pop();
    }
    this.valStack = []; this.opStack = [];
    this.operandPushed = false; this.awaitingOperand = false; this.justEvaluated = true;
    if (this.constArmed && this.lastOp) {
      this.constant = this._constPct !== null && (this.lastOp === '+' || this.lastOp === '-')
        ? { op: this.lastOp, pct: this._constPct } : { op: this.lastOp, operand: this.lastOperand };
      this.constArmed = false; this._constPct = null;
    }
    this._checkResult();
    this.lastAnswer = this.x;
    this.entryStr = null;
    this.emit();
  }

  _checkResult() {
    if (this.error) return;
    if (Number.isNaN(this.x)) this.raiseError(2);       // e.g. invalid nPr/nCr
    else if (!isFinite(this.x) || Math.abs(this.x) > MAX_ABS) this.raiseError(1); // overflow / divide by zero
  }

  // ── constant calculations, 2ND K (guidebook pp. 13-14) ─────────────────────
  /** 2ND K: the operation and value of the calculation now being keyed become the constant. */
  armConstant() {
    if (this.ws || this.error) return;
    this.constArmed = true; this.constant = null; this._constPct = null;
    this.emit();
  }

  clearConstant() {
    if (!this.constant && !this.constArmed) return;
    this.constant = null; this.constArmed = false; this._constPct = null;
  }

  _applyConstant(n) {
    const k = this.constant;
    if ('pct' in k) return k.op === '+' ? n + (n * k.pct) / 100 : n - (n * k.pct) / 100;
    return this.applyOp(n, k.operand, k.op);
  }

  applyOp(a, b, op) {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': if (b === 0) { this.raiseError(1); return 0; } return a / b;
      case '^pow': return Math.pow(a, b);
      case 'nPr': return nPr(a, b);
      case 'nCr': return nCr(a, b);
      default: return b;
    }
  }

  percent() {
    if (this.error || !this._mathReady()) return;
    this.commitEntry();
    // With a pending + or −, % means "this percent OF the left operand"
    // (e.g. 200 + 5% = 210). With × / ÷ or nothing pending, % is just ÷100
    // (e.g. 200 × 5% = 10, 50% = 0.5).
    const op = this.opStack.length > 0 ? this._top() : null;
    if (this.constArmed && (op === '+' || op === '-')) this._constPct = this.x; // n + K c % =
    if ((op === '+' || op === '-') && this.valStack.length > 0) {
      this.x = (this.x / 100) * this.valStack[this.valStack.length - 1];
    } else {
      this.x = this.x / 100;
    }
    this._freshOperand();
    this.entryStr = null;
    this.emit();
  }

  unary(fn) {
    if (this.error || !this._mathReady()) return;
    this.commitEntry();
    const v = this.x;
    let r;
    switch (fn) {
      case 'sqrt': r = v < 0 ? NaN : Math.sqrt(v); break;
      case 'square': r = v * v; break;
      case 'inv': r = v === 0 ? NaN : 1 / v; break;
      case 'ln': r = v <= 0 ? NaN : Math.log(v); break;
      case 'exp': r = Math.exp(v); break;
      case 'fact': r = Number.isInteger(v) && v >= 0 && v <= 69 ? factorial(v) : NaN; break; // 0-69 (p.10)
      case 'round': r = Number(formatDisplay(v, this.decimals).replace(/,/g, '')); break;
      default: r = v;
    }
    if (Number.isNaN(r)) this.raiseError(fn === 'inv' ? 1 : 2);
    else if (!isFinite(r) || Math.abs(r) > MAX_ABS) this.raiseError(1);
    else { this.x = r; this.lastAnswer = r; this._freshOperand(); }
    this.entryStr = null;
    this.emit();
  }

  trigFn(fn) {
    if (this.error || !this._mathReady()) return;
    this.commitEntry();
    const r = trig(fn, this.x, { mode: this.angleMode, inverse: this.inverse, hyp: this.hyp });
    this.inverse = false; this.hyp = false;
    if (Number.isNaN(r)) this.raiseError(2);
    else if (!isFinite(r)) this.raiseError(1);
    else { this.x = r; this.lastAnswer = r; this._freshOperand(); }
    this.entryStr = null;
    this.emit();
  }

  random() {
    if (this.error || !this._mathReady()) return;
    this.x = Math.random();
    this._freshOperand();
    this.entryStr = null;
    this.emit();
  }

  toggleInverse() { this.inverse = !this.inverse; this.emit(); }
  toggleHyp() { this.hyp = !this.hyp; this.emit(); }
  recallAnswer() {
    const ans = this.lastAnswer; // read first: _mathReady may overwrite this.x
    if (this.error || !this._mathReady()) return;
    this.x = ans; this._freshOperand(); this.entryStr = null; this.emit();
  }

  // ── memory ────────────────────────────────────────────────────────────────
  arm(kind) {
    this.commitEntry();
    this.storeArmed = kind === 'store'; this.recallArmed = kind === 'recall';
    this.storeOp = null;
    this.emit();
  }

  /** Cancel a pending STO/RCL (any key other than a digit or a STO operator). */
  disarmMemory() {
    if (!this.storeArmed && !this.recallArmed && !this.storeOp) return;
    this.storeArmed = false; this.recallArmed = false; this.storeOp = null;
    this.emit();
  }

  /** STO followed by + − × ÷ yˣ: the next digit applies that to the register. */
  memoryOp(op) {
    if (!this.storeArmed) return false;
    this.storeOp = op;
    return true;
  }

  memoryDigit(n) {
    if (this.storeArmed) {
      this.storeArmed = false;
      if (this.ws) {
        const f = this.currentField();
        const v = this.entryStr !== null ? parseEntry(this.entryStr)
          : this.wsCalc ? this.x
          : f && typeof f.get?.() === 'number' ? f.get() : this.x;
        this._storeMem(n, v);
      } else {
        this._storeMem(n, this.currentValue());
      }
      this.emit();
      return true;
    }
    if (this.recallArmed) {
      this.recallArmed = false;
      if (this.ws) {
        // Show the recalled value as a pending calculated value so it can be
        // used in arithmetic or stored with ENTER (numeric input fields only).
        const f = this.currentField();
        if (f && f.editable && f.kind === 'num' && !this.error) {
          this.x = this.mem[n]; this.entryStr = null; this._freshOperand(); this.wsCalc = true;
        }
      } else {
        this.x = this.mem[n]; this.entryStr = null; this.label = `M${n}`; this._freshOperand();
      }
      this.emit();
      return true;
    }
    return false;
  }

  /** RCL and a TVM key: show the stored value without changing it (guidebook p.24). */
  recallTVM(key) {
    this.recallArmed = false;
    if (this.error) { this.emit(); return; }
    if (this.ws) {
      const f = this.currentField();
      if (f && f.editable && f.kind === 'num') {
        this.x = this.tvm[key]; this.entryStr = null; this._freshOperand(); this.wsCalc = true;
      }
    } else {
      this.x = this.tvm[key]; this.entryStr = null; this.label = labelFor(key); this._freshOperand();
    }
    this.emit();
  }

  _storeMem(n, v) {
    const op = this.storeOp;
    this.storeOp = null;
    if (!op) { this.mem[n] = v; return; }
    const r = this.applyOp(this.mem[n], v, op);
    if (this.error) return;
    if (Number.isNaN(r)) this.raiseError(2);
    else if (!isFinite(r)) this.raiseError(1);
    else this.mem[n] = r;
  }

  // ── TVM (STD mode) ─────────────────────────────────────────────────────────
  /** 2ND xP/Y: multiply the display by P/Y and store it as N. */
  timesPY() {
    if (this.error) return;
    if (this.ws) {
      // In a worksheet: the display times P/Y, ready for ENTER (guidebook p.40: P2 = 5 xP/Y).
      if (!this._mathReady()) return;
      this.x *= this.py;
      this.wsCalc = true;
      this.emit();
      return;
    }
    this.commitEntry();
    this.tvm.N = this.x * this.py;
    this.x = this.tvm.N; this.entryStr = null; this.label = 'N';
    this._freshOperand();
    this.emit();
  }

  /** Cancel a pending CPT (any key other than a TVM key was pressed). */
  disarmCompute() {
    if (!this.computeArmed) return;
    this.computeArmed = false;
    if (this.label === 'CPT') this.label = '';
    this.emit();
  }

  tvmKey(key) {
    if (this.ws || this.error) return;
    this.commitEntry();
    if (this.computeArmed) { this.computeTVMFor(key); this.computeArmed = false; return; }
    this.tvm[key] = this.currentValue();
    this.x = this.tvm[key];
    this.entryStr = null;
    this.label = labelFor(key);
    this._freshOperand();
    this.emit();
  }

  compute() {
    if (this.ws) return this.wsCompute();
    if (this.error) return;
    this.commitEntry();
    this.computeArmed = true;
    this.label = 'CPT';
    this.emit();
  }

  computeTVMFor(key) {
    const { N, IY, PV, PMT, FV } = this.tvm;
    const args = { n: N, iy: IY, pv: PV, pmt: PMT, fv: FV, py: this.py, cy: this.cy, begin: this.begin };
    const result = computeTVM(key === 'IY' ? 'IY' : key, args);
    // No real solution for the given signs of PV/PMT/FV → Error 5, as on the device.
    if (!isFinite(result) || Number.isNaN(result)) { this.raiseError(5); return; }
    this.tvm[key] = result;
    this.x = result;
    this.lastAnswer = result;
    this.entryStr = null;
    this.label = labelFor(key);
    this.emit();
  }

  clearTVM() { this.tvm = { N: 0, IY: 0, PV: 0, PMT: 0, FV: 0 }; this.x = 0; this.entryStr = null; this.label = 'TVM CLR'; this.emit(); }

  // ── settings ──────────────────────────────────────────────────────────────
  setBegin(on) { this.begin = on; this.emit(); }
  // As on the device, entering P/Y sets C/Y to the same value; change C/Y
  // afterwards if compounding differs from the payment frequency.
  setPY(v) { this.py = v > 0 ? v : 1; this.cy = this.py; this.emit(); }
  setCY(v) { this.cy = v > 0 ? v : 1; this.emit(); }
  setDecimals(v) { this.decimals = Math.max(0, Math.min(9, Math.round(v))); this.emit(); }

  // ── 2ND prefix ──────────────────────────────────────────────────────────
  toggleSecond() { this.second = !this.second; this.emit(); }
  clearSecond() { if (this.second) { this.second = false; this.emit(); } }

  // ── worksheet mode ─────────────────────────────────────────────────────────
  openWorksheet(id) {
    const ws = getWorksheet(id, this);
    if (!ws) return;
    this.commitEntry();
    // Park the standard calculator's arithmetic so worksheet math starts clean
    // and the pending STD calculation is intact after QUIT.
    if (!this.ws) {
      this._stdArith = {
        x: this.x, valStack: this.valStack, opStack: this.opStack,
        awaitingOperand: this.awaitingOperand, operandPushed: this.operandPushed,
        justEvaluated: this.justEvaluated,
      };
    }
    this._resetArith();
    this.ws = ws;
    this.wsIndex = 0;
    this.entryStr = null;
    this.computeArmed = false;
    this.storeArmed = false;
    this.recallArmed = false;
    this._dowField = null;
    this.clearConstant();
    this.clearError();
    this.emit();
  }

  quitWorksheet() {
    if (!this.ws) return;
    this.ws = null;
    this.entryStr = null;
    this.label = '';
    this._resetArith();
    if (this._stdArith) { Object.assign(this, this._stdArith); this._stdArith = null; }
    this.emit();
  }

  /** 2ND QUIT: back to the standard calculator, display 0, pending operations cleared (guidebook p.7). */
  quit() {
    if (this.ws) this.quitWorksheet();
    this._resetArith();
    this.x = 0; this.entryStr = null; this.label = '';
    this.computeArmed = false;
    this.clearConstant();
    this.clearError();
    this.emit();
  }

  wsNext() {
    if (!this.ws) return;
    const fields = this.ws.fields();
    const len = fields.length;
    // A worksheet can wrap to a field other than the first (DEPR: RDV → YR, guidebook p.61).
    const wrap = this.ws.wrapTo ? fields.findIndex((f) => f.label === this.ws.wrapTo) : -1;
    this.wsIndex = this.wsIndex + 1 >= len && wrap >= 0 ? wrap : (this.wsIndex + 1) % len;
    this._afterMove();
  }

  wsPrev() {
    if (!this.ws) return;
    const len = this.ws.fields().length;
    this.wsIndex = (this.wsIndex - 1 + len) % len;
    this._afterMove();
  }

  _afterMove() {
    this.entryStr = null;
    this._dowField = null;
    this._resetArith();
    // Results that cannot be shown raise their error when reached (e.g. AMORT P2 < P1: Error 2).
    const f = this.currentField();
    const code = f && typeof f.check === 'function' ? f.check() : 0;
    if (code) { this.raiseError(code); return; }
    this.emit();
  }

  wsEnter() {
    if (!this.ws) return;
    const field = this.currentField();
    if (field && field.kind === 'confirm') { field.onEnter(); return; } // e.g. RESET
    if (this.error) return;
    // ENTER with a calculation still open ("2 + 3 ENTER") finishes it first.
    if (field && field.editable && field.kind === 'num' && this.opStack.length) {
      this.equals();
      if (this.error) return;
    }
    const calculated = this.wsCalc && this.entryStr === null;
    if (!field || !field.editable || (this.entryStr === null && !calculated)) { this.emit(); return; }
    if (calculated) {
      field.set(this.x);
    } else if (field.kind === 'date') {
      const parsed = parseDeviceDate(this.entryStr, this.dateFormat);
      // Invalid, or outside Jan 1, 1950 - Dec 31, 2049 (guidebook p.55) → Error 6.
      if (!parsed || (this.profile === 'pro' && !inDeviceRange(parsed))) { this.raiseError(6); return; }
      field.set(parsed);
    } else {
      field.set(parseEntry(this.entryStr));
    }
    this.entryStr = null;
    this._dowField = null;
    this._resetArith();
    this.emit();
  }

  wsCompute() {
    if (!this.ws) return;
    const field = this.currentField();
    if (this.error) return;
    if (!field || !field.computable) { this.emit(); return; }
    // Snapshot the worksheet data so a failed compute can't leave NaN/Infinity
    // behind in a register.
    const before = structuredClone(this.data);
    let r;
    try { r = field.compute(); } catch { r = NaN; }
    this.entryStr = null;
    this._resetArith();
    const bad = (typeof r === 'number' && !isFinite(r)) || (r && typeof r === 'object' && !('m' in r && isFinite(r.d)));
    if (bad) {
      for (const k of Object.keys(before)) this.data[k] = before[k];
      // IRR / bond-yield search failures are iteration errors (7); everything
      // else — including cash flows with no sign change — has no solution (5).
      const cf = this.data.cf;
      const iterative = (this.ws.id === 'IRR' && field.label === 'IRR' && hasSignChange(flatten(cf.cf0, cf.groups)))
        || (this.ws.id === 'BOND' && field.label === 'YLD');
      const bondDates = this.ws.id === 'BOND' && daysBetweenSafe(this.data.bond) <= 0;
      this.raiseError(bondDates ? 6 : field.errCode || (iterative ? 7 : 5));
      return;
    }
    this._dowField = field.kind === 'date' ? field.label : null;
    this.emit();
  }

  wsSet() {
    if (!this.ws) return;
    const field = this.currentField();
    if (field && field.kind === 'setting' && field.cycle) { this._resetArith(); field.cycle(); this.emit(); }
  }

  wsDelete() {
    // 2nd DEL — remove the current item in list worksheets (CF groups, DATA points)
    if (!this.ws) return;
    if (this.ws.id === 'CF') {
      const label = this.currentField()?.label || '';
      const m = label.match(/^[CF](\d+)$/);
      if (m) { const i = parseInt(m[1], 10) - 1; if (this.data.cf.groups[i]) this.data.cf.groups.splice(i, 1); }
    } else if (this.ws.id === 'DATA') {
      const label = this.currentField()?.label || '';
      const m = label.match(/^[XY](\d+)$/);
      if (m) { const i = parseInt(m[1], 10) - 1; if (this.data.stat.points[i]) this.data.stat.points.splice(i, 1); }
    }
    this.entryStr = null;
    this._resetArith();
    this.emit();
  }

  wsInsert() {
    // 2nd INS — open a blank item above the current one (CF groups, DATA points).
    if (!this.ws || this.error) return;
    const label = this.currentField()?.label || '';
    if (this.ws.id === 'CF') {
      const m = label.match(/^[CF](\d+)$/);
      const groups = this.data.cf.groups;
      if (m && parseInt(m[1], 10) - 1 < groups.length && groups.length < 32) {
        groups.splice(parseInt(m[1], 10) - 1, 0, { amount: 0, count: 1 });
        if (label[0] === 'F') this.wsIndex -= 1; // land on the new cash flow
      }
    } else if (this.ws.id === 'DATA') {
      const m = label.match(/^[XY](\d+)$/);
      const points = this.data.stat.points;
      if (m && parseInt(m[1], 10) - 1 < points.length) {
        points.splice(parseInt(m[1], 10) - 1, 0, { x: 0, y: 1 });
        if (label[0] === 'Y') this.wsIndex -= 1;
      }
    }
    this.entryStr = null;
    this._resetArith();
    this.emit();
  }

  clearWork() {
    if (!this.ws) return;
    const id = this.ws.id;
    const fresh = defaultData(this.profile);
    const cf = this.data.cf;
    const keepDates = (k, names) => { for (const n of names) fresh[k][n] = this.data[k][n]; };
    // What 2ND CLR WORK clears in each worksheet (guidebook pp. 5, 12, 23, 42, 54, 60, 66, 75, 77).
    if (id === 'FORMAT') {
      this.decimals = profileOf(this.profile).decimals; this.angleMode = DEG;
      this.dateFormat = 'US'; this.sepFormat = 'US'; this.calcMode = 'Chn';
    } else if (id === 'MEM') {
      this.mem = Array(10).fill(0);
    } else if (id === 'PY') {
      this.py = 1; this.cy = 1;
    } else if (id === 'BGN') {
      this.begin = false;
    } else if (id === 'CF') {
      cf.cf0 = 0; cf.groups = [];
    } else if (id === 'NPV') {
      cf.npv = 0; cf.nfv = 0; cf.pb = 0; cf.dpb = 0;
    } else if (id === 'IRR') {
      cf.irr = 0; cf.ri = 0; cf.mod = 0;
    } else if (id === 'DATA') {
      this.data.stat = { ...fresh.stat, model: this.data.stat.model };
    } else if (id === 'STAT') {
      this.data.stat = { ...fresh.stat, points: this.data.stat.points };
    } else if (id === 'BOND' || id === 'DATE' || id === 'DEPR') {
      // Dates are not changed when a worksheet is cleared (guidebook pp. 57, 61).
      // DEPR keeps its method and DATE its day-count method (guidebook pp. 60, 77).
      keepDates(WORKSHEET_DATA_KEY[id], { BOND: ['sdt', 'rdt'], DATE: ['dt1', 'dt2', 'method'], DEPR: ['dt1', 'method'] }[id]);
      this.data[WORKSHEET_DATA_KEY[id]] = fresh[WORKSHEET_DATA_KEY[id]];
    } else if (id === 'ICONV') {
      this.data.iconv = { ...fresh.iconv, cy: this.data.iconv.cy };   // C/Y kept (guidebook p.75)
    } else {
      const key = WORKSHEET_DATA_KEY[id];
      if (key) this.data[key] = fresh[key];
    }
    this.wsIndex = 0;
    this.entryStr = null;
    this._resetArith();
    this.emit();
  }

  // ── errors ────────────────────────────────────────────────────────────────
  // Error codes mirror the reference device:
  //   1 Overflow / divide by zero      2 Invalid argument (domain error)
  //   4 Value out of range             5 No solution exists (TVM)
  //   6 Invalid date                   7 Iteration limit exceeded (IRR / yield)
  raiseError(code = 0) { this.error = true; this.errorCode = code; this.emit(); }
  clearError() { if (this.error) { this.error = false; this.errorCode = 0; } }
  errorString() { return this.errorCode ? `Error ${this.errorCode}` : 'Error'; }
}

function daysBetweenSafe(b) {
  try { return (Date.UTC(b.rdt.y, b.rdt.m - 1, b.rdt.d) - Date.UTC(b.sdt.y, b.sdt.m - 1, b.sdt.d)) / 864e5; } catch { return 1; }
}

function labelFor(key) {
  return { N: 'N', IY: 'I/Y', PV: 'PV', PMT: 'PMT', FV: 'FV' }[key] || key;
}

export { TVM_KEYS };
