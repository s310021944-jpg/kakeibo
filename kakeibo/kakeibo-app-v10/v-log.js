(function () {
  'use strict';
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today, IC = K.IC;
  Object.assign(S, { calM: C.ym(today()), sel: today(), dayPage: false, evForm: null, hitoIn: null });
  const D = () => S.data;
  const stat = (date) => C.dayInfo(D(), date);

  function calScreen() {
    const m = S.calM, t = today(), [y, mo] = m.split('-').map(Number), first = new Date(y, mo - 1, 1).getDay(), n = C.daysIn(m);
    const total = C.monthTotal(D().expenses, m);
    let recDays = 0, evCnt = 0;
    for (let i = 1; i <= n; i++) { const date = m + '-' + C.pad(i), s = stat(date); if (s.exps.length || s.evs.length || s.hito) recDays++; evCnt += s.evs.length; }
    const strip = '<div class="stat3">' + [['今月の支出', C.num(total) + '円'], ['記録した日', recDays + '日'], ['予定・メモ', evCnt + '件']].map((x) => '<div class="card"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>').join('') + '</div>';
    const heatCol = ['none', '#E3EAF2', '#C4D2E3', '#9DB3CC', '#4F6D91'], dark = '#fff';
    let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let i = 1; i <= n; i++) {
      const date = m + '-' + C.pad(i), s = stat(date), h = C.heatOf(s.total), isT = date === t;
      const bg = 'var(--h' + h + ')', fg = h === 4 ? '#fff' : 'var(--text)';
      const ev = s.evs.length > 0 || s.shops.length > 0;
      cells += '<button class="day' + (isT ? ' today' : '') + (s.hito ? ' hito' : '') + '" style="background:' + bg + ';color:' + fg + '" data-act="openDay" data-date="' + date + '" aria-label="' + mo + '月' + i + '日' + (s.total ? '、支出 ' + C.num(s.total) + '円' : '') + (ev ? '、予定あり' : '') + (s.hito ? '、ひとことあり' : '') + '"><span>' + i + '</span><i style="' + (ev ? 'background:' + (h === 4 ? '#fff' : 'var(--navy)') : 'visibility:hidden') + '"></i></button>';
    }
    const cal = '<div class="card pad"><div class="seg" style="margin-bottom:6px"><button class="close" data-act="calM" data-k="-1" aria-label="前の月">‹</button><b>' + y + '年' + mo + '月</b><button class="close" data-act="calM" data-k="1" aria-label="次の月">›</button></div><div class="cal7">' + '日月火水木金土'.split('').map((w) => '<span class="w">' + w + '</span>').join('') + cells + '</div>' +
      '<div class="legend"><span>支出 少</span>' + [1, 2, 3, 4].map((h) => '<i style="background:var(--h' + h + ')"></i>').join('') + '<span>多</span><span style="margin-left:8px">● 予定</span><span style="display:flex;align-items:center;gap:4px"><i class="ring"></i>ひとこと</span></div></div>';
    const upcoming = [];
    D().events.filter((e) => e.date >= t && e.date <= C.ymd(new Date(C.parse(t).getFullYear(), C.parse(t).getMonth(), C.parse(t).getDate() + 30))).forEach((e) => upcoming.push({ date: e.date, time: e.time, text: e.title }));
    D().shop.lists.filter((l) => l.day && l.day >= t && C.shopLeft(l) > 0).forEach((l) => upcoming.push({ date: l.day, time: '', text: '買い出し（' + l.name + '）' }));
    upcoming.sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));
    const up = '<div class="card pad"><div class="hint" style="font-size:13px">これからの予定（30日以内）</div>' + (upcoming.length ? upcoming.slice(0, 6).map((u) => '<button class="row2" style="width:100%;text-align:left" data-act="openDay" data-date="' + u.date + '"><span class="a">' + esc(u.text) + '</span><span class="b">' + Number(u.date.slice(5, 7)) + '/' + Number(u.date.slice(8)) + (u.time ? ' ' + u.time : '') + '</span></button>').join('') : '<div class="empty" style="padding:8px 0">予定はありません。</div>') + '</div>';
    return '<div class="sc" data-k="log">' + K.header('ライフログ', 'お金の流れから、思い出をたどる') + strip + cal + up + '<button class="btn sec" data-act="evNew">予定・メモを追加</button></div>';
  }

  function dayScreen() {
    const date = S.sel, s = stat(date), d = C.parse(date);
    const title = (d.getMonth() + 1) + '月' + d.getDate() + '日（' + C.dowName(date) + '）';
    const head = '<div class="hd"><div class="row"><button class="iconbtn" data-act="dayBack" aria-label="カレンダーへ戻る" style="margin-left:-10px">' + IC.back + '</button><span style="display:flex;align-items:center"><button class="iconbtn" data-act="dayMove" data-d="-1" aria-label="前の日" style="font-size:20px">‹</button><b style="font-size:17px">' + title + '</b><button class="iconbtn" data-act="dayMove" data-d="1" aria-label="次の日" style="font-size:20px">›</button></span><span style="width:44px"></span></div></div>';
    const rows = [];
    s.evs.forEach((e) => rows.push('<div class="row2"><div style="display:flex;gap:12px"><span class="b" style="min-width:44px">' + esc(e.time || e.kind) + '</span><span class="a">' + esc(e.title) + '</span></div><button class="x" data-act="evDel" data-id="' + e.id + '" aria-label="' + esc(e.title) + 'を削除" style="min-width:44px;min-height:44px;font-size:18px;color:var(--sub)">×</button></div>'));
    s.shops.forEach((l) => rows.push('<button class="row2" style="width:100%;text-align:left" data-act="openShopList" data-id="' + l.id + '"><div style="display:flex;gap:12px"><span class="b" style="min-width:44px">買い出し</span><span class="a">' + esc(l.name) + '（残り' + C.shopLeft(l) + '件）</span></div><span class="b">›</span></button>'));
    s.exps.forEach((e) => rows.push('<div class="row2"><div style="display:flex;gap:12px"><span class="b" style="min-width:44px">支出</span><div><div class="a">' + esc(e.shop || '手入力') + '</div><div class="b">' + esc(e.cat) + (e.inc === false ? '・集計外' : '') + '</div>' + (e.items && e.items.length ? '<div class="b" style="white-space:normal">' + esc(e.items.slice(0, 4).map((i) => i.n).join('、') + (e.items.length > 4 ? ' ほか' + (e.items.length - 4) + '点' : '')) + '</div>' : '') + '</div></div><div style="display:flex;align-items:center"><span class="amt">' + C.num(e.amt) + '円</span><button class="link" data-act="edit" data-id="' + e.id + '">編集</button></div></div>'));
    const stream = '<div class="card pad">' + (rows.length ? rows.join('') : '<div class="empty">この日の記録はありません。</div>') + '</div>';
    const hitoVal = S.hitoIn !== null ? S.hitoIn : s.hito;
    const hito = '<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="hint" style="font-size:13px">ひとこと</div>' + (s.hito ? '<div style="font-size:15px;line-height:1.6">' + esc(s.hito) + '</div><button class="link" style="align-self:flex-start;padding-left:0;color:var(--danger)" data-act="hitoDel">消す</button>' : '') + '<div style="display:grid;grid-template-columns:minmax(0,1fr) 72px;gap:8px"><input class="in" data-f="hito" placeholder="この日をひとことで" value="' + esc(s.hito ? '' : hitoVal) + '" aria-label="ひとこと"><button class="btn" style="padding:0" data-act="hitoSave">残す</button></div></div>';
    const prev = (() => { const p = (y) => C.ymd(new Date(d.getFullYear() - 1, d.getMonth(), d.getDate())); const ps = stat(p()); return '<div class="note">去年の今日　' + (ps.exps.length || ps.evs.length || ps.hito ? esc(p()) + '　支出 ' + C.yen(ps.total) + (ps.hito ? '　「' + esc(ps.hito) + '」' : '') : '記録がありません') + '</div>'; })();
    return '<div class="sc" data-k="day" data-swipe="daySwipe">' + head + '<div><div class="hint" style="font-size:13px">この日の支出</div><div style="font-size:42px;font-weight:500;letter-spacing:-.5px">' + C.num(s.total) + '<small style="font-size:18px">円</small></div></div>' + stream + hito + prev +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn sec" data-act="evNew">予定・メモを足す</button><button class="btn" data-act="recOn">支出を足す</button></div></div>';
  }
  K.screens.log = () => (S.dayPage ? dayScreen() : calScreen());

  K.sheets.ev = function () {
    const f = S.evForm;
    return K.sheet('予定・メモを追加',
      '<div class="chips">' + ['予定', 'メモ'].map((k) => '<button class="chip ' + (f.kind === k ? 'on' : '') + '" data-act="evKind" data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
      '<label class="f">内容（必須）<input class="in" id="ev-title" data-f="evTitle" value="' + esc(f.title) + '" placeholder="例：歯医者"></label>' +
      '<label class="f">日付<input class="in" type="date" data-f="evDate" value="' + esc(f.date) + '"></label>' +
      '<label class="f">時刻（任意）<input class="in" type="time" data-f="evTime" value="' + esc(f.time) + '"></label>' +
      '<button class="btn ' + (f.title.trim() ? '' : 'off') + '" data-act="evSave">追加する</button>', '予定・メモを追加');
  };
  K.F.evTitle = { input: (el) => { S.evForm.title = el.value; const b = document.querySelector('.sheet .btn[data-act=evSave]'); if (b) b.classList.toggle('off', !el.value.trim()); } };
  K.F.evDate = { change: (el) => { S.evForm.date = el.value || today(); } };
  K.F.evTime = { change: (el) => { S.evForm.time = el.value; } };
  K.F.hito = { input: (el) => { S.hitoIn = el.value; } };

  Object.assign(A, {
    calM: (d) => { S.calM = C.addMonths(S.calM, Number(d.k)); K.render(); },
    openDay: (d) => { S.sel = d.date; S.calM = C.ym(d.date); S.dayPage = true; S.hitoIn = null; K.render(); },
    dayBack: () => { S.dayPage = false; S.hitoIn = null; K.render(); },
    dayMove: (d) => { const x = C.parse(S.sel); S.sel = C.ymd(new Date(x.getFullYear(), x.getMonth(), x.getDate() + Number(d.d))); S.calM = C.ym(S.sel); S.hitoIn = null; K.render(); },
    daySwipe: (d) => A.dayMove({ d: d.d }),
    evNew: () => { S.evForm = { title: '', date: S.dayPage ? S.sel : today(), time: '', kind: '予定' }; S.sheet = 'ev'; K.render(); },
    evKind: (d) => { S.evForm.kind = d.k; K.render(); },
    evSave: () => { const f = S.evForm; if (!f.title.trim()) return; D().events.push({ id: K.nid('v'), date: f.date, time: f.time, title: f.title.trim(), kind: f.kind }); S.sheet = null; S.evForm = null; S.sel = f.date; K.save(); K.showToast(f.kind + 'を追加しました'); K.render(); },
    evDel: (d) => { const before = K.snapshot(); D().events = D().events.filter((e) => e.id !== d.id); K.save(); K.showToast('削除しました', () => K.restore(before)); K.render(); },
    hitoSave: () => { const v = (S.hitoIn || '').trim(); if (!v) return; D().hito[S.sel] = v; S.hitoIn = null; K.commit(); },
    hitoDel: () => { delete D().hito[S.sel]; S.hitoIn = null; K.commit(); },
    recOn: () => { S.form = K.newForm(); S.form.date = S.sel; S.sheet = 'rec'; K.render(); setTimeout(() => { const i = document.getElementById('f-amt'); if (i) i.focus(); }, 50); },
    openShopList: (d) => { D().shop.sel = d.id; S.sheet = 'shop'; K.render(); },
  });
  const pt = K.onTab; K.onTab = (t) => { if (pt) pt(t); if (t === 'log') { S.dayPage = false; S.calM = C.ym(today()); } };
  const pc = K.onClose; K.onClose = () => { if (pc) pc(); S.evForm = null; };
})();
