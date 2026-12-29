// 分享戰績用的網址與縮圖：每種結果（贏、輸、平手 × 六種對手 × 中英文）各一頁 s/*.html 和一張 img/s/*.jpg（1200×630）
// 社群平台照網址抓縮圖，網站又沒有伺服器能即時算圖，所以先全部做好；分數組合太多，只寫在貼文和限動圖裡。
// 玩家點進來會直接到首頁。改了圖就把 V 往上加，平台才會重抓。用法：node tools/build-results.js（需要 Playwright）
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), T = require('../text.js'), SITE = 'https://www.kaidan-files.com/', V = 2;
const ENDS = ['win', 'lose', 'tie'], LEVELS = ['easy', 'normal', 'hard', 'hell'], WHO = [...LEVELS, 'friend', 'random'];
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const list = T.TAGS.flatMap((tag, l) => ENDS.flatMap((end, e) => WHO.map(who => {
  const w = T.PAIRS.tellWho[l], lv = LEVELS.indexOf(who);
  return { tag, l, id: `${end}-${who}${l ? '-en' : ''}`, line: T.PAIRS.tellEnd[l](e, lv < 0 ? w[who] : w.bot(T.PAIRS.levels[l][lv].name)) };
})));
const page = r => {
  const name = T.PAIRS.title[r.l], title = `${r.l ? r.line : '我' + r.line}｜${name}`.replace('｜', r.l ? ' | ' : '｜'), about = T.PAIRS.tellGame[r.l], url = SITE + 's/' + r.id;
  return `<!DOCTYPE html>
<html lang="${r.tag}">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="description" content="${about}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${name}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${SITE}img/s/${r.id}.jpg?v=${V}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="summary_large_image">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f191c}a{color:#e8ede7;font:18px sans-serif}</style>
<script>try{const h=location.hash.slice(1);sessionStorage.setItem('kaidan.from',/^[\\w.-]+$/.test(h)?h:new URL(document.referrer).hostname)}catch{}location.replace('../')</script>
</head>
<body><a href="../">${name}</a></body>
</html>
`;
};
const CSS = `#share{position:fixed;inset:0;z-index:999;overflow:hidden;background:#0f191c;color:#e8ede7}
  #share .bg{position:absolute;width:1320px;max-width:none;height:auto;left:-66px;top:-86px}
  #share .dim{position:absolute;inset:200px 0 0;background:linear-gradient(#0f191c00,#0f191ce6 48%,#0f191c)}
  #share .five{position:absolute;inset:262px 0 auto;display:flex;justify-content:center;gap:14px}#share .five span{display:grid;place-items:center;width:104px;height:104px;border-radius:20px;background:var(--c);color:var(--t)}#share .five svg{width:66px;height:66px}
  #share b{position:absolute;inset:386px 0 auto;text-align:center;line-height:100px;font-weight:800;white-space:nowrap}
  #share .mark{position:absolute;left:430px;width:340px;top:520px;color:#b1bcb6}#share .mark svg{display:block;width:100%;height:auto}
  #share.link :is(.five,b){display:none}#share.link .bg{top:-60px}#share.link .dim{inset:0;background:linear-gradient(#0f191c59,#0f191c8c 90px,#0f191ceb 210px,#0f191c 300px)}#share.link .mark{left:40px;top:30px;width:236px;color:#e8ede7}`;
const titles = () => JSON.stringify(Object.fromEntries(list.map(r => [r.id, [r.tag, /<title>(.*?)<\/title>/.exec(page(r))[1], T.PAIRS.title[r.l], T.PAIRS.tellGame[r.l]]])), null, 1) + '\n';
module.exports = { list, page, titles };
if (require.main === module) {
  const { chromium } = require('playwright');
  const server = http.createServer((q, r) => {
    const f = path.join(root, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0]));
    if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    let body = fs.readFileSync(f);
    if (f.endsWith('net.js')) body = body.toString().replace(/const RELAYS = \[[^\]]*\]/, "const RELAYS = ['ws://127.0.0.1:9']"); // 不連到真的中繼站
    r.setHeader('content-type', TYPE[f.split('.').pop()] || 'text/plain'); r.end(body);
  }).listen(0, '127.0.0.1', async () => {
    for (const d of ['s', 'img/s']) fs.mkdirSync(path.join(root, d), { recursive: true });
    const browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 1200, height: 630 }, locale: 'zh-TW' });
    await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForSelector('.fan .card');
    await p.evaluate(css => {
      document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
      document.body.insertAdjacentHTML('beforeend', `<div id="share"><img class="bg" src="img/hall.webp"><div class="dim"></div><div class="five">${Art.ICON.map((n, c) => `<span class="k${c}">${Icons[n]}</span>`).join('')}</div><b></b><div class="mark"></div></div>`);
      return document.querySelector('#share .bg').decode();
    }, CSS);
    for (const r of list) {
      await p.evaluate(async ({ tag, line }) => {
        const b = document.querySelector('#share b'), g = document.createElement('canvas').getContext('2d'); b.textContent = line;
        await document.fonts.load('800 80px Kaidan', line);
        // 有些 App 會裁成正方形，字盡量收在中間 610 寬；英文太長時放寬到 900，免得太小
        let s = 92; const wide = tag === 'en' ? 900 : 610; do g.font = `800 ${s}px Kaidan`; while (g.measureText(line).width > wide && --s > 40);
        b.style.fontSize = Math.min(s, tag === 'en' ? 72 : 92) + 'px'; document.querySelector('#share .mark').innerHTML = Logo[tag];
      }, r);
      await p.screenshot({ path: path.join(root, `img/s/${r.id}.jpg`), type: 'jpeg', quality: 78 });
      fs.writeFileSync(path.join(root, `s/${r.id}.html`), page(r));
    }
    fs.writeFileSync(path.join(root, 'share/titles.json'), titles());
    // 專屬連結縮圖的底圖 img/link-*.jpg：只留背景和標準字，比分與牌局由 poster.js 畫上去
    for (const tag of T.TAGS) {
      await p.evaluate(tag => { const s = document.querySelector('#share'); s.className = 'link'; s.querySelector('.mark').innerHTML = Logo[tag]; }, tag);
      await p.screenshot({ path: path.join(root, `img/link-${tag}.jpg`), type: 'jpeg', quality: 86 });
    }
    await browser.close(); server.close(); console.log(list.length, '組');
  });
}
