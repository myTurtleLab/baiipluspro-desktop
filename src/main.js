// main.js — bootstrap and key dispatch. Builds the UI, routes each key press
// through the controller, handles the 2ND-function layer and worksheet
// navigation, and mirrors physical-keyboard input onto the keypad.
//
// PracCalc Financial 0.1.0: the dispatch code moved unchanged to dispatch.js
// (imrenhe/ba-ii-plus-emu @ 26d7391, MIT); this file is the web-page bootstrap only.

import { Calculator } from './state.js';
import { createDisplay } from './display.js';
import { renderKeypad, keyEventToCode } from './keypad.js';
import { createDispatcher } from './dispatch.js';

const calc = new Calculator();
const handlePress = createDispatcher(calc);
createDisplay(document.getElementById('display'), calc);
renderKeypad(document.getElementById('keypad'), handlePress);

// ── physical keyboard ────────────────────────────────────────────────────────
window.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts (copy, zoom…) alone
  if (e.key === 'q') { calc.quitWorksheet(); return; }
  const code = keyEventToCode(e);
  if (code) {
    e.preventDefault();
    handlePress(code);
    flashKey(code);
  }
});

function flashKey(code) {
  const btn = document.querySelector(`.key[data-code="${code}"]`);
  if (btn) { btn.classList.add('pressed'); setTimeout(() => btn.classList.remove('pressed'), 90); }
}

window.__calc = calc;
