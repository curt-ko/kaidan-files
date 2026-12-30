const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { PAGES, files } = require('../tools/build-guide.js'), E = require('../engine.js'), T = require('../text.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('介紹頁：檔案都是最新的（改了文字就重跑 tools/build-guide.js）', () => { for (const [f, text] of Object.entries(files)) assert.equal(read(f), text, f); });
test('介紹頁：寫的數字跟遊戲一致，兩種語言的段落一樣多', () => {
  const s = E.newMatch(), all = s.deck.length + s.hands.flat().length; assert.equal(all, 65); assert.equal(s.hands[0].length, 8);
  for (const p of PAGES) assert.match(JSON.stringify(p.body), /65/);
  assert.deepEqual(PAGES[1].body.map(b => b[1].length), PAGES[0].body.map(b => b[1].length)); assert.equal(PAGES[1].facts.length, PAGES[0].facts.length);
});
test('首頁：不執行程式也讀得到文字，標題與說明跟程式一致，結構資料讀得懂', () => {
  const h = read('index.html'), body = h.slice(h.indexOf('<body>')).replace(/<script[^]*?<\/script>/g, '');
  for (const w of ['雙人線上卡牌對戰遊戲', '情侶', '失落的城市', '非官方', 'guide/', 'en/']) assert.ok(body.includes(w), w);
  assert.ok(h.includes(`<title>${T.PAIRS.headline[0]}</title>`)); assert.ok(h.includes(`name="description" content="${T.PAIRS.about[0]}"`));
  for (const x of [h, ...PAGES.map(p => read(p.at + 'index.html'))]) { const d = JSON.parse(/ld\+json">(.*?)<\/script>/.exec(x)[1]); assert.equal(d.url, 'https://www.kaidan-files.com/'); assert.ok(x.includes('rel="canonical"')); assert.ok(!/noindex/.test(x)); }
});
test('搜尋引擎給中文，一般人照系統語言', () => {
  for (const ua of ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Mozilla/5.0 AppleWebKit/537.36 (compatible; bingbot/2.0)', 'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)']) assert.ok(T.crawler(ua), ua);
  for (const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Linux; Android 10; CUBOT_X30) Chrome/130.0 Mobile Safari/537.36', 'Mozilla/5.0 (Linux; Android 13; CUBOT P80) Chrome/130.0 Mobile Safari/537.36']) assert.ok(!T.crawler(ua), ua);
});
