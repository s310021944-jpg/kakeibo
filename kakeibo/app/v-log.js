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
      cells += '<button class="day' + (s.photos && s.photos.length ? ' ph' : '') + (isT ? ' today' : '') + ((s.hito || s.mood || s.wx) ? ' hito' : '') + '" style="background:' + bg + ';color:' + fg + '" data-act="openDay" data-date="' + date + '" aria-label="' + mo + '月' + i + '日' + (s.total ? '、支出 ' + C.num(s.total) + '円' : '') + (ev ? '、予定あり' : '') + (s.hito ? '、ひとことあり' : '') + '"><span>' + i + '</span><i style="' + (ev ? 'background:' + (((s.evs.find((e) => e.color) || {}).color) || (h === 4 ? '#fff' : 'var(--navy)')) : 'visibility:hidden') + '"></i></button>';
    }
    const cal = '<div class="card pad"><div class="seg" style="margin-bottom:6px"><button class="close" data-act="calM" data-k="-1" aria-label="前の月">‹</button><b>' + y + '年' + mo + '月</b><button class="close" data-act="calM" data-k="1" aria-label="次の月">›</button></div><div class="cal7">' + '日月火水木金土'.split('').map((w) => '<span class="w">' + w + '</span>').join('') + cells + '</div>' +
      '<div class="legend"><span>支出 少</span>' + [1, 2, 3, 4].map((h) => '<i style="background:var(--h' + h + ')"></i>').join('') + '<span>多</span><span style="margin-left:8px">● 予定</span><span style="display:flex;align-items:center;gap:4px"><i class="ring"></i>ひとこと</span></div></div>';
    const upcoming = [];
    D().events.filter((e) => e.date >= t && e.date <= C.ymd(new Date(C.parse(t).getFullYear(), C.parse(t).getMonth(), C.parse(t).getDate() + 30))).forEach((e) => upcoming.push({ date: e.date, time: e.time, color: e.color || '', text: e.title + (e.place ? '（' + e.place + '）' : '') }));
    D().shop.lists.filter((l) => l.day && l.day >= t && C.shopLeft(l) > 0).forEach((l) => upcoming.push({ date: l.day, time: '', text: '買い出し（' + l.name + '）' }));
    upcoming.sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));
    const up = '<div class="card pad"><div class="hint" style="font-size:13px">これからの予定（30日以内）</div>' + (upcoming.length ? upcoming.slice(0, 6).map((u) => '<button class="row2" style="width:100%;text-align:left" data-act="openDay" data-date="' + u.date + '"><span class="a">' + (u.color ? '<i style="display:inline-block;width:10px;height:10px;border-radius:5px;background:' + u.color + ';margin-right:6px"></i>' : '') + esc(u.text) + '</span><span class="b">' + Number(u.date.slice(5, 7)) + '/' + Number(u.date.slice(8)) + (u.time ? ' ' + u.time : '') + '</span></button>').join('') : '<div class="empty" style="padding:8px 0">予定はありません。</div>') + '</div>';
    return '<div class="sc" data-k="log">' + K.header('ライフログ', 'お金の流れから、思い出をたどる') + strip + cal + up + '<button class="btn sec" data-act="evNew">予定・メモを追加</button><button class="btn sec" data-act="webOpen">ウェブ・ファイルから予定を取り込む</button></div>';
  }

  function dayScreen() {
    const date = S.sel, s = stat(date), d = C.parse(date);
    const title = (d.getMonth() + 1) + '月' + d.getDate() + '日（' + C.dowName(date) + '）';
    const head = '<div class="hd"><div class="row"><button class="iconbtn" data-act="dayBack" aria-label="カレンダーへ戻る" style="margin-left:-10px">' + IC.back + '</button><span style="display:flex;align-items:center"><button class="iconbtn" data-act="dayMove" data-d="-1" aria-label="前の日" style="font-size:20px">‹</button><b style="font-size:17px">' + title + '</b><button class="iconbtn" data-act="dayMove" data-d="1" aria-label="次の日" style="font-size:20px">›</button></span><span style="width:44px"></span></div></div>';
    const rows = [];
    s.evs.forEach((e) => rows.push('<div class="row2"><div style="display:flex;gap:12px"><span class="b" style="min-width:44px">' + (e.color ? '<i style="display:inline-block;width:10px;height:10px;border-radius:5px;background:' + e.color + ';margin-right:4px"></i>' : '') + esc(e.time || e.kind) + '</span><span><span class="a">' + esc(e.title) + '</span>' + ((e.place || (e.who && e.who.length)) ? '<div class="b">' + esc([e.place, e.who && e.who.length ? e.who.join('、') + 'と' : ''].filter(Boolean).join('・')) + '</div>' : '') + (e.note ? '<div class="b" style="white-space:pre-wrap;color:var(--text)">' + esc(e.note) + '</div>' : '') + '</span></div><div style="display:flex;align-items:center"><button class="link" data-act="evEdit" data-id="' + e.id + '">編集</button><button class="x" data-act="evDel" data-id="' + e.id + '" aria-label="' + esc(e.title) + 'を削除" style="min-width:44px;min-height:44px;font-size:18px;color:var(--sub)">×</button></div></div>'));
    s.shops.forEach((l) => rows.push('<button class="row2" style="width:100%;text-align:left" data-act="openShopList" data-id="' + l.id + '"><div style="display:flex;gap:12px"><span class="b" style="min-width:44px">買い出し</span><span class="a">' + esc(l.name) + '（残り' + C.shopLeft(l) + '件）</span></div><span class="b">›</span></button>'));
    s.exps.forEach((e) => rows.push('<div class="row2"><div style="display:flex;gap:12px"><span class="b" style="min-width:44px">支出</span><div><div class="a">' + esc(e.shop || '手入力') + '</div><div class="b">' + esc(e.cat) + (e.place ? '・' + esc(e.place) : '') + (e.who && e.who.length ? '・' + esc(e.who.join('、')) + 'と' : '') + (e.inc === false ? '・集計外' : '') + '</div>' + (e.items && e.items.length ? '<div class="b" style="white-space:normal">' + esc(e.items.slice(0, 4).map((i) => i.n).join('、') + (e.items.length > 4 ? ' ほか' + (e.items.length - 4) + '点' : '')) + '</div>' : '') + '</div></div><div style="display:flex;align-items:center"><span class="amt">' + C.num(e.amt) + '円</span><button class="link" data-act="edit" data-id="' + e.id + '">編集</button></div></div>'));
    const stream = '<div class="card pad">' + (rows.length ? rows.join('') : '<div class="empty">この日の記録はありません。</div>') + '</div>';
    const photoCard = K.photoCard ? K.photoCard(date, s.photos || []) : '';
    const hitoVal = S.hitoIn !== null ? S.hitoIn : s.hito;
    const MOODS = [['5', '最高'], ['4', 'いい'], ['3', 'ふつう'], ['2', 'いまいち'], ['1', 'つらい']], WX = [['sun', '晴れ'], ['cloud', 'くもり'], ['rain', '雨'], ['snow', '雪']];
    const chipB = (act, k, on, label) => '<button class="chip ' + (on ? 'on' : '') + '" data-act="' + act + '" data-k="' + k + '" style="min-height:38px;padding:0 12px;font-size:14px">' + label + '</button>';
    const hito = '<div class="card pad" style="display:flex;flex-direction:column;gap:10px"><div class="hint" style="font-size:13px">この日の記録</div><div class="hint">気分</div><div class="chips">' + MOODS.map((m) => chipB('dMood', m[0], String(s.mood) === m[0], m[1])).join('') + '</div><div class="hint">天気</div><div class="chips">' + WX.map((m) => chipB('dWx', m[0], s.wx === m[0], m[1])).join('') + '</div><div class="hint">できごと・日記</div><textarea class="in" data-f="hito" rows="6" maxlength="3000" placeholder="今日あったこと、食べたもの、思ったこと、なんでも" aria-label="できごと・日記" style="min-height:140px;line-height:1.6;resize:vertical;padding:10px 12px">' + esc(hitoVal) + '</textarea><div style="display:flex;justify-content:space-between;align-items:center"><span class="hint">' + [...hitoVal].length + '字</span><span style="display:flex;gap:8px">' + (s.hito ? '<button class="btn sec" style="padding:0 16px;min-height:44px;white-space:nowrap" data-act="hitoDel">消す</button>' : '') + '<button class="btn" style="padding:0 22px;min-height:44px;white-space:nowrap" data-act="hitoSave">保存</button></span></div></div>';
    const prev = (() => { const p = (y) => C.ymd(new Date(d.getFullYear() - 1, d.getMonth(), d.getDate())); const ps = stat(p()); return '<div class="note">去年の今日　' + (ps.exps.length || ps.evs.length || ps.hito ? esc(p()) + '　支出 ' + C.yen(ps.total) + (ps.hito ? '　「' + esc(ps.hito) + '」' : '') : '記録がありません') + '</div>'; })();
    return '<div class="sc" data-k="day" data-swipe="daySwipe">' + head + '<div><div class="hint" style="font-size:13px">この日の支出</div><div style="font-size:42px;font-weight:500;letter-spacing:-.5px">' + C.num(s.total) + '<small style="font-size:18px">円</small></div></div>' + stream + photoCard + hito + prev +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn sec" data-act="evNew">予定・メモを足す</button><button class="btn" data-act="recOn">支出を足す</button></div></div>';
  }
  K.screens.log = () => (S.dayPage ? dayScreen() : calScreen());

  K.sheets.ev = function () {
    const f = S.evForm;
    return K.sheet(f.id ? '予定・メモを編集' : '予定・メモを追加',
      '<div class="chips">' + ['予定', 'メモ'].map((k) => '<button class="chip ' + (f.kind === k ? 'on' : '') + '" data-act="evKind" data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
      '<label class="f">内容（必須）<input class="in" id="ev-title" data-f="evTitle" value="' + esc(f.title) + '" placeholder="例：歯医者"></label>' +
      '<label class="f">場所（任意）<input class="in" data-f="evPlace" value="' + esc(f.place || '') + '" placeholder="例：渋谷駅、○○クリニック"></label>' +
      K.whoRow(f.who || [], 'ev') + K.colorRow(f.color || '', 'evColor') +
      '<label class="f">日付<input class="in" type="date" data-f="evDate" value="' + esc(f.date) + '"></label>' +
      '<label class="f">時刻（任意）<input class="in" type="time" data-f="evTime" value="' + esc(f.time) + '"></label>' +
      '<label class="f">メモ（任意）<textarea class="in" data-f="evNote" rows="3" style="height:auto;padding:10px" placeholder="例：チケット 3,500円、持ち物…">' + esc(f.note || '') + '</textarea></label>' +
      '<button class="btn ' + (f.title.trim() ? '' : 'off') + '" data-act="evSave">' + (f.id ? '更新する' : '追加する') + '</button>', '予定・メモを追加');
  };
  K.F.evTitle = { input: (el) => { S.evForm.title = el.value; const b = document.querySelector('.sheet .btn[data-act=evSave]'); if (b) b.classList.toggle('off', !el.value.trim()); } };
  // ウェブページ・コピーした文字・写真から予定を取り込む
  const newWeb = () => ({ url: '', text: '', rows: null, busy: false, err: '', img: '', ai: false, color: '' });
  K.colorRow = (sel, act) => '<div class="hint" style="margin-bottom:-4px">色（任意）</div><div class="chips"><button class="chip ' + (!sel ? 'on' : '') + '" data-act="' + act + '" data-k="" aria-label="色なし">なし</button>' + C.EVCOLORS.map((c) => '<button class="chip ' + (sel === c[0] ? 'on' : '') + '" data-act="' + act + '" data-k="' + c[0] + '" aria-label="' + c[1] + '" style="min-width:44px"><i style="display:inline-block;width:18px;height:18px;border-radius:9px;background:' + c[0] + '"></i></button>').join('') + '</div>';
  S.web = newWeb();
  const webRows = (list) => list.map((x) => ({ on: true, date: x.date, time: x.time || '', title: x.title, place: x.place || '', uid: x.uid || '' }));
  K.sheets.web = function () {
    const m = S.web, body = [], ok = K.ocrReady && K.ocrReady();
    if (!m.rows) {
      body.push('<div class="note">試合日程・ライブ・イベントなどのページから、日付・時刻・内容・場所を読み取って予定に入れます。入れる前に確認画面で直せます。</div>');
      body.push('<label class="f">ページのURL（カレンダーのURLもOK）<input class="in" data-f="webUrl" value="' + esc(m.url) + '" placeholder="https://..." inputmode="url" autocapitalize="off" autocorrect="off"></label><button class="btn ' + (/^https:\/\//.test(m.url) && !m.busy ? '' : 'off') + '" data-act="webPage">' + (m.busy ? '読み込み中…' : 'URLから読み込む（無料）') + '</button>' + (ok ? '' : '<div class="hint">サイトによっては、アプリから直接読めないことがあります。その場合は、無料のサーバーを1つ用意するか、下の「コピーした文字」を使ってください。</div>'));
      body.push('<label class="btn sec" style="display:flex;align-items:center;justify-content:center;cursor:pointer">写真・スクショを選ぶ（無料）<input type="file" accept="image/*" data-f="webPic" style="position:absolute;opacity:0;width:1px;height:1px" aria-label="写真を選ぶ"></label>');
      if (m.img) body.push('<div class="note">写真の文字を長押し →「すべてを選択」→「コピー」。そのあと下の欄に貼り付けて「読み取る」を押します。</div><img src="' + m.img + '" alt="選んだ写真" style="width:100%;border-radius:12px;border:1px solid var(--line, #ddd)">');
      if (m.err) body.push('<div class="note" role="alert" style="background:#FBEAE6;border-color:var(--danger)">' + esc(m.err) + '</div>');
      body.push('<label class="f">コピーした文字（ページや写真から、日程の部分をコピー）<textarea class="in" data-f="webText" rows="6" style="height:auto;padding:10px" placeholder="ここに貼り付け">' + esc(m.text) + '</textarea></label><button class="btn ' + (m.text.trim() ? '' : 'off') + '" data-act="webRead">貼り付けた文字から読み取る</button><div class="hint">文字は端末の中だけで読み取ります。外には送りません。</div>');
      if (ok) body.push('<button class="link" style="padding-left:0" data-act="webAi" aria-expanded="' + m.ai + '">うまく読めないとき（AIで読み取る・少額の費用）' + (m.ai ? '▲' : '▼') + '</button>' + (m.ai ? '<button class="btn sec ' + (/^https:\/\//.test(m.url) && !m.busy ? '' : 'off') + '" data-act="webGo">上のURLをAIで読み取る</button><label class="btn sec" style="display:flex;align-items:center;justify-content:center;cursor:pointer">写真をAIで読み取る<input type="file" accept="image/*" data-f="webImg" style="position:absolute;opacity:0;width:1px;height:1px" aria-label="写真をAIで読む"></label><div class="hint">AnthropicのAPIキーを設定したサーバーが必要です。画像やURLは読み取りのためだけに送ります。</div>' : ''));
      body.push('<button class="btn sec" data-act="icsOpen">カレンダーファイル（.ics）を使う</button>');
    } else if (!m.rows.length) {
      body.push('<div class="card pad"><div class="empty">予定が見つかりませんでした。<br>日付が入った部分を含めてコピーしてみてください。</div></div><button class="btn sec" data-act="webBack">戻る</button>');
    } else {
      const n = m.rows.filter((r) => r.on).length;
      body.push('<div class="hint">' + m.rows.length + '件見つかりました。違うところは直せます。</div>');
      m.rows.forEach((r, i) => body.push('<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><button class="srow" role="checkbox" aria-checked="' + r.on + '" data-act="webTog" data-i="' + i + '" style="min-height:44px"><span>' + (r.on ? '入れる' : '入れない') + '</span><span class="cb ' + (r.on ? 'on' : '') + '" aria-hidden="true">' + (r.on ? IC.check : '') + '</span></button><input class="in" data-f="webTitle" data-i="' + i + '" value="' + esc(r.title) + '" aria-label="内容"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><input class="in" type="date" data-f="webDate" data-i="' + i + '" value="' + esc(r.date) + '" aria-label="日付"><input class="in" type="time" data-f="webTime" data-i="' + i + '" value="' + esc(r.time) + '" aria-label="時刻"></div><input class="in" data-f="webPlace" data-i="' + i + '" value="' + esc(r.place) + '" placeholder="場所" aria-label="場所"></div>'));
      body.push(K.colorRow(m.color || '', 'webColor') + '<div class="hint">選んだ色を、入れる予定すべてに付けます。</div>');
      body.push('<button class="btn ' + (n ? '' : 'off') + '" data-act="webReg">' + n + '件を予定に入れる</button><button class="btn sec" data-act="webBack">戻る</button>');
    }
    return K.sheet('予定を取り込む', body.join(''), '取り込み');
  };
  const wrow = (el) => S.web.rows[Number(el.dataset.i)];
  K.F.webUrl = { input: (el) => { S.web.url = el.value.trim(); const ok = /^https:\/\//.test(S.web.url); document.querySelectorAll('.sheet .btn[data-act=webGo],.sheet .btn[data-act=webPage]').forEach((b) => b.classList.toggle('off', !ok)); } };
  K.F.webPic = { change: (el) => { const f = el.files && el.files[0]; if (!f) return; if (S.web.img) { try { URL.revokeObjectURL(S.web.img); } catch (e) { /* 無視 */ } } S.web.img = URL.createObjectURL(f); K.render(); } };
  K.F.webText = { input: (el) => { S.web.text = el.value; const b = document.querySelector('.sheet .btn[data-act=webRead]'); if (b) b.classList.toggle('off', !el.value.trim()); } };
  K.F.webTitle = { input: (el) => { wrow(el).title = el.value; } };
  K.F.webDate = { change: (el) => { if (el.value) wrow(el).date = el.value; } };
  K.F.webTime = { change: (el) => { wrow(el).time = el.value; } };
  K.F.webPlace = { input: (el) => { wrow(el).place = el.value; } };
  function webCall(body) {
    const m = S.web; m.busy = true; m.err = ''; K.render();
    K.ocrApi('/events', { method: 'POST', body: JSON.stringify(Object.assign({ today: today() }, body)) }).then((r) => r.json().then((j) => { if (!r.ok) throw new Error(j.error || '読み取りに失敗しました'); return j; }))
      .then((j) => { m.busy = false; m.rows = webRows(j.events || []); K.render(); })
      .catch((e) => { m.busy = false; m.err = e && e.message && !/fetch|Failed|Load/i.test(e.message) ? e.message : 'サーバーに接続できませんでした。URLと通信状態を確かめてください。'; K.render(); });
  }
  K.F.webImg = { change: (el) => { const f = el.files && el.files[0]; if (!f) return; S.web.busy = true; K.render(); K.shrink(f).then((data) => webCall({ image: data })).catch((e) => { S.web.busy = false; S.web.err = e.message; K.render(); }); } };

  // カレンダーファイル（.ics）の取り込み
  S.ics = null;
  K.sheets.ics = function () {
    const m = S.ics || (S.ics = { list: null, all: false, err: '' }), body = [];
    if (!m.list) {
      body.push('<div class="note">Jリーグのクラブページなどで配っている「カレンダーファイル（.ics）」を選ぶと、試合日程などをまとめて予定に入れられます。<br>iPhoneでは、リンクを長押しして「リンク先のファイルをダウンロード」で保存し、下のボタンから選んでください。</div>');
      body.push('<label class="btn" style="display:flex;align-items:center;justify-content:center;cursor:pointer">ファイルを選ぶ<input type="file" accept=".ics,text/calendar" data-f="icsFile" style="position:absolute;opacity:0;width:1px;height:1px" aria-label="カレンダーファイルを選ぶ"></label>');
      if (m.err) body.push('<div class="note" role="alert" style="background:#FBEAE6;border-color:var(--danger)">' + esc(m.err) + '</div>');
      body.push('<div class="hint">ファイルは端末の中だけで読み取ります。外には送りません。</div>');
    } else {
      const t = today(), have = {}; D().events.forEach((e) => { if (e.uid) have[e.uid] = e; });
      const pick = m.list.filter((x) => m.all || x.date >= t);
      const nw = pick.filter((x) => !(x.uid && have[x.uid])).length, up = pick.length - nw;
      body.push('<div class="hint">' + m.list.length + '件見つかりました。' + (m.all ? '' : '今日以降は ' + pick.length + '件です。') + '</div>');
      body.push('<button class="srow" role="switch" aria-checked="' + m.all + '" data-act="icsAll"><span>過去の予定も入れる</span><span class="v">' + (m.all ? 'オン' : 'オフ') + '</span></button>');
      body.push('<div class="card pad">' + (pick.length ? pick.slice(0, 8).map((x) => '<div class="row2"><div><div class="a">' + esc(x.title) + '</div><div class="b">' + esc(x.date.slice(5).replace('-', '/') + (x.time ? ' ' + x.time : '') + (x.place ? '・' + x.place : '')) + '</div></div></div>').join('') + (pick.length > 8 ? '<div class="hint">ほか ' + (pick.length - 8) + '件</div>' : '') : '<div class="empty">入れる予定がありません。</div>') + '</div>');
      if (up) body.push('<div class="hint">すでに入っている ' + up + '件は、日時が変わっていれば更新します。</div>');
      body.push(K.colorRow(m.color || '', 'icsColor'));
      body.push('<button class="btn ' + (pick.length ? '' : 'off') + '" data-act="icsReg">' + pick.length + '件を予定に入れる</button><button class="btn sec" data-act="icsBack">ファイルを選び直す</button>');
    }
    return K.sheet('カレンダーファイルから取り込む', body.join(''), '取り込み');
  };
  K.F.icsFile = { change: (el) => {
    const f = el.files && el.files[0]; if (!f) return; const m = S.ics;
    const r = new FileReader();
    r.onload = () => { const list = C.parseIcs(String(r.result)); if (!list.length) { m.err = '予定が見つかりませんでした。カレンダーファイル（.ics）か確かめてください。'; m.list = null; } else { m.err = ''; m.list = list; } K.render(); };
    r.onerror = () => { m.err = 'ファイルを開けませんでした'; K.render(); };
    r.readAsText(f);
  } };
  K.F.evNote = { input: (el) => { S.evForm.note = el.value; } };
  K.F.evPlace = { input: (el) => { S.evForm.place = el.value; } };
  K.F.evDate = { change: (el) => { S.evForm.date = el.value || today(); } };
  K.F.evTime = { change: (el) => { S.evForm.time = el.value; } };
  K.F.hito = { input: (el) => { S.hitoIn = el.value; }, change: (el) => { S.hitoIn = el.value; const v = el.value.trim(); if (v) D().hito[S.sel] = v; else delete D().hito[S.sel]; K.save(); } };
  const keepText = () => { const el = document.querySelector('textarea[data-f=hito]'); if (el) S.hitoIn = el.value; };
  const saveMeta = (m) => { if (m.mood || m.wx) D().dmeta[S.sel] = m; else delete D().dmeta[S.sel]; K.commit(); };

  Object.assign(A, {
    calM: (d) => { S.calM = C.addMonths(S.calM, Number(d.k)); K.render(); },
    openDay: (d) => { S.sel = d.date; S.calM = C.ym(d.date); S.dayPage = true; S.hitoIn = null; K.render(); },
    dayBack: () => { S.dayPage = false; S.hitoIn = null; K.render(); },
    dayMove: (d) => { const x = C.parse(S.sel); S.sel = C.ymd(new Date(x.getFullYear(), x.getMonth(), x.getDate() + Number(d.d))); S.calM = C.ym(S.sel); S.hitoIn = null; K.render(); },
    daySwipe: (d) => A.dayMove({ d: d.d }),
    evNew: () => { S.evForm = { title: '', date: S.dayPage ? S.sel : today(), time: '', place: '', who: [], note: '', color: '', id: '', kind: '予定' }; S.sheet = 'ev'; K.render(); },
    webOpen: () => { S.web = newWeb(); S.sheet = 'web'; K.render(); },
    webAi: () => { S.web.ai = !S.web.ai; K.render(); },
    webPage: () => {
      const m = S.web; if (m.busy || !/^https:\/\//.test(m.url)) return;
      m.busy = true; m.err = ''; K.render();
      const viaServer = K.ocrReady && K.ocrReady();
      const direct = () => fetch(m.url).then((r) => { if (!r.ok) throw new Error('ページを開けませんでした（' + r.status + '）'); return r.text(); }).then((t) => /^\s*BEGIN:VCALENDAR/i.test(t) ? { ics: t } : { text: t.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d|dd|dt)>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').split(/\n/).map((l) => l.replace(/[ \t\u3000]+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, 30000) });
      (viaServer ? K.ocrApi('/page', { method: 'POST', body: JSON.stringify({ url: m.url }) }).then((r) => r.json().then((j) => { if (!r.ok) throw new Error(j.error || '読み込めませんでした'); return j; })) : direct().catch((e) => { throw new Error(e && e.name === 'TypeError' ? 'このサイトは、アプリから直接は読み込めませんでした。下の「コピーした文字」に貼り付けるか、読み取りサーバーを設定してください。' : e.message); }))
        .then((j) => { m.busy = false; const list = j.ics ? C.parseIcs(j.ics) : C.parseEventsText(j.text || '', today()); m.rows = webRows(list); K.render(); })
        .catch((e) => { m.busy = false; m.err = e && e.message && !/fetch|Failed|Load/i.test(e.message) ? e.message : 'サーバーに接続できませんでした。URLと通信状態を確かめてください。'; K.render(); });
    },
    webBack: () => { S.web.rows = null; K.render(); },
    webTog: (d) => { const r = S.web.rows[Number(d.i)]; r.on = !r.on; K.render(); },
    webGo: () => { const m = S.web; if (m.busy || !/^https:\/\//.test(m.url)) return; webCall({ url: m.url }); },
    webRead: () => { const m = S.web; if (!m.text.trim()) return; m.rows = webRows(C.parseEventsText(m.text, today())); K.render(); },
    webReg: () => {
      const pick = S.web.rows.filter((r) => r.on && r.title.trim() && /^\d{4}-\d{2}-\d{2}$/.test(r.date)); if (!pick.length) return;
      const before = K.snapshot(); let add = 0;
      pick.forEach((x) => { const t = x.title.trim(); if (D().events.some((e) => e.date === x.date && e.title === t && (e.time || '') === x.time)) return; D().events.push({ id: K.nid('v'), date: x.date, time: x.time, title: t, place: x.place.trim(), color: S.web.color || '', uid: '', kind: '予定' }); add++; });
      S.sheet = null; S.web = newWeb(); K.save(); K.showToast(add + '件を予定に入れました' + (add < pick.length ? '（同じ予定は除きました）' : ''), () => K.restore(before)); K.render();
    },
    icsOpen: () => { S.ics = { list: null, all: false, err: '' }; S.sheet = 'ics'; K.render(); },
    icsColor: (d) => { S.ics.color = d.k; K.render(); },
    icsAll: () => { S.ics.all = !S.ics.all; K.render(); },
    icsBack: () => { S.ics = { list: null, all: false, err: '' }; K.render(); },
    icsReg: () => {
      const m = S.ics, t = today(), pick = m.list.filter((x) => m.all || x.date >= t); if (!pick.length) return;
      const before = K.snapshot(); let add = 0, upd = 0;
      pick.forEach((x) => {
        const ex = x.uid && D().events.find((e) => e.uid === x.uid);
        if (ex) { if (m.color && ex.color !== m.color) { ex.color = m.color; upd++; } if (ex.date !== x.date || ex.time !== x.time || ex.title !== x.title || ex.place !== x.place) { ex.date = x.date; ex.time = x.time; ex.title = x.title; ex.place = x.place; upd++; } return; }
        if (D().events.some((e) => e.date === x.date && e.title === x.title && (e.time || '') === x.time)) return;
        D().events.push({ id: K.nid('v'), date: x.date, time: x.time, title: x.title, place: x.place, color: m.color || '', uid: x.uid, kind: '予定' }); add++;
      });
      S.sheet = null; S.ics = null; K.save(); K.showToast(add + '件追加' + (upd ? '、' + upd + '件更新' : '') + 'しました', () => K.restore(before)); K.render();
    },
    evKind: (d) => { S.evForm.kind = d.k; K.render(); },
    evColor: (d) => { S.evForm.color = d.k; K.render(); },
    webColor: (d) => { S.web.color = d.k; K.render(); },
    evEdit: (d) => { const e = D().events.find((x) => x.id === d.id); if (!e) return; S.evForm = { id: e.id, title: e.title, date: e.date, time: e.time || '', place: e.place || '', who: (e.who || []).slice(), note: e.note || '', color: e.color || '', kind: e.kind, uid: e.uid || '' }; S.sheet = 'ev'; K.render(); },
    evSave: () => {
      const f0 = S.evForm;
      if (f0 && f0.id) {
        if (!f0.title.trim()) return; const e = D().events.find((x) => x.id === f0.id); if (!e) return;
        const before = K.snapshot();
        Object.assign(e, { title: f0.title.trim(), date: f0.date, time: f0.time, place: (f0.place || '').trim(), who: (f0.who || []).slice(), note: (f0.note || '').trim(), color: f0.color || '', kind: f0.kind });
        S.sheet = null; S.evForm = null; S.sel = e.date; K.save(); K.showToast('更新しました', () => K.restore(before)); K.render(); return;
      } const f = S.evForm; if (!f.title.trim()) return; D().events.push({ id: K.nid('v'), date: f.date, time: f.time, title: f.title.trim(), place: (f.place || '').trim(), who: (f.who || []).slice(), note: (f.note || '').trim(), color: f.color || '', uid: '', kind: f.kind }); S.sheet = null; S.evForm = null; S.sel = f.date; K.save(); K.showToast(f.kind + 'を追加しました'); K.render(); },
    evDel: (d) => { const before = K.snapshot(); D().events = D().events.filter((e) => e.id !== d.id); K.save(); K.showToast('削除しました', () => K.restore(before)); K.render(); },
    hitoSave: () => { const v = (S.hitoIn !== null ? S.hitoIn : (D().hito[S.sel] || '')).trim(); if (v) D().hito[S.sel] = v; else delete D().hito[S.sel]; S.hitoIn = null; K.showToast('保存しました'); K.commit(); },
    dMood: (d) => { keepText(); const m = D().dmeta[S.sel] || { mood: 0, wx: '' }; m.mood = m.mood === +d.k ? 0 : +d.k; saveMeta(m); },
    dWx: (d) => { keepText(); const m = D().dmeta[S.sel] || { mood: 0, wx: '' }; m.wx = m.wx === d.k ? '' : d.k; saveMeta(m); },
    hitoDel: () => { delete D().hito[S.sel]; S.hitoIn = null; K.commit(); },
    recOn: () => { S.form = K.newForm(); S.form.date = S.sel; S.sheet = 'rec'; K.render(); setTimeout(() => { const i = document.getElementById('f-amt'); if (i) i.focus(); }, 50); },
    openShopList: (d) => { D().shop.sel = d.id; S.sheet = 'shop'; K.render(); },
  });
  const pt = K.onTab; K.onTab = (t) => { if (pt) pt(t); if (t === 'log') { S.dayPage = false; S.calM = C.ym(today()); } };
  const pc = K.onClose; K.onClose = () => { if (pc) pc(); S.evForm = null; };
})();
