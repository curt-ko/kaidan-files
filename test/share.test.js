const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), GAME = 'https://www.kaidan-files.com', AT = 'https://share.kaidan-files.com/';
const jpg = fs.readFileSync(path.join(root, 'img/s/win-hell.jpg')), tall = fs.readFileSync(path.join(root, 'img/story-en.jpg'));
async function up({ allow = true } = {}) {
  const box = new Map(), puts = [], { default: worker } = await import('../share/index.js');
  const env = {
    LIMIT: { limit: async () => ({ success: allow }) },
    POSTERS: {
      put: async (k, v, o) => { puts.push(o); box.set(k, { v, m: o.metadata }); }, delete: async k => { box.delete(k); },
      getWithMetadata: async k => { const x = box.get(k); return x ? { value: new Response(x.v).body, metadata: x.m } : { value: null, metadata: null }; },
    },
  };
  const go = (p, o = {}) => worker.fetch(new Request(AT + p, { redirect: 'manual', ...o }), env);
  const post = (body = jpg, r = 'win-hell', h = {}) => go('?r=' + r, { method: 'POST', body, headers: { origin: GAME, 'content-type': 'image/jpeg', ...h } });
  return { box, puts, go, post };
}
test('縮圖服務：存一張，平台抓得到縮圖，玩家會轉到遊戲，30 天後過期', async () => {
  const s = await up(), r = await s.post(), { id, key } = await r.json();
  assert.equal(r.status, 201); assert.equal(r.headers.get('access-control-allow-origin'), GAME); assert.match(id, /^[a-z2-9]{12}$/);
  assert.equal(s.puts[0].expirationTtl, 30 * 86400);
  const page = await s.go(id), text = await page.text();
  assert.equal(page.status, 200); assert.ok(text.includes(`og:image" content="${AT}${id}.jpg"`)); assert.ok(text.includes('換你來查｜怪談檔案調查')); assert.ok(text.includes('我贏了電腦（地獄）'));
  assert.ok(text.includes(`${GAME}/s/win-hell#`)); assert.ok(!text.includes(key));
  const img = await s.go(id + '.jpg'); assert.equal(img.headers.get('content-type'), 'image/jpeg'); assert.deepEqual(Buffer.from(await img.arrayBuffer()), jpg);
});
test('縮圖服務：不是遊戲傳的、不是那種圖、太大、太頻繁都不收', async () => {
  const s = await up(), big = Buffer.concat([jpg.subarray(0, -2), Buffer.alloc(250000), jpg.subarray(-2)]);
  assert.equal((await s.post(jpg, 'win-hell', { origin: 'https://example.com' })).status, 403);
  for (const [b, r, h] of [[jpg, 'nope'], [jpg, 'constructor'], [tall, 'win-hell'], [Buffer.from('<script>'.repeat(300)), 'win-hell'], [big, 'win-hell'], [jpg, 'win-hell', { 'content-type': 'text/html' }]]) assert.equal((await s.post(b, r, h)).status, 400, r);
  assert.equal((await (await up({ allow: false })).post()).status, 429); assert.equal(s.box.size, 0);
});
test('縮圖服務：只有拿到鑰匙的人能刪；沒有的網址帶回遊戲', async () => {
  const s = await up(), { id, key } = await (await s.post()).json(), del = (k, origin = GAME) => s.go(id, { method: 'DELETE', headers: { origin, 'x-key': k } });
  assert.equal((await del('wrong')).status, 404); assert.equal((await del(key, 'https://example.com')).status, 403); assert.equal(s.box.size, 1);
  assert.equal((await del(key)).status, 204); assert.equal(s.box.size, 0);
  for (const p of [id, '', 'x/y', '../etc']) { const r = await s.go(p); assert.equal(r.status, 302, p); assert.equal(r.headers.get('location'), GAME + '/'); }
  assert.equal((await s.go(id + '.jpg')).status, 404); assert.equal((await s.go('', { method: 'PUT' })).status, 405);
});
test('縮圖服務：標題跟遊戲的文字一致', () => {
  assert.equal(fs.readFileSync(path.join(root, 'share/titles.json'), 'utf8'), require('../tools/build-results.js').titles());
});
test('縮圖服務：替統計頁轉數字，暫存起來，不能拿去讀別的東西', async t => {
  const box = new Map(), asked = [], was = globalThis.fetch; let down = false; t.after(() => { globalThis.fetch = was; delete globalThis.caches; });
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: { default: { match: async k => box.get(k)?.clone(), put: async (k, r) => { box.set(k, r); } } } });
  globalThis.fetch = async u => { asked.push(String(u)); if (down) throw new Error('斷線'); return new Response('{"html":"x"}'); };
  const { default: worker } = await import('../share/index.js'), get = (q, ok = true) => worker.fetch(new Request(AT + 'stats?' + new URLSearchParams(q)), { LIMIT: { limit: async () => ({ success: ok }) } }, { waitUntil() {} });
  const q = { widget: 0, from: '2026-12-30', to: '2026-12-31', filter: 'is:pageview', total: 0 }, a = await get(q);
  assert.equal(a.status, 200); assert.equal(a.headers.get('access-control-allow-origin'), GAME); assert.deepEqual(await a.json(), { html: 'x' }); await get(q); assert.equal(asked.length, 1);
  assert.ok(asked[0].startsWith('https://kaidan-files.goatcounter.com/load-widget?'));
  for (const bad of [{ widget: 9 }, { from: 'x' }, { filter: 'other' }, { total: '1&a=2' }]) assert.equal((await get({ ...q, ...bad })).status, 400);
  assert.equal((await get({ ...q, total: 5 }, false)).status, 429); assert.equal(asked.length, 1);
  down = true; assert.equal((await get({ ...q, total: 6 })).status, 502); assert.equal(box.size, 1);
});
