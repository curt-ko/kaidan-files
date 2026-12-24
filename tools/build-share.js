// 分享縮圖 img/share.jpg（1200×630）：首頁底圖＋牌扇＋標準字＋一句說明，直接取自遊戲首頁
// 有些 App 會裁成正方形，重點都要留在中間 630 寬以內。用法：node tools/build-share.js（需要 Playwright）
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), LINE = '雙人線上紙牌遊戲';
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const CSS = `#share{position:fixed;inset:0;z-index:999;overflow:hidden;background:#0f191c;color:#e8ede7}
  #share .bg{position:absolute;width:1320px;max-width:none;height:auto;left:-66px;top:-56px}
  #share .dim{position:absolute;inset:250px 0 0;background:linear-gradient(#0f191c00,#0f191ce0 52%,#0f191c)}
  #share .fan{display:block;position:absolute;--ch:196px;--cw:145px;width:460px;height:228px;left:370px;top:166px;margin:0}
  #share .mark{position:absolute;left:320px;width:560px;top:450px}#share .mark svg{display:block;width:100%;height:auto}
  #share p{position:absolute;inset:553px 0 auto;margin:0;text-align:center;font-size:36px;line-height:44px;font-weight:700;letter-spacing:.08em;text-indent:.08em}`;
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0]));
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  let body = fs.readFileSync(f);
  if (f.endsWith('net.js')) body = body.toString().replace(/const RELAYS = \[[^\]]*\]/, "const RELAYS = ['ws://127.0.0.1:9']"); // 不連到真的中繼站
  r.setHeader('content-type', TYPE[f.split('.').pop()] || 'text/plain'); r.end(body);
}).listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 }, locale: 'zh-TW' });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForSelector('.fan .card');
  await page.evaluate(async ([css, line]) => {
    document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
    document.body.insertAdjacentHTML('beforeend', `<div id="share"><img class="bg" src="img/hall.webp"><div class="dim"></div>${document.querySelector('.fan').outerHTML}<div class="mark">${Logo['zh-Hant']}</div><p>${line}</p></div>`);
    await document.fonts.ready; await document.querySelector('#share .bg').decode();
  }, [CSS, LINE]);
  await page.screenshot({ path: path.join(root, 'img/share.jpg'), type: 'jpeg', quality: 88 });
  await browser.close(); server.close();
});
