const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), T = require('../text.js');
const part = code.slice(code.indexOf('const HOME ='), code.indexOf('const sortHand ='));
test('分享：連結是寫死的，不會帶到房號、網址列；名字只在跟朋友玩時寫，畫面上有跳脫', () => {
  assert.match(part, /const HOME = 'https:\/\/www\.kaidan-files\.com\/'/);
  for (const bad of ['location', 'S.code', 'oppName']) assert.ok(!part.replace(/\/\/.*$/gm, '').includes(bad), bad);
  assert.equal(part.split('S.opp').length, 2); assert.ok(part.includes("who === 'friend' && plain(S.opp)")); assert.ok(part.includes("querySelector('.hook p').textContent = hooks[at]"));
});
test('分享：貼文分三段，每行都短；贏、輸、平手的句子都對', () => {
  const [zh, en] = T.PAIRS.tellDone, [ze, ee] = T.PAIRS.tellEnd, who = T.PAIRS.tellWho, [hz, he] = T.PAIRS.tellHooks;
  assert.equal(zh(T.PAIRS.tellHell[0][0], ze(0, who[0].bot('地獄')), '42', '−7'), '地獄難度，我走出來了。\n42 比 −7，贏了電腦（地獄）\n\n《怪談檔案調查》雙人紙牌，打開網頁就能玩');
  assert.equal(en(he[1][0], ee(1, who[1].friend), '7', '42'), 'I went in. I didn’t come out.\nI lost to a friend, 7 to 42\n\nKaidan Files, a two-player card game in your browser');
  assert.match(zh(hz[2][0], ze(2, who[0].friend), '9', '9'), /9 比 9，跟朋友打平/);
  for (const l of [0, 1]) { assert.deepEqual(T.PAIRS.tellHooks[l].map(x => x.length), [3, 3, 2]); assert.equal(T.PAIRS.tellHell[l].length, 3); assert.equal(T.PAIRS.tellFriend[l]('A').length, 3); }
  for (const end of hz) for (const h of end) for (const row of zh(h, ze(0, who[0].bot('地獄')), '106', '−69').split('\n')) assert.ok([...row].length <= 22, row);
});
test('分享：每個平台都有圖示、都帶連結，貼文的換行與符號不會壞', () => {
  for (const t of T.TAGS) assert.ok(fs.existsSync(path.join(__dirname, `../img/story-${t}.jpg`)), t);
  const icons = fs.readFileSync(path.join(__dirname, '../icons.js'), 'utf8'), spots = eval(part.match(/const SPOTS = (\[[\s\S]*?\n\]);/)[1]);
  assert.equal(spots.length, 6);
  for (const [n, icon, f] of spots) {
    const u = new URL(f(encodeURIComponent('甲\n乙&'), encodeURIComponent('https://a.b/c')));
    assert.ok(icons.includes(`"${icon}"`), n); assert.ok(decodeURIComponent(u.href).includes('https://a.b/c'), n);
    if (n !== 'Facebook') assert.ok(u.searchParams.get('text').startsWith('甲\n乙&'), n);
  }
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
