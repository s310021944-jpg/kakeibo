// 家計簿アプリ用 読み取りサーバー（Cloudflare Workers）
// APIキーはここ（サーバー側）にだけ置く。アプリには入れない。
// 設定する値（Cloudflareの「変数とシークレット」）:
//   ANTHROPIC_API_KEY … AnthropicのAPIキー（シークレット）
//   APP_TOKEN         … 自分で決める合言葉（シークレット）。アプリにも同じものを入れる
//   ALLOW_ORIGIN      … アプリを置いたURL（例: https://xxxx.github.io）。省略すると全て許可
const MODEL = 'claude-sonnet-5-5';
const MAX_BASE64 = 6_000_000; // 約4.5MB

const PROMPT = (today) => `これは日本のレシート、またはカード・電子マネーの利用履歴のスクリーンショットです。
家計簿に登録する支出を読み取り、次のJSONだけを返してください。説明文やコードブロックは付けないでください。
{"rows":[{"date":"YYYY-MM-DD","shop":"店名","amt":整数},...],"items":["品名",...]}
ルール:
- レシート1枚なら rows は1件（お支払いの合計金額。税込、値引き後）。利用履歴なら1行1件。
- 日付が年なしなら、今日(${today})より未来にならない年を補う。読めなければ今日の日付。
- amt は円の整数。読めない・自信がない行は含めない。ポイント・お釣り・預り金は金額にしない。
- shop は店名のみ（支店名は残してよい。電話番号・住所は除く）。
- items はレシートの商品名（読めたものだけ。利用履歴なら空配列）。
- 支出でない画像なら {"rows":[],"items":[]}。`;

const EV_PROMPT = (today) => `これは日本語のウェブページ（または画像）の内容です。ここに書かれている「これから行く予定になりそうな日程（試合・ライブ・イベント・営業日・締切など）」を取り出し、次のJSONだけを返してください。説明文やコードブロックは付けないでください。
{"events":[{"date":"YYYY-MM-DD","time":"HH:MM または空文字","title":"予定の内容（短く）","place":"場所・会場名（なければ空文字）"},...]}
ルール:
- 年がない日付は、今日(${today})以降でいちばん近い日付にする。
- 開場と開演があるときは time は開演（試合ならキックオフ）の時刻。時刻が不明なら空文字。
- place は会場名・スタジアム名など。住所や電話番号は入れない。
- 過去の日付や、日付が読み取れないものは含めない。最大60件。
- 予定が見つからなければ {"events":[]}。`;
const cors = (env, req) => {
  const o = req.headers.get('Origin') || '';
  const allow = env.ALLOW_ORIGIN ? (o === env.ALLOW_ORIGIN ? o : env.ALLOW_ORIGIN) : '*';
  return { 'Access-Control-Allow-Origin': allow, 'Access-Control-Allow-Headers': 'Content-Type, X-Token', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Vary': 'Origin' };
};
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, h) });

export function sanitize(parsed, today) {
  const rows = (parsed && Array.isArray(parsed.rows) ? parsed.rows : []).map((r) => ({
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(r.date)) ? String(r.date) : today,
    shop: String(r.shop || '').slice(0, 40),
    amt: Math.round(Number(r.amt)),
  })).filter((r) => r.amt > 0 && r.amt < 100000000).slice(0, 60);
  const items = (parsed && Array.isArray(parsed.items) ? parsed.items : []).map((s) => String(s).slice(0, 40)).slice(0, 80);
  return { rows, items };
}

export function sanitizeEvents(parsed, today) {
  const seen = {};
  return (parsed && Array.isArray(parsed.events) ? parsed.events : []).map((e) => ({
    date: String(e.date || ''), time: /^\d{2}:\d{2}$/.test(String(e.time || '')) ? String(e.time) : '',
    title: String(e.title || '').trim().slice(0, 80), place: String(e.place || '').trim().slice(0, 40),
  })).filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.date >= today && e.title && !seen[e.date + e.time + e.title] && (seen[e.date + e.time + e.title] = 1)).slice(0, 60);
}
// 公開のhttpsページだけを読む（自分のネットワークや内部アドレスは読まない）
export function okUrl(u) {
  let x; try { x = new URL(u); } catch (e) { return false; }
  if (x.protocol !== 'https:' || x.username || x.password || (x.port && x.port !== '443')) return false;
  const h = x.hostname.toLowerCase();
  if (!h.includes('.') || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || /^[\d.]+$/.test(h) || h.startsWith('[')) return false;
  return true;
}
export function htmlToText(html) {
  return String(html).replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d|section|article|dd|dt)>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .split(/\n/).map((l) => l.replace(/[ \t\u3000]+/g, ' ').trim()).filter(Boolean).join('\n');
}
async function askClaude(env, content) {
  const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: MODEL, max_tokens: 4000, messages: [{ role: 'user', content }] }) });
  if (!res.ok) throw new Error('status ' + res.status);
  const data = await res.json(); const text = ((data.content || []).find((c) => c.type === 'text') || {}).text || '';
  try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) { return null; }
}

export default {
  async fetch(req, env) {
    const h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(req.url);
    if (req.headers.get('X-Token') !== env.APP_TOKEN || !env.APP_TOKEN) return json({ error: '合言葉が違います' }, 401, h);
    if (url.pathname === '/ping') return json({ ok: true }, 200, h);
    // 無料：ページの文字だけを返す（Claudeは使わない。APIキー不要）
    if (url.pathname === '/page' && req.method === 'POST') {
      let b; try { b = await req.json(); } catch (e) { return json({ error: '読み込めませんでした' }, 400, h); }
      if (!okUrl(String(b.url || ''))) return json({ error: 'このURLは読み込めません（https://から始まる公開ページだけです）' }, 400, h);
      try {
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 9000);
        let r; try { r = await fetch(String(b.url), { signal: ctl.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; kakeibo-reader)', 'Accept': 'text/html,text/calendar,*/*' } }); } finally { clearTimeout(tm); }
        if (!r.ok) return json({ error: 'ページを開けませんでした（' + r.status + '）' }, 502, h);
        if (r.url && !okUrl(r.url)) return json({ error: 'このURLは読み込めません' }, 400, h);
        const raw = (await r.text()).slice(0, 1_500_000);
        if (/^\s*BEGIN:VCALENDAR/i.test(raw)) return json({ ics: raw.slice(0, 600000) }, 200, h);
        return json({ text: htmlToText(raw).slice(0, 30000) }, 200, h);
      } catch (e) { return json({ error: e && e.name === 'AbortError' ? 'ページの読み込みに時間がかかりすぎました' : '読み込めませんでした' }, 502, h); }
    }
    if (url.pathname === '/events' && req.method === 'POST') {
      let b; try { b = await req.json(); } catch (e) { return json({ error: '読み込めませんでした' }, 400, h); }
      const today = /^\d{4}-\d{2}-\d{2}$/.test(String(b.today)) ? b.today : new Date().toISOString().slice(0, 10);
      let content;
      try {
        if (b.url) {
          if (!okUrl(String(b.url))) return json({ error: 'このURLは読み込めません（https://から始まる公開ページだけです）' }, 400, h);
          const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 9000);
          let r; try { r = await fetch(String(b.url), { signal: ctl.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; kakeibo-reader)', 'Accept': 'text/html,*/*' } }); } finally { clearTimeout(tm); }
          if (!r.ok) return json({ error: 'ページを開けませんでした（' + r.status + '）' }, 502, h);
          if (r.url && !okUrl(r.url)) return json({ error: 'このURLは読み込めません' }, 400, h);
          const raw = (await r.text()).slice(0, 1_500_000);
          const text = htmlToText(raw).slice(0, 30000);
          if (!text) return json({ events: [] }, 200, h);
          content = [{ type: 'text', text: EV_PROMPT(today) + '\n\n--- ページの内容 ---\n' + text }];
        } else if (b.text) {
          content = [{ type: 'text', text: EV_PROMPT(today) + '\n\n--- 内容 ---\n' + String(b.text).slice(0, 30000) }];
        } else {
          const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.image || ''));
          if (!m) return json({ error: 'URL・文字・画像のどれかを入れてください' }, 400, h);
          if (m[2].length > MAX_BASE64) return json({ error: '画像が大きすぎます' }, 413, h);
          content = [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: EV_PROMPT(today) }];
        }
        const parsed = await askClaude(env, content);
        return json({ events: sanitizeEvents(parsed, today) }, 200, h);
      } catch (e) { return json({ error: e && e.name === 'AbortError' ? 'ページの読み込みに時間がかかりすぎました' : '読み取りに失敗しました' }, 502, h); }
    }
    if (url.pathname !== '/read' || req.method !== 'POST') return json({ error: 'not found' }, 404, h);
    let body; try { body = await req.json(); } catch (e) { return json({ error: '画像を読み込めませんでした' }, 400, h); }
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(body.image || ''));
    if (!m) return json({ error: '画像の形式が違います' }, 400, h);
    if (m[2].length > MAX_BASE64) return json({ error: '画像が大きすぎます' }, 413, h);
    const today = /^\d{4}-\d{2}-\d{2}$/.test(String(body.today)) ? body.today : new Date().toISOString().slice(0, 10);
    let res;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: PROMPT(today) }] }] }),
      });
    } catch (e) { return json({ error: '読み取りサービスに接続できませんでした' }, 502, h); }
    if (!res.ok) return json({ error: '読み取りに失敗しました（' + res.status + '）' }, 502, h);
    const data = await res.json();
    const text = ((data.content || []).find((c) => c.type === 'text') || {}).text || '';
    let parsed = null; try { parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) { /* 下で空扱い */ }
    return json(sanitize(parsed, today), 200, h);
  },
};
