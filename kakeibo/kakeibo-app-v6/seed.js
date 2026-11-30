(function () {
  'use strict';
  const K = window.K, C = K.C;
  K.seed = function () {
    const d = C.defaults(), t = C.parse(K.today()), ex = [];
    const day = (back) => C.ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate() - back));
    const shops = [['スーパー', '食費', 2480], ['コンビニ', '食費', 560], ['電車', '交通費', 420], ['ドラッグストア', '日用品', 1380], ['カフェ', '食費', 680], ['書店', '趣味', 1650], ['映画館', '娯楽', 1900]];
    for (let i = 0; i < 70; i++) { const s = shops[(i * 3) % shops.length]; ex.push({ id: 'x' + i, date: day(i), shop: s[0], cat: s[1], amt: s[2] + (i % 5) * 70, inc: true, memo: '' }); }
    d.expenses = ex;
    d.events = [{ id: 'v1', date: day(-2), time: '10:00', title: '歯医者', kind: '予定' }, { id: 'v2', date: day(3), time: '', title: '友人とランチ', kind: 'メモ' }];
    d.hito[day(1)] = 'いい天気で散歩した';
    d.shop.lists[0].day = day(-1);
    d.shop.lists[0].items = [{ id: 'i1', name: '牛乳', qty: 1, done: false }, { id: 'i2', name: '食パン', qty: 1, done: false }, { id: 'i3', name: 'トマト', qty: 2, done: false }];
    d.projects = [{ id: 'p1', name: '旅行資金', purpose: '来春の旅行', kind: 'balance', goal: 100000, initial: 20000, icon: 'plane', color: '#C2693A', records: [{ id: 'r1', type: 'in', amt: 15000, date: day(30), memo: '積立', src: '' }, { id: 'r2', type: 'in', amt: 15000, date: day(2), memo: '積立', src: '' }] }];
    d.settings.obDone = true;
    return d;
  };
})();
