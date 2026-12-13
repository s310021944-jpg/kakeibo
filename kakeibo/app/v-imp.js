(function () {
  'use strict';
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today, IC = K.IC;
  S.imp = { text: '', rows: null, lines: [] };
  const I = () => S.imp;
  const CK = 'kakeibo.ocr';
  const cfgGet = () => { try { return JSON.parse(localStorage.getItem(CK)) || {}; } catch (e) { return {}; } };
  const cfgSet = (c) => { try { localStorage.setItem(CK, JSON.stringify(c)); } catch (e) { /* 保存できなくても動く */ } };
  S.ocr = Object.assign({ url: '', token: '' }, cfgGet(), { busy: false, err: '', test: '', open: false });
  const ready = () => /^https:\/\//.test(S.ocr.url) && S.ocr.token;
  K.ocrReady = ready;
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.82)); };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('画像を開けませんでした')); };
      img.src = u;
    });
  }
  const api = (path, opt) => fetch(S.ocr.url.replace(/\/+$/, '') + path, Object.assign({ headers: { 'X-Token': S.ocr.token, 'Content-Type': 'application/json' } }, opt));
  function setRows(rows, lines, items) {
    const m = I();
    const full = C.applyLearn(rows.map((x) => Object.assign({}, x)), S.data.learn, S.data.expenses);
    if (full.length === 1 && (!full[0].items || !full[0].items.length) && Array.isArray(items) && items.length) full[0].items = C.cleanItems(items.map((n) => ({ n: String(n), p: 0 })));
    m.rows = full.map((x) => Object.assign({ on: !x.dup, itemsText: C.itemsToText(x.items) }, x)); m.lines = lines;
    const hits = []; S.data.shop.lists.forEach((l) => C.matchShopItems(lines, l).forEach((it) => hits.push(it)));
    m.hits = rows.length === 1 ? hits : [];
  }
  K.impSetRows = setRows;
  K.shrink = shrink; K.ocrApi = api;

  K.sheets.imp = function () {
    const m = I(), body = [];
    if (!m.rows) {
      const o = S.ocr;
      body.push(ready()
        ? '<label class="btn ' + (o.busy ? 'off' : '') + '" style="display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer">' + (o.busy ? '読み取り中…' : '写真・スクショを選ぶ') + '<input type="file" accept="image/*" data-f="impFile" style="position:absolute;opacity:0;width:1px;height:1px" ' + (o.busy ? 'disabled' : '') + ' aria-label="写真を選ぶ"></label>' + (o.err ? '<div class="note" role="alert" style="background:#FBEAE6;border-color:var(--danger)">' + esc(o.err) + '</div>' : '') + '<div class="hint">写真は読み取りのためだけにサーバーへ送り、保存しません。結果は確認してから登録します。</div><div class="hint" style="text-align:center">または、文字をコピーして貼り付け</div>'
        : '<div class="note">写真・スクショから直接読み取るには、読み取りサーバーの設定が必要です（下の「読み取りサーバーの設定」）。設定するまでは、文字をコピーして貼り付ける方法が使えます。</div>');
      body.push('<div class="note">レシートの写真は、iPhoneの標準機能で文字にできます。<br>① 写真アプリでレシートを開く　② 文字の上を長押し　③「すべてを選択」→「コピー」　④ 下の欄に貼り付ける<br>カードの利用通知やメールの文面も、そのまま貼れます。</div>');
      body.push('<label class="f">コピーした文字<textarea class="in" data-f="impText" rows="7" style="height:auto;padding:10px" placeholder="ここに貼り付け" aria-label="コピーした文字">' + esc(m.text) + '</textarea></label>');
      body.push('<button class="btn ' + (m.text.trim() ? '' : 'off') + '" data-act="impRead">読み取る</button>');
      body.push('<div class="hint">貼り付けた文字は端末の中だけで読み取ります。外には送りません。</div>');
      const L = S.data.learn, names = Object.keys(L.alias).concat(Object.keys(L.total)).filter((v, i, a) => a.indexOf(v) === i);
      if (names.length) body.push('<div class="card pad"><div class="hint">覚えた店の直し方（' + names.length + '件）</div>' + names.slice(0, 20).map((n) => '<div class="row2"><span class="a">' + esc(n) + '<small class="hint">' + (L.alias[n] ? '　→ ' + esc(L.alias[n]) : '') + (L.total[n] ? '　合計は「' + esc(L.total[n]) + '」' : '') + '</small></span><button class="link" data-act="impForget" data-n="' + esc(n) + '">忘れる</button></div>').join('') + '</div>');
      body.push('<button class="link" style="padding-left:0" data-act="impCfg" aria-expanded="' + o.open + '">読み取りサーバーの設定 ' + (ready() ? '（設定済み）' : '') + (o.open ? '▲' : '▼') + '</button>');
      if (o.open) body.push('<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><label class="f">サーバーのURL<input class="in" data-f="ocrUrl" value="' + esc(o.url) + '" placeholder="https://kakeibo-reader.xxxx.workers.dev" autocapitalize="off" autocorrect="off"></label><label class="f">合言葉<input class="in" data-f="ocrToken" type="password" value="' + esc(o.token) + '" autocapitalize="off"></label><button class="btn sec ' + (ready() ? '' : 'off') + '" data-act="ocrTest">接続を確かめる</button>' + (o.test ? '<div class="hint" role="status">' + esc(o.test) + '</div>' : '') + '<div class="hint">この端末にだけ保存します。バックアップには含めません。</div></div>');
    } else if (!m.rows.length) {
      body.push('<div class="card pad"><div class="empty">金額が見つかりませんでした。<br>「合計」の行まで含めてコピーしてみてください。</div></div><button class="btn sec" data-act="impBack">貼り付けに戻る</button>');
    } else {
      const n = m.rows.filter((r) => r.on).length;
      body.push('<div class="hint">' + m.rows.length + '件見つかりました。違うところは直せます。</div>');
      m.rows.forEach((r, i) => {
        body.push('<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><button class="srow" role="checkbox" aria-checked="' + r.on + '" data-act="impTog" data-i="' + i + '" style="min-height:44px"><span>' + (r.on ? '登録する' : '登録しない') + (r.dup ? '　<small style="color:var(--danger)">同じ記録があるかも</small>' : '') + (r.learned ? '　<small style="color:var(--sub)">覚えた店</small>' : '') + '</span><span class="cb ' + (r.on ? 'on' : '') + '" aria-hidden="true">' + (r.on ? IC.check : '') + '</span></button>' +
          '<div style="display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:8px"><input class="in" data-f="impShop" data-i="' + i + '" value="' + esc(r.shop) + '" placeholder="店名" aria-label="店名"><input class="in" inputmode="numeric" data-f="impAmt" data-i="' + i + '" value="' + r.amt + '" aria-label="金額"></div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><input class="in" type="date" data-f="impDate" data-i="' + i + '" value="' + esc(r.date) + '" aria-label="日付"><select class="in" data-f="impCat" data-i="' + i + '" aria-label="カテゴリ">' + C.CATS.map((c) => '<option' + (c === r.cat ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
          '<label class="f" style="font-size:12px;color:var(--sub)">買ったもの（' + C.textToItems(r.itemsText).length + '点・1行に1つ）<textarea class="in" data-f="impItems" data-i="' + i + '" rows="' + Math.min(8, Math.max(2, C.textToItems(r.itemsText).length + 1)) + '" style="height:auto;padding:10px" placeholder="牛乳 198" aria-label="買ったもの">' + esc(r.itemsText || '') + '</textarea></label></div>');
      });
      if (m.hits && m.hits.length) body.push('<div class="note">買い出しリストの「' + m.hits.map((h) => esc(h.name)).join('」「') + '」にチェックを付けます。</div>');
      body.push('<button class="btn ' + (n ? '' : 'off') + '" data-act="impReg">' + n + '件を登録する</button><button class="btn sec" data-act="impBack">貼り付けに戻る</button>');
    }
    return K.sheet('写真・明細から取り込む', body.join(''), '取り込み');
  };

  K.F.impText = { input: (el) => { I().text = el.value; const b = document.querySelector('.sheet .btn[data-act=impRead]'); if (b) b.classList.toggle('off', !el.value.trim()); } };
  const row = (el) => I().rows[Number(el.dataset.i)];
  K.F.impShop = { input: (el) => { row(el).shop = el.value; } };
  K.F.impAmt = { input: (el) => { const v = el.value.replace(/[^0-9]/g, '').slice(0, 9); if (v !== el.value) el.value = v; row(el).amt = parseInt(v, 10) || 0; } };
  K.F.impDate = { change: (el) => { if (el.value) row(el).date = el.value; } };
  K.F.impItems = { input: (el) => { row(el).itemsText = el.value; } };
  K.F.impCat = { change: (el) => { row(el).cat = el.value; } };

  K.F.ocrUrl = { input: (el) => { S.ocr.url = el.value.trim(); cfgSet({ url: S.ocr.url, token: S.ocr.token }); } };
  K.F.ocrToken = { input: (el) => { S.ocr.token = el.value.trim(); cfgSet({ url: S.ocr.url, token: S.ocr.token }); } };
  K.F.impFile = { change: (el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const o = S.ocr; o.busy = true; o.err = ''; K.render();
    shrink(f).then((data) => api('/read', { method: 'POST', body: JSON.stringify({ image: data, today: today() }) })).then((r) => r.json().then((j) => { if (!r.ok) throw new Error(j.error || '読み取りに失敗しました'); return j; }))
      .then((j) => { o.busy = false; setRows(j.rows || [], (j.items || []).concat((j.rows || []).map((x) => x.shop)), j.items); if (!(j.rows || []).length) I().rows = []; K.render(); })
      .catch((e) => { o.busy = false; o.err = (e && e.message && !/fetch|Failed|Load/i.test(e.message) ? e.message : 'サーバーに接続できませんでした。URLと通信状態を確かめてください。'); K.render(); });
  } };
  const listOf = () => S.data.shop.lists.slice().sort((a, b) => C.shopLeft(b) - C.shopLeft(a))[0];
  Object.assign(A, {
    impRead: () => {
      const m = I(); if (!m.text.trim()) return;
      const r = C.parseReceipt(m.text, today(), S.data.expenses, S.data.learn);
      m.rows = r.rows.map((x) => Object.assign({ on: !x.dup, itemsText: C.itemsToText(x.items) }, x)); m.lines = r.lines;
      const hits = []; S.data.shop.lists.forEach((l) => C.matchShopItems(r.lines, l).forEach((it) => hits.push(it)));
      m.hits = r.rows.length === 1 ? hits : [];
      K.render();
    },
    impForget: (d) => { const before = K.snapshot(); delete S.data.learn.alias[d.n]; delete S.data.learn.total[d.n]; K.save(); K.showToast('「' + d.n + '」を忘れました', () => K.restore(before)); K.render(); },
    impCfg: () => { S.ocr.open = !S.ocr.open; K.render(); },
    ocrTest: () => { if (!ready()) return; S.ocr.test = '確認中…'; K.render(); api('/ping').then((r) => { S.ocr.test = r.ok ? '接続できました' : (r.status === 401 ? '合言葉が違います' : '接続できません（' + r.status + '）'); K.render(); }).catch(() => { S.ocr.test = 'サーバーに接続できません'; K.render(); }); },
    impBack: () => { I().rows = null; K.render(); },
    impTog: (d) => { const r = I().rows[Number(d.i)]; r.on = !r.on; K.render(); },
    impReg: () => {
      const m = I(), pick = m.rows.filter((r) => r.on && r.amt > 0); if (!pick.length) return;
      const before = K.snapshot();
      const notes = C.learnFrom(S.data.learn, pick, m.text);
      pick.forEach((r) => S.data.expenses.push({ id: K.nid('x'), date: r.date, shop: r.shop.trim(), cat: r.cat, amt: r.amt, inc: !C.isTransferShop(r.shop), memo: '', proj: '', items: C.textToItems(r.itemsText) }));
      const nt = pick.filter((r) => C.isTransferShop(r.shop)).length;
      let ticked = 0; (m.hits || []).forEach((it) => { it.done = true; ticked++; });
      S.sheet = null; S.imp = { text: '', rows: null, lines: [] };
      K.save(); K.showToast(pick.length + '件登録しました' + (ticked ? '。買い出し' + ticked + '件にチェック' : '') + (nt ? '。送金・チャージ' + nt + '件は集計から外しました' : '') + (notes.length ? '。「' + notes[0] + '」の直し方を覚えました' : ''), () => K.restore(before)); K.render();
    },
  });
  const pc = K.onClose; K.onClose = () => { if (pc) pc(); S.imp = { text: '', rows: null, lines: [] }; };
})();
