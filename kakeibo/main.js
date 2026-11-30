(function () {
  'use strict';
  const K = window.K, S = K.S;
  const h = location.hash.replace('#', '');
  if (h === 'set') S.sheet = 'set'; else if (h === 'rec') { S.form = K.newForm(); S.sheet = 'rec'; } else if (h === 'shop' || h === 'imp') S.sheet = h;
  else if (['log', 'ana', 'fund'].indexOf(h) >= 0) S.tab = h;
  K.render();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* 失敗しても動く */ }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
