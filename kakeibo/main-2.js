(function () {
  'use strict';
  const K = window.K, S = K.S;
  const h = location.hash.replace('#', '');
  if (h === 'set') S.sheet = 'set'; else if (h === 'rec') { S.form = K.newForm(); S.sheet = 'rec'; } else if (h === 'shop' || h === 'imp') S.sheet = h;
  else if (['log', 'ana', 'fund'].indexOf(h) >= 0) S.tab = h;
  // 画面の大きさの調査用（設定の下に表示）
  K.vpInfo = () => {
    try {
      const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;padding-bottom:env(safe-area-inset-bottom);visibility:hidden'; document.body.appendChild(pr);
      const inset = Math.round(parseFloat(getComputedStyle(pr).paddingBottom) || 0); pr.remove();
      const app = document.getElementById('app'), vv = window.visualViewport;
      return 'inner ' + innerWidth + '×' + innerHeight + ' / screen ' + screen.width + '×' + screen.height + ' / client ' + document.documentElement.clientHeight + ' / visual ' + (vv ? Math.round(vv.height) : '-') + ' / app ' + Math.round(app.getBoundingClientRect().height) + ' / 下の安全域 ' + inset + ' / ' + (navigator.standalone ? 'ホーム画面' : 'Safari');
    } catch (e) { return '取得できません'; }
  };
  K.render();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* 失敗しても動く */ }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
