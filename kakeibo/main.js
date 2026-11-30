(function () {
  'use strict';
  const K = window.K, S = K.S;
  const h = location.hash.replace('#', '');
  if (h === 'set') S.sheet = 'set'; else if (h === 'rec') { S.form = K.newForm(); S.sheet = 'rec'; } else if (h === 'shop' || h === 'imp') S.sheet = h;
  else if (['log', 'ana', 'fund'].indexOf(h) >= 0) S.tab = h;
  // 端末ごとの画面の高さに合わせる（ホーム画面から開いたとき、高さが途中で変わる問題の対策）
  const fit = () => {
    const app = document.getElementById('app'); if (!app) return;
    let h = window.innerHeight;
    const standalone = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    if (standalone && window.innerHeight > window.innerWidth) h = Math.max(h, Math.max(screen.width, screen.height));
    app.style.bottom = 'auto'; app.style.height = h + 'px';
  };
  fit();
  ['resize', 'orientationchange', 'pageshow', 'focus'].forEach((e) => window.addEventListener(e, fit));
  document.addEventListener('visibilitychange', fit);
  [100, 400, 1200, 3000].forEach((t) => setTimeout(fit, t));
  K.render();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* 失敗しても動く */ }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
