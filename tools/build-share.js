// 分享縮圖 img/share.jpg（1200×630）：首頁底圖＋標準字
// 有些 App 會裁成正方形，標準字要留在中間 630 寬以內。用法：node tools/build-share.js（需要 Playwright）
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const win = {}; new Function('window', fs.readFileSync(path.join(root, 'logo.js'), 'utf8'))(win);
const hall = 'data:image/webp;base64,' + fs.readFileSync(path.join(root, 'img/hall.webp')).toString('base64');
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<style>body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:#0f191c;color:#e8ede7}
    img{position:absolute;width:1320px;left:-66px;top:-62px}
    i{position:absolute;inset:300px 0 0;background:linear-gradient(#0f191c00,#0f191ce6 55%,#0f191c)}
    div{position:absolute;left:320px;width:560px;bottom:62px}svg{display:block;width:100%;height:auto;fill:currentColor}.slit{fill:#e5484d}</style>
    <img src="${hall}"><i></i><div>${win.Logo['zh-Hant']}</div>`);
  await page.waitForFunction(() => document.querySelector('img').complete);
  await page.screenshot({ path: path.join(root, 'img/share.jpg'), type: 'jpeg', quality: 86 });
  await browser.close();
})();
