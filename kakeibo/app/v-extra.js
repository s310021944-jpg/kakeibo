(function () {
  'use strict';
  // 定期支出・ロック・今月の振り返り・ホームのお知らせ
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today;
  const D = () => S.data, st = () => S.data.settings;
  Object.assign(S, { rcForm: null, rcOpen: false, rvM: C.ym(today()), lockStep: '', lockTmp: '' });

  // ---------- 定期支出（開くたびに、入れ忘れ分を自動で入れる） ----------
  K.runRecurring = () => {
    const due = C.dueRecurring(D(), today()); if (!due.length) return 0;
    const before = K.snapshot();
    due.forEach((x) => { D().expenses.push(x.e); const r = D().recurring.find((q) => q.id === x.rid); if (r && (!r.last || x.ym > r.last)) r.last = x.ym; });
    K.save(); K.showToast('定期支出を' + due.length + '件入れました', () => K.restore(before)); return due.length;
  };
  K.runRecurring();

  const blank = () => ({ shop: '', amt: '', cat: 'その他', day: 1 });
  const CATS = () => C.CATS.slice();
  function recSection() {
    const list = D().recurring || [];
    const rows = list.map((r) => '<div class="srow"><span>' + esc(r.shop) + '<small class="hint"> ' + esc(r.cat) + '・' + (r.day >= 31 ? '月末' : '毎月' + r.day + '日') + '・' + C.num(r.amt) + '円</small></span><button class="close" data-act="rcDel" data-id="' + r.id + '" aria-label="' + esc(r.shop) + 'をやめる">やめる</button></div>').join('');
    const f = S.rcForm;
    const form = f ? '<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><input class="in" data-f="rcShop" placeholder="名前（例：家賃、Netflix）" value="' + esc(f.shop) + '" aria-label="名前"><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px"><input class="in" inputmode="numeric" data-f="rcAmt" placeholder="金額" value="' + esc(f.amt) + '" aria-label="金額"><select class="in" data-f="rcDay" aria-label="日付">' + Array.from({ length: 28 }, (_, i) => '<option value="' + (i + 1) + '"' + (f.day === i + 1 ? ' selected' : '') + '>毎月' + (i + 1) + '日</option>').join('') + '<option value="31"' + (f.day === 31 ? ' selected' : '') + '>月末</option></select></div><select class="in" data-f="rcCat" aria-label="カテゴリー">' + CATS().map((c) => '<option' + (f.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select><div style="display:flex;gap:8px"><button class="btn" data-act="rcSave" style="flex:1">追加する</button><button class="btn sec" data-act="rcClose" style="flex:1">やめる</button></div></div>' : '<button class="btn sec" data-act="rcOpen">＋ 定期支出を足す</button>';
    return '<div class="sec-h">定期支出</div><div class="hint">家賃やサブスクなど。毎月その日に、自動で支出に入ります。</div>' + rows + form;
  }
  K.F.rcShop = { input: (el) => { S.rcForm.shop = el.value; } };
  K.F.rcAmt = { input: (el) => { const v = el.value.replace(/[^0-9]/g, '').slice(0, 9); if (v !== el.value) el.value = v; S.rcForm.amt = v; } };
  K.F.rcDay = { change: (el) => { S.rcForm.day = parseInt(el.value, 10) || 1; } };
  K.F.rcCat = { change: (el) => { S.rcForm.cat = el.value; } };
  Object.assign(A, {
    rcOpen: () => { S.rcForm = blank(); K.render(); },
    rcClose: () => { S.rcForm = null; K.render(); },
    rcSave: () => {
      const f = S.rcForm, amt = parseInt(f.amt, 10); if (!f.shop.trim() || !(amt > 0)) { K.showToast('名前と金額を入れてください'); K.render(); return; }
      if ((D().recurring || []).length >= 30) { K.showToast('定期支出は30件までです'); K.render(); return; }
      const t = today(), r = { id: K.nid('rc'), shop: f.shop.trim(), cat: f.cat, amt, day: f.day, start: C.ym(t), last: '' };
      // 今月の日付がまだなら今月は未入力のまま、過ぎていれば今月分もすぐ入る
      D().recurring.push(r); S.rcForm = null; const n = K.runRecurring(); if (!n) K.showToast('定期支出を追加しました'); K.save(); K.render();
    },
    rcDel: (d) => { const before = K.snapshot(); D().recurring = D().recurring.filter((r) => r.id !== d.id); K.save(); K.showToast('やめました（これまでの支出は残ります）', () => K.restore(before)); K.render(); },
  });

  // ---------- ロック（パスコード） ----------
  const LK = 'kakeibo.lock';
  const getLock = () => { try { return JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) { return null; } };
  const hash = async (pin, salt) => {
    const txt = salt + ':' + pin;
    try { if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join(''); } } catch (e) { /* 簡易に */ }
    let h = 5381; for (let i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0; return 'x' + h;
  };
  let ov = null, pinBuf = '', hiddenAt = 0;
  function showLock() {
    if (ov || !getLock()) return; pinBuf = '';
    ov = document.createElement('div'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'パスコード');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:var(--bg,#F8F6F1);color:var(--text,#22252B);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px';
    document.body.appendChild(ov); drawLock('');
  }
  function drawLock(msg) {
    const dots = [0, 1, 2, 3].map((i) => '<i style="width:14px;height:14px;border-radius:50%;border:2px solid var(--navy,#1F3A56);background:' + (i < pinBuf.length ? 'var(--navy,#1F3A56)' : 'transparent') + ';display:block"></i>').join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) => k === '' ? '<span></span>' : '<button data-lk="' + k + '" aria-label="' + (k === '⌫' ? '1文字消す' : k) + '" style="height:64px;border-radius:32px;border:1px solid var(--line,#D9D5CA);background:var(--card,#fff);color:var(--text,#22252B);font-size:24px">' + k + '</button>').join('');
    ov.innerHTML = '<b style="font-size:20px">パスコードを入れてください</b><div style="display:flex;gap:14px;height:16px">' + dots + '</div><div style="height:18px;font-size:14px;color:var(--danger,#B3402F)">' + esc(msg || '') + '</div><div style="display:grid;grid-template-columns:repeat(3,72px);gap:12px">' + keys + '</div>';
  }
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-lk]'); if (!b || !ov) return;
    const k = b.dataset.lk; if (k === '⌫') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 4) pinBuf += k;
    drawLock('');
    if (pinBuf.length === 4) { const L = getLock(), h = await hash(pinBuf, L.salt); if (h === L.hash) { ov.remove(); ov = null; pinBuf = ''; } else { pinBuf = ''; drawLock('違います'); } }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 30000) showLock(); });
  showLock();
  function lockSection() {
    const L = getLock();
    if (S.lockStep === 'set') return '<div class="sec-h">ロック</div><div class="card pad" style="display:flex;flex-direction:column;gap:8px"><label class="f">4けたの数字を決める<input class="in" type="password" inputmode="numeric" maxlength="4" data-f="lockNew" autocomplete="off" aria-label="パスコード"></label><div class="hint" style="color:var(--danger)">忘れると開けなくなります。そのときは、バックアップから復元することになります。</div><div style="display:flex;gap:8px"><button class="btn" data-act="lockSave" style="flex:1">決める</button><button class="btn sec" data-act="lockCancel" style="flex:1">やめる</button></div></div>';
    if (S.lockStep === 'off') return '<div class="sec-h">ロック</div><div class="card pad" style="display:flex;flex-direction:column;gap:8px"><label class="f">いまのパスコード<input class="in" type="password" inputmode="numeric" maxlength="4" data-f="lockCur" autocomplete="off" aria-label="いまのパスコード"></label><div style="display:flex;gap:8px"><button class="btn" data-act="lockOff" style="flex:1">外す</button><button class="btn sec" data-act="lockCancel" style="flex:1">やめる</button></div></div>';
    return '<div class="sec-h">ロック</div><div class="hint">アプリを開くときに、パスコードを聞きます（30秒以上離れたあとも）。' + (L ? '<br>いまはオンです。' : '') + '</div>' + (L ? '<button class="btn sec" data-act="lockAskOff">ロックを外す</button>' : '<button class="btn sec" data-act="lockAskSet">パスコードを決める</button>');
  }
  K.F.lockNew = { input: (el) => { const v = el.value.replace(/[^0-9]/g, '').slice(0, 4); if (v !== el.value) el.value = v; S.lockTmp = v; } };
  K.F.lockCur = K.F.lockNew;
  Object.assign(A, {
    lockAskSet: () => { S.lockStep = 'set'; S.lockTmp = ''; K.render(); }, lockAskOff: () => { S.lockStep = 'off'; S.lockTmp = ''; K.render(); }, lockCancel: () => { S.lockStep = ''; K.render(); },
    lockSave: async () => { if (!/^\d{4}$/.test(S.lockTmp)) { K.showToast('数字4けたで入れてください'); K.render(); return; } const salt = Math.random().toString(36).slice(2); localStorage.setItem(LK, JSON.stringify({ salt, hash: await hash(S.lockTmp, salt) })); S.lockStep = ''; S.lockTmp = ''; K.showToast('ロックをオンにしました'); K.render(); },
    lockOff: async () => { const L = getLock(); if (L && (await hash(S.lockTmp, L.salt)) === L.hash) { localStorage.removeItem(LK); S.lockStep = ''; S.lockTmp = ''; K.showToast('ロックを外しました'); } else K.showToast('パスコードが違います'); K.render(); },
  });

  // 設定に差し込む
  const set0 = K.sheets.set;
  K.sheets.set = function () { const h = set0.apply(this, arguments), key = '<div class="sec-h">データ</div>'; return h.replace(key, recSection() + lockSection() + key); };
  const cl0 = K.onClose; K.onClose = () => { if (cl0) cl0(); S.rcForm = null; S.lockStep = ''; };

  // ---------- ホームのお知らせ（バックアップ・今日の残り・振り返り） ----------
  K.homeExtra = (total, m, t) => {
    const s = st(), out = [];
    const bk = C.backupDue(D(), t);
    if (bk) out.push('<button class="card strip" data-act="export" style="border-color:var(--warn,#C98A1B)"><b>バックアップ</b><span>' + esc(bk) + '。タップして書き出す</span><i>›</i></button>');
    if (s.budgetOn && s.budget > 0 && C.ym(t) === m) { const x = C.todayLeft(total, s.budget, t); out.push('<div class="card strip" style="cursor:default"><b>今日の目安</b><span>' + (x.left >= 0 ? 'あと ' + C.num(x.per) + '円まで（残り' + x.days + '日）' : '今月の予算を ' + C.num(-x.left) + '円 超えています') + '</span></div>'); }
    out.push('<button class="card strip" data-act="rvOpen"><b>振り返り</b><span>今月のまとめを見る</span><i>›</i></button>');
    return out.join('');
  };

  // ---------- 今月の振り返り ----------
  const mLabel = (m) => { const [y, mo] = m.split('-'); return y + '年' + Number(mo) + '月'; };
  K.sheets.review = function () {
    const m = S.rvM, r = C.reviewData(D(), m), diff = r.total - r.prev, isNow = m === C.ym(today());
    const nav = '<div class="card pad seg"><button class="close" data-act="rvMove" data-k="-1" aria-label="前の月">‹</button><b>' + mLabel(m) + '</b><button class="close" data-act="rvMove" data-k="1" aria-label="次の月">›</button></div>';
    if (!r.count) return K.sheet('振り返り', nav + '<div class="empty">この月の支出はまだありません。</div>', '振り返り');
    const line = (a, b) => '<div class="row2"><span class="a">' + a + '</span><span class="amt">' + b + '</span></div>';
    const body = nav +
      '<div class="card pad"><div class="hint">使った額' + (isNow ? '（今月ここまで）' : '') + '</div><div style="font-size:34px;font-weight:500">' + C.num(r.total) + '<small style="font-size:16px">円</small></div>' +
      (r.prev ? '<div class="hint">前の月より ' + (diff > 0 ? '<b style="color:#B5532F">' + C.num(diff) + '円 多い</b>' : diff < 0 ? '<b style="color:#3F7A55">' + C.num(-diff) + '円 少ない</b>' : '同じ') + '</div>' : '') +
      (r.budget ? '<div class="hint">予算 ' + C.num(r.budget) + '円の ' + Math.round(r.total / r.budget * 100) + '%</div>' : '') +
      (r.wins ? '<div class="hint">勝ち分 +' + C.num(r.wins) + '円 → 実質 <b style="color:var(--text)">' + C.num(r.total - r.wins) + '円</b></div>' : '') + '</div>' +
      '<div class="card pad"><div class="hint">数字で見ると</div>' + line('記録した日', r.days + '日') + line('支出の件数', r.count + '件') + line('1日あたり（記録した日）', C.num(Math.round(r.total / Math.max(1, r.days))) + '円') + (r.big ? line('いちばん大きい支出', esc(r.big.shop || '手入力') + ' ' + C.num(r.big.amt) + '円') : '') + '</div>' +
      '<div class="card pad"><div class="hint">使い道ベスト3</div>' + r.cats.map((c) => line(esc(c[0]), C.num(c[1]) + '円（' + Math.round(c[1] / r.total * 100) + '%）')).join('') + '</div>' +
      (r.shops.length ? '<div class="card pad"><div class="hint">よく使ったお店</div>' + r.shops.map((c) => line(esc(c[0]), C.num(c[1]) + '円')).join('') + '</div>' : '');
    return K.sheet('振り返り', body, '振り返り');
  };
  Object.assign(A, {
    rvOpen: () => { S.rvM = C.ym(today()); S.sheet = 'review'; K.render(); },
    rvMove: (d) => { const [y, mo] = S.rvM.split('-').map(Number), x = new Date(y, mo - 1 + Number(d.k), 1); S.rvM = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); K.render(); },
  });
})();
