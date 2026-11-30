(function () {
  'use strict';
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today, IC = K.IC;
  Object.assign(S, { pid: null, pForm: null, rForm: null });
  const D = () => S.data, proj = (id) => D().projects.find((p) => p.id === id);
  const COLORS = ['#1F3A56', '#C2693A', '#5C8A6B', '#A98BBF', '#4F6D91', '#8A8F98'];
  const KINDS = { balance: ['貯める・残高', '残高と目標までの進み'], limit: ['使いすぎない・予算', '使った額と残り'], net: ['増減を見る・収支', '入った額と出た額の差'] };
  const icon = (p, s) => '<span class="pic" style="' + (s ? 'width:' + s + 'px;height:' + s + 'px;' : '') + 'border-color:' + p.color + ';color:' + p.color + '">' + (IC[p.icon] || IC.wallet) + '</span>';

  function list() {
    const ps = D().projects;
    const cards = ps.map((p) => {
      const c = C.projCalc(p, today());
      return '<button class="card pad pcard" data-act="pOpen" data-id="' + p.id + '">' + icon(p) + '<span style="flex:1;min-width:0;text-align:left"><div class="a" style="font-size:16px;font-weight:600">' + esc(p.name) + '</div><div class="b" style="font-size:13px;color:var(--sub)">' + c.label + '　<b style="color:var(--text);font-size:16px">' + C.num(c.main) + '円</b></div>' + (c.pct !== null ? '<div class="prog" style="margin:6px 0 2px"><i style="width:' + c.pct + '%;background:' + p.color + '"></i></div>' : '') + '<div class="b" style="font-size:13px;color:var(--sub)">' + esc(c.note) + '</div></span><span class="b">›</span></button>';
    }).join('');
    return '<div class="sc" data-k="fund">' + K.header('資金管理', '目的ごとに、お金の行き先を見守る') + (cards || '<div class="card pad"><div class="empty">まだプロジェクトがありません。<br>「旅行資金」「貯金」など、目的ごとに作れます。</div></div>') + '<button class="btn" data-act="pNew">プロジェクトを作る</button></div>';
  }
  function trend(p) {
    const pts = C.projSeries(p); if (pts.length < 2) return '<div class="empty">記録が増えると、推移が出ます。</div>';
    const mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts), W = 300, H = 90, r = (mx - mn) || 1;
    const xy = pts.map((v, i) => (i / (pts.length - 1) * W).toFixed(1) + ',' + (H - 6 - (v - mn) / r * (H - 12)).toFixed(1)).join(' ');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="推移のグラフ"><polyline points="' + xy + '" fill="none" stroke="' + p.color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }
  function detail() {
    const p = proj(S.pid); if (!p) { S.pid = null; return list(); }
    const c = C.projCalc(p, today()), rs = p.records.slice().sort((a, b) => b.date.localeCompare(a.date));
    const head = '<div class="hd"><div class="row"><button class="iconbtn" data-act="pBack" aria-label="一覧に戻る" style="margin-left:-10px">' + IC.back + '</button><button class="close" data-act="pEdit">編集</button></div><h1 style="margin-top:-6px">' + esc(p.name) + '</h1>' + (p.purpose ? '<div class="sub">' + esc(p.purpose) + '</div>' : '') + '</div>';
    const hero = '<div class="card pad" style="display:flex;gap:14px;align-items:center">' + icon(p, 52) + '<div style="flex:1;min-width:0"><div class="hint">' + c.label + '</div><div style="font-size:32px;font-weight:500;color:var(--navy)">' + C.num(c.main) + '<small style="font-size:16px">円</small></div>' + (c.pct !== null ? '<div class="prog" style="margin:4px 0"><i style="width:' + c.pct + '%;background:' + p.color + '"></i></div>' : '') + '<div class="hint">' + esc(c.note) + '</div></div></div>';
    const stats = '<div class="stat3" style="grid-template-columns:1fr 1fr"><div class="card"><span>入った額</span><b>' + C.yen(c.inn) + '</b></div><div class="card"><span>出た額</span><b>' + C.yen(c.out) + '</b></div></div>';
    const recs = '<div class="card pad"><div class="hint">記録</div>' + (rs.length ? rs.map((r) => '<div class="row2"><div><div class="a">' + esc(r.memo || (r.type === 'in' ? '入金' : '出金')) + '</div><div class="b">' + Number(r.date.slice(5, 7)) + '/' + Number(r.date.slice(8)) + (r.tag ? '・' + esc(r.tag) : '') + (r.src ? '・家計簿から' : '') + '</div></div><div style="display:flex;align-items:center"><span class="amt" style="color:' + (r.type === 'in' ? 'var(--navy)' : 'var(--text)') + '">' + (r.type === 'in' ? '+' : '−') + C.num(r.amt) + '円</span><button class="x" data-act="rDel" data-id="' + r.id + '" aria-label="この記録を削除" style="min-width:44px;min-height:44px;font-size:18px;color:var(--sub)">×</button></div></div>').join('') : '<div class="empty">記録はまだありません。</div>') + '</div>';
    const add = '<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="hint">記録を足す</div><div class="chips"><button class="chip ' + (S.rForm.type === 'in' ? 'on' : '') + '" data-act="rType" data-k="in">入金</button><button class="chip ' + (S.rForm.type === 'out' ? 'on' : '') + '" data-act="rType" data-k="out">出金</button></div>' + K.tagRow(p, S.rForm.tag, 'r') + '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px"><input class="in" inputmode="numeric" data-f="rAmt" placeholder="金額" value="' + esc(S.rForm.amt) + '" aria-label="金額"><input class="in" data-f="rMemo" placeholder="メモ" value="' + esc(S.rForm.memo) + '" aria-label="メモ"></div><button class="btn ' + (parseInt(S.rForm.amt, 10) > 0 ? '' : 'off') + '" data-act="rAdd">記録する</button></div>';
    const win = p.kind === 'limit' ? C.projWindow(p, today()) : p.records, tt = C.tagTotals(win).filter((x) => x.tag);
    const tagCard = tt.length ? '<div class="card pad"><div class="hint">タグ別' + (p.period === 'month' ? '（今月）' : p.period === 'week' ? '（今週）' : '') + '</div>' + tt.map((x) => '<div class="row2"><span class="a">' + esc(x.tag) + '<small class="hint">　' + x.cnt + '件</small></span><span class="amt">' + (x.out ? C.num(x.out) + '円' : '') + (x.out && x.inn ? ' / ' : '') + (x.inn ? '+' + C.num(x.inn) + '円' : '') + '</span></div>').join('') + '</div>' : '';
    return '<div class="sc" data-k="pd">' + head + hero + stats + tagCard + '<div class="card pad"><div class="hint">推移</div>' + trend(p) + '</div>' + add + recs + '</div>';
  }
  K.screens.fund = () => (S.pid ? detail() : list());

  K.sheets.proj = function () {
    const f = S.pForm;
    return K.sheet(f.id ? 'プロジェクトを編集' : 'プロジェクトを作る',
      '<label class="f">名前（必須）<input class="in" data-f="pName" value="' + esc(f.name) + '" placeholder="例：旅行資金"></label>' +
      '<label class="f">目的（任意）<input class="in" data-f="pPurpose" value="' + esc(f.purpose) + '" placeholder="例：来春の沖縄旅行"></label>' +
      '<div class="hint">見方</div><div class="chips">' + Object.keys(KINDS).map((k) => '<button class="chip ' + (f.kind === k ? 'on' : '') + '" data-act="pKind" data-k="' + k + '">' + KINDS[k][0] + '</button>').join('') + '</div><div class="hint">' + KINDS[f.kind][1] + '</div>' +
      (f.kind !== 'net' ? '<label class="f">' + (f.kind === 'limit' ? '予算' : '目標額') + '（円・任意）<input class="in" inputmode="numeric" data-f="pGoal" value="' + esc(f.goal) + '"></label>' : '') +
      (f.kind === 'limit' ? '<div class="hint">予算の期間</div><div class="chips">' + [['', '通算'], ['month', '毎月'], ['week', '毎週']].map((x) => '<button class="chip ' + ((f.period || '') === x[0] ? 'on' : '') + '" data-act="pPeriod" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><div class="hint">' + ({ '': '作ってからの合計で見ます', month: '毎月1日に、使用額が0に戻ります', week: '毎週月曜に、使用額が0に戻ります' })[f.period || ''] + '</div>' : '') +
      (f.kind === 'balance' ? '<label class="f">はじめの残高（円）<input class="in" inputmode="numeric" data-f="pInit" value="' + esc(f.initial) + '"></label>' : '') +
      '<div class="hint">色とアイコン</div><div class="chips">' + COLORS.map((c) => '<button class="chip ' + (f.color === c ? 'on' : '') + '" data-act="pColor" data-k="' + c + '" aria-label="色 ' + c + '" style="min-width:44px"><i style="display:inline-block;width:18px;height:18px;border-radius:9px;background:' + c + '"></i></button>').join('') + '</div><div class="chips">' + K.ICONS.map((i) => '<button class="chip ' + (f.icon === i ? 'on' : '') + '" data-act="pIcon" data-k="' + i + '" aria-label="アイコン ' + i + '" style="min-width:44px">' + IC[i] + '</button>').join('') + '</div>' +
      '<button class="btn ' + (f.name.trim() ? '' : 'off') + '" data-act="pSave">' + (f.id ? '保存する' : '作る') + '</button>' + (f.id ? '<button class="btn sec danger" data-act="pDel">このプロジェクトを削除</button>' : ''), 'プロジェクト');
  };
  const dig = (el, n) => { const v = el.value.replace(/[^0-9]/g, '').slice(0, 9); if (v !== el.value) el.value = v; return v; };
  K.F.pName = { input: (el) => { S.pForm.name = el.value; const b = document.querySelector('.sheet .btn[data-act=pSave]'); if (b) b.classList.toggle('off', !el.value.trim()); } };
  K.F.pPurpose = { input: (el) => { S.pForm.purpose = el.value; } };
  K.F.pGoal = { input: (el) => { S.pForm.goal = dig(el); } };
  K.F.pInit = { input: (el) => { S.pForm.initial = dig(el); } };
  K.F.rAmt = { input: (el) => { S.rForm.amt = dig(el); const b = document.querySelector('.btn[data-act=rAdd]'); if (b) b.classList.toggle('off', !(parseInt(S.rForm.amt, 10) > 0)); } };
  K.F.rMemo = { input: (el) => { S.rForm.memo = el.value; } };
  S.rForm = { type: 'in', amt: '', memo: '', tag: '' };
  // タグ（プロジェクトの中の分類）。kind: 'r'=プロジェクト画面 / 'x'=支出の登録画面
  S.tagAdd = ''; S.tagText = '';
  K.tagRow = (p, sel, kind) => !p ? '' : '<div class="hint" style="margin-bottom:-4px">タグ（任意）</div><div class="chips">' + (p.tags || []).map((n) => '<button class="chip ' + (sel === n ? 'on' : '') + '" data-act="tagTog" data-k="' + kind + '" data-n="' + esc(n) + '" role="checkbox" aria-checked="' + (sel === n) + '">' + esc(n) + '</button>').join('') + '<button class="chip dash" data-act="tagOpen" data-k="' + kind + '">＋ タグを足す</button></div>' + (S.tagAdd === kind ? '<div style="display:flex;gap:8px"><input class="in" id="tag-new" data-f="tagNew" placeholder="例：馬券、交通、飲食" maxlength="12" value="' + esc(S.tagText) + '"><button class="btn" style="width:auto;flex:none;white-space:nowrap;padding:0 22px" data-act="tagAdd" data-k="' + kind + '">追加</button></div>' : '');
  K.F.tagNew = { input: (el) => { S.tagText = el.value; } };

  Object.assign(A, {
    pOpen: (d) => { S.pid = d.id; S.rForm = { type: 'in', amt: '', memo: '', tag: '' }; S.tagAdd = ''; K.render(); },
    tagTog: (d) => { if (d.k === 'x') S.form.ptag = S.form.ptag === d.n ? '' : d.n; else S.rForm.tag = S.rForm.tag === d.n ? '' : d.n; K.render(); },
    tagOpen: (d) => { S.tagAdd = S.tagAdd === d.k ? '' : d.k; S.tagText = ''; K.render(); if (S.tagAdd) setTimeout(() => { const i = document.getElementById('tag-new'); if (i) i.focus(); }, 60); },
    tagAdd: (d) => {
      const n = (S.tagText || '').trim().slice(0, 12); if (!n) return;
      const p = d.k === 'x' ? proj(S.form.proj) : proj(S.pid); if (!p) return;
      p.tags = p.tags || []; if (p.tags.indexOf(n) < 0 && p.tags.length < 12) p.tags.push(n);
      if (d.k === 'x') S.form.ptag = n; else S.rForm.tag = n;
      S.tagAdd = ''; S.tagText = ''; K.save(); K.render();
    },
    pBack: () => { S.pid = null; K.render(); },
    pNew: () => { S.pForm = { id: '', name: '', purpose: '', kind: 'balance', goal: '', initial: '0', period: '', color: COLORS[0], icon: 'wallet' }; S.sheet = 'proj'; K.render(); },
    pEdit: () => { const p = proj(S.pid); S.pForm = { id: p.id, name: p.name, purpose: p.purpose || '', kind: p.kind, goal: p.goal ? String(p.goal) : '', initial: String(p.initial || 0), period: p.period || '', color: p.color, icon: p.icon }; S.sheet = 'proj'; K.render(); },
    pPeriod: (d) => { S.pForm.period = d.k; K.render(); },
    pKind: (d) => { S.pForm.kind = d.k; K.render(); }, pColor: (d) => { S.pForm.color = d.k; K.render(); }, pIcon: (d) => { S.pForm.icon = d.k; K.render(); },
    pSave: () => {
      const f = S.pForm; if (!f.name.trim()) return;
      const vals = { name: f.name.trim(), purpose: f.purpose.trim(), kind: f.kind, goal: parseInt(f.goal, 10) || 0, initial: f.kind === 'balance' ? (parseInt(f.initial, 10) || 0) : 0, period: f.kind === 'limit' ? (f.period || '') : '', color: f.color, icon: f.icon };
      if (f.id) Object.assign(proj(f.id), vals); else { const p = Object.assign({ id: K.nid('p'), records: [] }, vals); D().projects.push(p); S.pid = p.id; }
      S.sheet = null; K.save(); K.showToast('保存しました'); K.render();
    },
    pDel: () => { const before = K.snapshot(); D().projects = D().projects.filter((p) => p.id !== S.pForm.id); S.pid = null; S.sheet = null; K.save(); K.showToast('プロジェクトを削除しました', () => K.restore(before)); K.render(); },
    rType: (d) => { S.rForm.type = d.k; K.render(); },
    rAdd: () => { const f = S.rForm, a = parseInt(f.amt, 10); if (!(a > 0)) return; proj(S.pid).records.push({ id: K.nid('r'), type: f.type, amt: a, date: today(), memo: f.memo.trim(), src: '', tag: f.tag || '' }); S.rForm = { type: f.type, amt: '', memo: '', tag: f.tag || '' }; K.save(); K.showToast('記録しました'); K.render(); },
    rDel: (d) => { const before = K.snapshot(); const p = proj(S.pid); p.records = p.records.filter((r) => r.id !== d.id); K.save(); K.showToast('削除しました', () => K.restore(before)); K.render(); },
  });
  const pt = K.onTab; K.onTab = (t) => { if (pt) pt(t); if (t === 'fund') S.pid = null; };
  const pc = K.onClose; K.onClose = () => { if (pc) pc(); S.pForm = null; };
})();
