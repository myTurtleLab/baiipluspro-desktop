/* PracCalc Financial - Click-to-change fields (owner's rule: hylhk23/app-specs, Common/
 * Click-to-change fields requirements v2, FR-UI-20..25). One document-level mechanism for
 * every field the page has or will have (today: the Size slider in the right-click menu):
 *  - the mouse wheel over a field that has not been clicked never changes it; the wheel
 *    scrolls the nearest scrolling area (the menu) instead;
 *  - a click arms the field: bold text and a 2 px blue outline (D3: not colour alone);
 *    only the armed field takes the wheel, one step per notch;
 *  - a click anywhere that is not a field, Tab / Shift+Tab, or the field going away disarms it;
 *  - the keyboard is never touched (D1); read-only and disabled fields are not fields (D2).
 * (c) 2026 Law Sir. */
(function () {
  'use strict';
  var FIELD = 'input, select, textarea, [role=slider], [role=spinbutton]';
  var armed = null;

  function fieldOf(t) {
    var f = t && t.closest ? t.closest(FIELD) : null;
    if (!f || f.disabled || f.readOnly || f.getAttribute('aria-disabled') === 'true') return null;
    if (f.tagName === 'INPUT' && /^(button|submit|reset|checkbox|radio|hidden|file)$/i.test(f.type)) return null;
    return f;
  }
  function valueLabel(f) {          // the slider's value text beside it shows the bold text
    var n = f && f.nextElementSibling;
    return n && n.classList && n.classList.contains('size-val') ? n : null;
  }
  function disarm() {
    if (!armed) return;
    armed.classList.remove('armed');
    var v = valueLabel(armed);
    if (v) v.classList.remove('armed-value');
    armed = null;
  }
  function arm(f) {
    if (armed === f) return;
    disarm();
    armed = f;
    f.classList.add('armed');
    var v = valueLabel(f);
    if (v) v.classList.add('armed-value');
  }

  document.addEventListener('pointerdown', function (e) {
    var f = fieldOf(e.target);
    if (f) arm(f); else { var a = armed; disarm(); if (a && a === document.activeElement) a.blur(); }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') disarm();              // focus moves by keyboard: disarm (D1: no other key)
  }, true);

  function stepField(f, dir) {
    if (f.tagName === 'SELECT') {
      var i = Math.max(0, Math.min(f.options.length - 1, f.selectedIndex + dir));
      if (i === f.selectedIndex) return false;
      f.selectedIndex = i;
    } else if (f.type === 'range' || f.type === 'number') {
      var step = Number(f.step) || 1, min = f.min === '' ? -Infinity : Number(f.min),
          max = f.max === '' ? Infinity : Number(f.max);
      var v = Math.max(min, Math.min(max, (Number(f.value) || 0) + dir * step));
      if (v === Number(f.value)) return false;
      f.value = String(v);
    } else {
      return false;                              // text boxes: the wheel scrolls their text natively
    }
    f.dispatchEvent(new Event('input', { bubbles: true }));
    f.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  document.addEventListener('wheel', function (e) {
    var f = fieldOf(e.target);
    if (!f) return;                              // not a field: normal scrolling
    if (f !== armed) {                           // not clicked: leave the value alone, let the page scroll
      if (document.activeElement === f) f.blur();
      return;                                    // no preventDefault: the scroll must still happen
    }
    if (f.tagName === 'TEXTAREA' || (f.tagName === 'INPUT' && !/^(range|number)$/i.test(f.type))) return;
    e.preventDefault();                          // armed: the wheel changes the value, not the page
    stepField(f, e.deltaY < 0 ? 1 : -1);
  }, { passive: false, capture: true });

  // A field that leaves the page (the menu closes) is disarmed.
  new MutationObserver(function () {
    if (armed && !document.contains(armed)) armed = null;
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.__fieldGuard = { armed: function () { return armed; }, disarm: disarm };
})();
