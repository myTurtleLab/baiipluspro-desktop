/* PracCalc Financial - page <-> desktop host bridge. Reused from the owner's Sci-991CWUK 0.5.3
 * (myTurtleLab/fx911cwuk, Law Sir): window.hostWindow wraps window.pywebview.api; drag, corner
 * resize, size label and the right-click menu (FR-HOST-06, -18, -19, -20). Menu items changed
 * for this app (themes, website, feedback, paste); the Size slider follows the Click-to-change
 * fields rule through fieldguard.js. */
(function () {
  'use strict';
  // Web version (0.1.1): window.__web is set by the web build; there the page has no desktop
  // window, so drag, corner resize, keep on top, size, minimise and exit are left out.
  var WEB = !!window.__web;

  var apiReady = new Promise(function (resolve) {
    if (window.pywebview && window.pywebview.api) { resolve(window.pywebview.api); return; }
    window.addEventListener('pywebviewready', function () { resolve(window.pywebview.api); });
  });

  function withTimeout(promise, ms, fallback) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(fallback); } }, ms);
      promise.then(function (v) {
        if (!done) { done = true; clearTimeout(t); resolve(v == null ? fallback : v); }
      }, function () {
        if (!done) { done = true; clearTimeout(t); resolve(fallback); }
      });
    });
  }

  function call(name, args, timeoutMs, fallback) {
    var p = apiReady.then(function (api) {
      api = (window.pywebview && window.pywebview.api) || api;
      if (!api || typeof api[name] !== 'function') return fallback;
      return api[name].apply(api, args || []);
    });
    return withTimeout(p, timeoutMs || 3000, fallback === undefined ? {} : fallback);
  }

  function fire(name, args) { call(name, args, 3000, {}); }

  window.hostWindow = {
    minimize: function () { fire('minimize'); },
    close: function () { fire('close'); },
    beginResize: function (corner) { return call('beginResize', [corner], 2000, { ok: false }); },
    setOnTop: function (on) { return call('setOnTop', [!!on], 2000, { onTop: !!on }); },
    help: function () { fire('help'); },
    openLink: function (url) { fire('openLink', [url]); },
    about: function () { fire('about'); },
    getState: function () { return call('getState', [], 2000, {}); },
    setState: function (state) { fire('setState', [state]); },
    getSettings: function () {
      return call('getSettings').then(function (r) {
        return r && r.settings && typeof r.settings === 'object' ? r.settings : {};
      });
    },
    setSettings: function (settings) { return call('setSettings', [settings]); },
    setScale: function (scale) {
      return call('setScale', [scale]).then(function (r) {
        if (r && typeof r.scale === 'number') return r;
        return { scale: Math.max(0.45, Math.min(1.4, scale)), min: 0.45, max: 1.4 };
      });
    },
    getLimits: function () {
      return call('getLimits').then(function (r) {
        if (r && typeof r.min === 'number') return r;
        return { min: 0.45, max: 1.4 };
      });
    }
  };

  // Drag the frameless window from any part of the body that is not a key (FR-HOST-06).
  // The host moves the window natively (cursor polling in screen pixels) until the
  // button is released; pywebview's own move callback is the fallback.
  var dragFrom = null;
  function onMove(e) {
    if (!dragFrom) return;
    var pv = window.pywebview;
    if (pv && typeof pv._jsApiCallback === 'function') {
      pv._jsApiCallback('pywebviewMoveWindow', [e.screenX - dragFrom.x, e.screenY - dragFrom.y], 'move');
    }
  }
  function onUp() {
    dragFrom = null;
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  }
  if (!WEB) document.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    if (e.target.closest('.key') || e.target.closest('.sci-grip') || e.target.closest('#sci-menu')) return;
    e.preventDefault();
    call('beginDrag', [], 2000, { ok: false }).then(function (r) {
      if (r && r.ok) return;
      dragFrom = { x: e.clientX, y: e.clientY };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  });
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });

  // ---- Sci-991 1.0.6 (reused): corner resize, size label, right-click menu --------------------
  // (FR-HOST-18, FR-HOST-19, FR-UI-02). Drawn outside #scale-root, so they keep their
  // size whatever the calculator's size.
  var css = document.createElement('style');
  css.textContent = [
    '.sci-grip{position:fixed;width:22px;height:22px;z-index:20000;background:transparent}',
    '.sci-grip.nw{left:7px;top:7px;cursor:nwse-resize}.sci-grip.se{right:9px;bottom:9px;cursor:nwse-resize}',
    '.sci-grip.ne{right:7px;top:7px;cursor:nesw-resize}.sci-grip.sw{left:9px;bottom:9px;cursor:nesw-resize}',
    '#sci-size{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:20001;',
    'background:#202326;color:#f2f2f2;font:600 14px Segoe UI,Arial,sans-serif;padding:6px 12px;',
    'border-radius:6px;border:1px solid #5a5f66;opacity:0;transition:opacity .25s;pointer-events:none}',
    '#sci-size.show{opacity:1}',
    '#sci-menu{position:fixed;z-index:20002;min-width:150px;max-width:calc(100vw - 16px);',
    'max-height:calc(100vh - 16px);overflow:auto;background:#202326;color:#f2f2f2;',
    'font:12px Segoe UI,Arial,sans-serif;border:1px solid #5a5f66;border-radius:6px;padding:4px 0;',
    'box-shadow:0 4px 14px rgba(0,0,0,.55)}',
    '#sci-menu button{display:flex;width:100%;align-items:center;gap:6px;background:none;border:0;',
    'color:#f2f2f2;font:inherit;text-align:left;padding:5px 12px;cursor:pointer}',
    '#sci-menu button:hover,#sci-menu button:focus{background:#3d6fb6;color:#ffffff;outline:none}',
    '#sci-menu button:focus-visible{outline:2px solid #ffffff;outline-offset:-2px}',
    '#sci-menu .tick{display:inline-block;width:12px}',
    '#sci-menu hr{border:0;border-top:1px solid #4a4f56;margin:4px 0}',
    '#sci-menu .lbl{padding:3px 12px 1px;color:#c4c8cc}',
    '#sci-menu .size-row{display:flex;align-items:center;gap:8px;padding:2px 12px 6px}',
    '#sci-menu .size-row input{flex:1;min-width:120px;accent-color:#7fb0ff;cursor:pointer;margin:0}',
    '#sci-menu .size-row input:focus-visible{outline:2px solid #ffffff;outline-offset:2px}',
    '#sci-menu .size-row span{min-width:40px;text-align:right;font-weight:700}'
  ].join('');
  document.head.appendChild(css);

  if (!WEB) ['nw', 'ne', 'sw', 'se'].forEach(function (c) {
    var g = document.createElement('div');
    g.className = 'sci-grip ' + c;
    g.title = 'Drag to change the size';
    g.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      window.hostWindow.beginResize(c);
    });
    document.body.appendChild(g);
  });

  var sizeLabel = document.createElement('div');
  sizeLabel.id = 'sci-size';
  document.body.appendChild(sizeLabel);
  var sizeTimer = null, quietUntil = Date.now() + 1500;   // no label for the start-up resize
  window.addEventListener('resize', function () {
    if (Date.now() < quietUntil) return;
    sizeLabel.textContent = 'Size ' + Math.round(window.innerWidth / 390 * 100) + ' %';
    sizeLabel.classList.add('show');
    clearTimeout(sizeTimer);
    sizeTimer = setTimeout(function () { sizeLabel.classList.remove('show'); }, 900);
  });

  var SIZE_MIN = 45, SIZE_MAX = 250, SIZE_STEP = 5;   // % (host clamps to 0.45-2.5 and the screen)
  var menu = null;
  function app() { return window.__calc || null; }
  function settings() { var a = app(); return a ? a.settings() : {}; }

  // Full screen (web only, 0.1.4; same rule as PracCalc scientific, FR-WEB-13..15). Installed from the
  // hosted page, the app already opens full screen (manifest display "fullscreen"): no item. Where the
  // browser has the Fullscreen API (Android Chrome, Samsung Internet, computers), the item hides the
  // browser and system bars; it is also offered in an app installed before 0.1.4, which still opens
  // with the bars ("standalone"). iPhone and iPad browsers without the API get a tip instead.
  var IOS_FULL = 'iPhone browsers cannot hide their own bars for a web page. Added to the Home Screen, ' +
    'PracCalc Financial opens like an app, without the browser bars, and works offline.\n\n' +
    '1. In Chrome or Safari, tap Share (the square with an arrow).\n' +
    '2. Choose "Add to Home Screen", then Add.\n' +
    '3. Open PracCalc Financial from its new Home Screen icon.\n\n' +
    'A Home Screen app keeps its own settings and memory, apart from the browser.';
  function fullScreenMode() {
    function dm(m) { return !!(window.matchMedia && window.matchMedia('(display-mode: ' + m + ')').matches); }
    if (window.navigator.standalone === true) return null;            // iPhone/iPad Home Screen app
    if (dm('fullscreen') && !document.fullscreenElement) return null; // installed, opened full screen
    if (document.fullscreenEnabled) return 'api';
    var apple = /iPhone|iPad|iPod/.test(navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints) > 1);
    return apple && /^https?:$/.test(location.protocol) ? 'ios-tip' : null;
  }
  window.__fullScreenMode = fullScreenMode;

  function closeMenu() {
    if (!menu) return;
    menu.remove();
    menu = null;
    document.removeEventListener('keydown', menuKeys, true);
  }

  function item(label, action, checked, role) {
    var b = document.createElement('button');
    b.type = 'button';
    if (checked !== undefined) {
      b.setAttribute('role', role || 'menuitemcheckbox');
      b.setAttribute('aria-checked', checked ? 'true' : 'false');
    } else {
      b.setAttribute('role', 'menuitem');
    }
    var t = document.createElement('span');
    t.className = 'tick';
    t.textContent = checked ? '✓' : '';
    b.appendChild(t);
    b.appendChild(document.createTextNode(label));
    b.addEventListener('click', function () { closeMenu(); action(); });
    return b;
  }

  function openMenu(x, y) {
    closeMenu();
    var st = settings();
    menu = document.createElement('div');
    menu.id = 'sci-menu';
    menu.setAttribute('role', 'menu');
    var info = window.__appInfo || {};
    menu.appendChild(item('Help (F1)', function () { window.hostWindow.help(); }));
    menu.appendChild(item('About', function () { window.hostWindow.about(); }));
    menu.appendChild(item('Website (pwc.hk)', function () { window.hostWindow.openLink(info.website || 'https://pwc.hk/'); }));
    menu.appendChild(item('Report a problem (GitHub Issues)', function () { window.hostWindow.openLink(info.feedback || ''); }));
    menu.appendChild(document.createElement('hr'));
    var themeLbl = document.createElement('div');
    themeLbl.className = 'lbl';
    themeLbl.textContent = 'Theme';
    menu.appendChild(themeLbl);
    var TH = window.__themes || { order: [], themes: {} };
    TH.order.forEach(function (id) {
      menu.appendChild(item(TH.themes[id].name, function () { if (app()) app().setTheme(id); }, st.theme === id, 'menuitemradio'));
    });
    menu.appendChild(document.createElement('hr'));
    if (!WEB) menu.appendChild(item('Keep on top', function () {
      var on = !settings().onTop;
      if (app()) app().set('onTop', on);
      window.hostWindow.setOnTop(on);
    }, !!st.onTop));
    menu.appendChild(item('Key click sound', function () {
      var on = !settings().sound;
      if (app()) { app().set('sound', on); if (on) app().click(); }
    }, !!st.sound));
    menu.appendChild(item('Show PC keys', function () { if (app()) app().set('pckeys', !settings().pckeys); }, !!st.pckeys));
    menu.appendChild(document.createElement('hr'));
    menu.appendChild(item('Copy display (Ctrl+C)', function () { if (app()) app().copyResult(); }));
    menu.appendChild(item('Paste a number (Ctrl+V)', function () { if (app()) app().pasteFromMenu(); }));
    menu.appendChild(document.createElement('hr'));
    if (WEB) {
      var fs = fullScreenMode();
      if (fs === 'api') {
        var on = !!document.fullscreenElement;
        menu.appendChild(item(on ? 'Leave full screen' : 'Full screen', function () {
          if (on) document.exitFullscreen().catch(function () {});
          else document.documentElement.requestFullscreen({ navigationUI: 'hide' })
            .catch(function () { if (app()) app().toast('This browser did not allow full screen.'); });
        }));
      } else if (fs === 'ios-tip') {
        menu.appendChild(item('Full screen', function () {
          if (window.__webDialog) window.__webDialog.show('Full screen on iPhone', IOS_FULL);
        }));
      }
      if (info.download) menu.appendChild(item('Download for offline use (one HTML file)', function () { window.hostWindow.openLink(info.download); }));
      if (info.desktop) menu.appendChild(item('Windows desktop app', function () { window.hostWindow.openLink(info.desktop); }));
      placeMenu(x, y);
      return;
    }
    // Size: a horizontal slider (0.1.1). The window changes size when the slider is released
    // (mouse) or at each arrow-key step; the number beside it follows while dragging.
    var cur = Math.round((st.scale || 1) * 100);
    var lbl = document.createElement('div');
    lbl.className = 'lbl';
    lbl.id = 'sci-size-lbl';
    lbl.textContent = 'Size';
    menu.appendChild(lbl);
    var row = document.createElement('div');
    row.className = 'size-row';
    var rng = document.createElement('input');
    rng.type = 'range';
    rng.id = 'sci-size-range';
    rng.min = SIZE_MIN; rng.max = SIZE_MAX; rng.step = SIZE_STEP;
    rng.value = Math.max(SIZE_MIN, Math.min(SIZE_MAX, cur));
    rng.setAttribute('aria-labelledby', 'sci-size-lbl');
    var val = document.createElement('span');
    val.className = 'size-val';
    val.textContent = cur + ' %';
    rng.setAttribute('aria-valuetext', cur + ' %');
    rng.addEventListener('input', function () {
      val.textContent = rng.value + ' %';
      rng.setAttribute('aria-valuetext', rng.value + ' %');
    });
    rng.addEventListener('change', function () {
      if (app()) app().applyScale(Number(rng.value) / 100);
    });
    window.hostWindow.getLimits().then(function (r) {
      if (!r || typeof r.fit !== 'number') return;
      var mx = Math.floor(Math.min(SIZE_MAX, r.fit * 100) / SIZE_STEP) * SIZE_STEP;
      if (mx >= SIZE_MIN) rng.max = mx;
    });
    row.appendChild(rng);
    row.appendChild(val);
    menu.appendChild(row);
    menu.appendChild(item('Reset size (100 %)', function () { if (app()) app().applyScale(1); }));
    menu.appendChild(document.createElement('hr'));
    menu.appendChild(item('Minimise', function () { window.hostWindow.minimize(); }));
    menu.appendChild(item('Exit', function () { window.hostWindow.close(); }));
    placeMenu(x, y);
  }

  function placeMenu(x, y) {
    document.body.appendChild(menu);
    var w = menu.offsetWidth, h = menu.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight;
    menu.style.left = Math.max(8, Math.min(x, vw - w - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, vh - h - 8)) + 'px';
    document.addEventListener('keydown', menuKeys, true);
    var first = menu.querySelector('button');
    if (first) first.focus();
  }

  function menuKeys(e) {
    if (!menu) return;
    var items = Array.prototype.slice.call(menu.querySelectorAll('button, input'));
    var i = items.indexOf(document.activeElement);
    var onRange = document.activeElement && document.activeElement.type === 'range';
    if (onRange && /^(ArrowLeft|ArrowRight|Home|End|PageUp|PageDown)$/.test(e.key)) {
      e.stopImmediatePropagation();               // the slider handles these keys itself
      return;
    }
    if (e.key === 'Escape') { closeMenu(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) {
      items[(i + 1) % items.length].focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) {
      items[(i - 1 + items.length) % items.length].focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (i >= 0 && !onRange) items[i].click();
    }                  // other keys: the menu stays open and no calculator key is pressed
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    openMenu(e.clientX, e.clientY);
  });
  document.addEventListener('mousedown', function (e) {
    if (menu && !e.target.closest('#sci-menu')) closeMenu();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (menu) return;
    if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openMenu(window.innerWidth / 2 - 75, window.innerHeight / 3);
    }
  }, true);
  window.addEventListener('blur', closeMenu);
  // Keep an open menu inside the window when the size slider changes the window size.
  window.addEventListener('resize', function () {
    if (!menu) return;
    var w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(parseFloat(menu.style.left) || 8, window.innerWidth - w - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(parseFloat(menu.style.top) || 8, window.innerHeight - h - 8)) + 'px';
  });

  window.__openMenu = openMenu;
  window.addEventListener('load', function () {
    if (WEB) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { fire('ready'); });
    });
  });
})();
