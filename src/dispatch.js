// dispatch.js — key dispatch: routes each key code through the controller,
// handles the 2ND-function layer and worksheet navigation.
//
// PracCalc Financial change (0.1.0): moved here unchanged from imrenhe's main.js
// (ba-ii-plus-emu @ 26d7391, MIT) so the desktop page and the tests can press keys
// without a DOM. main.js now imports createDispatcher() from this module.
// 0.1.5: RCL with a TVM key, 2ND K, 2ND QUIT clearing, INV/HYP then SIN COS TAN keys as the
// guidebook prints them (p.9) — see the comments marked "guidebook".

export const TVM_CODES = ['N', 'IY', 'PV', 'PMT', 'FV'];
const MEMORY_OPS = { add: '+', sub: '-', mul: '*', div: '/', pow: '^pow' };
const TRIG_KEYS = { lparen: 'sin', rparen: 'cos', pow: 'tan' };

/** Return press(code) for a Calculator. */
export function createDispatcher(calc) {
  function handlePress(code) {
    // While "off", ON/OFF handles power; any other key just wakes the screen.
    if (calc.powerOff) {
      if (code === 'onoff') calc.powerButton();
      else calc.wake();
      return;
    }
    const wasSecond = calc.second;
    if (wasSecond) {
      calc.clearSecond();
      if (code === '2nd') return; // 2ND pressed twice cancels it
    }

    // A pending STO/RCL only survives the keys that complete it: a digit, or
    // (for STO) an operator for memory arithmetic such as STO + 3.
    // RCL and a TVM key shows that value without storing anything (guidebook p.24).
    if (!wasSecond && calc.recallArmed && TVM_CODES.includes(code)) { calc.recallTVM(code); return; }
    // A stored constant (2ND K) survives digits and "=" only (guidebook p.13).
    if (calc.constant && !calc.constArmed && code !== '2nd'
      && !(!wasSecond && (/^[0-9]$/.test(code) || code === 'dot' || code === 'eq' || code === 'neg' || code === 'right'))) {
      calc.clearConstant();
    }
    // After INV or 2ND HYP, the SIN COS TAN keys work without 2ND, as printed on page 9.
    if (!wasSecond && (calc.inverse || calc.hyp) && TRIG_KEYS[code]) { calc.trigFn(TRIG_KEYS[code]); return; }
    if (!wasSecond && (calc.storeArmed || calc.recallArmed) && code !== '2nd') {
      const isDigit = code.length === 1 && code >= '0' && code <= '9';
      if (!isDigit) {
        if (calc.storeArmed && MEMORY_OPS[code]) { calc.memoryOp(MEMORY_OPS[code]); return; }
        if (code !== 'sto' && code !== 'rcl') calc.disarmMemory();
      }
    } else if (wasSecond) {
      calc.disarmMemory();
    }

    // Likewise a pending CPT is cancelled by anything that isn't a TVM key.
    const cptPending = calc.computeArmed;
    if (!(wasSecond && routeSecond(code))) routePrimary(code);
    const completesCpt = !wasSecond && (TVM_CODES.includes(code) || code === 'cpt' || code === '2nd');
    if (cptPending && !completesCpt) calc.disarmCompute();
  }

  // ── 2ND-function layer (the small labels printed above each key) ───────────
  function routeSecond(code) {
    switch (code) {
      case 'cpt': calc.quit(); return true;                          // QUIT (display 0, pending cleared)
      case 'enter': calc.wsSet(); return true;                       // SET
      case 'up': calc.wsDelete(); return true;                       // DEL
      case 'down': calc.wsInsert(); return true;                     // INS
      case 'onc': calc.clearWork(); return true;                     // CLR WORK

      case 'N': calc.timesPY(); return true;                         // xP/Y
      case 'IY': calc.openWorksheet('PY'); return true;              // P/Y
      case 'PV': calc.openWorksheet('AMORT'); return true;           // AMORT
      case 'PMT': calc.openWorksheet('BGN'); return true;            // BGN
      case 'FV': calc.clearTVM(); return true;                       // CLR TVM

      case 'pct': calc.armConstant(); return true;                   // K (constant)
      case 'div': calc.random(); return true;                        // RAND
      case 'INV': calc.toggleHyp(); return true;                     // HYP
      case 'lparen': calc.trigFn('sin'); return true;                // SIN
      case 'rparen': calc.trigFn('cos'); return true;                // COS
      case 'pow': calc.trigFn('tan'); return true;                   // TAN
      case 'mul': calc.unary('fact'); return true;                   // x!
      case 'ln': calc.unary('exp'); return true;                     // eˣ
      case '7': calc.openWorksheet('DATA'); return true;             // DATA
      case '8': calc.openWorksheet('STAT'); return true;             // STAT
      case '9': calc.openWorksheet('BOND'); return true;             // BOND
      case 'sub': calc.setOperator('nPr'); return true;              // nPr
      case 'sto': calc.unary('round'); return true;                  // ROUND
      case '4': calc.openWorksheet('DEPR'); return true;             // DEPR
      case '5': calc.openWorksheet('DELTA'); return true;            // Δ%
      case '6': calc.openWorksheet('BRKEVN'); return true;           // BRKEVN
      case 'add': calc.setOperator('nCr'); return true;              // nCr
      case '1': calc.openWorksheet('DATE'); return true;             // DATE
      case '2': calc.openWorksheet('ICONV'); return true;            // ICONV
      case '3': calc.openWorksheet('PROFIT'); return true;           // PROFIT
      case 'eq': calc.recallAnswer(); return true;                   // ANS
      case '0': calc.openWorksheet('MEM'); return true;              // MEM
      case 'dot': calc.openWorksheet('FORMAT'); return true;         // FORMAT
      case 'neg': calc.openWorksheet('RESET'); return true;          // RESET (confirm)
      default: return false;
    }
  }

  // ── primary key layer ──────────────────────────────────────────────────────
  function routePrimary(code) {
    switch (code) {
      case '2nd': calc.toggleSecond(); return;
      case 'cpt': calc.compute(); return;
      case 'enter': calc.enter(); return;          // stores in a worksheet, "=" otherwise
      case 'up': calc.ws ? calc.wsPrev() : null; return;
      case 'down': calc.ws ? calc.wsNext() : null; return;
      case 'onoff': calc.powerButton(); return;
      case 'right': calc.backspace(); return;
      case 'onc':
        // CE|C: in a worksheet, clear a pending entry or calculation, else exit to the standard
        // calculator (like the device). In standard mode, clear as usual.
        if (calc.ws && calc.entryStr === null && !calc.error && !calc.wsCalc) calc.quitWorksheet();
        else calc.clearEntry();
        return;

      case 'CF': calc.openWorksheet('CF'); return;
      case 'NPV': calc.openWorksheet('NPV'); return;
      case 'IRR': calc.openWorksheet('IRR'); return;

      case 'N': calc.tvmKey('N'); return;
      case 'IY': calc.tvmKey('IY'); return;
      case 'PV': calc.tvmKey('PV'); return;
      case 'PMT': calc.tvmKey('PMT'); return;
      case 'FV': calc.tvmKey('FV'); return;

      case 'pct': calc.percent(); return;
      case 'sqrt': calc.unary('sqrt'); return;
      case 'square': calc.unary('square'); return;
      case 'inv': calc.unary('inv'); return;
      case 'div': calc.setOperator('/'); return;

      case 'INV': calc.toggleInverse(); return;
      case 'lparen': calc.openParen(); return;
      case 'rparen': calc.closeParen(); return;
      case 'pow': calc.setOperator('^pow'); return;
      case 'mul': calc.setOperator('*'); return;

      case 'ln': calc.unary('ln'); return;
      case 'sub': calc.setOperator('-'); return;
      case 'sto': calc.arm('store'); return;
      case 'add': calc.setOperator('+'); return;
      case 'rcl': calc.arm('recall'); return;
      case 'eq': calc.equals(); return;
      case 'neg': calc.negate(); return;

      case 'dot': digitOrMemory('.'); return;
      default:
        if (code >= '0' && code <= '9') digitOrMemory(code);
    }
  }

  function digitOrMemory(ch) {
    if ((calc.storeArmed || calc.recallArmed) && ch >= '0' && ch <= '9') {
      calc.memoryDigit(Number(ch));
    } else {
      calc.inputDigit(ch);
    }
  }

  return handlePress;
}
