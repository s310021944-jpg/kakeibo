(function () {
  'use strict';
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today, IC = K.IC;
  Object.assign(S, { aM: C.ym(today()), aPage: 'top' });
  const D = () => S.data;
  const mLabel = (m) => m.slice(0, 4) + '年' + Number(m.slice(5)) + '月';
  const bar = (pct, col) => '<div class="prog"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%;' + (col ? 'background:' + col : '') + '"></i></div>';
  const diffTxt = (d) => (d === 0 ? '前月と同じ' : '前月より ' + C.num(Math.abs(d)) + '円' + (d > 0 ? '多い' : '少ない'));

  function mhead(title, back) {
    const m = S.aM;
    const nav = '<span style="display:flex;align-items:center"><button class="iconbtn" data-act="aM" data-d="-1" aria-label="前の月" style="font-size:20px">‹</button><b style="font-size:17px">' + mLabel(m) + '</b><button class="iconbtn" data-act="aM" data-d="1" aria-label="次の月" style="font-size:20px">›</button></span>';
    return '<div class="hd"><div class="row">' + (back ? '<button class="iconbtn" data-act="aBack" aria-label="分析に戻る" style="margin-left:-10px">' + IC.back + '</button>' : '<h1>' + title + '</h1>') + nav + '</div>' + (back ? '<h1 style="margin-top:-6px">' + title + '</h1>' : '') + '</div>';
  }
  function empty(m) { return '<div class="card pad"><div class="empty">' + mLabel(m) + 'の支出はまだありません。</div></div>'; }

  function top() {
    const m = S.aM, ex = D().expenses, st = K.st(), total = C.monthTotal(ex, m), rank = C.catRank(ex, m), pt = C.monthTotal(ex, C.addMonths(m, -1));
    if (!total) return '<div class="sc" data-k="ana">' + mhead('分析') + empty(m) + menu() + '</div>';
    let hero;
    if (st.budgetOn && st.budget > 0) {
      const left = st.budget - total;
      hero = '<div class="card pad"><div class="hint" style="font-size:13px">' + (left >= 0 ? '予算の残り' : '予算オーバー') + '</div><div style="font-size:34px;font-weight:500;color:' + (left < 0 ? 'var(--danger)' : 'var(--navy)') + '">' + C.num(Math.abs(left)) + '<small style="font-size:16px">円</small></div>' + bar(total / st.budget * 100, left < 0 ? 'var(--danger)' : '') + '<div class="hint" style="font-size:13px">今月の支出 ' + C.yen(total) + ' ／ 予算 ' + C.yen(st.budget) + '</div></div>';
    } else hero = '<div class="card pad"><div class="hint" style="font-size:13px">今月の支出</div><div style="font-size:34px;font-weight:500;color:var(--navy)">' + C.num(total) + '<small style="font-size:16px">円</small></div></div>';
    const note = '<div class="note">' + (pt ? diffTxt(total - pt) + '（先月 ' + C.yen(pt) + '）' : '先月の記録がないため比べられません') + '</div>';
    const days = Object.keys(ex.filter((e) => C.ym(e.date) === m && C.counted(e)).reduce((o, e) => (o[e.date] = 1, o), {})).length;
    const tiles = '<div class="stat3" style="grid-template-columns:1fr 1fr">' + [['1日あたり', C.yen(Math.round(total / (m === C.ym(today()) ? Number(today().slice(8)) : C.daysIn(m))))], ['記録した日', days + '日']].map((x) => '<div class="card"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>').join('') + '</div>';
    const top5 = rank.slice(0, 5).map((r, i) => '<div class="row2"><span style="display:flex;align-items:center;gap:8px"><i style="width:12px;height:12px;border-radius:6px;background:' + C.PALETTE[i % C.PALETTE.length] + ';display:inline-block"></i><span class="a">' + esc(r.name) + '</span></span><span class="b">' + r.pct + '%　<b style="color:var(--text)">' + C.num(r.amt) + '円</b></span></div>').join('');
    const donut = '<div class="card pad"><div style="display:flex;gap:16px;align-items:center"><div class="donut" style="background:' + C.donutCSS(rank, total) + '" role="img" aria-label="カテゴリ別の割合"><span>' + C.num(total) + '<small>円</small></span></div><div style="flex:1;min-width:0">' + top5 + '</div></div><button class="link" data-act="aGo" data-p="cat">詳しく ›</button></div>';
    const wt = C.whoTotals(ex, m).slice(0, 5);
    const who = wt.length ? '<div class="card pad"><div class="hint" style="font-size:13px">誰と一緒だった支出（その人と一緒の記録の合計）</div>' + wt.map((r) => '<div class="row2"><span class="a">' + esc(r.n) + 'と<small class="hint">　' + r.cnt + '件</small></span><span class="amt">' + C.num(r.amt) + '円</span></div>').join('') + '</div>' : '';
    return '<div class="sc" data-k="ana">' + mhead('分析') + hero + note + tiles + donut + who + menu() + '</div>';
  }
  function menu() {
    return '<div class="card pad" style="padding-top:4px;padding-bottom:4px">' + [['cat', 'カテゴリ分析', '何に使ったか、先月との差'], ['food', '食費分析', '食費の使い方'], ['dow', '日・曜日分析', 'いつ使っているか'], ['trend', '月次推移', '6か月の流れ']].map((x) => '<button class="row2" style="width:100%;text-align:left;min-height:56px" data-act="aGo" data-p="' + x[0] + '"><span><div class="a">' + x[1] + '</div><div class="b">' + x[2] + '</div></span><span class="b">›</span></button>').join('') + '</div>';
  }
  function catPage() {
    const m = S.aM, ex = D().expenses, total = C.monthTotal(ex, m), rank = C.catRank(ex, m);
    if (!total) return '<div class="sc" data-k="ana2">' + mhead('カテゴリ分析', 1) + empty(m) + '</div>';
    const rows = rank.map((r, i) => '<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div style="display:flex;justify-content:space-between"><span class="a">' + esc(r.name) + '</span><b>' + C.num(r.amt) + '円</b></div>' + bar(r.pct, C.PALETTE[i % C.PALETTE.length]) + '<div class="b" style="font-size:13px;color:var(--sub)">' + r.pct + '%　' + diffTxt(r.diff) + '</div></div>').join('');
    return '<div class="sc" data-k="ana2">' + mhead('カテゴリ分析', 1) + '<div class="card pad">' + rows + '</div></div>';
  }
  function foodPage() {
    const m = S.aM, ex = D().expenses.filter((e) => C.ym(e.date) === m && C.counted(e) && e.cat === '食費');
    if (!ex.length) return '<div class="sc" data-k="ana2">' + mhead('食費分析', 1) + empty(m) + '</div>';
    const tot = C.sum(ex.map((e) => e.amt)), by = {}; ex.forEach((e) => { const k = e.shop || '手入力'; by[k] = (by[k] || 0) + e.amt; });
    const list = Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 6);
    const pt = C.sum(D().expenses.filter((e) => C.ym(e.date) === C.addMonths(m, -1) && C.counted(e) && e.cat === '食費').map((e) => e.amt));
    return '<div class="sc" data-k="ana2">' + mhead('食費分析', 1) + '<div class="card pad"><div class="hint" style="font-size:13px">食費の合計</div><div style="font-size:34px;font-weight:500;color:var(--navy)">' + C.num(tot) + '<small style="font-size:16px">円</small></div><div class="b" style="color:var(--sub)">' + ex.length + '回　1回あたり ' + C.yen(Math.round(tot / ex.length)) + '　' + (pt ? diffTxt(tot - pt) : '') + '</div></div><div class="card pad"><div class="hint" style="font-size:13px">よく使うお店</div>' + list.map((k) => '<div class="row2"><span class="a">' + esc(k) + '</span><b>' + C.num(by[k]) + '円</b></div>').join('') + '</div></div>';
  }
  function dowPage() {
    const m = S.aM, d = C.dowTotals(D().expenses, m);
    if (!C.sum(d.map((x) => x.tot))) return '<div class="sc" data-k="ana2">' + mhead('日・曜日分析', 1) + empty(m) + '</div>';
    const mx = Math.max.apply(null, d.map((x) => x.avg)) || 1, best = d.reduce((a, b) => (b.avg > a.avg ? b : a));
    const rows = d.map((x) => '<div style="display:grid;grid-template-columns:28px 1fr 84px;gap:8px;align-items:center;padding:6px 0"><b>' + x.dow + '</b>' + bar(x.avg / mx * 100, x.dow === best.dow ? 'var(--accent)' : '') + '<span class="b" style="text-align:right">' + C.num(x.avg) + '円</span></div>').join('');
    return '<div class="sc" data-k="ana2">' + mhead('日・曜日分析', 1) + '<div class="note">記録のあった日で平均すると、' + best.dow + '曜日が一番多く使っています（' + C.yen(best.avg) + '）</div><div class="card pad"><div class="hint" style="font-size:13px">曜日ごとの1日平均</div>' + rows + '</div></div>';
  }
  function trendPage() {
    const m = S.aM, s = C.monthSeries(D().expenses, m, 6), mx = Math.max.apply(null, s.map((x) => x.tot)) || 1;
    const cols = s.map((x) => '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;justify-content:flex-end"><span class="b" style="font-size:12px">' + (x.tot ? Math.round(x.tot / 1000) / 10 + '万' : '-') + '</span><div style="width:70%;height:' + Math.max(4, x.tot / mx * 120) + 'px;background:' + (x.m === m ? 'var(--navy)' : 'var(--h3)') + ';border-radius:6px 6px 0 0"></div><span class="b" style="font-size:12px">' + Number(x.m.slice(5)) + '月</span></div>').join('');
    const rows = s.slice().reverse().map((x) => '<div class="row2"><span class="a">' + mLabel(x.m) + '</span><b>' + C.num(x.tot) + '円</b></div>').join('');
    return '<div class="sc" data-k="ana2">' + mhead('月次推移', 1) + '<div class="card pad"><div style="display:flex;align-items:flex-end;height:170px;gap:4px" role="img" aria-label="6か月の支出の棒グラフ">' + cols + '</div></div><div class="card pad">' + rows + '</div></div>';
  }
  K.screens.ana = () => ({ top, cat: catPage, food: foodPage, dow: dowPage, trend: trendPage }[S.aPage] || top)();
  Object.assign(A, {
    aM: (d) => { S.aM = C.addMonths(S.aM, Number(d.d)); K.render(); },
    aGo: (d) => { S.aPage = d.p; K.render(); },
    aBack: () => { S.aPage = 'top'; K.render(); },
  });
  const pt = K.onTab; K.onTab = (t) => { if (pt) pt(t); if (t === 'ana') { S.aPage = 'top'; S.aM = C.ym(today()); } };
})();
