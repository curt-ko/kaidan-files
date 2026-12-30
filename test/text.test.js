const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const T = require('../text.js'), L = require('../lesson.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/(^|\s)\/\/.*$/gm, '');
const CJK = /[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/;
// 兩種語言的形狀要一樣；英文裡不能混到中文或全形標點
function same(zh, en, at) {
  assert.equal(typeof en, typeof zh, at);
  if (typeof zh === 'function') { assert.equal(en.length, zh.length, at); return same(zh(...'1234'), en(...'1234'), at); }
  if (typeof zh === 'string') { assert.ok(zh.trim() && en.trim(), at); if (!['other', 'switchTo'].includes(at)) assert.doesNotMatch(en, CJK, at); return; }
  assert.deepEqual(Object.keys(en), Object.keys(zh), at);
  for (const k in zh) same(zh[k], en[k], at + '.' + k);
}
test('文字：中英文每一項都齊全', () => { for (const [k, p] of Object.entries(T.PAIRS)) { assert.equal(p.length, 2, k); same(p[0], p[1], k); } });
test('文字：教學每一句都有兩種語言，數字一致', () => {
  const pairs = [...L.STEPS.flatMap(t => [t.say, t.button, ...(t.text || [])].filter(Boolean)), L.SUMS, L.TIPS];
  const nums = x => (JSON.stringify(x).match(/−?\d+/g) || []).sort().join();
  for (const [zh, en] of pairs) same(zh, en, String(zh));
  for (const [zh, en] of L.SUMS[0].map((x, i) => [x, L.SUMS[1][i]])) assert.equal(nums(en), nums(zh));
});
test('文字：程式用到的都有，沒有多餘的，程式裡也沒有寫死中文', () => {
  const code = read('app.js') + read('art.js') + read('poster.js') + read('tools/build-results.js'), used = new Set([...code.matchAll(/\bW\.(\w+)/g)].map(m => m[1]));
  for (const k of used) assert.ok(k in T.PAIRS, k);
  assert.deepEqual(Object.keys(T.PAIRS).filter(k => !used.has(k) && !code.includes('PAIRS.' + k)), []);
  for (const f of ['app.js', 'art.js', 'poster.js', 'engine.js', 'bot.js', 'net.js', 'lobby.js', 'record.js']) assert.doesNotMatch(read(f).replace(/\/\*.*?\*\//g, ''), CJK, f);
});
test('文字：代號沒有重複，不會互相蓋掉', () => {
  const keys = [...read('text.js').matchAll(/^    (\w+): /gm)].map(m => m[1]);
  assert.ok(keys.length > 100);
  assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
});
test('文字：引擎退回的每個代號都有說明', () => {
  const codes = [...read('engine.js').matchAll(/return '(\w+)'/g)].map(m => m[1]);
  assert.ok(codes.length >= 9);
  for (const c of codes) for (const e of T.PAIRS.errors) assert.ok(e[c], c);
});
test('語言：看系統清單裡中文和英文誰先出現，都沒有就用英文', () => {
  for (const [list, want] of [[['zh-TW', 'en'], 0], [['zh-Hans-CN'], 0], [['en-US', 'zh-TW'], 1], [['ja-JP', 'zh-TW'], 0], [['fr-FR'], 1], [[''], 1]]) assert.equal(T.pickFrom(list), want, list.join());
});
test('標準字：中英文各一份，都有眼縫，由電腦唸出遊戲名稱', () => {
  const window = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../logo.js'), 'utf8'))(window);
  assert.deepEqual(Object.keys(window.Logo), T.TAGS);
  for (const svg of Object.values(window.Logo)) { assert.match(svg, /^<svg viewBox="0 0 \d+ \d+"[^>]*aria-hidden="true"/); assert.equal(svg.split('class="slit"').length, 2); }
  assert.match(read('app.js'), /<h1 aria-label="\$\{W\.title\}">\$\{Logo\[Lang\.tag\]\}<\/h1>/);
});
