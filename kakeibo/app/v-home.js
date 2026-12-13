(function () {
  'use strict';
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, IC = K.IC, today = K.today, st = K.st;
  Object.assign(S, { hscreen: null, hMonth: C.ym(today()), hCat: 'all', hSort: 'date', form: null, confirmWipe: false });
  S.data = K.q.get('seed') ? (K.seed ? K.seed() : K.load()) : K.load();

  const dateText = () => { const d = C.parse(today()); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + '日月火水木金土'[d.getDay()] + '曜日'; };
  const projOf = (id) => S.data.projects.find((p) => p.id === id);

  // ---------- ホーム ----------
  function homeList() {
    return S.data.shop.lists.filter((l) => C.shopLeft(l) > 0).sort((a, b) => (a.day || '9999').localeCompare(b.day || '9999'))[0];
  }
  K.homeList = homeList;
  function shopStripText(l) {
    const names = l.items.filter((x) => !x.done).map((x) => x.name);
    return names.slice(0, 3).join('、') + (names.length > 3 ? ' ほか' + (names.length - 3) + '件' : '') + (l.day ? '（' + C.dayLabel(l.day) + '）' : '');
  }
  function homeScreen() {
    const E = S.data.expenses, t = today(), m = C.ym(t), total = C.monthTotal(E, m), s = st();
    const bs = s.budgetOn ? C.budgetState(total, s.budget, s.warnAt) : 'none';
    const barCol = bs === 'warn' ? 'var(--warn)' : bs === 'over' ? 'var(--over)' : '#fff';
    const rate = s.budgetOn && s.budget ? Math.min(100, Math.round(total / s.budget * 100)) : 0;
    const sub2 = s.budgetOn
      ? '<div class="track"><i style="width:' + rate + '%;background:' + barCol + '"></i></div><div style="display:flex;justify-content:space-between;font-size:14px;margin-top:4px"><span style="font-weight:500">' + (total > s.budget ? '超過 ' + C.num(total - s.budget) : '残り ' + C.num(s.budget - total)) + '円</span><span style="color:var(--onHeadSub)">予算 ' + C.num(s.budget) + '円</span></div>'
      : '<div style="font-size:14px;color:var(--onHeadSub);margin-top:2px">月末の見込み ' + C.num(E.length ? C.forecast(total, t) : 0) + '円</div>';
    const bw = C.bookWins(S.data.projects, m), winLine = bw.tot > 0 ? '<div style="font-size:14px;color:var(--onHeadSub);margin-top:2px">勝ち分 +' + C.num(bw.tot) + '円 → 実質 <b style="color:#fff">' + C.num(total - bw.tot) + '円</b></div>' : '';
    const head = '<div class="hd"><div class="row"><div class="sub">' + dateText() + '</div><button class="iconbtn" data-act="open" data-sheet="set" aria-label="設定">' + IC.gear + '</button></div><div class="sub">今月の支出</div><div class="big">' + C.num(total) + '<small>円</small></div>' + winLine + sub2 + '</div>';
    const left = S.data.shop.lists.reduce((a, l) => a + C.shopLeft(l), 0);
    const grid = '<div class="card grid4"><button class="tile main" data-act="rec"><span class="ic">' + IC.plus + '</span>記録</button><button class="tile" data-act="openShop" aria-label="買い出し"><span class="ic">' + IC.cart + (left ? '<span class="badge">' + left + '</span>' : '') + '</span>買い出し</button><button class="tile" data-act="open" data-sheet="imp"><span class="ic">' + IC.receipt + '</span>取り込み</button><button class="tile" data-act="hist"><span class="ic">' + IC.list + '</span>履歴</button></div>';
    const hl = homeList();
    const strip = hl ? '<button class="card strip" data-act="openShop"><b>買い出し</b><span>' + esc(shopStripText(hl)) + '</span><i>›</i></button>' : '';
    const note = '<div class="note" role="status">' + esc(C.homeNote(S.data, t)) + '</div>';
    const wb = C.weekBars(E, t), mx = Math.max.apply(null, wb.map((b) => b.tot).concat([1]));
    const week = '<div><div class="h2"><span>この1週間</span><button class="link" data-act="tab" data-t="ana">分析 ›</button></div><button class="card week" data-act="hist" style="width:100%">' + wb.map((b) => '<div>' + (b.tot > 0 ? '<i style="height:' + Math.max(8, Math.round(b.tot / mx * 52)) + 'px;' + (b.today ? 'outline:2px solid var(--navy)' : '') + '"></i>' : (b.today ? '<i style="height:14px;background:none;border:2px solid var(--navy)"></i>' : '<span class="dot"></span>')) + '<span class="' + (b.today ? 't' : '') + '">' + (b.today ? '今日' : b.dow) + '</span></div>').join('') + '</button></div>';
    const di = C.dayInfo(S.data, t);
    const todayRows = di.evs.map((e) => '<div class="row2"><div class="a" style="display:flex;gap:12px"><span style="color:var(--sub);min-width:44px">' + esc(e.time || (e.kind === 'メモ' ? 'メモ' : '')) + '</span><span>' + esc(e.title) + '</span></div></div>').join('') + di.shops.map((l) => '<div class="row2"><div class="a" style="display:flex;gap:12px"><span style="color:var(--sub);min-width:44px">買い出し</span><span>' + esc(l.name) + '（残り' + C.shopLeft(l) + '件）</span></div></div>').join('');
    const plan = '<div><div class="h2"><span>今日の予定</span><button class="link" data-act="tab" data-t="log">ライフログ ›</button></div><button class="card pad" data-act="tab" data-t="log" style="width:100%;text-align:left;display:block">' + (todayRows || '<div class="empty" style="padding:6px 0">今日の予定はありません。</div>') + '</button></div>';
    const recent = E.slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).slice(0, 3);
    const rec = '<div><div class="h2"><span>最近の支出</span><button class="link" data-act="hist">履歴を見る ›</button></div><div class="card pad">' + (recent.length ? recent.map((e) => rowHTML(e, false)).join('') : '<div class="empty">まだ記録がありません。<br>「記録」から、金額だけでも入れてみましょう。</div>') + '</div></div>';
    return '<div class="sc" data-k="home">' + head + (K.homeExtra ? K.homeExtra(total, m, t) : '') + grid + strip + note + week + plan + rec + '</div>';
  }
  function rowHTML(e, actions) {
    const d = C.parse(e.date), pj = e.proj ? projOf(e.proj) : null;
    return '<div class="row2"><div><div class="a">' + esc(e.shop || '手入力') + '</div><div class="b">' + (d.getMonth() + 1) + '/' + d.getDate() + '・' + esc(e.cat) + (pj ? '・' + esc(pj.name) : '') + (e.place ? '・' + esc(e.place) : '') + (e.who && e.who.length ? '・' + esc(e.who.join('、')) + 'と' : '') + (e.inc === false ? '・集計外' : '') + '</div>' + (e.items && e.items.length ? '<div class="b" style="margin-top:2px;white-space:normal">' + esc(e.items.slice(0, 4).map((i) => i.n).join('、') + (e.items.length > 4 ? ' ほか' + (e.items.length - 4) + '点' : '')) + '</div>' : '') + '</div><div class="amt">' + C.num(e.amt) + '円</div>' +
      (actions ? '<div class="acts"><button data-act="edit" data-id="' + e.id + '">編集</button><button data-act="toggleInc" data-id="' + e.id + '">' + (e.inc === false ? '集計に入れる' : '集計から外す') + '</button><button data-act="dup" data-id="' + e.id + '">複製</button><button class="del" data-act="del" data-id="' + e.id + '">削除</button></div>' : '') + '</div>';
  }
  K.rowHTML = rowHTML;

  // ---------- 履歴 ----------
  const hitQ = (e, q) => { const k = q.toLowerCase(); return (e.shop || '').toLowerCase().indexOf(k) >= 0 || (e.memo || '').toLowerCase().indexOf(k) >= 0 || (e.place || '').toLowerCase().indexOf(k) >= 0 || (e.who || []).some((n) => n.toLowerCase().indexOf(k) >= 0) || (e.items || []).some((i) => i.n.toLowerCase().indexOf(k) >= 0); };
  function histRest() {
    const E = S.data.expenses, m = S.hMonth;
    const q = (S.hQ || '').trim();
    let list = q ? E.filter((e) => hitQ(e, q)) : E.filter((e) => C.ym(e.date) === m);
    const cats = C.CATS.filter((c) => list.some((e) => e.cat === c));
    if (S.hCat !== 'all' && cats.indexOf(S.hCat) < 0) S.hCat = 'all';
    if (S.hCat !== 'all') list = list.filter((e) => e.cat === S.hCat);
    list.sort((a, b) => S.hSort === 'amt' ? b.amt - a.amt : (b.date + b.id).localeCompare(a.date + a.id));
    const [y, mo] = m.split('-'), cnt = list.filter(C.counted).reduce((a, e) => a + e.amt, 0);
    const sw = q ? '' : '<div class="card pad seg"><button class="close" data-act="hm" data-k="-1" aria-label="前の月">‹</button><b>' + y + '年' + Number(mo) + '月</b><button class="close" data-act="hm" data-k="1" aria-label="次の月">›</button></div>';
    const tot = '<div class="card pad seg"><span style="font-size:14px;color:var(--sub)">' + (q ? '見つかった支出' : S.hCat === 'all' ? 'この月の支出' : esc(S.hCat) + 'の支出') + '</span><b style="font-size:22px;color:var(--navy)">' + C.yen(cnt) + '</b></div>';
    const chips = '<div class="chips">' + ['all'].concat(cats).map((c) => '<button class="chip ' + (S.hCat === c ? 'on' : '') + '" data-act="hcat" data-c="' + c + '">' + (c === 'all' ? 'すべて' : esc(c)) + '</button>').join('') + '</div>';
    const sort = '<div class="chips"><span class="hint" style="align-self:center">並び替え</span><button class="chip ' + (S.hSort === 'date' ? 'on' : '') + '" data-act="hsort" data-k="date">日付順</button><button class="chip ' + (S.hSort === 'amt' ? 'on' : '') + '" data-act="hsort" data-k="amt">金額順</button></div>';
    const body = '<div class="card pad" id="hlist">' + (list.length ? '<div class="hint" style="padding-bottom:4px">表示中 ' + list.length + '件</div>' + list.map((e) => rowHTML(e, true)).join('') : '<div class="empty">' + (q ? '見つかりませんでした。' : 'この月の記録はありません。') + '</div>') + '</div>';
    return sw + tot + chips + sort + body;
  }
  function histScreen() {
    const sbox = '<label class="f" style="margin:0">' + '<input class="in" type="search" data-f="hq" value="' + esc(S.hQ || '') + '" placeholder="買ったものを探す（例：洗剤）" aria-label="買ったものを探す" autocapitalize="off"></label><div class="hint">' + '店名・メモ・買ったもの・場所・人から、全期間を探せます' + '</div>';
    return '<div class="sc" data-k="hist">' + K.header('支出履歴', '', { back: 'back' }) + sbox + '<div id="hwrap" style="display:contents">' + histRest() + '</div></div>';
  }

  K.screens.home = () => (S.hscreen === 'hist' ? histScreen() : homeScreen());

  // ---------- 記録シート ----------
  function newForm(e) {
    return e ? { id: e.id, amt: String(e.amt), shop: e.shop, date: e.date, cat: e.cat, inc: e.inc !== false, memo: e.memo || '', proj: e.proj || '', itemsText: C.itemsToText(e.items), place: e.place || '', who: (e.who || []).slice(), ptag: ((S.data.projects.reduce((a, p) => a.concat(p.records), []).find((r) => r.src === e.id)) || {}).tag || '', more: e.inc === false || !!e.memo || !!e.proj || !!e.place || !!(e.items && e.items.length) } : { id: '', amt: '', shop: '', date: today(), cat: '食費', inc: true, memo: '', proj: '', itemsText: '', place: '', who: [], ptag: '', more: false };
  }
  K.newForm = newForm;
  K.sheets.rec = function () {
    const f = S.form, amt = parseInt(f.amt, 10) || 0;
    const quick = S.data.quick.length ? '<div class="chips"><span class="hint" style="align-self:center">クイック記録</span>' + S.data.quick.map((x) => '<button class="chip dash" data-act="qpick" data-id="' + x.id + '">' + esc(x.shop) + (x.amt ? ' ' + C.num(x.amt) + '円' : '') + '</button>').join('') + '</div>' : '';
    const saveQ = amt > 0 && f.shop.trim() && !f.id ? '<button class="link" style="align-self:flex-start;padding-left:0" data-act="qsave">この内容をクイック記録に保存</button>' : '';
    const projs = S.data.projects.length ? '<div class="hint">プロジェクトに記録（出金として入ります）</div><div class="chips"><button class="chip ' + (!f.proj ? 'on' : '') + '" data-act="fproj" data-id="">なし</button>' + S.data.projects.map((p) => '<button class="chip ' + (f.proj === p.id ? 'on' : '') + '" data-act="fproj" data-id="' + p.id + '">' + esc(p.name) + '</button>').join('') + '</div>' + (f.proj && projOf(f.proj) ? K.tagRow(projOf(f.proj), f.ptag, 'x') : '') : '';
    const more = f.more ? '<button class="srow" data-act="inc" role="switch" aria-checked="' + f.inc + '"><span>月の集計に含める</span><span class="v">' + (f.inc ? 'オン' : 'オフ') + '</span></button>' + projs + '<label class="f">場所<input class="in" data-f="xplace" value="' + esc(f.place || '') + '" placeholder="例：渋谷駅、○○公園"></label><label class="f">メモ<input class="in" data-f="memo" value="' + esc(f.memo) + '"></label><label class="f">買ったもの（1行に1つ。金額は後ろに）<textarea class="in" data-f="itemsText" rows="4" style="height:auto;padding:10px" placeholder="牛乳 198&#10;食器用洗剤 178">' + esc(f.itemsText || '') + '</textarea></label>' : '';
    return K.sheet(f.id ? '支出を編集' : '支出を登録',
      '<label class="f">金額（必須）<input class="in amt" id="f-amt" data-f="amt" inputmode="numeric" pattern="[0-9]*" placeholder="0" value="' + esc(f.amt) + '"></label>' +
      '<label class="f">店名・支払先（任意）<input class="in" id="f-shop" data-f="shop" placeholder="例：コンビニ" value="' + esc(f.shop) + '"></label>' +
      '<label class="f">日付<input class="in" type="date" data-f="date" value="' + esc(f.date) + '"></label>' + quick + saveQ +
      '<div class="chips">' + C.CATS.map((c) => '<button class="chip ' + (f.cat === c ? 'on' : '') + '" data-act="cat" data-c="' + c + '">' + c + '</button>').join('') + '</div>' +
      (K.autoRow ? K.autoRow(f) : '') + K.whoRow(f.who, 'rec') +
      '<button class="link" style="align-self:flex-start;padding-left:4px" data-act="more">' + (f.more ? '詳細を閉じる' : '詳細（場所・買ったもの・メモ・プロジェクト）') + '</button>' + more +
      '<button class="btn ' + (amt > 0 ? '' : 'off') + '" data-act="submit">' + (f.id ? '更新する' : '登録する') + '</button>', '支出を登録');
  };
  function syncProjectRecord(e, form) {
    S.data.projects.forEach((p) => { p.records = p.records.filter((r) => r.src !== e.id); });
    const pj = form.proj ? projOf(form.proj) : null;
    if (pj) { pj.records.push({ id: K.nid('r'), type: 'out', amt: e.amt, date: e.date, memo: e.shop || '支出', src: e.id, tag: form.ptag || '' }); e.proj = pj.id; } else e.proj = '';
    return pj;
  }
  function submit() {
    const f = S.form, amt = parseInt(f.amt, 10) || 0;
    if (amt <= 0) return;
    const before = K.snapshot(), E = S.data.expenses, m = C.ym(f.date);
    const e = { id: f.id || K.nid('e'), date: f.date || today(), shop: f.shop.trim(), cat: f.cat, amt, inc: f.inc, memo: f.memo.trim(), proj: '', items: C.textToItems(f.itemsText), place: (f.place || '').trim(), who: (f.who || []).slice() };
    if (K.applyPins) K.applyPins(f, e);
    if (f.id) {
      const i = E.findIndex((x) => x.id === f.id); const old = i >= 0 ? E[i] : null;
      if (i >= 0) E[i] = e; syncProjectRecord(e, f);
      S.sheet = null; S.form = null; K.save(); K.showToast('更新しました', () => K.restore(before)); K.render(); return;
    }
    const s = st(), tot0 = C.monthTotal(E, m), cat0 = C.catTotals(E, m)[e.cat] || 0;
    E.push(e);
    const pj = syncProjectRecord(e, f), msgs = [];
    if (e.inc) {
      const tot1 = tot0 + amt, cat1 = cat0 + amt;
      msgs.push('登録しました。' + (m === C.ym(today()) ? '今月は ' : Number(m.slice(5)) + '月は ') + C.yen(tot1) + (s.budgetOn ? '、残り ' + C.yen(Math.max(0, s.budget - tot1)) : ''));
      const bg = s.catBudgets[e.cat] || 0;
      if (bg && cat0 <= bg && cat1 > bg) msgs.push(e.cat + 'が予算を超えました');
      else if (bg && cat0 < bg * s.warnAt / 100 && cat1 >= bg * s.warnAt / 100) msgs.push(e.cat + 'が予算の' + s.warnAt + '%に達しました');
      if (s.budgetOn) { if (tot0 <= s.budget && tot1 > s.budget) msgs.push('月の予算を超えました'); else if (tot0 < s.budget * s.warnAt / 100 && tot1 >= s.budget * s.warnAt / 100) msgs.push('月の予算の' + s.warnAt + '%に達しました'); }
    } else msgs.push('月の集計に含めない支出として登録しました');
    if (pj) msgs.push(pj.name + 'に記録しました');
    S.sheet = null; S.form = null; K.save(); K.showToast(msgs.join(' / '), () => K.restore(before)); K.render();
  }
  K.F.amt = { input: (el) => { const v = el.value.replace(/[^0-9]/g, '').slice(0, 9); if (v !== el.value) el.value = v; S.form.amt = v; const b = document.querySelector('.sheet .btn[data-act=submit]'); if (b) b.classList.toggle('off', !(parseInt(v, 10) > 0)); } };
  K.F.shop = { input: (el) => { S.form.shop = el.value; } };
  K.F.xplace = { input: (el) => { S.form.place = el.value; } };
  // 誰と（記録・予定で共通）。よく会う人はタップで選べる
  S.whoAdd = ''; S.whoText = '';
  K.whoRow = (sel, kind) => '<div class="hint" style="margin-bottom:-4px">誰と（任意）</div><div class="chips">' + S.data.people.map((n) => '<button class="chip ' + (sel.indexOf(n) >= 0 ? 'on' : '') + '" data-act="whoTog" data-k="' + kind + '" data-n="' + esc(n) + '" role="checkbox" aria-checked="' + (sel.indexOf(n) >= 0) + '">' + esc(n) + '</button>').join('') + '<button class="chip dash" data-act="whoOpen" data-k="' + kind + '">＋ 人を足す</button></div>' + (S.whoAdd === kind ? '<div style="display:flex;gap:8px"><input class="in" id="who-new" data-f="whoNew" placeholder="名前（例：さくら）" maxlength="20" value="' + esc(S.whoText) + '"><button class="btn" style="width:auto;flex:none;white-space:nowrap;padding:0 22px" data-act="whoAdd" data-k="' + kind + '">追加</button></div>' : '');
  K.F.whoNew = { input: (el) => { S.whoText = el.value; } };
  K.F.itemsText = { input: (el) => { S.form.itemsText = el.value; } };
  K.F.hq = { input: (el) => { S.hQ = el.value; const w = document.getElementById('hwrap'); if (w) w.innerHTML = histRest(); } };
  K.F.memo = { input: (el) => { S.form.memo = el.value; } };
  K.F.date = { change: (el) => { S.form.date = el.value || today(); } };

  // ---------- 設定・案内・取り込み ----------
  K.sheets.set = function () {
    const s = st(), ct = C.catTotals(S.data.expenses, C.ym(today())), th = [['light', 'ライト'], ['dark', 'ダーク'], ['auto', '自動']];
    return K.sheet('設定',
      '<div class="sec-h">予算</div><button class="srow" data-act="budToggle" role="switch" aria-checked="' + s.budgetOn + '"><span>月の予算を使う</span><span class="v">' + (s.budgetOn ? 'オン' : 'オフ') + '</span></button>' +
      (s.budgetOn ? '<div class="srow col"><span>月の予算</span>' + K.stepper('budget', C.num(s.budget) + '円', 1000, 10000) + '</div><div class="srow"><span>注意ライン</span><select class="in" style="width:auto;height:44px" data-f="warnAt">' + [50, 60, 70, 80, 90, 95].map((n) => '<option value="' + n + '"' + (n === s.warnAt ? ' selected' : '') + '>' + n + '%</option>').join('') + '</select></div>' : '<div class="hint">月の予算をオフにすると、残りや予算の知らせは出ません。</div>') +
      '<div class="sec-h">カテゴリー別の予算</div><div class="hint">0にすると「なし」です。注意・超過は、ホームの一言で知らせます。</div>' +
      C.CATS.map((c) => { const b = s.catBudgets[c] || 0; return '<div class="srow col"><span>' + c + '　<small class="hint">今月 ' + C.num(ct[c] || 0) + '円</small></span>' + K.stepper('cat:' + c, b ? C.num(b) + '円' : 'なし', 1000, 10000) + '</div>'; }).join('') +
      '<div class="sec-h">よく一緒にいる人</div>' + (S.data.people.length ? S.data.people.map((n) => '<div class="srow"><span>' + esc(n) + '</span><button class="close" data-act="whoDel" data-n="' + esc(n) + '" aria-label="' + esc(n) + 'を外す">外す</button></div>').join('') : '<div class="hint">記録や予定の画面で「＋ 人を足す」から追加できます。</div>') +
      '<div class="sec-h">クイック記録</div>' + (S.data.quick.length ? S.data.quick.map((x) => '<div class="srow"><span>' + esc(x.shop) + '<small class="hint"> ' + esc(x.cat) + ' ' + (x.amt ? C.num(x.amt) + '円' : '') + '</small></span><button class="close" data-act="qdel" data-id="' + x.id + '" aria-label="' + esc(x.shop) + 'を削除">削除</button></div>').join('') : '<div class="hint">登録画面から追加できます。</div>') +
      '<div class="sec-h">表示</div><div class="chips">' + th.map((t) => '<button class="chip ' + (s.theme === t[0] ? 'on' : '') + '" data-act="theme" data-k="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
      '<div class="sec-h">データ</div><div class="hint">データは、このiPhoneの中だけに保存されます。機種変更や不具合に備えて、ときどき書き出してください。' + (s.lastBackup ? '<br>最後の書き出し：' + esc(s.lastBackup) : '<br>まだ書き出していません。') + '</div>' +
      '<div class="hint" style="word-break:break-all">画面情報：' + (K.vpInfo ? K.vpInfo() : '') + '</div>' + '<button class="btn sec" data-act="export">バックアップを書き出す</button><label class="btn sec" style="display:flex;align-items:center;justify-content:center">バックアップを読み込む<input type="file" accept="application/json,.json" data-f="import" style="display:none"></label>' +
      (S.confirmWipe ? '<div class="hint" style="color:var(--danger)">すべての記録が消えます。書き出し済みか確認してください。</div><button class="btn sec danger" data-act="wipe">本当にすべて消す</button><button class="btn sec" data-act="wipeCancel">やめる</button>' : '<button class="btn sec danger" data-act="wipeAsk">すべてのデータを消す</button>'), '設定');
  };
  K.sheets.imp = () => K.sheet('写真・スクショから取り込む', '<div class="card pad"><b>レシートの自動読み取りは、次の版で追加します</b><div class="hint" style="margin-top:6px">読み取りには外部のサービスが必要なため、安全な作り方を決めてから入れます。それまでは「記録」から、金額と店名を入れてください。</div></div><button class="btn" data-act="rec">記録を開く</button>', '取り込み');
  K.sheets.ob = function () {
    const steps = ['「記録」で、金額と店名を入れるだけ', '予算を決めると、残りがバーで分かります', 'データはこのiPhoneの中だけに保存されます'];
    return '<div class="scrim"><div class="sheet" role="dialog" aria-label="はじめに"><b style="font-size:19px;color:var(--navy)">はじめに</b><div class="card" style="padding:6px 14px">' + steps.map((t, i) => '<div class="stepn" style="min-height:48px"><i>' + (i + 1) + '</i><span>' + t + '</span></div>').join('') + '</div><b style="font-size:16px">月の予算を使いますか</b><div class="hint">決めなくても、使った額と前月との比較は見られます。あとから設定でいつでも変えられます。</div><button class="btn" data-act="obUse">予算を決める</button><button class="btn sec" data-act="obSkip">予算なしで始める</button></div></div>';
  };

  function exportData() {
    const text = JSON.stringify(S.data, null, 2), name = 'kakeibo-' + today() + '.json';
    const done = () => { st().lastBackup = today(); K.save(); K.showToast('バックアップを書き出しました'); K.render(); };
    try {
      const file = new File([text], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: '家計簿のバックアップ' }).then(done).catch(() => { }); return; }
    } catch (e) { /* ダウンロードにする */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); done();
  }
  K.F.import = { change: (el) => {
    const file = el.files && el.files[0]; if (!file) return; const r = new FileReader();
    r.onload = () => { try { const before = K.snapshot(); const d = C.normalize(JSON.parse(String(r.result))); S.data = d; K.save(); K.showToast(d.expenses.length + '件の支出を読み込みました', () => K.restore(before)); } catch (e) { K.showToast('読み込めませんでした：' + e.message); } K.render(); };
    r.readAsText(file);
  } };
  K.F.warnAt = { change: (el) => { st().warnAt = Number(el.value); K.commit(); } };

  Object.assign(A, {
    hist: () => { S.tab = 'home'; S.hscreen = 'hist'; S.hQ = ''; S.hMonth = C.ym(today()); S.hCat = 'all'; S.sheet = null; K.render(); },
    back: () => { S.hscreen = null; K.render(); },
    rec: () => { S.form = newForm(); S.sheet = 'rec'; K.render(); setTimeout(() => { const i = document.getElementById('f-amt'); if (i) i.focus(); }, 50); },
    open: (d) => { S.sheet = d.sheet; K.render(); },
    whoTog: (d) => { const f = d.k === 'ev' ? S.evForm : S.form, i = f.who.indexOf(d.n); if (i >= 0) f.who.splice(i, 1); else f.who.push(d.n); K.render(); },
    whoOpen: (d) => { S.whoAdd = S.whoAdd === d.k ? '' : d.k; S.whoText = ''; K.render(); if (S.whoAdd) setTimeout(() => { const i = document.getElementById('who-new'); if (i) i.focus(); }, 60); },
    whoAdd: (d) => {
      const n = (S.whoText || '').trim().slice(0, 20), f = d.k === 'ev' ? S.evForm : S.form; if (!n) return;
      if (S.data.people.indexOf(n) < 0 && S.data.people.length < 40) S.data.people.push(n);
      if (f.who.indexOf(n) < 0) f.who.push(n);
      S.whoAdd = ''; S.whoText = ''; K.save(); K.render();
    },
    whoDel: (d) => { const before = K.snapshot(); S.data.people = S.data.people.filter((n) => n !== d.n); K.save(); K.showToast('「' + d.n + '」を一覧から外しました（記録はそのまま残ります）', () => K.restore(before)); K.render(); },
    cat: (d) => { S.form.cat = d.c; K.render(); },
    more: () => { S.form.more = !S.form.more; K.render(); },
    inc: () => { S.form.inc = !S.form.inc; K.render(); },
    fproj: (d) => { if (S.form.proj !== d.id) S.form.ptag = ''; S.form.proj = d.id; S.tagAdd = ''; K.render(); },
    submit,
    qpick: (d) => { const x = S.data.quick.find((v) => v.id === d.id); if (x) { if (x.amt) S.form.amt = String(x.amt); S.form.shop = x.shop; S.form.cat = x.cat; K.render(); } },
    qsave: () => { const f = S.form; S.data.quick.push({ id: K.nid('q'), shop: f.shop.trim(), cat: f.cat, amt: parseInt(f.amt, 10) || 0 }); K.save(); K.showToast('クイック記録に保存しました'); K.render(); },
    qdel: (d) => { S.data.quick = S.data.quick.filter((x) => x.id !== d.id); K.commit(); },
    budToggle: () => { st().budgetOn = !st().budgetOn; K.commit(); },
    step: (d) => { const s = st(), k = d.k, n = Number(d.d); if (k === 'budget') s.budget = Math.max(1000, s.budget + n); else if (k.indexOf('cat:') === 0) { const c = k.slice(4); s.catBudgets[c] = Math.max(0, (s.catBudgets[c] || 0) + n); } K.commit(); },
    theme: (d) => { st().theme = d.k; K.commit(); },
    export: exportData,
    wipeAsk: () => { S.confirmWipe = true; K.render(); },
    wipeCancel: () => { S.confirmWipe = false; K.render(); },
    wipe: () => { const before = K.snapshot(), keep = st().obDone; S.data = C.defaults(); S.data.settings.obDone = keep; S.confirmWipe = false; S.sheet = null; K.save(); K.showToast('すべてのデータを消しました', () => K.restore(before)); K.render(); },
    hm: (d) => { S.hMonth = C.addMonths(S.hMonth, Number(d.k)); K.render(); },
    hcat: (d) => { S.hCat = d.c; K.render(); },
    hsort: (d) => { S.hSort = d.k; K.render(); },
    edit: (d) => { const e = S.data.expenses.find((x) => x.id === d.id); if (e) { S.form = newForm(e); S.sheet = 'rec'; K.render(); } },
    toggleInc: (d) => { const e = S.data.expenses.find((x) => x.id === d.id); if (e) { e.inc = e.inc === false; K.commit(); } },
    dup: (d) => { const e = S.data.expenses.find((x) => x.id === d.id); if (e) { S.form = newForm(e); S.form.id = ''; S.form.date = today(); S.sheet = 'rec'; K.render(); } },
    del: (d) => { const before = K.snapshot(); S.data.expenses = S.data.expenses.filter((x) => x.id !== d.id); S.data.projects.forEach((p) => { p.records = p.records.filter((r) => r.src !== d.id); }); K.save(); K.showToast('削除しました', () => K.restore(before)); K.render(); },
    obUse: () => { st().obDone = true; st().budgetOn = true; S.sheet = 'set'; K.commit(); },
    obSkip: () => { st().obDone = true; st().budgetOn = false; K.commit(); },
  });
  K.onTab = (t) => { if (t === 'home') S.hscreen = null; };
  K.onClose = () => { S.form = null; S.confirmWipe = false; S.whoAdd = ''; S.whoText = ''; };
})();
