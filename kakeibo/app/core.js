(function (root) {
  'use strict';
  const EVCOLORS = [['#D64545', '赤'], ['#E08A3C', 'オレンジ'], ['#D6A82B', '黄'], ['#4F9A6B', '緑'], ['#3E78C2', '青'], ['#8E6BBF', '紫'], ['#7A808A', '灰']];
  const CATS = ['食費', '交通費', '日用品', '趣味', '娯楽', '旅行', '買い物', '医療', 'その他'];
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const ym = (s) => s.slice(0, 7);
  const num = (n) => Math.round(n).toLocaleString('ja-JP');
  const yen = (n) => num(n) + '円';
  const counted = (e) => e.inc !== false;
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  function addMonths(m, k) { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function daysIn(m) { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); }
  function monthTotal(list, m) { return sum(list.filter((e) => ym(e.date) === m && counted(e)).map((e) => e.amt)); }
  function catTotals(list, m) { const o = {}; list.filter((e) => ym(e.date) === m && counted(e)).forEach((e) => { o[e.cat] = (o[e.cat] || 0) + e.amt; }); return o; }
  function weekBars(list, today) {
    const t = parse(today), out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i), s = ymd(d);
      out.push({ date: s, dow: '日月火水木金土'[d.getDay()], tot: sum(list.filter((e) => e.date === s && counted(e)).map((e) => e.amt)), today: i === 0 });
    }
    return out;
  }
  function forecast(total, today) { return Math.round(total / parse(today).getDate() * daysIn(ym(today))); }
  function budgetState(total, budget, warnAt) { if (!budget) return 'none'; if (total > budget) return 'over'; if (total >= budget * warnAt / 100) return 'warn'; return 'ok'; }
  function compareLastMonth(list, today) {
    const m = ym(today), pm = addMonths(m, -1), dd = parse(today).getDate();
    return {
      cur: monthTotal(list, m),
      prev: sum(list.filter((e) => ym(e.date) === pm && counted(e) && parse(e.date).getDate() <= dd).map((e) => e.amt)),
      hasPrev: list.some((e) => ym(e.date) === pm),
    };
  }
  function defaults() {
    return { v: 2, settings: { budgetOn: true, budget: 90000, warnAt: 80, catBudgets: {}, theme: 'auto', obDone: false, lastBackup: '' }, events: [], hito: {}, shop: { sel: 's1', lists: [{ id: 's1', name: 'スーパー', day: '', items: [], arch: [] }] }, projects: [], learn: { alias: {}, total: {} }, people: [], photos: [], recurring: [], dmeta: {}, expenses: [], quick: [{ id: 'q1', shop: 'コーヒー', cat: '食費', amt: 450 }, { id: 'q2', shop: '昼食', cat: '食費', amt: 980 }, { id: 'q3', shop: '電車', cat: '交通費', amt: 420 }] };
  }
  function homeNote(data, today) {
    const { settings: st, expenses } = data, m = ym(today);
    if (!expenses.length) return '最初の1件を「記録」から入れてみましょう。金額だけでも大丈夫です。';
    const total = monthTotal(expenses, m);
    const bs = st.budgetOn ? budgetState(total, st.budget, st.warnAt) : 'none';
    if (bs === 'over') return '予算を超えています。';
    if (bs === 'warn') return '予算の' + st.warnAt + '%に達しました。';
    const ct = catTotals(expenses, m);
    for (const c of CATS) {
      const b = st.catBudgets[c];
      if (b > 0 && ct[c] > b) return c + 'が予算を超えています（' + yen(ct[c]) + ' / ' + yen(b) + '）。';
      if (b > 0 && ct[c] >= b * st.warnAt / 100) return c + 'が予算の' + st.warnAt + '%に達しています。';
    }
    const cmp = compareLastMonth(expenses, today);
    if (cmp.hasPrev && cmp.prev > 0) {
      const d = cmp.cur - cmp.prev;
      if (d === 0) return '前月の同じ時点と同じ額です。';
      return '前月の同じ時点より ' + yen(Math.abs(d)) + ' ' + (d > 0 ? '多く' : '少なく') + 'なっています。';
    }
    if (!expenses.some((e) => e.date === today && counted(e))) return '今日はまだ記録がありません。';
    return '月末の見込みは ' + yen(forecast(total, today)) + ' です。';
  }
  // 買ったもの（商品名と金額）。金額は分かるときだけ
  function cleanItems(a) {
    if (!Array.isArray(a)) return [];
    return a.filter((i) => i && String(i.n || '').trim()).slice(0, 60).map((i) => ({ n: String(i.n).trim().slice(0, 40), p: Math.max(0, Math.round(Number(i.p) || 0)) }));
  }
  function cleanTags(a) {
    if (!Array.isArray(a)) return [];
    const seen = {}; return a.map((n) => String(n || '').trim().slice(0, 12)).filter((n) => n && !seen[n] && (seen[n] = 1)).slice(0, 12);
  }
  // 予算の期間（毎月・毎週）に入る記録だけを返す。期間なしなら全部
  function projWindow(p, t) {
    if (!t || !p.period) return p.records;
    if (p.period === 'month') return p.records.filter((r) => ym(r.date) === ym(t));
    const d = parse(t), off = (d.getDay() + 6) % 7, a = ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - off)), b = ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - off + 6));
    return p.records.filter((r) => r.date >= a && r.date <= b);
  }
  function tagTotals(recs) {
    const o = {}; recs.forEach((r) => { const k = r.tag || ''; const x = o[k] || (o[k] = { tag: k, out: 0, inn: 0, cnt: 0 }); if (r.type === 'in') x.inn += r.amt; else x.out += r.amt; x.cnt++; });
    return Object.keys(o).map((k) => o[k]).sort((a, b) => (b.out + b.inn) - (a.out + a.inn));
  }
  function cleanWho(a) {
    if (!Array.isArray(a)) return [];
    const seen = {}; return a.map((n) => String(n || '').trim().slice(0, 20)).filter((n) => n && !seen[n] && (seen[n] = 1)).slice(0, 10);
  }
  // 月ごとに「誰と一緒だったか」の支出を集める（割り勘はしない。その人と一緒だった支出の合計）
  function whoTotals(expenses, m) {
    const o = {}; (expenses || []).filter((e) => ym(e.date) === m && counted(e) && e.who && e.who.length).forEach((e) => e.who.forEach((n) => { const r = o[n] || (o[n] = { n, amt: 0, cnt: 0 }); r.amt += e.amt; r.cnt++; }));
    return Object.keys(o).map((k) => o[k]).sort((a, b) => b.amt - a.amt);
  }
  function itemsToText(a) { return (a || []).map((i) => i.n + (i.p ? ' ' + i.p : '')).join('\n'); }
  function textToItems(t) {
    return cleanItems(String(t || '').split(/\r?\n/).map((l) => { const m = z2h(l.trim()).match(/^(.*?)[\s　]*[¥￥]?\s*(-?[\d,]+)\s*円?$/); return m && m[1] ? { n: m[1], p: parseInt(m[2].replace(/,/g, ''), 10) } : { n: l.trim(), p: 0 }; }));
  }
  function normalize(obj) {
    if (!obj || typeof obj !== 'object' || !Array.isArray(obj.expenses)) throw new Error('形式が違います');
    const d = defaults();
    const st = Object.assign({}, d.settings, obj.settings || {});
    st.catBudgets = Object.assign({}, st.catBudgets || {});
    const expenses = obj.expenses.map((e) => {
      if (!e || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !(Number(e.amt) > 0)) throw new Error('支出のデータが正しくありません');
      return { id: String(e.id), date: e.date, shop: String(e.shop || ''), cat: CATS.indexOf(e.cat) >= 0 ? e.cat : 'その他', amt: Math.round(Number(e.amt)), inc: e.inc !== false, memo: String(e.memo || ''), proj: String(e.proj || ''), items: cleanItems(e.items), place: String(e.place || '').slice(0, 40), who: cleanWho(e.who) };
    });
    const quick = Array.isArray(obj.quick) ? obj.quick.filter((q) => q && Number(q.amt) >= 0).map((q) => ({ id: String(q.id), shop: String(q.shop || ''), cat: CATS.indexOf(q.cat) >= 0 ? q.cat : 'その他', amt: Math.round(Number(q.amt)) })) : d.quick;
    const events = Array.isArray(obj.events) ? obj.events.filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.title).map((e) => ({ id: String(e.id), date: e.date, time: /^\d{2}:\d{2}$/.test(e.time || '') ? e.time : '', title: String(e.title), place: String(e.place || '').slice(0, 40), who: cleanWho(e.who), note: String(e.note || '').slice(0, 500), color: EVCOLORS.some((c) => c[0] === e.color) ? e.color : '', uid: String(e.uid || '').slice(0, 120), kind: e.kind === 'メモ' ? 'メモ' : '予定' })) : [];
    const hito = {}; if (obj.hito && typeof obj.hito === 'object') Object.keys(obj.hito).forEach((k) => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && obj.hito[k]) hito[k] = String(obj.hito[k]).slice(0, 3000); });
    const mkItem = (i) => ({ id: String(i.id), name: String(i.name), qty: Math.max(1, Math.min(9, parseInt(i.qty, 10) || 1)), done: !!i.done });
    let shop = d.shop;
    if (obj.shop && Array.isArray(obj.shop.lists) && obj.shop.lists.length) {
      const lists = obj.shop.lists.map((l) => ({ id: String(l.id), name: String(l.name || 'リスト'), day: /^\d{4}-\d{2}-\d{2}$/.test(l.day || '') ? l.day : '', items: (l.items || []).filter((i) => i && i.name).map(mkItem), arch: (l.arch || []).filter((i) => i && i.name).map(mkItem) }));
      shop = { sel: lists.some((l) => l.id === obj.shop.sel) ? obj.shop.sel : lists[0].id, lists };
    }
    const KINDS = ['balance', 'limit', 'net'];
    const projects = Array.isArray(obj.projects) ? obj.projects.filter((p) => p && p.name).map((p) => ({ id: String(p.id), name: String(p.name), purpose: String(p.purpose || ''), kind: KINDS.indexOf(p.kind) >= 0 ? p.kind : 'balance', goal: Math.max(0, Math.round(Number(p.goal) || 0)), initial: Math.round(Number(p.initial) || 0), icon: String(p.icon || 'wallet'), color: /^#[0-9A-Fa-f]{6}$/.test(p.color || '') ? p.color : '#1F3A56', records: (p.records || []).filter((r) => r && Number(r.amt) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(r.date)).map((r) => ({ id: String(r.id), type: r.type === 'in' ? 'in' : 'out', amt: Math.round(Number(r.amt)), date: r.date, memo: String(r.memo || ''), src: String(r.src || ''), tag: String(r.tag || '').slice(0, 12), book: r.type === 'in' && !!r.book })), tags: cleanTags(p.tags), period: ['month', 'week'].indexOf(p.period) >= 0 ? p.period : '', auto: { on: !!(p.auto && p.auto.on), cats: ((p.auto && p.auto.cats) || []).filter((c) => CATS.indexOf(c) >= 0), from: p.auto && /^\d{4}-\d{2}-\d{2}$/.test(p.auto.from || '') ? p.auto.from : '', skip: ((p.auto && p.auto.skip) || []).map(String).slice(0, 500), add: ((p.auto && p.auto.add) || []).map(String).slice(0, 500) } })) : [];
    const learn = { alias: {}, total: {} };
    ['alias', 'total'].forEach((k) => { const src = obj.learn && obj.learn[k]; if (src && typeof src === 'object') Object.keys(src).slice(0, 300).forEach((a) => { if (a && src[a]) learn[k][String(a).slice(0, 40)] = String(src[a]).slice(0, 40); }); });
    const people = cleanWho(obj.people);
    const photos = Array.isArray(obj.photos) ? obj.photos.filter((p) => p && p.id && /^\d{4}-\d{2}-\d{2}$/.test(p.date)).slice(0, 3000).map((p) => ({ id: String(p.id), date: p.date, time: /^\d{2}:\d{2}$/.test(p.time || '') ? p.time : '' })) : [];
    const dmeta = {}; if (obj.dmeta && typeof obj.dmeta === 'object') Object.keys(obj.dmeta).forEach((k) => { const m = obj.dmeta[k]; if (/^\d{4}-\d{2}-\d{2}$/.test(k) && m) { const mood = Math.max(0, Math.min(5, parseInt(m.mood, 10) || 0)), wx = ['sun', 'cloud', 'rain', 'snow'].indexOf(m.wx) >= 0 ? m.wx : ''; if (mood || wx) dmeta[k] = { mood, wx }; } });
    const recurring = Array.isArray(obj.recurring) ? obj.recurring.filter((r) => r && r.shop && Number(r.amt) > 0).slice(0, 30).map((r) => ({ id: String(r.id), shop: String(r.shop).slice(0, 30), cat: CATS.indexOf(r.cat) >= 0 ? r.cat : 'その他', amt: Math.round(Number(r.amt)), day: Math.max(1, Math.min(31, parseInt(r.day, 10) || 1)), start: /^\d{4}-\d{2}$/.test(r.start || '') ? r.start : '', last: /^\d{4}-\d{2}$/.test(r.last || '') ? r.last : '' })) : [];
    return { v: 2, settings: st, expenses, quick, events, hito, shop, projects, learn, people, photos, recurring, dmeta };
  }

  const AISLES = ['野菜・果物', '肉・魚', '乳製品・卵', 'パン・主食', '飲み物', '日用品', 'その他'];
  const AMAP = [
    ['乳製品・卵', ['牛乳', '卵', 'たまご', 'ヨーグルト', 'チーズ', 'バター', '豆乳']],
    ['パン・主食', ['パン', '米', 'ごはん', '麺', 'パスタ', 'うどん', 'そば', 'シリアル', 'もち']],
    ['野菜・果物', ['野菜', 'キャベツ', 'トマト', 'きゅうり', 'にんじん', '人参', '玉ねぎ', 'たまねぎ', 'じゃがいも', 'バナナ', 'りんご', 'みかん', '果物', 'ねぎ', 'レタス', 'ほうれん草', 'もやし', 'いちご', 'ぶどう', 'レモン', 'なす', 'ピーマン']],
    ['肉・魚', ['肉', '豚', '鶏', 'ひき肉', 'ハム', 'ソーセージ', 'ベーコン', '魚', '鮭', 'さば', 'まぐろ', '刺身', 'えび', 'いか']],
    ['飲み物', ['水', 'お茶', 'ジュース', 'コーヒー', 'ビール', '酒', 'ワイン', '炭酸', '麦茶']],
    ['日用品', ['トイレットペーパー', 'ティッシュ', '洗剤', 'シャンプー', 'リンス', '歯磨き', '歯ブラシ', 'ラップ', 'ゴミ袋', '石鹸', 'せっけん', '柔軟剤', 'スポンジ', 'マスク']],
  ];
  function aisleOf(name) { for (const [a, ks] of AMAP) if (ks.some((k) => name.indexOf(k) >= 0)) return a; return 'その他'; }
  const shopLeft = (l) => l.items.filter((i) => !i.done).length;
  function shopGroups(l) {
    return AISLES.map((a) => { const its = l.items.filter((i) => aisleOf(i.name) === a); return { aisle: a, items: its, left: its.filter((i) => !i.done).length, total: its.length }; }).filter((g) => g.total > 0);
  }
  function addShopItem(l, name, qty) {
    name = name.trim(); qty = Math.max(1, Math.min(9, qty || 1)); if (!name) return '';
    const ex = l.items.find((i) => i.name === name);
    if (ex) { if (ex.done) { ex.done = false; ex.qty = qty; return name + 'を未購入に戻しました'; } ex.qty = Math.min(9, ex.qty + qty); return name + 'を ×' + ex.qty + ' にしました'; }
    l.items.push({ id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, qty, done: false });
    return '';
  }
  const heatOf = (tot) => (tot >= 6000 ? 4 : tot >= 3000 ? 3 : tot >= 1500 ? 2 : tot > 0 ? 1 : 0);
  const dowName = (s) => '日月火水木金土'[parse(s).getDay()];
  const dayLabel = (s) => parse(s).getDate() + '日（' + dowName(s) + '）';
  function shopDayChip(k, t) {
    const d = parse(t);
    if (k === 'today') return t;
    if (k === 'tomorrow') return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
    if (k === 'weekend') { const add = (6 - d.getDay() + 7) % 7; return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + add)); }
    return '';
  }
  function catRank(expenses, m) {
    const ct = catTotals(expenses, m), pm = catTotals(expenses, addMonths(m, -1));
    const total = sum(Object.values(ct));
    return Object.keys(ct).sort((a, b) => ct[b] - ct[a]).map((c) => ({ name: c, amt: ct[c], pct: total ? Math.round(ct[c] / total * 100) : 0, diff: ct[c] - (pm[c] || 0) }));
  }
  const PALETTE = ['#1F3A56', '#4F6D91', '#7C95B3', '#9DB3CC', '#C2693A', '#E3B48F', '#5C8A6B', '#A98BBF', '#8A8F98'];
  function donutCSS(rank, total) {
    if (!total) return 'conic-gradient(var(--soft) 0 100%)';
    let acc = 0; const parts = rank.map((r, i) => { const a = acc / total * 100; acc += r.amt; return PALETTE[i % PALETTE.length] + ' ' + a + '% ' + (acc / total * 100) + '%'; });
    return 'conic-gradient(' + parts.join(',') + ')';
  }
  function monthSeries(expenses, endM, n) { const out = []; for (let i = n - 1; i >= 0; i--) { const m = addMonths(endM, -i); out.push({ m, tot: monthTotal(expenses, m) }); } return out; }
  function dowTotals(expenses, m) {
    const tot = [0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0]; const seen = {};
    expenses.filter((e) => ym(e.date) === m && counted(e)).forEach((e) => { const w = parse(e.date).getDay(); tot[w] += e.amt; seen[e.date] = w; });
    Object.keys(seen).forEach((k) => { cnt[seen[k]]++; });
    return tot.map((x, i) => ({ dow: '日月火水木金土'[i], tot: x, days: cnt[i], avg: cnt[i] ? Math.round(x / cnt[i]) : 0 }));
  }
  function projCalc(p, t) {
    const rr = p.kind === 'limit' ? projWindow(p, t) : p.records;
    const inn = sum(rr.filter((r) => r.type === 'in').map((r) => r.amt)), out = sum(rr.filter((r) => r.type === 'out').map((r) => r.amt));
    const balance = p.initial + inn - out, net = inn - out;
    let main, label, pct = null, note, used = out - inn;
    if (p.kind === 'balance') { main = balance; label = '現在残高'; if (p.goal > 0) { pct = Math.min(100, Math.round(balance / p.goal * 100)); note = balance >= p.goal ? '目標に届きました' : 'あと ' + yen(p.goal - balance) + ' で目標'; } else note = '目標は未設定'; }
    else if (p.kind === 'limit') {
      const u = out - inn; used = u;
      if (p.goal > 0) { main = p.goal - u; label = (p.period === 'month' ? '今月の' : p.period === 'week' ? '今週の' : '') + '残り'; pct = Math.max(0, Math.min(100, Math.round(u / p.goal * 100))); note = yen(p.goal) + ' のうち 使用 ' + yen(Math.max(0, u)) + (u < 0 ? '・勝ち分 +' + yen(-u) : '') + (u > p.goal ? '（予算を ' + yen(u - p.goal) + ' 超過）' : ''); }
      else { main = Math.max(0, u); label = (p.period === 'month' ? '今月の' : p.period === 'week' ? '今週の' : '') + '使用額'; note = u < 0 ? '勝ち分 +' + yen(-u) : '予算は未設定'; }
    }
    else { main = net; label = '累計収支'; note = out > 0 ? '回収率 ' + Math.round(inn / out * 100) + '%' : '記録がありません'; }
    const text = p.kind === 'net' ? (net > 0 ? '勝ち ' + num(net) + '円' : net < 0 ? '負け ' + num(-net) + '円' : '0円') : p.kind === 'balance' && main < 0 ? '不足 ' + num(-main) + '円' : p.kind === 'limit' && p.goal > 0 && main < 0 ? '予算超過 ' + num(-main) + '円' : num(main) + '円';
    return { inn, out, balance, net, main, label, pct, note, text, used };
  }
  function projSeries(p) {
    const rs = p.records.slice().sort((a, b) => a.date.localeCompare(b.date)); let v = p.kind === 'balance' ? p.initial : 0; const pts = [v];
    rs.forEach((r) => { v += (p.kind === 'limit' ? (r.type === 'out' ? r.amt : -r.amt) : (r.type === 'in' ? r.amt : -r.amt)); pts.push(v); });
    return pts;
  }

  const CATKEY = [['交通費', /電車|JR|地下鉄|バス|タクシー|Suica|PASMO|駅|ガソリン/], ['医療', /薬局|病院|クリニック|歯科|医院/], ['日用品', /ドラッグ|ダイソー|セリア|ニトリ|ホームセンター|無印/], ['娯楽', /映画|カラオケ|ゲーム|ボウリング/], ['趣味', /書店|本屋|ブックオフ|楽器|模型/], ['旅行', /ホテル|旅館|航空|ANA|JAL|新幹線|宿/], ['買い物', /ユニクロ|GU|アマゾン|Amazon|楽天|百貨店|ZARA/], ['食費', /スーパー|マート|ストア|コンビニ|セブン|ローソン|ファミリーマート|ファミマ|カフェ|珈琲|コーヒー|スターバックス|ドトール|マクドナルド|吉野家|すき家|松屋|食堂|レストラン|ラーメン|弁当|パン|イオン|ライフ|業務スーパー|サイゼリヤ|ガスト/]];
  function guessCat(shop, expenses) {
    const prev = (expenses || []).slice().reverse().find((e) => e.shop && e.shop === shop);
    if (prev) return prev.cat;
    for (const k of CATKEY) if (k[1].test(shop)) return k[0];
    return 'その他';
  }
  const z2h = (t) => t.replace(/[０-９．，／：]/g, (c) => '０１２３４５６７８９．，／：'.indexOf(c) < 10 ? String('０１２３４５６７８９'.indexOf(c)) : ({ '．': '.', '，': ',', '／': '/', '：': ':' })[c]);
  function findDate(line, todayStr) {
    const t = parse(todayStr); let m;
    if ((m = line.match(/(20\d{2})\s*[\/.\-年]\s*(\d{1,2})\s*[\/.\-月]\s*(\d{1,2})/))) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    if ((m = line.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/)) || (m = line.match(/(?:^|[^\d])(\d{1,2})\/(\d{1,2})(?:[^\d\/]|$)/))) {
      if (+m[1] < 1 || +m[1] > 12 || +m[2] < 1 || +m[2] > 31) return '';
      let y = t.getFullYear(); const d = y + '-' + pad(+m[1]) + '-' + pad(+m[2]); if (d > todayStr) y--;
      return y + '-' + pad(+m[1]) + '-' + pad(+m[2]);
    }
    return '';
  }
  function yenIn(line) {
    const out = []; const re = /(?:[¥￥]\s*([\d,]+)|([\d,]{1,9})\s*円)/g; let m;
    while ((m = re.exec(line))) { const n = parseInt((m[1] || m[2]).replace(/,/g, ''), 10); if (n > 0) out.push(n); }
    return out;
  }

  const TOTALKEY = /(合計|お買上|お会計|ご請求|請求額|お支払|総額|税込)/;
  function chainKey(shop) { const t = String(shop || '').trim().split(/[\s　]+/); return t.length >= 2 && /店$/.test(t[t.length - 1]) ? t.slice(0, -1).join(' ') : t.join(' '); }
  function canonShop(raw, learn) { const a = (learn && learn.alias) || {}; return a[raw] || a[chainKey(raw)] || ''; }
  function applyLearn(rows, learn, expenses) {
    rows.forEach((r) => { r.raw = r.raw !== undefined ? r.raw : r.shop; const c = canonShop(r.raw, learn); if (c) { r.shop = c; r.learned = true; } else if (!r.learned) { const k = chainKey(r.raw); if (k && k !== r.raw && (expenses || []).some((e) => e.shop === k)) r.shop = k; } r.cat = guessCat(r.shop, expenses); r.dup = (expenses || []).some((e) => e.date === r.date && e.amt === r.amt && (!r.shop || e.shop === r.shop)); });
    return rows;
  }
  // 登録した内容から、店ごとの直し方を覚える。覚えたことの一覧を返す
  function learnFrom(learn, rows, text) {
    const notes = []; const lines = z2h(String(text || '')).split(/\r?\n/).map((l) => l.trim());
    rows.forEach((r) => {
      const shop = (r.shop || '').trim(); if (!shop) return;
      if (r.raw && r.raw !== shop && learn.alias[r.raw] !== shop) { learn.alias[r.raw] = shop; notes.push(shop); const k = chainKey(r.raw); if (k !== r.raw) learn.alias[k] = shop; }
      else if (r.raw && r.raw === shop && chainKey(shop) !== shop && !learn.alias[shop]) { learn.alias[shop] = chainKey(shop); notes.push(chainKey(shop)); }
      if (rows.length === 1 && r.amt > 0) {
        const fmt = [String(r.amt), r.amt.toLocaleString('en-US')];
        const hit = lines.find((l) => fmt.some((f) => new RegExp('(^|[^\\d,])' + f.replace(',', ',') + '([^\\d,]|$)').test(l)) && TOTALKEY.test(l));
        const label = hit && hit.match(TOTALKEY)[1];
        const key = canonShop(r.raw || shop, learn) || shop;
        if (label && learn.total[key] !== label) { learn.total[key] = label; if (notes.indexOf(key) < 0) notes.push(key); }
      }
    });
    return notes;
  }
  const NOITEM = /(合計|小計|税|お預|お釣|釣|ポイント|対象|現金|クレジット|カード|電話|TEL|領収|レシート|レジ|責任|No\.?\s*\d|担当|割引|値引|クーポン|点数|ありがとう|お買上|お会計|支払|発行|登録番号|番号|:|\d{4}[\/年])/i;
  // レシートの文字から「商品名 金額」を拾う（店名の行より後、小計・合計の行より前）
  function findItems(lines, shop) {
    let from = shop ? lines.indexOf(shop) + 1 : 0, to = lines.length;
    for (let i = from; i < lines.length; i++) if (/小計|合計/.test(lines[i])) { to = i; break; }
    const out = []; let pend = '';
    for (let i = from; i < to; i++) {
      let l = lines[i].replace(/^[*＊※◎●・\s]+/, '').replace(/[軽Ｒ※]$/, '').trim();
      if (!l || NOITEM.test(l)) { pend = ''; continue; }
      const m = l.match(/^(.*?)[\s　]*[¥￥]?\s*([\d,]{2,7})\s*円?$/);
      if (m && m[1] && /[^\d\s,¥￥×x@.]/.test(m[1]) && !/^[\d\s,.×x@]+$/.test(m[1])) { out.push({ n: m[1].trim(), p: parseInt(m[2].replace(/,/g, ''), 10) }); pend = ''; continue; }
      if (/^[¥￥\d,\s]+$/.test(l) || /^\d+\s*[コ個点]/.test(l) || /[×x@]\s*[\d,]+/.test(l)) { if (pend) { const n = parseInt((l.match(/([\d,]+)\s*円?$/) || [])[1] && l.match(/([\d,]+)\s*円?$/)[1].replace(/,/g, ''), 10) || 0; out.push({ n: pend, p: n }); pend = ''; } continue; }
      if (l.length <= 30 && /[^\d\s¥￥,.\-]/.test(l)) pend = l;
    }
    return cleanItems(out);
  }
  function parseReceipt(raw, todayStr, expenses, learn) {
    const lines = z2h(String(raw || '')).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rows = [];
    // 利用明細（1行に 日付＋店名＋金額）が複数あれば、1行1件
    const multi = lines.filter((l) => findDate(l, todayStr) && yenIn(l).length && l.replace(/[\d\/\-.:年月日¥￥,円\s]/g, '').length >= 2);
    if (multi.length >= 2) {
      multi.forEach((l) => { const a = yenIn(l); const shop = l.replace(/20\d{2}[\/.\-年]\s*\d{1,2}[\/.\-月]\s*\d{1,2}日?|\d{1,2}月\d{1,2}日|\d{1,2}\/\d{1,2}|[¥￥]\s*[\d,]+|[\d,]+\s*円|\d{1,2}:\d{2}/g, '').replace(/\s+/g, ' ').trim(); rows.push({ date: findDate(l, todayStr), shop, amt: a[a.length - 1] }); });
    } else {
      let date = ''; for (const l of lines) { date = findDate(l, todayStr); if (date) break; }
      let amt = 0;
      const key = /(合計|お買上|お会計|ご請求|請求額|お支払|総額|税込)/;
      for (let i = lines.length - 1; i >= 0 && !amt; i--) {
        if (/小計|お預|お釣|釣銭|ポイント|対象/.test(lines[i]) && !/合計/.test(lines[i])) continue;
        if (key.test(lines[i])) { const a = yenIn(lines[i]); if (a.length) amt = a[a.length - 1]; else if (lines[i + 1]) { const b = yenIn(lines[i + 1]); if (b.length) amt = b[0]; else { const n = parseInt(lines[i + 1].replace(/[^\d]/g, ''), 10); if (n > 0 && /^[¥￥\d,\s]+$/.test(lines[i + 1])) amt = n; } } }
      }
      if (!amt) { const all = []; lines.forEach((l) => yenIn(l).forEach((n) => all.push(n))); if (all.length) amt = Math.max.apply(null, all); }
      const shop = (lines.find((l) => !/^[\d\s\-\/:.,¥￥円]+$/.test(l) && !/領収|レシート|電話|TEL|〒|http/i.test(l) && l.length <= 30) || '').replace(/\s+/g, ' ');
      const lab = learn && learn.total && (learn.total[canonShop(shop, learn) || shop] || learn.total[chainKey(shop)]);
      if (lab) { const hl = lines.find((l) => l.indexOf(lab) >= 0 && yenIn(l).length); if (hl) { const a = yenIn(hl); amt = a[a.length - 1]; } else { const i = lines.findIndex((l) => l.indexOf(lab) >= 0); if (i >= 0 && lines[i + 1] && /^[¥￥\d,\s]+$/.test(lines[i + 1])) { const n = parseInt(lines[i + 1].replace(/[^\d]/g, ''), 10); if (n > 0) amt = n; } } }
      if (amt) rows.push({ date: date || todayStr, shop, amt, items: findItems(lines, shop) });
    }
    applyLearn(rows, learn, expenses);
    return { rows, lines };
  }
  // カレンダーファイル（.ics）から予定を取り出す。日時はこの端末の時刻に直す
  function parseIcs(text) {
    const src = String(text || '').replace(/\r?\n[ \t]/g, '');
    const out = []; const blocks = src.split(/BEGIN:VEVENT/i).slice(1);
    const un = (v) => String(v || '').replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
    blocks.forEach((b) => {
      b = b.split(/END:VEVENT/i)[0]; const p = {};
      b.split(/\r?\n/).forEach((l) => { const m = l.match(/^([A-Z-]+)((?:;[^:]*)?):(.*)$/i); if (m && !p[m[1].toUpperCase()]) p[m[1].toUpperCase()] = { par: m[2] || '', v: m[3] }; });
      const ds = p.DTSTART; if (!ds) return;
      const m = ds.v.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/); if (!m) return;
      let date = m[1] + '-' + m[2] + '-' + m[3], time = '';
      if (m[4] !== undefined) {
        if (m[7]) { const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])); date = ymd(d); time = pad(d.getHours()) + ':' + pad(d.getMinutes()); }
        else time = m[4] + ':' + m[5];
      }
      let title = un(p.SUMMARY && p.SUMMARY.v).normalize('NFKC'); if (!title) return;
      // Jリーグのカレンダー形式「[Ｊ１]:[H]VS名古屋 [キックオフ時間]14:00」を読みやすくする
      const jm = title.match(/^\[(.+?)\]:\[([HA])\]\s*VS\s*(.+?)(?:\s*\[キックオフ時間\].*)?$/i);
      if (jm) title = jm[3].trim() + '戦（' + jm[1] + '・' + (jm[2].toUpperCase() === 'H' ? 'ホーム' : 'アウェイ') + '）';
      out.push({ uid: un(p.UID && p.UID.v), date, time, title: title.slice(0, 80), place: un(p.LOCATION && p.LOCATION.v).normalize('NFKC').slice(0, 40) });
    });
    return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }
  // ウェブページからコピーした文字から、予定（日付・時刻・内容・場所）を拾う
  const PLACEWORD = /(スタジアム|ホール|アリーナ|会館|劇場|ドーム|センター|公園|会場|ミュージアム|美術館|博物館|体育館|競技場|駅)/;
  function parseEventsText(raw, todayStr) {
    const lines = z2h(String(raw || '')).split(/\r?\n/).map((l) => l.replace(/[\s　]+/g, ' ').trim()).filter(Boolean);
    const tre = /(?:^|[^\d])(\d{1,2}):(\d{2})(?!\d)|(\d{1,2})時(?:(\d{1,2})分?)?/;
    const timeOf = (l) => { const m = l.match(tre); if (!m) return ''; const h = +(m[1] || m[3]), mi = +(m[2] || m[4] || 0); return h < 24 && mi < 60 ? pad(h) + ':' + pad(mi) : ''; };
    const strip = (l) => l.replace(/20\d{2}\s*[\/.\-年]\s*\d{1,2}\s*[\/.\-月]\s*\d{1,2}日?|\d{1,2}\s*月\s*\d{1,2}\s*日|(?:^|[^\d])\d{1,2}\/\d{1,2}(?![\d\/])|\d{1,2}:\d{2}|\d{1,2}時(?:\d{1,2}分?)?/g, ' ').replace(/[（(][月火水木金土日祝・\/]+[)）]|[月火水木金土日]曜日?/g, ' ').replace(/^(開催日|日時|日程|開演|開始|開場|キックオフ|KO|日付)[:：\s]*/g, '').replace(/[～〜~\-–]+\s*$/g, '').replace(/\s+/g, ' ').trim();
    const idx = []; lines.forEach((l, i) => { if (findDate(l, todayStr)) idx.push(i); });
    const out = []; const seen = {};
    const pageTitle = (lines.find((l) => l.length >= 3 && l.length <= 40 && !findDate(l, todayStr) && !/^(会場|場所|開催)/.test(l)) || '').slice(0, 60);
    idx.forEach((i, k) => {
      const end = k + 1 < idx.length ? idx[k + 1] : Math.min(lines.length, i + 6);
      const block = lines.slice(i, end);
      let date = findDate(lines[i], todayStr);
      if (!/20\d{2}/.test(lines[i]) && date < ymd(new Date(parse(todayStr).getTime() - 60 * 86400000))) date = (+date.slice(0, 4) + 1) + date.slice(4);
      let time = '';
      for (const l of block) { const m = l.match(/(?:開演|開始|キックオフ|KO|スタート)\D{0,4}(\d{1,2}[:時]\d{0,2})/); if (m) { time = timeOf(m[1] + (/時$/.test(m[1]) ? '' : '')); if (time) break; } }
      if (!time) time = timeOf(lines[i]);
      if (!time) for (const l of block) { if (!/開場|受付/.test(l)) { const t = timeOf(l); if (t) { time = t; break; } } }
      let place = '';
      for (const l of block) { const m = l.match(/^(?:会場|場所|開催場所|開催地|Place|@|＠)[:：\s]*(.+)$/i); if (m) { place = m[1].trim(); break; } }
      if (!place) for (const l of block.slice(1)) { if (PLACEWORD.test(l) && l.length <= 30 && !findDate(l, todayStr)) { place = l; break; } }
      let title = strip(lines[i]);
      if (title.length < 2 || /^(会場|場所)/.test(title)) { title = ''; for (const l of block.slice(1)) { const t = strip(l); if (t.length >= 2 && !/^(会場|場所|開催場所|開催地|チケット|料金|入場)/.test(t) && !/開場|開演|開始|受付|チケット|料金/.test(l) && l !== place) { title = t; break; } } }
      if (!title) title = pageTitle;
      if (!title) return;
      title = title.slice(0, 60);
      const key = date + '|' + time + '|' + title; if (seen[key]) return; seen[key] = 1;
      out.push({ uid: '', date, time, title, place: place.slice(0, 40) });
    });
    return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }
  // 写真の撮影日時（JPEGのExif）。読めなければ空文字。例 '2026-11-29 14:05'
  function exifDate(buf) {
    try {
      const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return '';
      let o = 2;
      while (o + 4 < v.byteLength) {
        const m = v.getUint16(o); if ((m & 0xFF00) !== 0xFF00) return '';
        const len = v.getUint16(o + 2);
        if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
          const t = o + 10, le = v.getUint16(t) === 0x4949, g16 = (p) => v.getUint16(p, le), g32 = (p) => v.getUint32(p, le);
          const ifd0 = t + g32(t + 4); let ptr = 0; const n = g16(ifd0);
          for (let i = 0; i < n; i++) { const e = ifd0 + 2 + i * 12; if (g16(e) === 0x8769) ptr = g32(e + 8); }
          if (!ptr) return '';
          const ifd = t + ptr, n2 = g16(ifd);
          for (let i = 0; i < n2; i++) {
            const e = ifd + 2 + i * 12, tag = g16(e);
            if (tag === 0x9003 || tag === 0x9004) {
              const off = t + g32(e + 8); let s = ''; for (let k = 0; k < 19; k++) s += String.fromCharCode(v.getUint8(off + k));
              const mm = s.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/); return mm && mm[1] !== '0000' ? mm[1] + '-' + mm[2] + '-' + mm[3] + ' ' + mm[4] + ':' + mm[5] : '';
            }
          }
          return '';
        }
        o += 2 + len;
      }
    } catch (e) { /* 読めなければ空 */ }
    return '';
  }
  function matchShopItems(lines, list) {
    return (list ? list.items : []).filter((it) => !it.done && lines.some((l) => l.indexOf(it.name) >= 0));
  }
  function dayInfo(data, date) {
    const ex = data.expenses.filter((e) => e.date === date);
    const evs = data.events.filter((e) => e.date === date).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const shops = data.shop.lists.filter((l) => l.day === date && shopLeft(l) > 0);
    return { total: sum(ex.filter(counted).map((e) => e.amt)), exps: ex, evs, shops, hito: data.hito[date] || '', mood: ((data.dmeta || {})[date] || {}).mood || 0, wx: ((data.dmeta || {})[date] || {}).wx || '', photos: (data.photos || []).filter((p) => p.date === date).sort((a, b) => (a.time || '99').localeCompare(b.time || '99') || a.id.localeCompare(b.id)) };
  }
  // プロジェクトの勝ち分（家計簿に加算する入金）の月合計
  function bookWins(projects, m) { const items = []; let tot = 0; (projects || []).forEach((p) => p.records.forEach((r) => { if (r.book && r.type === 'in' && ym(r.date) === m) { tot += r.amt; items.push({ proj: p.name, amt: r.amt, date: r.date }); } })); return { tot, items }; }
  // ---- 追加機能：定期支出・送金除外・振り返り・今日の残り・バックアップ通知 ----
  const isTransferShop = (s) => /送金|チャージ|入金|受け取り|受取|引き出し|引出|出金|ポイント運用|ATM/.test(String(s || ''));
  function dueRecurring(data, todayStr) {
    const out = [], tm = ym(todayStr), have = {}; data.expenses.forEach((e) => { have[e.id] = 1; });
    (data.recurring || []).forEach((r) => {
      let [y, mo] = (r.last ? nextYm(r.last) : (r.start || tm)).split('-').map(Number), guard = 0;
      while (guard++ < 36) {
        const key = y + '-' + pad(mo); if (key > tm) break;
        const dim = new Date(y, mo, 0).getDate(), date = key + '-' + pad(Math.min(r.day, dim)), id = 'rc_' + r.id + '_' + key;
        if (date <= todayStr) { if (!have[id]) out.push({ rid: r.id, ym: key, e: { id, date, shop: r.shop, cat: r.cat, amt: r.amt, inc: true, memo: '定期支出', proj: '', items: [], place: '', who: [] } }); } else break;
        mo++; if (mo > 12) { mo = 1; y++; }
      }
    });
    return out;
  }
  function nextYm(k) { let [y, m] = k.split('-').map(Number); m++; if (m > 12) { m = 1; y++; } return y + '-' + pad(m); }
  function todayLeft(total, budget, todayStr) { const d = parse(todayStr), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), days = dim - d.getDate() + 1; return { days, left: budget - total, per: Math.floor((budget - total) / days) }; }
  function backupDue(data, todayStr) {
    const n = data.expenses.length, lb = data.settings.lastBackup;
    if (!lb) return n >= 5 ? 'まだバックアップがありません' : '';
    const diff = Math.round((parse(todayStr) - parse(lb)) / 86400000);
    return diff >= 14 && n > 0 ? diff + '日間バックアップしていません' : '';
  }
  function reviewData(data, m) {
    const E = data.expenses.filter((e) => ym(e.date) === m && counted(e)), total = sum(E.map((e) => e.amt));
    const [y, mo] = m.split('-').map(Number), pm = mo === 1 ? (y - 1) + '-12' : y + '-' + pad(mo - 1), prev = monthTotal(data.expenses, pm);
    const cat = {}, shop = {}, days = {}; E.forEach((e) => { cat[e.cat] = (cat[e.cat] || 0) + e.amt; if (e.shop) shop[e.shop] = (shop[e.shop] || 0) + e.amt; days[e.date] = 1; });
    const top = (o) => Object.keys(o).map((k) => [k, o[k]]).sort((a, b) => b[1] - a[1]);
    const big = E.slice().sort((a, b) => b.amt - a.amt)[0] || null;
    return { total, prev, cats: top(cat).slice(0, 3), shops: top(shop).slice(0, 3), days: Object.keys(days).length, count: E.length, big, wins: bookWins(data.projects, m).tot, budget: data.settings.budgetOn ? data.settings.budget : 0 };
  }
  // 家計簿の支出のうち、選んだカテゴリーだけを、プロジェクトの出金として自動で数える
  // 1件ずつ：選んだカテゴリーは入る（外したものを除く）。選ばなかったカテゴリーでも、足したものは入る
  const autoIn = (p, e) => counted(e) && e.proj !== p.id && (!p.auto.from || e.date >= p.auto.from) && ((p.auto.cats.indexOf(e.cat) >= 0 && p.auto.skip.indexOf(e.id) < 0) || p.auto.add.indexOf(e.id) >= 0);
  function projAutoList(p, expenses) { return (expenses || []).filter((e) => counted(e) && e.proj !== p.id && (!p.auto.from || e.date >= p.auto.from)).map((e) => ({ e, on: autoIn(p, e) })).sort((a, b) => (b.e.date + b.e.id).localeCompare(a.e.date + a.e.id)); }
  function projAuto(p, expenses) {
    if (!p.auto || !p.auto.on) return [];
    return (expenses || []).filter((e) => autoIn(p, e)).map((e) => ({ id: 'a_' + e.id, type: 'out', amt: e.amt, date: e.date, memo: e.shop || e.cat, src: e.id, tag: '', auto: true, cat: e.cat }));
  }
  function projAutoLeft(p, expenses) {
    const o = {}; (expenses || []).filter((e) => counted(e) && (!p.auto.from || e.date >= p.auto.from) && !autoIn(p, e) && e.proj !== p.id).forEach((e) => { o[e.cat] = (o[e.cat] || 0) + e.amt; });
    return o;
  }
  root.Core = { autoIn, projAutoList, projAuto, projAutoLeft, isTransferShop, dueRecurring, todayLeft, backupDue, reviewData, bookWins, exifDate, EVCOLORS, projWindow, tagTotals, cleanTags, whoTotals, cleanWho, parseEventsText, parseIcs, cleanItems, itemsToText, textToItems, findItems, chainKey, canonShop, applyLearn, learnFrom, parseReceipt, guessCat, matchShopItems, sum, AISLES, aisleOf, shopLeft, shopGroups, addShopItem, heatOf, dowName, dayLabel, shopDayChip, catRank, PALETTE, donutCSS, monthSeries, dowTotals, projCalc, projSeries, dayInfo, CATS, pad, ymd, parse, ym, num, yen, counted, addMonths, daysIn, monthTotal, catTotals, weekBars, forecast, budgetState, compareLastMonth, defaults, homeNote, normalize };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
