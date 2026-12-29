// 分享圖的底圖（1080×1920，中英文各一張），直接取自遊戲首頁，字和牌桌由 poster.js 畫上去：
// img/story-*.jpg 首頁分享用，標準字＋牌扇＋網址，y 860～1150 留白；img/board-*.jpg 戰績用，標準字和網址在最下面，y 400～1440 留白
// 上方 250、下方 340 會被 IG 的按鈕蓋住，不放重點。改了圖就把 poster.js 的 ?v= 往上加。用法：node tools/build-story.js（需要 Playwright）
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const CSS = `#story{position:fixed;inset:0;z-index:999;overflow:hidden;background:#0f191c;color:#e8ede7}
  #story .bg{position:absolute;height:1180px;width:auto;max-width:none;left:-440px;top:0}
  #story .dim{position:absolute;inset:0;background:linear-gradient(#0f191c66,#0f191c00 220px,#0f191c00 480px,#0f191ce6 820px,#0f191c 1080px)}
  #story .mark{position:absolute;left:130px;width:820px;top:700px}#story .mark svg{display:block;width:100%;height:auto}
  #story .fan{display:block;position:absolute;--ch:236px;--cw:175px;width:560px;height:274px;left:260px;top:1150px;margin:0}
  #story p{position:absolute;inset:1500px 0 auto;margin:0;text-align:center;font-size:42px;line-height:52px;font-weight:600;letter-spacing:.02em}
  #story.board .fan{display:none}#story.board .bg{height:1300px;left:-500px;top:48px}
  #story.board .dim{background:linear-gradient(#0f191c 50px,#0f191c33 240px,#0f191c33 330px,#0f191cd9 500px,#0f191c 760px)}
  #story.board .mark{left:350px;width:380px;top:1446px;color:#e8ede7}#story.board p{top:1517px;font-size:34px;line-height:40px;color:#b1bcb6}`;
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0]));
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  let body = fs.readFileSync(f);
  if (f.endsWith('net.js')) body = body.toString().replace(/const RELAYS = \[[^\]]*\]/, "const RELAYS = ['ws://127.0.0.1:9']"); // 不連到真的中繼站
  r.setHeader('content-type', TYPE[f.split('.').pop()] || 'text/plain'); r.end(body);
}).listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  for (const [tag, locale] of [['zh-Hant', 'zh-TW'], ['en', 'en-US']]) {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, locale });
    await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForSelector('.fan .card');
    await page.evaluate(async ([css, tag]) => {
      document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
      document.body.insertAdjacentHTML('beforeend', `<div id="story"><img class="bg" src="img/hall.webp"><div class="dim"></div><div class="mark">${Logo[tag]}</div>${document.querySelector('.fan').outerHTML}<p>www.kaidan-files.com</p></div>`);
      await document.fonts.ready; await document.querySelector('#story .bg').decode();
    }, [CSS, tag]);
    await page.waitForTimeout(300);
    for (const kind of ['story', 'board']) {
      await page.evaluate(k => { document.querySelector('#story').className = k; }, kind);
      await page.screenshot({ path: path.join(root, `img/${kind}-${tag}.jpg`), type: 'jpeg', quality: 86 });
    }
  }
  await browser.close(); server.close();
});
