const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const E = require('../engine.js');
const src = fs.readFileSync(path.join(__dirname, '../stats.js'), 'utf8');
function load({ code = 'demo', hash = '#ABC234', host = 'www.kaidan-files.com', off = false, webdriver = false, ref = 'https://l.threads.com/?u=secret' } = {}) {
  const sent = [], box = off ? { 'kaidan.nocount': '1' } : {};
  const ctx = {
    URL, Math, screen: { width: 390 }, window: {}, history: { replaceState() {} },
    location: { hash, hostname: host, pathname: '/', search: '?x=1' },
    navigator: { webdriver, sendBeacon: u => sent.push(new URL(String(u))) },
    localStorage: { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; }, removeItem: k => { delete box[k]; } },
    document: { visibilityState: 'visible', referrer: ref, addEventListener() {}, removeEventListener() {} },
  };
  vm.runInNewContext(src.replace(/CODE = '[^']*'/, `CODE = '${code}'`), ctx);
  return { sent, box, ...ctx.window.Stats, names: () => sent.map(u => u.searchParams.get('p')) };
}
const play = { phase: 'play', round: 1, last: null }, mid = { phase: 'play', round: 2, last: {} }, end = { phase: 'matchEnd', round: 3, last: {} };

test('來訪只送網域，不送房號、網址參數或完整來源', () => {
  const { sent } = load();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].host, 'demo.goatcounter.com'); assert.equal(sent[0].searchParams.get('r'), 'l.threads.com');
  assert.doesNotMatch(sent[0].href, /ABC234|secret|x=1/);
});
test('沒填代號、不是正式網址、自動化瀏覽器、站長關掉的裝置，都不送', () => {
  for (const o of [{ code: '' }, { host: '127.0.0.1' }, { webdriver: true }, { off: true }]) {
    const s = load(o); s.game({ role: 'solo', level: 0 }, play); assert.equal(s.sent.length, 0, JSON.stringify(o));
  }
});
test('一場只算一次開始、一次打完；接著再打一場會再算', () => {
  const s = load(), S = { role: 'solo', level: 3 };
  s.game(S, play); s.game(S, { ...play, last: {} }); s.game(S, mid); s.game(S, end); s.game(S, end); s.game(S, play);
  assert.deepEqual(s.names(), ['/', 'start-hell', 'done-hell', 'start-hell']);
});
test('重新整理不重算；更新前就開始的牌局只算打完', () => {
  const s = load(), S = { role: 'solo', level: 1 };
  s.game(S, play); s.game(JSON.parse(JSON.stringify(S)), play); s.game({ role: 'solo', level: 0 }, mid);
  assert.deepEqual(s.names(), ['/', 'start-normal']);
});
test('兩人連線只由房主算，名字與房號不會送出', () => {
  const s = load(), H = { role: 'host', code: 'ABC234', name: '小明', opp: '小華' };
  s.game({ role: 'guest', code: 'ABC234' }, play); s.game(H, play); s.game({ ...H, random: true, counted: false }, play); s.game({ role: 'solo', level: 0, lesson: {} }, play);
  assert.deepEqual(s.names(), ['/', 'start-friend', 'start-random', 'start-learn']);
  for (const u of s.sent) assert.doesNotMatch(decodeURIComponent(u.href), /ABC234|小明|小華/);
});
test('開 #nocount 會關掉，再開一次恢復', () => {
  const a = load({ hash: '#nocount' }); assert.equal(a.flipped, true); assert.equal(a.sent.length, 0);
  const b = load({ hash: '#nocount', off: true }); assert.equal(b.flipped, false); assert.equal(b.sent.length, 1);
});
