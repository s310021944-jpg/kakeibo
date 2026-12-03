(function () {
  'use strict';
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today, IC = K.IC;
  Object.assign(S, { pid: null, pForm: null, rForm: null, pPick: null, pRange: 'all' });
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
    const t0 = today(), ym0 = t0.slice(0, 7); let bal = 0, nb = 0, mi = 0, mo = 0;
    ps.forEach((p) => { if (p.kind === 'balance') { bal += C.projCalc(p, t0).balance; nb++; } p.records.forEach((r) => { if (r.date.slice(0, 7) === ym0) { if (r.type === 'in') mi += r.amt; else mo += r.amt; } }); });
    const sum = ps.length ? '<div class="card pad" style="display:flex;flex-direction:column;gap:6px"><div class="hint">いまの資金</div>' + (nb ? '<div style="font-size:30px;font-weight:500">' + C.num(bal) + '<small style="font-size:16px">円</small></div><div class="hint">貯めるプロジェクト ' + nb + '件の残高合計</div>' : '') + '<div style="display:flex;gap:16px;font-size:14px"><span>今月の入金 <b style="color:#3F7A55">+' + C.num(mi) + '円</b></span><span>出金 <b style="color:#B5532F">−' + C.num(mo) + '円</b></span></div></div>' : '';
    return '<div class="sc" data-k="fund">' + K.header('資金管理', '目的ごとに、お金の行き先を見守る') + sum + (cards || '<div class="card pad"><div class="empty">まだプロジェクトがありません。<br>「旅行資金」「貯金」など、目的ごとに作れます。</div></div>') + '<button class="btn" data-act="pNew">プロジェクトを作る</button></div>';
  }
  const yenS = (n) => (n < 0 ? '−' : '') + C.num(Math.abs(n)) + '円';
  const fmtY = (v) => { const a = Math.abs(v); if (a >= 10000) { const m = v / 10000; return (Math.round(m * 10) / 10) + '万'; } return C.num(v); };
  const md = (d) => { const x = C.parse(d); return (x.getMonth() + 1) + '/' + x.getDate(); };
  const addM = (t, n) => { const x = C.parse(t); x.setMonth(x.getMonth() - n); return C.ymd ? C.ymd(x) : x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const RANGES = [['all', '全期間'], ['3m', '3か月'], ['1m', '1か月']];
  // 推移データ：日ごとの値（階段状）。limit は期間内の使用額の積み上がり
  function series(p) {
    const t = today(), lim = p.kind === 'limit';
    const rr = (lim ? C.projWindow(p, t) : p.records).slice().sort((a, b) => a.date.localeCompare(b.date));
    const sign = lim ? (r) => (r.type === 'out' ? r.amt : -r.amt) : (r) => (r.type === 'in' ? r.amt : -r.amt);
    const v0 = p.kind === 'balance' ? (p.initial || 0) : 0; let v = v0; const days = [];
    rr.forEach((r) => { v += sign(r); const l = days[days.length - 1]; if (l && l.d === r.date) { l.v = v; l.rs.push(r); } else days.push({ d: r.date, v, rs: [r] }); });
    const cut = lim || S.pRange === 'all' ? '' : addM(t, S.pRange === '3m' ? 3 : 1);
    let sv = v0; days.forEach((x) => { if (cut && x.d < cut) sv = x.v; });
    const real = days.filter((x) => !cut || x.d >= cut);
    return { v0, sv, cut, real, today: t, lim };
  }
  function trend(p) {
    const s = series(p), real = s.real, t = s.today;
    const lim = s.lim, rng = lim ? '' : '<div class="chips" style="margin-bottom:2px">' + RANGES.map((x) => '<button class="chip ' + (S.pRange === x[0] ? 'on' : '') + '" data-act="pRange" data-k="' + x[0] + '" style="min-height:34px;padding:0 14px;font-size:13px">' + x[1] + '</button>').join('') + '</div>';
    if (!real.length) return rng + '<div class="empty">この期間の記録がありません。<br>記録を足すと、推移が描かれます。</div>';
    const first = real[0].d, startD = s.cut || (lim && p.period === 'month' ? t.slice(0, 8) + '01' : first);
    const pts = [{ d: startD, v: s.sv, start: true }].concat(real.map((x, i) => ({ d: x.d, v: x.v, rs: x.rs, i })));
    const lastReal = real[real.length - 1]; if (lastReal.d < t) pts.push({ d: t, v: lastReal.v, ext: true });
    const ms = (d) => C.parse(d).getTime(), x0 = ms(pts[0].d); let x1 = ms(pts[pts.length - 1].d); if (x1 <= x0) x1 = x0 + 86400000 * 2;
    const goal = p.kind !== 'net' && p.goal > 0 ? p.goal : null;
    const vals = pts.map((q) => q.v).concat(p.kind === 'net' ? [0] : [0]); if (goal) vals.push(goal);
    let lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals); if (hi === lo) hi = lo + 1000;
    const padY = (hi - lo) * 0.1; hi += padY; if (lo !== 0) lo -= padY;
    const W = 340, H = 200, L = 46, R = 14, T = 12, B = 28, pw = W - L - R, ph = H - T - B;
    const X = (d) => L + (ms(d) - x0) / (x1 - x0) * pw, Y = (v) => T + (hi - v) / (hi - lo) * ph;
    // y目盛り
    const raw = (hi - lo) / 3, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw) || mag * 10;
    const ticks = []; for (let v = Math.ceil(lo / st) * st; v <= hi && ticks.length < 6; v += st) ticks.push(v);
    const grid = ticks.map((v) => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" style="stroke:var(--line)" stroke-width="' + (v === 0 ? 1.2 : 0.6) + '"/><text x="' + (L - 6) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" style="fill:var(--sub)">' + fmtY(v) + '</text>').join('');
    // x目盛り（日付）
    const span = (x1 - x0) / 86400000, nx = Math.min(4, Math.max(2, Math.round(span / 7) + 1)), xl = [];
    for (let i = 0; i < nx; i++) { const d = new Date(x0 + (x1 - x0) * i / (nx - 1)), ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); xl.push('<text x="' + X(ds).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + (i === 0 ? 'start' : i === nx - 1 ? 'end' : 'middle') + '" font-size="10" style="fill:var(--sub)">' + (span > 300 ? (d.getFullYear() % 100) + '/' + (d.getMonth() + 1) : (d.getMonth() + 1) + '/' + d.getDate()) + '</text>'); }
    // 階段状の線と面
    let path = 'M' + X(pts[0].d).toFixed(1) + ' ' + Y(pts[0].v).toFixed(1);
    for (let i = 1; i < pts.length; i++) path += ' L' + X(pts[i].d).toFixed(1) + ' ' + Y(pts[i - 1].v).toFixed(1) + ' L' + X(pts[i].d).toFixed(1) + ' ' + Y(pts[i].v).toFixed(1);
    const base = Y(Math.max(lo, Math.min(0, hi))).toFixed(1), area = path + ' L' + X(pts[pts.length - 1].d).toFixed(1) + ' ' + base + ' L' + X(pts[0].d).toFixed(1) + ' ' + base + ' Z';
    const gid = 'g' + p.id, over = lim && goal && lastReal.v > goal, col = over ? '#C0443A' : p.color;
    const goalSvg = goal ? '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(goal).toFixed(1) + '" y2="' + Y(goal).toFixed(1) + '" stroke="#C2693A" stroke-width="1.2" stroke-dasharray="4 3"/><text x="' + (W - R) + '" y="' + (Y(goal) - 4).toFixed(1) + '" text-anchor="end" font-size="10" font-weight="600" fill="#C2693A">' + (lim ? '予算 ' : '目標 ') + fmtY(goal) + '</text>' : '';
    const sel = S.pPick != null && real[S.pPick] ? S.pPick : real.length - 1;
    const dots = real.map((x, i) => { const cx = X(x.d).toFixed(1), cy = Y(x.v).toFixed(1), on = i === sel; return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (on ? 5.5 : 3.2) + '" style="fill:' + (on ? col : 'var(--card)') + '" stroke="' + col + '" stroke-width="2"/><circle cx="' + cx + '" cy="' + cy + '" r="15" fill="transparent" data-act="pPick" data-i="' + i + '" style="cursor:pointer"/>'; }).join('');
    const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="推移のグラフ" style="display:block;touch-action:manipulation"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".28"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' + grid + xl.join('') + '<path d="' + area + '" fill="url(#' + gid + ')"/>' + goalSvg + '<path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>' + dots + '</svg>';
    // 選んだ日の説明
    const q = real[sel], recs = q.rs.map((r) => '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px"><span style="color:var(--sub);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.memo || (r.type === 'in' ? '入金' : '出金')) + (r.tag ? ' ・' + esc(r.tag) : '') + '</span><b style="color:' + (r.type === 'in' ? '#3F7A55' : '#B5532F') + '">' + ((r.type === 'in') === !lim ? '+' : '−') + C.num(r.amt) + '円</b></div>').join('');
    const prevV = sel > 0 ? real[sel - 1].v : s.sv, dv = q.v - prevV;
    const callout = '<div style="background:var(--soft);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="hint">' + md(q.d) + (q.d === t ? '（今日）' : '') + ' の' + (lim ? '使用額' : p.kind === 'net' ? '累計' : '残高') + '</span><b style="font-size:20px">' + yenS(q.v) + '</b></div>' + recs + '</div>';
    const chg = q.v === q.v ? '' : '';
    const totalChg = lastReal.v - s.sv, summ = '<div class="hint" style="display:flex;justify-content:space-between"><span>' + md(startD) + ' → ' + md(pts[pts.length - 1].d) + '</span><span>' + (lim ? '合計 ' : '増減 ') + '<b style="color:var(--text)">' + (totalChg > 0 && !lim ? '+' : '') + yenS(totalChg) + '</b></span></div>';
    return rng + callout + svg + summ;
  }
  function monthly(p) {
    const m = {}; p.records.forEach((r) => { const k = r.date.slice(0, 7), o = m[k] || (m[k] = { i: 0, o: 0 }); if (r.type === 'in') o.i += r.amt; else o.o += r.amt; });
    const ks = Object.keys(m).sort().slice(-6); if (ks.length < 2) return '';
    const mx = Math.max.apply(null, ks.map((k) => Math.max(m[k].i, m[k].o))) || 1, W = 340, H = 150, L = 8, B = 22, T = 8, bw = 16, gap = (W - L * 2) / ks.length;
    const bars = ks.map((k, i) => { const cx = L + gap * i + gap / 2, hi = m[k].i / mx * (H - B - T), ho = m[k].o / mx * (H - B - T);
      return '<rect x="' + (cx - bw - 1) + '" y="' + (H - B - hi) + '" width="' + bw + '" height="' + Math.max(hi, m[k].i ? 2 : 0) + '" rx="3" fill="#5C8A6B"/><rect x="' + (cx + 1) + '" y="' + (H - B - ho) + '" width="' + bw + '" height="' + Math.max(ho, m[k].o ? 2 : 0) + '" rx="3" fill="#C2693A"/><text x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle" font-size="10" style="fill:var(--sub)">' + Number(k.slice(5)) + '月</text>'; }).join('');
    const last = ks[ks.length - 1], lm = m[last];
    return '<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="hint">月ごとの入出金</div><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="月ごとの入出金">' + bars + '</svg><div class="hint" style="display:flex;gap:14px;align-items:center"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#5C8A6B;margin-right:5px"></i>入金</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#C2693A;margin-right:5px"></i>出金</span><span style="margin-left:auto">' + Number(last.slice(5)) + '月 ' + yenS(lm.i - lm.o) + '</span></div></div>';
  }
  function detail() {
    const p = proj(S.pid); if (!p) { S.pid = null; return list(); }
    const c = C.projCalc(p, today()), rs = p.records.slice().sort((a, b) => b.date.localeCompare(a.date));
    const head = '<div class="hd"><div class="row"><button class="iconbtn" data-act="pBack" aria-label="一覧に戻る" style="margin-left:-10px">' + IC.back + '</button><button class="close" data-act="pEdit">編集</button></div><h1 style="margin-top:-6px">' + esc(p.name) + '</h1>' + (p.purpose ? '<div class="sub">' + esc(p.purpose) + '</div>' : '') + '</div>';
    const hero = '<div class="card pad" style="display:flex;gap:14px;align-items:center">' + icon(p, 52) + '<div style="flex:1;min-width:0"><div class="hint">' + c.label + '</div><div style="font-size:32px;font-weight:500;color:var(--navy)">' + C.num(c.main) + '<small style="font-size:16px">円</small></div>' + (c.pct !== null ? '<div class="prog" style="margin:4px 0"><i style="width:' + c.pct + '%;background:' + p.color + '"></i></div>' : '') + '<div class="hint">' + esc(c.note) + '</div></div></div>';
    const stats = '<div class="stat3" style="grid-template-columns:1fr 1fr"><div class="card"><span>入った額</span><b>' + C.yen(c.inn) + '</b></div><div class="card"><span>出た額</span><b>' + C.yen(c.out) + '</b></div></div>';
    const recs = '<div class="card pad"><div class="hint">記録</div>' + (rs.length ? rs.map((r) => '<div class="row2"><div data-act="rEdit" data-id="' + r.id + '" style="flex:1;min-width:0;cursor:pointer"><div class="a">' + esc(r.memo || (r.type === 'in' ? '入金' : '出金')) + '</div><div class="b">' + Number(r.date.slice(5, 7)) + '/' + Number(r.date.slice(8)) + (r.tag ? '・' + esc(r.tag) : '') + (r.src ? '・家計簿から' : '') + '</div></div><div style="display:flex;align-items:center"><span class="amt" style="color:' + (r.type === 'in' ? 'var(--navy)' : 'var(--text)') + '">' + (r.type === 'in' ? '+' : '−') + C.num(r.amt) + '円</span><button class="x" data-act="rDel" data-id="' + r.id + '" aria-label="この記録を削除" style="min-width:44px;min-height:44px;font-size:18px;color:var(--sub)">×</button></div></div>').join('') : '<div class="empty">記録はまだありません。</div>') + '</div>';
    const add = '<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="hint">' + (S.rForm.id ? '記録を直す' : '記録を足す') + '</div><div class="chips"><button class="chip ' + (S.rForm.type === 'in' ? 'on' : '') + '" data-act="rType" data-k="in">入金</button><button class="chip ' + (S.rForm.type === 'out' ? 'on' : '') + '" data-act="rType" data-k="out">出金</button></div>' + K.tagRow(p, S.rForm.tag, 'r') + '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px"><input class="in" inputmode="numeric" data-f="rAmt" placeholder="金額" value="' + esc(S.rForm.amt) + '" aria-label="金額"><input class="in" data-f="rMemo" placeholder="メモ" value="' + esc(S.rForm.memo) + '" aria-label="メモ"></div><label class="f">日付<input class="in" type="date" data-f="rDate" value="' + esc(S.rForm.date || today()) + '"></label><button class="btn ' + (parseInt(S.rForm.amt, 10) > 0 ? '' : 'off') + '" data-act="rAdd">' + (S.rForm.id ? '保存する' : '記録する') + '</button>' + (S.rForm.id ? '<button class="btn sec" data-act="rCancel">やめる</button>' : '') + '</div>';
    const win = p.kind === 'limit' ? C.projWindow(p, today()) : p.records, tt = C.tagTotals(win).filter((x) => x.tag);
    const tagCard = tt.length ? '<div class="card pad"><div class="hint">タグ別' + (p.period === 'month' ? '（今月）' : p.period === 'week' ? '（今週）' : '') + '</div>' + tt.map((x) => '<div class="row2"><span class="a">' + esc(x.tag) + '<small class="hint">　' + x.cnt + '件</small></span><span class="amt">' + (x.out ? C.num(x.out) + '円' : '') + (x.out && x.inn ? ' / ' : '') + (x.inn ? '+' + C.num(x.inn) + '円' : '') + '</span></div>').join('') + '</div>' : '';
    return '<div class="sc" data-k="pd">' + head + hero + stats + tagCard + '<div class="card pad"><div class="hint">推移</div>' + trend(p) + '</div>' + monthly(p) + add + recs + '</div>';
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
  K.F.rDate = { change: (el) => { if (el.value) S.rForm.date = el.value; } };
  K.F.rMemo = { input: (el) => { S.rForm.memo = el.value; } };
  S.rForm = { type: 'in', amt: '', memo: '', tag: '' };
  // タグ（プロジェクトの中の分類）。kind: 'r'=プロジェクト画面 / 'x'=支出の登録画面
  S.tagAdd = ''; S.tagText = '';
  K.tagRow = (p, sel, kind) => !p ? '' : '<div class="hint" style="margin-bottom:-4px">タグ（任意）</div><div class="chips">' + (p.tags || []).map((n) => '<button class="chip ' + (sel === n ? 'on' : '') + '" data-act="tagTog" data-k="' + kind + '" data-n="' + esc(n) + '" role="checkbox" aria-checked="' + (sel === n) + '">' + esc(n) + '</button>').join('') + '<button class="chip dash" data-act="tagOpen" data-k="' + kind + '">＋ タグを足す</button></div>' + (S.tagAdd === kind ? '<div style="display:flex;gap:8px"><input class="in" id="tag-new" data-f="tagNew" placeholder="例：馬券、交通、飲食" maxlength="12" value="' + esc(S.tagText) + '"><button class="btn" style="width:auto;flex:none;white-space:nowrap;padding:0 22px" data-act="tagAdd" data-k="' + kind + '">追加</button></div>' : '');
  K.F.tagNew = { input: (el) => { S.tagText = el.value; } };

  Object.assign(A, {
    pOpen: (d) => { S.pid = d.id; S.pPick = null; S.pRange = 'all'; S.rForm = { type: 'in', amt: '', memo: '', tag: '' }; S.tagAdd = ''; K.render(); },
    tagTog: (d) => { if (d.k === 'x') S.form.ptag = S.form.ptag === d.n ? '' : d.n; else S.rForm.tag = S.rForm.tag === d.n ? '' : d.n; K.render(); },
    tagOpen: (d) => { S.tagAdd = S.tagAdd === d.k ? '' : d.k; S.tagText = ''; K.render(); if (S.tagAdd) setTimeout(() => { const i = document.getElementById('tag-new'); if (i) i.focus(); }, 60); },
    tagAdd: (d) => {
      const n = (S.tagText || '').trim().slice(0, 12); if (!n) return;
      const p = d.k === 'x' ? proj(S.form.proj) : proj(S.pid); if (!p) return;
      p.tags = p.tags || []; if (p.tags.indexOf(n) < 0 && p.tags.length < 12) p.tags.push(n);
      if (d.k === 'x') S.form.ptag = n; else S.rForm.tag = n;
      S.tagAdd = ''; S.tagText = ''; K.save(); K.render();
    },
    pPick: (d) => { S.pPick = +d.i; K.render(); },
    pRange: (d) => { S.pRange = d.k; S.pPick = null; K.render(); },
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
    rEdit: (d) => { const r = proj(S.pid).records.find((x) => x.id === d.id); if (!r) return; S.rForm = { id: r.id, type: r.type, amt: String(r.amt), memo: r.memo || '', tag: r.tag || '', date: r.date }; K.render(); setTimeout(() => { const i = document.querySelector('[data-f=rAmt]'); if (i && i.scrollIntoView) i.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 50); },
    rCancel: () => { S.rForm = { type: 'in', amt: '', memo: '', tag: '' }; K.render(); },
    rAdd: () => {
      const f = S.rForm, a = parseInt(f.amt, 10); if (!(a > 0)) return; const pr = proj(S.pid), date = f.date || today();
      if (f.id) { const r = pr.records.find((x) => x.id === f.id); if (r) Object.assign(r, { type: f.type, amt: a, date, memo: f.memo.trim(), tag: f.tag || '' }); S.rForm = { type: f.type, amt: '', memo: '', tag: '' }; K.save(); K.showToast('直しました'); K.render(); return; }
      pr.records.push({ id: K.nid('r'), type: f.type, amt: a, date, memo: f.memo.trim(), src: '', tag: f.tag || '' }); S.rForm = { type: f.type, amt: '', memo: '', tag: f.tag || '' }; K.save(); K.showToast('記録しました'); K.render();
    },
    rDel: (d) => { const before = K.snapshot(); const p = proj(S.pid); p.records = p.records.filter((r) => r.id !== d.id); K.save(); K.showToast('削除しました', () => K.restore(before)); K.render(); },
  });
  const pt = K.onTab; K.onTab = (t) => { if (pt) pt(t); if (t === 'fund') S.pid = null; };
  const pc = K.onClose; K.onClose = () => { if (pc) pc(); S.pForm = null; };
})();
