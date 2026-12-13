// Key-sequence notation used by the test data (own notation, PracCalc Financial).
//   numbers   10  -1000  1.012026   typed digit by digit; a leading '-' presses +/- afterwards
//   keys      CPT ENTER UP DOWN 2ND CF NPV IRR RIGHT N IY PV PMT FV % SQRT SQ RECIP INV ( ) LN
//             STO RCL CE NEG ON   and the operators + - * / ^ =
//   2ND keys  QUIT SET DEL INS CLRWORK xPY PY AMORT BGN CLRTVM HYP DATA STAT BOND DEPR DELTA
//             BRKEVN DATE ICONV PROFIT ANS MEM FORMAT RESET ROUND EXP
const SINGLE = {
  CPT: 'cpt', ENTER: 'enter', UP: 'up', DOWN: 'down', '2ND': '2nd', CF: 'CF', NPV: 'NPV', IRR: 'IRR',
  RIGHT: 'right', N: 'N', IY: 'IY', PV: 'PV', PMT: 'PMT', FV: 'FV', '%': 'pct', SQRT: 'sqrt',
  SQ: 'square', RECIP: 'inv', INV: 'INV', '(': 'lparen', ')': 'rparen', LN: 'ln', STO: 'sto',
  RCL: 'rcl', CE: 'onc', NEG: 'neg', ON: 'onoff',
  '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '^': 'pow', '=': 'eq',
};
const SECOND = {
  QUIT: 'cpt', SET: 'enter', DEL: 'up', INS: 'down', CLRWORK: 'onc', xPY: 'N', PY: 'IY',
  AMORT: 'PV', BGN: 'PMT', CLRTVM: 'FV', HYP: 'INV', DATA: '7', STAT: '8', BOND: '9', DEPR: '4',
  DELTA: '5', BRKEVN: '6', DATE: '1', ICONV: '2', PROFIT: '3', ANS: 'eq', MEM: '0',
  FORMAT: 'dot', RESET: 'neg', ROUND: 'sto', EXP: 'ln',
};

export function keysFor(seq) {
  const out = [];
  for (const tok of String(seq).trim().split(/\s+/)) {
    if (/^-?(\d+\.?\d*|\.\d+)$/.test(tok)) {
      const neg = tok.startsWith('-');
      for (const ch of neg ? tok.slice(1) : tok) out.push(ch === '.' ? 'dot' : ch);
      if (neg) out.push('neg');
    } else if (Object.prototype.hasOwnProperty.call(SINGLE, tok)) {
      out.push(SINGLE[tok]);
    } else if (Object.prototype.hasOwnProperty.call(SECOND, tok)) {
      out.push('2nd', SECOND[tok]);
    } else {
      throw new Error(`unknown key token '${tok}' in: ${seq}`);
    }
  }
  return out;
}
