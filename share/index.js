// share.kaidan-files.com：讓戰績連結的縮圖顯示那一場的牌局，也替統計頁讀數字（/stats）。跑在 Cloudflare Workers，圖存在 KV，30 天後自動刪除。
// 遊戲做好圖後 POST 上來，換到一個短網址；平台來抓時給縮圖，玩家點進來就轉到遊戲。不記 IP，也不寫紀錄。
import TITLES from './titles.json' with { type: 'json' };
const GAME = 'https://www.kaidan-files.com', DAYS = 30, MAX = 250000, WIDTH = 1200, HEIGHT = 630;
const cors = { 'access-control-allow-origin': GAME, 'access-control-allow-methods': 'POST, DELETE', 'access-control-allow-headers': 'content-type, x-key', 'access-control-max-age': '86400', vary: 'origin' };
const safe = { 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' };
const reply = (status, body = null, head = {}) => new Response(body, { status, headers: { ...safe, 'cache-control': 'no-store', ...head } });
const random = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const html = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// 只收遊戲做的那種圖：完整的 JPEG、尺寸剛好 1200×630
export function isPoster(b) {
  if (b.length < 1000 || b[0] !== 0xff || b[1] !== 0xd8 || b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return false;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff;) {
    const kind = b[i + 1], size = b[i + 2] << 8 | b[i + 3];
    if (kind >= 0xc0 && kind <= 0xc2) return (b[i + 5] << 8 | b[i + 6]) === HEIGHT && (b[i + 7] << 8 | b[i + 8]) === WIDTH;
    if (size < 2) return false;
    i += 2 + size;
  }
  return false;
}
async function save(req, url, env) {
  if (req.headers.get('origin') !== GAME) return reply(403);
  const r = url.searchParams.get('r') || '';
  if (!Object.hasOwn(TITLES, r) || req.headers.get('content-type') !== 'image/jpeg' || +req.headers.get('content-length') > MAX) return reply(400, null, cors);
  if (!(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || '' })).success) return reply(429, null, cors);
  const body = new Uint8Array(await req.arrayBuffer());
  if (body.length > MAX || !isPoster(body)) return reply(400, null, cors);
  const id = random(12), key = random(24);
  await env.POSTERS.put(id, body, { expirationTtl: DAYS * 86400, metadata: { r, key } });
  return reply(201, JSON.stringify({ id, key }), { ...cors, 'content-type': 'application/json' });
}
async function drop(req, id, env) {
  if (req.headers.get('origin') !== GAME) return reply(403);
  const { value, metadata } = await env.POSTERS.getWithMetadata(id, 'stream');
  await value?.cancel();
  if (!metadata || metadata.key !== req.headers.get('x-key')) return reply(404, null, cors);
  await env.POSTERS.delete(id);
  return reply(204, null, cors);
}
// 縮圖資料給平台看；玩家轉到遊戲裡同一種結果的頁面，順便帶上從哪個網站來的，流量統計才知道來源
function card(id, r) {
  const [lang, title, name, about] = TITLES[r], at = `https://share.kaidan-files.com/${id}`;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${html(title)}</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${html(about)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${html(name)}"><meta property="og:url" content="${at}"><meta property="og:title" content="${html(title)}"><meta property="og:description" content="${html(about)}">
<meta property="og:image" content="${at}.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="${WIDTH}"><meta property="og:image:height" content="${HEIGHT}"><meta property="og:image:alt" content="${html(title)}"><meta name="twitter:card" content="summary_large_image">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f191c}a{color:#e8ede7;font:18px sans-serif}</style>
<script>let h='';try{h=new URL(document.referrer).hostname}catch{}location.replace('${GAME}/s/${r}#'+h)</script></head><body><a href="${GAME}/">${html(name)}</a></body></html>`;
}
// 統計頁要的數字：GoatCounter 的公開統計不讓別的網頁直接讀，在這裡轉一手，暫存 10 分鐘。只能問統計頁會問的那幾種
const FRESH = 600;
async function stats(req, url, env, ctx) {
  const q = k => url.searchParams.get(k) || '', day = /^20\d\d-\d\d-\d\d$/;
  if (!['0', '2', '6', '8'].includes(q('widget')) || !day.test(q('from')) || !day.test(q('to')) || !['is:pageview', 'start-', 'done-'].includes(q('filter')) || !/^\d{1,7}$/.test(q('total'))) return reply(400, null, cors);
  const ask = new URLSearchParams({ widget: q('widget'), total: q('total'), 'period-start': q('from'), 'period-end': q('to'), filter: q('filter'), max: '10', exclude: '' });
  const key = `https://share.kaidan-files.com/stats?${ask}`, kept = await caches.default.match(key);
  if (kept) return kept;
  if (!(await env.LIMIT.limit({ key: 'stats ' + (req.headers.get('cf-connecting-ip') || '') })).success) return reply(429, null, cors);
  let r; for (let i = 0; i < 2 && !r?.ok; i++) r = await fetch(`https://kaidan-files.goatcounter.com/load-widget?${ask}`, { signal: AbortSignal.timeout(6000) }).catch(() => null);
  if (!r?.ok) return reply(502, null, cors);
  const res = reply(200, await r.text(), { ...cors, 'content-type': 'application/json', 'cache-control': `public, max-age=0, s-maxage=${FRESH}` });
  ctx.waitUntil(caches.default.put(key, res.clone()));
  return res;
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), [, id, jpg] = url.pathname.match(/^\/([a-z2-9]{12})(\.jpg)?$/) || [];
    if (req.method === 'OPTIONS') return reply(204, null, cors);
    if (req.method === 'POST' && url.pathname === '/') return save(req, url, env);
    if (req.method === 'DELETE' && id && !jpg) return drop(req, id, env);
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(405);
    if (url.pathname === '/stats' && req.method === 'GET') return stats(req, url, env, ctx);
    if (!id) return reply(302, null, { location: GAME + '/' });
    const { value, metadata } = await env.POSTERS.getWithMetadata(id, 'stream');
    if (!metadata) return jpg ? reply(404) : reply(302, null, { location: GAME + '/' }); // 過期或刪掉了，直接帶去遊戲
    if (jpg) return reply(200, value, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' });
    await value.cancel();
    return reply(200, card(id, metadata.r), { 'content-type': 'text/html; charset=utf-8' });
  },
};
