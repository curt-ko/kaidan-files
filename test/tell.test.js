const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), T = require('../text.js');
const part = code.slice(code.indexOf('const HOME ='), code.indexOf('const sortHand ='));
test('分享：連結是寫死的，不會帶到房號、網址列；名字只在跟朋友玩時寫，畫面上有跳脫', () => {
  assert.match(part, /const HOME = 'https:\/\/www\.kaidan-files\.com\/'/);
  for (const bad of ['location', 'S.code', 'oppName']) assert.ok(!part.replace(/\/\/.*$/gm, '').includes(bad), bad);
  assert.equal(part.split('S.opp').length, 2); assert.ok(part.includes("who === 'friend' && plain(S.opp)")); assert.ok(part.includes('<p>${esc(text)}</p>'));
});
test('分享：贏、輸、平手的句子都對', () => {
  const [zh, en] = T.PAIRS.tellDone, [ze, ee] = T.PAIRS.tellEnd, who = T.PAIRS.tellWho;
  assert.equal(zh(ze(0, who[0].bot('地獄')), '42', '−7'), '我在《怪談檔案調查》贏了電腦（地獄），42 比 −7。換你來調查？');
  assert.equal(en(ee(1, who[1].friend), '7', '42'), 'I lost to a friend, 7 to 42, in Kaidan Files. Your turn to investigate?');
  assert.match(zh(ze(2, who[0].friend), '9', '9'), /跟朋友打平，9 比 9/);
});
test('分享：每種語言都有限動底圖，也都有平台圖示', () => {
  for (const t of T.TAGS) for (const k of ['story', 'board']) assert.ok(fs.existsSync(path.join(__dirname, `../img/${k}-${t}.jpg`)), k + t);
  const icons = fs.readFileSync(path.join(__dirname, '../icons.js'), 'utf8');
  for (const [, n] of part.matchAll(/'(Brand\w+)'/g)) assert.ok(icons.includes(`"${n}"`), n);
});
test('分享：每種結果都有網址和縮圖，內容跟目前的文字一致', () => {
  const { list, page } = require('../tools/build-results.js'), root = path.join(__dirname, '..');
  assert.equal(list.length, 36); assert.equal(new Set(list.map(r => r.id)).size, 36);
  for (const r of list) {
    assert.equal(fs.readFileSync(`${root}/s/${r.id}.html`, 'utf8'), page(r), r.id);
    assert.ok(fs.statSync(`${root}/img/s/${r.id}.jpg`).size > 2e4, r.id);
    assert.ok(page(r).includes(`og:url" content="https://www.kaidan-files.com/s/${r.id}"`));
  }
});
