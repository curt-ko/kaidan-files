const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), T = require('../text.js');
const part = code.slice(code.indexOf('const HOME ='), code.indexOf('const sortHand ='));
test('分享：連結固定是首頁，不會帶到房號、網址列或對手名字', () => {
  assert.match(part, /const HOME = 'https:\/\/www\.kaidan-files\.com\/'/);
  for (const bad of ['location', 'S.code', 'oppName', 'esc(']) assert.ok(!part.replace(/\/\/.*$/gm, '').includes(bad), bad);
});
test('分享：贏、輸、平手的句子都對', () => {
  const [zh, en] = T.PAIRS.tellDone, who = T.PAIRS.tellWho;
  assert.equal(zh(0, who[0].bot('地獄'), '42', '−7'), '我在《怪談檔案調查》贏了電腦（地獄），42 比 −7。換你來調查？');
  assert.equal(en(1, who[1].friend, '7', '42'), 'I lost to a friend, 7 to 42, in Kaidan Files. Your turn to investigate?');
  assert.match(zh(2, who[0].friend, '9', '9'), /跟朋友打平，9 比 9/);
});
