(function () {
  'use strict';
  const C = window.Core, KEY = 'kakeibo.v1', q = new URLSearchParams(location.search);
  const today = () => q.get('today') || C.ymd(new Date());
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const K = window.K = { C, q, today, esc, A: {}, F: {}, screens: {}, sheets: {}, seeders: [] };
  let memory = null;
  K.load = function () {
    try { const raw = localStorage.getItem(KEY); if (raw) return C.normalize(JSON.parse(raw)); } catch (e) { /* 壊れていたら初期化 */ }
    return memory ? C.normalize(memory) : C.defaults();
  };
  const S = K.S = { data: null, tab: 'home', sheet: null, toast: null, saveError: false };
  K.save = function () {
    memory = JSON.parse(JSON.stringify(S.data));
    try { localStorage.setItem(KEY, JSON.stringify(S.data)); } catch (e) { S.saveError = true; }
  };
  K.st = () => S.data.settings;
  K.nid = (p) => (p || 'e') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  K.snapshot = () => JSON.stringify(S.data);
  K.restore = (snap) => { S.data = C.normalize(JSON.parse(snap)); K.save(); };
  let toastTimer = null;
  K.showToast = function (text, undo) {
    S.toast = { text, undo: undo || null };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { S.toast = null; K.render(); }, 6000);
  };
  K.commit = () => { K.save(); K.render(); };
  K.applyTheme = () => document.documentElement.setAttribute('data-theme', q.get('theme') || K.st().theme || 'auto');

  const svg = (p, s) => '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  K.svg = svg;
  K.IC = {
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 24),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 24),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 26),
    list: svg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', 26),
    cart: svg('<path d="M3 4h2.2l2.2 11h10.2L20 7.5H6"/><circle cx="9" cy="19" r="1.2"/><circle cx="17" cy="19" r="1.2"/>', 26),
    receipt: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', 26),
    home: svg('<path d="M4 11l8-7 8 7v9H4z"/>'),
    cal: svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    pie: svg('<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>'),
    gem: svg('<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 5 3-5M12 9v11"/>'),
    back: svg('<path d="M15 6l-6 6 6 6"/>', 24),
    wallet: svg('<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l12-3v3"/><circle cx="16" cy="13.5" r="1"/>', 24),
    trophy: svg('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v2a3 3 0 0 0 3 3M16 6h4v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/>', 24),
    plane: svg('<path d="M10.5 13.5L3 11l1.5-1.5 8-.5L16 5a2 2 0 0 1 3 3l-4 3.5-.5 8L13 21l-2.5-7.5z"/>', 24),
    star: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', 24),
    trend: svg('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>', 24),
    heart: svg('<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>', 24),
    check: svg('<path d="M5 12l5 5 9-10"/>', 18),
  };
  K.ICONS = ['wallet', 'trophy', 'plane', 'star', 'trend', 'heart'];

  K.header = function (title, sub, o) {
    o = o || {};
    return '<div class="hd"><div class="row">' + (o.back ? '<button class="iconbtn" data-act="' + o.back + '" aria-label="戻る" style="margin-left:-10px">' + K.IC.back + '</button>' : '<h1>' + esc(title) + '</h1>') + (o.right || '') + '</div>' +
      (o.back ? '<h1 style="margin-top:-6px">' + esc(title) + '</h1>' : '') + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + (o.extra || '') + '</div>';
  };
  K.sheet = (title, body, label) => '<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-label="' + esc(label || title) + '"><div class="top"><b>' + esc(title) + '</b><button class="close" data-act="close">閉じる</button></div>' + body + '</div></div>';
  K.stepper = (id, label, step1, step2) => '<div class="step"><button data-act="step" data-k="' + id + '" data-d="-' + step2 + '" aria-label="大きく減らす">－' + (step2 >= 10000 ? '1万' : '1千') + '</button><button data-act="step" data-k="' + id + '" data-d="-' + step1 + '" aria-label="減らす">－</button><span>' + label + '</span><button data-act="step" data-k="' + id + '" data-d="' + step1 + '" aria-label="増やす">＋</button><button data-act="step" data-k="' + id + '" data-d="' + step2 + '" aria-label="大きく増やす">＋' + (step2 >= 10000 ? '1万' : '1千') + '</button></div>';

  K.tabs = [['home', 'ホーム', K.IC.home], ['log', 'ライフログ', K.IC.cal], ['ana', '分析', K.IC.pie], ['fund', '資金管理', K.IC.gem]];
  function tabbar() { return '<nav class="tabbar">' + K.tabs.map((t) => '<button class="tab ' + (S.tab === t[0] ? 'on' : '') + '" data-act="tab" data-t="' + t[0] + '">' + t[2] + t[1] + '</button>').join('') + '</nav>'; }
  function toastHTML() { return S.toast ? '<div class="toast" role="status"><span>' + esc(S.toast.text) + '</span>' + (S.toast.undo ? '<button class="u" data-act="undo">元に戻す</button>' : '') + '<button data-act="toastClose" style="opacity:.8">閉じる</button></div>' : ''; }

  K.render = function () {
    K.applyTheme();
    const app = document.getElementById('app');
    const main = K.screens[S.tab] ? K.screens[S.tab]() : '';
    const sheet = !K.st().obDone ? K.sheets.ob() : (S.sheet && K.sheets[S.sheet] ? K.sheets[S.sheet]() : '');
    const sc = app.querySelector('.sc'), sh = app.querySelector('.sheet');
    const keep = sc ? sc.scrollTop : 0, keepSheet = sh ? sh.scrollTop : 0, keepTab = sc ? sc.dataset.k : '';
    app.innerHTML = main + tabbar() + sheet + toastHTML();
    const sc2 = app.querySelector('.sc'); if (sc2 && sc2.dataset.k === keepTab) sc2.scrollTop = keep;
    const sh2 = app.querySelector('.sheet'); if (sh2) sh2.scrollTop = keepSheet;
  };

  const A = K.A;
  A.tab = (d) => { S.tab = d.t; S.sheet = null; if (K.onTab) K.onTab(d.t); K.render(); };
  A.close = () => { S.sheet = null; if (K.onClose) K.onClose(); K.render(); };
  A.scrim = () => { };
  A.undo = () => { const u = S.toast && S.toast.undo; S.toast = null; if (u) u(); K.render(); };
  A.toastClose = () => { S.toast = null; K.render(); };
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.act === 'scrim' && ev.target !== el) return;
    const fn = A[el.dataset.act]; if (fn) fn(el.dataset, el);
  });
  document.addEventListener('input', (ev) => { const f = ev.target.dataset && ev.target.dataset.f; if (f && K.F[f] && K.F[f].input) K.F[f].input(ev.target); });
  document.addEventListener('change', (ev) => { const f = ev.target.dataset && ev.target.dataset.f; if (f && K.F[f] && K.F[f].change) K.F[f].change(ev.target); });
  // スワイプ（1日のページなど）
  let tx = null, ty = null;
  document.addEventListener('touchstart', (e) => { const t = e.touches && e.touches[0]; if (t && e.target.closest('[data-swipe]')) { tx = t.clientX; ty = t.clientY; } else tx = null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const t = e.changedTouches && e.changedTouches[0]; const z = e.target.closest && e.target.closest('[data-swipe]');
    if (!t || tx === null || !z) return; const dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && K.A[z.dataset.swipe]) K.A[z.dataset.swipe]({ d: dx < 0 ? '1' : '-1' });
  }, { passive: true });
})();
