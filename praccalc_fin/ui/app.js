/* PracCalc Financial - the page: builds the faceplate from the calculator modules (window.__mods,
 * joined by assemble.py), sends every key through one function (FR-ARC-02), saves the
 * calculator's memory, applies themes, and handles the PC keyboard, copy and paste.
 * Structure reused from the owner's Sci-991CWUK 0.5.3 app.js. (c) 2026 Law Sir. */
(function () {
  'use strict';
  var M = window.__mods;
  var THEMES = window.__themes || { order: ['original'], themes: {} };
  var INFO = window.__appInfo || { face: [390, 760] };
  var FACE_W = INFO.face[0], FACE_H = INFO.face[1];
  var hostSettings = Object.assign({ scale: 1, sound: false, onTop: false, pckeys: false, theme: 'original' },
                                   window.__hostSettings || {});

  // ---- calculator -------------------------------------------------------------------------------
  var calc = new M['state.js'].Calculator({ profile: 'pro' });   // BA II PLUS PROFESSIONAL defaults (0.1.5)
  var restored = false;
  try { restored = M['persist.js'].restore(calc, window.__savedState); } catch (e) { calc.reset(); }
  var dispatch = M['dispatch.js'].createDispatcher(calc);
  M['display.js'].createDisplay(document.getElementById('display'), calc);
  M['keypad.js'].renderKeypad(document.getElementById('keypad'), function (code) { press(code); });

  /** FR-ARC-02: every key, from the mouse, the PC keyboard or a paste, goes through here. */
  function press(code) {
    click();
    try {
      dispatch(code);
    } catch (e) {
      log('key ' + code + ': ' + (e && e.stack || e));
      toast('Internal error; the key was ignored.');
    }
    saveSoon(500);
  }

  // ---- PC keyboard (FR-KEY-01..05): every faceplate key has a PC key -----------------------------
  var PC_KEYS = {
    cpt: 'c', enter: 'Enter', up: '↑', down: '↓', onoff: 'F12',
    '2nd': 's', CF: 'F2', NPV: 'F3', IRR: 'F4', right: 'Bksp',
    N: 'F5', IY: 'F6', PV: 'F7', PMT: 'F8', FV: 'F9',
    pct: '%', sqrt: 'r', square: 't', inv: 'i', div: '/',
    INV: 'v', lparen: '(', rparen: ')', pow: '^', mul: '*',
    ln: 'l', '7': '7', '8': '8', '9': '9', sub: '-',
    sto: 'm', '4': '4', '5': '5', '6': '6', add: '+',
    rcl: 'k', '1': '1', '2': '2', '3': '3', eq: '=',
    onc: 'Esc', '0': '0', dot: '.', neg: 'n'
  };
  var KEY_TO_CODE = {
    c: 'cpt', Enter: 'enter', ArrowUp: 'up', ArrowDown: 'down', F12: 'onoff',
    s: '2nd', F2: 'CF', F3: 'NPV', F4: 'IRR', Backspace: 'right', ArrowRight: 'right',
    F5: 'N', F6: 'IY', F7: 'PV', F8: 'PMT', F9: 'FV',
    '%': 'pct', r: 'sqrt', t: 'square', i: 'inv', '/': 'div',
    v: 'INV', '(': 'lparen', ')': 'rparen', '^': 'pow', '*': 'mul',
    l: 'ln', '-': 'sub', m: 'sto', '+': 'add', k: 'rcl', '=': 'eq',
    Escape: 'onc', '.': 'dot', n: 'neg', o: 'onoff'          // o: ON/OFF where the browser keeps F12
  };
  for (var d = 0; d <= 9; d++) KEY_TO_CODE[String(d)] = String(d);

  function keyCode(e) {
    var k = e.key;
    if (k && k.length === 1 && /[A-Z]/.test(k) && !e.shiftKey) k = k.toLowerCase();   // Caps Lock
    return Object.prototype.hasOwnProperty.call(KEY_TO_CODE, k) ? KEY_TO_CODE[k] : null;
  }

  document.addEventListener('keydown', function (e) {
    if (document.getElementById('sci-menu')) return;      // the menu has the keyboard
    if (e.target && e.target.matches && e.target.matches('input, textarea, select')) return;
    if (e.ctrlKey && !e.altKey && !e.metaKey) {
      var lk = (e.key || '').toLowerCase();
      if (lk === 'c') { e.preventDefault(); copyResult(); }
      return;                                              // Ctrl+V arrives as a paste event
    }
    if (e.altKey || e.metaKey) return;                     // leave Alt+F4 and the like alone
    if (e.key === 'F1') { e.preventDefault(); window.hostWindow.help(); return; }
    if (e.key === 'q') { e.preventDefault(); press('2nd'); press('cpt'); flash('cpt'); return; }   // 2ND QUIT
    var code = keyCode(e);
    if (!code) return;
    e.preventDefault();
    press(code);
    flash(code);
  });

  // Small punctuation and arrows drawn as shapes (22 x 22 box), not font text.
  var GLYPHS = {
    div: '<line x1="5" y1="11" x2="17" y2="11"/><circle class="fill" cx="11" cy="5.5" r="1.8"/><circle class="fill" cx="11" cy="16.5" r="1.8"/>',
    mul: '<line x1="6" y1="6" x2="16" y2="16"/><line x1="16" y1="6" x2="6" y2="16"/>',
    sub: '<line x1="5" y1="11" x2="17" y2="11"/>',
    add: '<line x1="5" y1="11" x2="17" y2="11"/><line x1="11" y1="5" x2="11" y2="17"/>',
    eq: '<line x1="5" y1="8" x2="17" y2="8"/><line x1="5" y1="14" x2="17" y2="14"/>',
    dot: '<circle class="fill" cx="11" cy="15" r="2.4"/>',
    lparen: '<path d="M13.5 3 Q7 11 13.5 19"/>',
    rparen: '<path d="M8.5 3 Q15 11 8.5 19"/>',
    up: '<line x1="11" y1="18" x2="11" y2="4"/><path d="M5.5 9.5 L11 4 L16.5 9.5"/>',
    down: '<line x1="11" y1="4" x2="11" y2="18"/><path d="M5.5 12.5 L11 18 L16.5 12.5"/>',
    right: '<line x1="4" y1="11" x2="18" y2="11"/><path d="M12.5 5.5 L18 11 L12.5 16.5"/>'
  };
  var keyEls = {};
  Array.prototype.forEach.call(document.querySelectorAll('.key'), function (b) {
    var code = b.dataset.code;
    keyEls[code] = b;
    if (GLYPHS[code]) {
      var main = b.querySelector('.key-main');
      main.innerHTML = '<svg class="glyph" viewBox="0 0 22 22" aria-hidden="true">' + GLYPHS[code] + '</svg>';
      main.dataset.glyph = code;
    }
    var pk = document.createElement('span');
    pk.className = 'pckey';
    pk.textContent = PC_KEYS[code] || '';
    b.appendChild(pk);
    b.title = 'PC key: ' + (PC_KEYS[code] || '');
    b.tabIndex = -1;                                       // the calculator keys are not Tab stops
  });
  function flash(code) {
    var b = keyEls[code];
    if (!b) return;
    b.classList.add('pressed');
    setTimeout(function () { b.classList.remove('pressed'); }, 90);
  }

  // ---- copy and paste (FR-CLP-01..05) --------------------------------------------------------
  function resultText() {
    var d = calc.getDisplay();
    if (calc.powerOff || calc.error || !d.value) return '';
    var t = String(d.value).trim();
    // European separators 1.234,5 and scientific notation "1.23 45" copy as plain numbers (0.1.5).
    t = calc.sepFormat === 'Eur' ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    t = t.replace(/^(-?\d+(?:\.\d+)?) (-?\d+)$/, '$1E$2');
    return /^-?\d+(\.\d+)?(E-?\d+)?$/.test(t) ? t : '';
  }
  function copyResult() {
    var t = resultText();
    if (!t) { toast('Nothing to copy.'); return false; }
    var ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-1000px';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    toast(ok ? 'Copied ' + t : 'Could not copy.');
    return ok;
  }
  var MAX_DIGITS = 10;
  /** Type a pasted number as key presses. Returns '' when done, else the reason it was refused. */
  function pasteText(text) {
    if (calc.powerOff) return 'The calculator is off.';
    var t = String(text || '').replace(/[\s,]/g, '').replace(/[−–]/g, '-');
    if (!t) return 'The clipboard is empty.';
    var m = /^([+-]?)(\d*)(\.?)(\d*)$/.exec(t);
    if (!m || (m[2] + m[4]) === '') return 'Paste accepts one plain number, such as -1234.56.';
    var digits = (m[2] + m[4]).replace(/^0+(?=\d)/, '');
    if (digits.length > MAX_DIGITS) return 'The number has more than ' + MAX_DIGITS + ' digits.';
    var s = (m[2].replace(/^0+(?=\d)/, '') || (m[4] ? '0' : '')) + m[3] + m[4];
    for (var i = 0; i < s.length; i++) press(s[i] === '.' ? 'dot' : s[i]);
    if (m[1] === '-') press('neg');
    return '';
  }
  document.addEventListener('paste', function (e) {
    if (document.getElementById('sci-menu')) return;
    var text = e.clipboardData ? e.clipboardData.getData('text') : '';
    e.preventDefault();
    var why = pasteText(text);
    toast(why || 'Pasted.');
  });
  function pasteFromMenu() {
    if (!navigator.clipboard || !navigator.clipboard.readText) { toast('Press Ctrl+V to paste.'); return; }
    navigator.clipboard.readText().then(function (t) { var why = pasteText(t); toast(why || 'Pasted.'); },
                                        function () { toast('Press Ctrl+V to paste.'); });
  }

  // ---- themes (FR-UI-05) -----------------------------------------------------------------------
  var GROUPS = ['control', 'second', 'ws', 'tvm', 'fn', 'op', 'mem', 'equals', 'num', 'clear'];
  function applyTheme(id) {
    var t = THEMES.themes[id] || THEMES.themes[THEMES.order[0]];
    if (!t) return;
    var r = document.documentElement.style;
    var map = { case: '--case', rim: '--rim', brand: '--brand', brand2: '--brand2', bezel: '--bezel',
                lcdBg: '--lcd-bg', lcdInk: '--lcd-ink', lcdLabel: '--lcd-label', lcdOff: '--lcd-off' };
    Object.keys(map).forEach(function (k) { r.setProperty(map[k], t[k]); });
    GROUPS.forEach(function (g) {
      var k = t.keys[g];
      r.setProperty('--' + g + '-bg', k.bg); r.setProperty('--' + g + '-fg', k.fg); r.setProperty('--' + g + '-lg', k.lg);
    });
    document.documentElement.dataset.theme = id;
  }

  // ---- sound, toast, saving, log ---------------------------------------------------------------
  var audio = null;
  function click() {
    if (!hostSettings.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = 'square'; o.frequency.value = 1800; g.gain.value = 0.04;
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.012);
    } catch (e) { /* no audio */ }
  }
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1600);
  }
  var saveTimer = null;
  function saveNow() {
    try { window.hostWindow.setState(M['persist.js'].snapshot(calc)); } catch (e) { /* host absent */ }
  }
  function saveSoon(ms) { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, ms); }
  window.addEventListener('beforeunload', saveNow);
  function log(msg) { try { window.pywebview.api.log(String(msg)); } catch (e) { /* no host */ } }

  // ---- scale -------------------------------------------------------------------------------------
  // Web on a tall screen (a phone, more so in full screen): the case grows taller, up to 30 %, and the
  // keypad rows share the extra height, so the space the bars gave up goes to the keys (FR-WEB-10).
  var FACE_MAX_H = Math.round(FACE_H * 1.3), KEYPAD_GAP = FACE_H - 566;   // keypad top 178 + bottom 16
  function fitZoom() {
    var z = Math.min(window.innerWidth / FACE_W, window.innerHeight / FACE_H) || 1;
    var h = FACE_H;
    if (window.__web) {
      z = Math.min(z * 0.97, 1.6);                           // web: a small margin, not huge on big screens
      var room = Math.floor(window.innerHeight * 0.985 / z);
      if (room > FACE_H * 1.03) h = Math.min(room, FACE_MAX_H);
      document.getElementById('scale-root').style.height = h + 'px';
      document.getElementById('case').style.height = h + 'px';
      document.getElementById('keypad').style.height = (h - KEYPAD_GAP) + 'px';
    }
    document.getElementById('scale-root').style.zoom = z;
  }
  window.addEventListener('resize', fitZoom);
  fitZoom();

  if (window.__web) {                                       // web: a menu button for touch screens
    var mb = document.createElement('button');
    mb.id = 'web-menu-btn';
    mb.type = 'button';
    mb.title = 'Menu';
    mb.setAttribute('aria-label', 'Menu');
    mb.innerHTML = '<svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="4.5" r="2.2"/><circle cx="11" cy="11" r="2.2"/><circle cx="11" cy="17.5" r="2.2"/></svg>';
    mb.addEventListener('click', function (e) {
      var r = mb.getBoundingClientRect();
      if (window.__openMenu) window.__openMenu(Math.max(8, r.right - 260), r.bottom + 4);
      e.stopPropagation();
    });
    document.getElementById('case').appendChild(mb);
  }
  applyTheme(hostSettings.theme);
  document.body.classList.toggle('showpc', !!hostSettings.pckeys);

  // API used by bridge.js (right-click menu) and the tests
  window.__calc = {
    settings: function () { return Object.assign({}, hostSettings); },
    toast: function (msg) { toast(String(msg)); },
    set: function (k, v) {
      hostSettings[k] = v;
      if (k === 'pckeys') document.body.classList.toggle('showpc', !!v);
      try { window.hostWindow.setSettings(hostSettings); } catch (e) { /* */ }
    },
    setTheme: function (id) {
      if (!THEMES.themes[id]) return;
      applyTheme(id);
      this.set('theme', id);
    },
    applyScale: function (s) {
      hostSettings.scale = s;
      try {
        window.hostWindow.setScale(s).then(function (r) {
          if (r && r.scale) { hostSettings.scale = r.scale; window.hostWindow.setSettings(hostSettings); }
        });
      } catch (e) { /* */ }
    },
    click: click, copyResult: copyResult, pasteText: pasteText, pasteFromMenu: pasteFromMenu,
    resultText: resultText, press: press, calc: calc, restored: restored, PC_KEYS: PC_KEYS,
    KEY_TO_CODE: KEY_TO_CODE, toast: toast, saveNow: saveNow
  };
})();
