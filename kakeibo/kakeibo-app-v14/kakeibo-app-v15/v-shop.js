(function () {
  'use strict';
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today;
  Object.assign(S, { shopIn: '', shopQty: 1, shopMsg: '', shopMore: false, shopArch: false });
  const lists = () => S.data.shop.lists;
  const cur = () => lists().find((l) => l.id === S.data.shop.sel) || lists()[0];
  K.curShop = cur;
  const addDays = (s, k) => { const d = C.parse(s); return C.ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + k)); };
  const whenText = (l) => (l.day ? C.dayLabel(l.day) + (l.day === today() ? '（今日）' : '') + 'に買う' : '買う日は未定');

  K.sheets.shop = function () {
    const l = cur(), left = C.shopLeft(l), total = l.items.length, done = total - left, pct = total ? Math.round(done / total * 100) : 0;
    const tabs = '<div class="chips">' + lists().map((x) => '<button class="chip ' + (x.id === l.id ? 'on' : '') + '" data-act="shopTab" data-id="' + x.id + '">' + esc(x.name) + '</button>').join('') + '<button class="chip dash" data-act="shopAddList">＋ リスト</button></div>';
    const nameRow = '<label class="f">リストの名前<input class="in" data-f="shopName" value="' + esc(l.name) + '" aria-label="リストの名前"></label>';
    const summary = '<div class="seg"><span style="font-size:15px">' + whenText(l) + '</span><span style="font-size:13px;color:var(--sub)">' + done + '/' + total + ' 購入済み <button class="link" data-act="shopMore" style="padding-left:8px;color:var(--navy);font-weight:700">' + (S.shopMore ? '閉じる' : '変更') + '</button></span></div>';
    const more = S.shopMore ? '<div class="card pad" style="display:flex;flex-direction:column;gap:10px"><div class="step" style="justify-content:space-between"><button data-act="shopDay" data-d="-1" aria-label="前の日">‹</button><span>' + (l.day ? C.dayLabel(l.day) : '未定') + '</span><button data-act="shopDay" data-d="1" aria-label="次の日">›</button></div><div class="chips">' + [['today', '今日'], ['tomorrow', '明日'], ['weekend', '今週末'], ['none', '未定']].map((c) => '<button class="chip ' + (l.day === C.shopDayChip(c[0], today()) ? 'on' : '') + '" data-act="shopChip" data-k="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>' + (lists().length > 1 ? '<button class="btn sec danger" data-act="shopDelList">このリストを削除</button>' : '') + '</div>' : '';
    const overdue = l.day && l.day < today() && left > 0 ? '<div class="note" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>買う日が過ぎています</span><button class="link" data-act="shopChip" data-k="today" style="color:var(--navy);font-weight:700">今日にする</button></div>' : '';
    const groups = C.shopGroups(l);
    const rows = groups.length ? groups.map((g) => '<div class="gh"><span>' + esc(g.aisle) + '</span><span>' + (g.left ? '残り ' + g.left + '/' + g.total : '完了') + '</span></div>' + g.items.map((i) =>
      '<div class="srow shrow' + (i.done ? ' done' : '') + '"><button class="cb" role="checkbox" aria-checked="' + i.done + '" aria-label="' + esc(i.name) + 'を' + (i.done ? '未購入に戻す' : '購入済みにする') + '" data-act="shopToggle" data-id="' + i.id + '">' + (i.done ? K.IC.check : '') + '</button><span class="nm">' + esc(i.name) + (i.qty > 1 ? '　×' + i.qty : '') + '</span>' +
      (i.qty > 1 ? '<span class="q"><button data-act="shopQ" data-id="' + i.id + '" data-d="-1" aria-label="減らす">－</button><button data-act="shopQ" data-id="' + i.id + '" data-d="1" aria-label="増やす">＋</button></span>' : '') +
      '<button class="x" data-act="shopDel" data-id="' + i.id + '" aria-label="' + esc(i.name) + 'を削除">×</button></div>').join('')).join('') : '<div class="empty">買うものを足しましょう。</div>';
    const names = {}; const sug = []; const have = l.items.filter((i) => !i.done).map((i) => i.name);
    l.arch.concat.apply(l.arch, lists().filter((x) => x.id !== l.id).map((x) => x.items.concat(x.arch))).forEach((i) => { if (!names[i.name] && have.indexOf(i.name) < 0 && (!S.shopIn || i.name.indexOf(S.shopIn) >= 0)) { names[i.name] = 1; sug.push(i.name); } });
    const sugHTML = sug.length ? '<div class="chips" style="flex-wrap:nowrap;overflow-x:auto">' + sug.slice(0, 8).map((n) => '<button class="chip" style="white-space:nowrap;flex:none" data-act="shopSug" data-n="' + esc(n) + '">＋ ' + esc(n) + '</button>').join('') + '</div>' : '';
    const msg = S.shopMsg ? '<div class="note" role="status" style="font-size:13px">' + esc(S.shopMsg) + '</div>' : '';
    const addRow = '<div class="addrow"><input class="in" data-f="shopIn" placeholder="例：牛乳" aria-label="買うもの" value="' + esc(S.shopIn) + '"><span class="step"><button data-act="shopQin" data-d="-1" aria-label="個数を減らす">－</button><span style="min-width:24px">' + S.shopQty + '</span><button data-act="shopQin" data-d="1" aria-label="個数を増やす">＋</button></span><button class="btn" style="width:auto;padding:0 18px" data-act="shopAdd">追加</button></div>';
    const acts = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" data-act="shopRecord">家計簿に記録</button><button class="btn sec ' + (done ? '' : 'off') + '" data-act="shopClear">片付ける</button></div>';
    const arch = l.arch.length ? '<div><button class="seg" style="width:100%;min-height:44px" data-act="shopArchToggle"><span style="font-size:14px">片付けたもの ' + l.arch.length + '件</span><span style="font-size:13px;color:var(--sub)">' + (S.shopArch ? '閉じる' : '見る ›') + '</span></button>' + (S.shopArch ? '<div class="card pad">' + l.arch.map((i) => '<div class="srow shrow"><span class="nm" style="margin-left:4px">' + esc(i.name) + (i.qty > 1 ? '　×' + i.qty : '') + '</span><button class="link" data-act="shopRestore" data-id="' + i.id + '" style="color:var(--navy)">戻す</button><button class="x" data-act="shopArchDel" data-id="' + i.id + '" aria-label="' + esc(i.name) + 'を完全に消す">×</button></div>').join('') + '<div class="acts"><button data-act="shopRestoreAll">すべて戻す</button><button class="del" data-act="shopArchAll">すべて消す</button></div></div>' : '') + '</div>' : '';
    return K.sheet('買い出し', tabs + nameRow + summary + more + '<div class="prog"><i style="width:' + pct + '%"></i></div>' + overdue + '<div class="card pad shl">' + rows + '</div>' + msg + sugHTML + addRow + acts + arch, '買い出し');
  };
  K.F.shopName = { input: (el) => { cur().name = el.value || 'リスト'; K.save(); }, change: () => K.render() };
  K.F.shopIn = { input: (el) => { S.shopIn = el.value; } };

  const touch = () => { S.shopMsg = ''; };
  function addItem() {
    const l = cur(); const nm = S.shopIn.trim(); if (!nm) return;
    const msg = C.addShopItem(l, nm, S.shopQty); S.shopIn = ''; S.shopQty = 1; S.shopMsg = msg; K.commit();
    setTimeout(() => { const i = document.querySelector('[data-f=shopIn]'); if (i) i.focus(); }, 30);
  }
  Object.assign(A, {
    openShop: () => { S.sheet = 'shop'; S.shopMore = false; S.shopArch = false; touch(); K.render(); },
    shopTab: (d) => { S.data.shop.sel = d.id; touch(); K.commit(); },
    shopAddList: () => { const n = lists().length + 1, id = K.nid('s'); lists().push({ id, name: 'リスト' + n, day: '', items: [], arch: [] }); S.data.shop.sel = id; touch(); K.commit(); },
    shopMore: () => { S.shopMore = !S.shopMore; K.render(); },
    shopDay: (d) => { const l = cur(); l.day = addDays(l.day || today(), Number(d.d)); K.commit(); },
    shopChip: (d) => { cur().day = C.shopDayChip(d.k, today()); K.commit(); },
    shopDelList: () => { if (lists().length < 2) return; const before = K.snapshot(), l = cur(); S.data.shop.lists = lists().filter((x) => x.id !== l.id); S.data.shop.sel = S.data.shop.lists[0].id; S.shopMore = false; K.save(); K.showToast('「' + l.name + '」を削除しました', () => K.restore(before)); K.render(); },
    shopToggle: (d) => { const i = cur().items.find((x) => x.id === d.id); if (i) { i.done = !i.done; touch(); K.commit(); } },
    shopDel: (d) => { const l = cur(); l.items = l.items.filter((x) => x.id !== d.id); touch(); K.commit(); },
    shopQ: (d) => { const i = cur().items.find((x) => x.id === d.id); if (i) { i.qty = Math.max(1, Math.min(9, i.qty + Number(d.d))); K.commit(); } },
    shopQin: (d) => { S.shopQty = Math.max(1, Math.min(9, S.shopQty + Number(d.d))); K.render(); },
    shopAdd: addItem,
    shopSug: (d) => { const msg = C.addShopItem(cur(), d.n, 1); S.shopMsg = msg; S.shopIn = ''; K.commit(); },
    shopClear: () => { const l = cur(), dn = l.items.filter((i) => i.done); if (!dn.length) return; l.arch = dn.map((i) => ({ id: i.id, name: i.name, qty: i.qty, done: false })).concat(l.arch); l.items = l.items.filter((i) => !i.done); S.shopMsg = dn.length + '件を片付けました'; K.commit(); },
    shopArchToggle: () => { S.shopArch = !S.shopArch; K.render(); },
    shopRestore: (d) => { const l = cur(), i = l.arch.find((x) => x.id === d.id); if (i) { l.arch = l.arch.filter((x) => x.id !== d.id); S.shopMsg = C.addShopItem(l, i.name, i.qty); K.commit(); } },
    shopRestoreAll: () => { const l = cur(); l.arch.slice().forEach((i) => C.addShopItem(l, i.name, i.qty)); l.arch = []; S.shopMsg = ''; K.commit(); },
    shopArchDel: (d) => { const l = cur(); l.arch = l.arch.filter((x) => x.id !== d.id); K.commit(); },
    shopArchAll: () => { cur().arch = []; K.commit(); },
    shopRecord: () => { const l = cur(); S.form = K.newForm(); S.form.shop = l.name; S.sheet = 'rec'; K.render(); setTimeout(() => { const i = document.getElementById('f-amt'); if (i) i.focus(); }, 50); },
  });
  const prevClose = K.onClose; K.onClose = () => { if (prevClose) prevClose(); S.shopMsg = ''; };
})();
