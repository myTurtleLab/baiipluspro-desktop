/* PracCalc Financial - web version host (0.1.1). Stands in for the desktop host in a browser:
 * the same window.pywebview.api calls, answered in the page. Settings and the calculator's
 * memory go to this browser's local storage (validated again on load: settings here, the
 * memory field by field in persist.restore). Help and About open an in-page dialog; links open
 * only the app's own addresses. Window calls (drag, size, keep on top, exit) do nothing.
 * (c) 2026 Law Sir. */
(function () {
  'use strict';
  var KEY_SET = 'praccalc-financial.settings.v1', KEY_STATE = 'praccalc-financial.state.v1';
  var THEMES = ['original', 'teal', 'mist', 'powder', 'royal'];
  var DEF = { scale: 1, sound: false, onTop: false, pckeys: false, theme: 'original' };
  var TEXTS = window.__webTexts || { help: '', about: '' };
  var LINKS = window.__webLinks || [];

  function read(key) {
    try {
      var t = window.localStorage.getItem(key);
      if (!t || t.length > 1024 * 1024) return null;
      return JSON.parse(t);
    } catch (e) { return null; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function cleanSettings(raw) {
    var out = Object.assign({}, DEF);
    if (!raw || typeof raw !== 'object') return out;
    ['sound', 'pckeys'].forEach(function (k) { if (typeof raw[k] === 'boolean') out[k] = raw[k]; });
    if (THEMES.indexOf(raw.theme) >= 0) out.theme = raw.theme;
    return out;
  }

  window.__hostSettings = cleanSettings(read(KEY_SET));
  var st = read(KEY_STATE);
  window.__savedState = st && typeof st === 'object' && st.schema === 1 ? st : null;

  // ---- in-page dialog for Help and About ---------------------------------------------------
  var dlg = null;
  function closeDialog() { if (dlg) { dlg.remove(); dlg = null; } }
  function showDialog(title, text) {
    closeDialog();
    dlg = document.createElement('div');
    dlg.id = 'web-dialog';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-label', title);
    var box = document.createElement('div');
    box.className = 'web-dialog-box';
    var h = document.createElement('h2');
    h.textContent = title;
    var pre = document.createElement('div');
    pre.className = 'web-dialog-text';
    pre.textContent = text;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Close';
    btn.addEventListener('click', closeDialog);
    box.appendChild(h); box.appendChild(pre); box.appendChild(btn);
    dlg.appendChild(box);
    dlg.addEventListener('mousedown', function (e) { if (e.target === dlg) closeDialog(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); closeDialog(); }
      e.stopPropagation();
    });
    document.body.appendChild(dlg);
    btn.focus();
  }
  var css = document.createElement('style');
  css.textContent = [
    '#web-dialog{position:fixed;inset:0;z-index:30000;background:rgba(0,0,0,.55);display:flex;',
    'align-items:center;justify-content:center;padding:12px}',
    '.web-dialog-box{background:#202326;color:#f2f2f2;border:1px solid #5a5f66;border-radius:8px;',
    'max-width:560px;width:100%;max-height:calc(100vh - 24px);display:flex;flex-direction:column;',
    'font:13px "Segoe UI",Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.6)}',
    '.web-dialog-box h2{font-size:16px;margin:14px 16px 8px}',
    '.web-dialog-text{white-space:pre-wrap;overflow:auto;padding:0 16px;line-height:1.45;flex:1}',
    '.web-dialog-box button{align-self:flex-end;margin:12px 16px 14px;background:#3d6fb6;color:#fff;',
    'border:0;border-radius:5px;padding:7px 18px;font:600 13px "Segoe UI",Arial,sans-serif;cursor:pointer}',
    '.web-dialog-box button:focus-visible{outline:2px solid #fff;outline-offset:2px}'
  ].join('');
  document.head.appendChild(css);

  function ok(v) { return Promise.resolve(v === undefined ? { ok: true } : v); }
  window.pywebview = {
    api: {
      ready: function () { return ok(); },
      minimize: function () { return ok(); },
      close: function () { return ok(); },
      beginDrag: function () { return ok({ ok: false }); },
      beginResize: function () { return ok({ ok: false }); },
      setOnTop: function () { return ok({ onTop: false }); },
      help: function () { showDialog('PracCalc Financial Help', TEXTS.help); return ok(); },
      about: function () { showDialog('About PracCalc Financial', TEXTS.about); return ok(); },
      openLink: function (url) {
        if (LINKS.indexOf(url) < 0) return ok({ ok: false });
        try { window.open(url, '_blank', 'noopener'); } catch (e) { return ok({ ok: false }); }
        return ok({ ok: true });
      },
      getSettings: function () { return ok({ settings: cleanSettings(read(KEY_SET)) }); },
      setSettings: function (s) { var c = cleanSettings(s); write(KEY_SET, c); return ok({ ok: true, settings: c }); },
      getState: function () { return ok({ state: read(KEY_STATE) }); },
      setState: function (s) {
        if (!s || typeof s !== 'object' || s.schema !== 1) return ok({ ok: false });
        return ok({ ok: write(KEY_STATE, s) });
      },
      getLimits: function () { return ok({ min: 1, max: 1, fit: 1 }); },
      setScale: function () { return ok({ scale: 1, min: 1, max: 1 }); },
      log: function () { return ok(); }
    }
  };
  window.__webDialog = { show: showDialog, close: closeDialog };
})();
