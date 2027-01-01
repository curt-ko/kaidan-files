// 給搜尋引擎、AI 和第一次聽說的人看的介紹頁：guide/（中文）、en/（英文），以及 robots.txt、sitemap.xml、llms.txt。
// 遊戲畫面全靠程式畫出來，多數 AI 爬蟲不執行程式，所以介紹頁的字都直接寫在原始碼裡，最重要的一句放最前面。
// 用法：node tools/build-guide.js；加 --shot 會重拍 img/table*.jpg（需要 Playwright）。改了文字記得更新 DATE、重跑 tools/build-fonts.py
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), T = require('../text.js'), SITE = 'https://www.kaidan-files.com/', DATE = '2026-12-31', CSS = 1;
const levels = i => T.PAIRS.levels[i].map(l => [l.name, l.about]);
const PAGES = [{
  tag: 'zh-Hant', at: 'guide/', shot: 'img/table.jpg', og: 'img/share.jpg?v=2', locale: 'zh_TW',
  title: '雙人線上卡牌對戰桌遊，免費免下載｜怪談檔案調查',
  about: '免費的雙人線上卡牌遊戲，打開瀏覽器就能玩，不用下載或註冊。適合情侶、朋友、遠距離對戰，也能跟電腦玩。玩法參考《失落的城市》（Lost Cities），附規則、計分與常見問題。',
  card: '兩個人玩的怪談紙牌，點開就能玩。', // 分享卡片上的字
  h1: '兩個人玩的線上卡牌桌遊', play: '開始玩', learn: '新手教學', other: ['English', 'en/'], home: '怪談檔案調查',
  lead: '《怪談檔案調查》是免費的雙人線上卡牌對戰遊戲，打開瀏覽器就能玩，不用下載，也不用註冊。兩名調查員追查五個怪談地點，輪流出牌、抽牌，總分高的贏。',
  facts: [['人數', '2 人，一個人可以跟電腦玩'], ['價格', '免費'], ['裝置', '手機、平板、電腦的瀏覽器'], ['對手', '朋友、線上隨機配對、四種強度的電腦'], ['語言', '中文、英文'], ['類型', '卡牌對戰、線上桌遊、怪談題材']],
  alt: '怪談檔案調查的牌桌：兩名玩家在五個地點各自排出由小到大的牌',
  body: [
    ['適合情侶、朋友或遠距離一起玩嗎？', [
      '適合，這是專門給兩個人玩的遊戲。各用各的手機或電腦，一個人開新房間，把連結傳給對方，對方點開就能加入，不必待在同一個地方。',
      '跟朋友玩不限出牌時間，可以邊聊邊打。想找陌生人對戰，就用隨機配對，每次出牌限時 10 秒。'], ],
    ['怎麼玩？', [
      '牌有五種顏色，一種顏色是一個地點：地下鐵、廢棄醫院、深夜廣播、山林禁區、舊戲院。每個地點有數字牌 1 到 10，加上 3 張「懸賞協議」，全部 65 張。每人手上 8 張牌。',
      { steps: ['出一張牌：放進自己的檔案，或丟到棄置區。', '抽一張牌：從牌庫抽，或拿某個棄置區最上面的牌。自己剛丟的那張不能拿。'] },
      '放進檔案的數字只能越放越大，可以跳號。懸賞協議要在數字牌之前先放。牌庫抽完，這一局就結束。']],
    ['怎麼計分？', [
      '每個地點分開算：先把數字加起來，扣掉 20 分開檔成本，再乘上懸賞協議的倍數。1 張乘 2、2 張乘 3、3 張乘 4，負分也會加倍。同一個地點放滿 8 張牌，最後再加 20 分。沒放牌的地點是 0 分。',
      '例如放了 1 張懸賞協議和 4、6、7、9：<span>（26 − 20）× 2 ＝ 12 分</span>。',
      '可以選三局定勝負，也可以只玩一局。']],
    ['一個人也能玩嗎？', ['可以，電腦對手有四種強度，進度會留在你的裝置上。第一次玩，新手教學會帶你打完一局。', { list: levels(0) }]],
    ['跟《失落的城市》有什麼不同？', [
      '《怪談檔案調查》的玩法參考 Reiner Knizia 設計的《失落的城市》（Lost Cities），熟悉原作的人很快就能上手。這裡不是原作的線上版，題材、牌面和文案都是自製。',
      { table: [['', '怪談檔案調查', '失落的城市'], ['題材', '追查五個怪談地點', '前往各地探險'], ['數字牌', '每色 1 到 10', '每色 2 到 10'], ['加倍牌', '每色 3 張懸賞協議', '每色 3 張投資牌'], ['總張數', '65 張', '60 張（五色）'], ['局數', '3 局或 1 局', '3 局']] },
      { note: '本作是非官方作品，與原作者及出版商無關。' }]],
    ['要付費、下載或註冊嗎？', ['都不用。用手機或電腦的瀏覽器打開就能玩，也不必留電子郵件。']],
  ],
}, {
  tag: 'en', at: 'en/', shot: 'img/table-en.jpg', og: 'img/share.jpg?v=2', locale: 'en_US',
  title: 'Kaidan Files | Free two-player online card game',
  about: 'A free two-player card game in your browser. No download, no sign-up. Play a partner or friend online, a random opponent, or the computer. Inspired by Lost Cities. Rules and scoring inside.',
  card: 'A ghost story card game for two. Opens in your browser.',
  h1: 'A two-player card game you can play online', play: 'Play now', learn: 'Tutorial', other: ['中文', 'guide/'], home: 'Kaidan Files',
  lead: 'Kaidan Files is a free two-player card game that runs in your browser, with no download and no sign-up. Two investigators look into five haunted places, taking turns to play and draw cards. The higher total wins.',
  facts: [['Players', '2, or 1 against the computer'], ['Price', 'Free'], ['Devices', 'Any phone, tablet or computer browser'], ['Opponents', 'A friend, a random match, or four computer levels'], ['Languages', 'English, Chinese'], ['Type', 'Head-to-head card game, online board game, ghost stories']],
  alt: 'The Kaidan Files table: two players building rising rows of cards at five places',
  body: [
    ['Is it good for couples and long-distance friends?', [
      'Yes. It is made for exactly two people. Each of you uses your own phone or computer. One person creates a room and sends the link, and the other opens it to join, wherever they are.',
      'There is no turn timer with a friend, so you can chat while you play. To play a stranger, use the random match, which gives you 10 seconds a turn.']],
    ['How do you play?', [
      'There are five colors, one for each place: Subway, Hospital, Radio, Woods and Theater. Each place has cards 1 to 10 and three Pacts, 65 cards in all. You hold 8 cards.',
      { steps: ['Play a card into your own file for that place, or discard it.', 'Draw a card from the deck or the top of a discard pile. You can’t take back the card you just discarded.'] },
      'Numbers in a file can only go up, and skipping is fine. Pacts must be played before any number. The round ends when the deck runs out.']],
    ['How does scoring work?', [
      'Score each place on its own. Add up the numbers, subtract 20 for the opening cost, then multiply for Pacts: ×2 with one, ×3 with two, ×4 with three. Losses are multiplied too. A place with 8 or more cards earns 20 more at the end. A place with no cards scores 0.',
      'For example, one Pact with 4, 6, 7 and 9 gives <span>(26 − 20) × 2 = 12 points</span>.',
      'Play three rounds, or just one.']],
    ['Can I play alone?', ['Yes. The computer has four levels, and your progress stays on your device. If you are new, the tutorial walks you through a full round.', { list: levels(1) }]],
    ['How is it different from Lost Cities?', [
      'The gameplay is based on Lost Cities, designed by Reiner Knizia, so fans of that game will pick it up quickly. This is not an online version of Lost Cities. The theme, card faces and text are our own.',
      { table: [['', 'Kaidan Files', 'Lost Cities'], ['Theme', 'Five haunted places', 'Expeditions around the world'], ['Number cards', '1 to 10 in each color', '2 to 10 in each color'], ['Multipliers', '3 Pacts in each color', '3 wager cards in each color'], ['Total cards', '65', '60 (five colors)'], ['Rounds', '3 or 1', '3']] },
      { note: 'This is an unofficial fan project, not affiliated with or endorsed by the designer or publishers.' }]],
    ['Do I need to pay, download or sign up?', ['No. Open it in a phone or computer browser and play. We don’t ask for an email address.']],
  ],
}];
const game = p => JSON.stringify({
  '@context': 'https://schema.org', '@type': ['VideoGame', 'WebApplication'], '@id': SITE + '#game', name: p.home, alternateName: PAGES.find(x => x !== p).home, url: SITE, image: SITE + 'img/share.jpg', description: p.lead,
  genre: ['Card game', 'Board game', 'Horror'], playMode: ['MultiPlayer', 'SinglePlayer'], numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2 },
  gamePlatform: 'Web browser', applicationCategory: 'GameApplication', operatingSystem: 'Any', inLanguage: PAGES.map(x => x.tag), isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'TWD' },
});
const part = x => typeof x === 'string' ? `<p>${x}</p>` : x.note ? `<p class="note">${x.note}</p>`
  : x.steps ? `<ol>${x.steps.map(s => `<li>${s}</li>`).join('')}</ol>`
  : x.list ? `<dl>${x.list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`
  : `<table><thead><tr>${x.table[0].map(c => c ? `<th scope="col">${c}</th>` : '<td></td>').join('')}</tr></thead><tbody>${x.table.slice(1).map(([a, ...r]) => `<tr><th scope="row">${a}</th>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const Logo = (() => { const window = {}; new Function('window', fs.readFileSync(path.join(root, 'logo.js'), 'utf8'))(window); return window.Logo; })();
const links = PAGES.map(p => `<link rel="alternate" hreflang="${p.tag}" href="${SITE + p.at}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE}en/">`;
const html = p => `<!DOCTYPE html>
<!-- 由 tools/build-guide.js 產生，請勿手動修改 -->
<html lang="${p.tag}">
<head>
<meta charset="utf-8">
<title>${p.title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${p.about}">
<meta name="theme-color" content="#0f191c">
<link rel="canonical" href="${SITE + p.at}">
${links}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${p.home}">
<meta property="og:locale" content="${p.locale}">
<meta property="og:url" content="${SITE + p.at}">
<meta property="og:title" content="${p.home}">
<meta property="og:description" content="${p.card}">
<meta property="og:image" content="${SITE + p.og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../img/eye.svg">
<link rel="preload" href="../fonts/kaidan.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../guide.css?v=${CSS}">
<script type="application/ld+json">${game(p)}</script>
</head>
<body>
<header>
  <nav><a class="mark" href="../" aria-label="${p.home}">${Logo[p.tag]}</a><a href="../${p.other[1]}" hreflang="${PAGES.find(x => x !== p).tag}" lang="${PAGES.find(x => x !== p).tag}">${p.other[0]}</a></nav>
  <h1>${p.h1}</h1>
  <p>${p.lead}</p>
  <div class="go"><a class="main" href="../">${p.play}</a><a href="../#learn">${p.learn}</a></div>
</header>
<main>
<dl class="facts">${p.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
<img src="../${p.shot}" width="1280" height="800" alt="${p.alt}">
${p.body.map(([h, xs]) => `<section>\n<h2>${h}</h2>\n${xs.map(part).join('\n')}\n</section>`).join('\n')}
</main>
<footer><a class="main" href="../">${p.play}</a></footer>
</body>
</html>
`;
const flat = x => typeof x === 'string' ? x.replace(/<[^>]*>/g, '') : x.note || (x.steps ? x.steps.map((s, i) => `${i + 1}. ${s}`).join('\n') : x.list ? x.list.map(([a, b]) => `- ${a}：${b}`).join('\n') : x.table.map((r, i) => `| ${r.join(' | ')} |${i ? '' : '\n| --- | --- | --- |'}`).join('\n'));
const files = {
  'guide/index.html': html(PAGES[0]), 'en/index.html': html(PAGES[1]),
  'robots.txt': `# 歡迎搜尋引擎和 AI 助理讀取整個網站\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`,
  // 順序就是希望被讀的順序：首頁、中文介紹、英文介紹
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...PAGES.map(p => p.at)].map(u => `<url><loc>${SITE + u}</loc><lastmod>${DATE}</lastmod></url>`).join('\n')}\n</urlset>\n`,
  'llms.txt': `# ${PAGES[0].home}（${PAGES[1].home}）\n\n> ${PAGES[0].lead}\n>\n> ${PAGES[1].lead}\n\n- [開始玩 Play](${SITE})\n${PAGES.map(p => `- [${p.h1}](${SITE + p.at})`).join('\n')}\n\n${PAGES[0].facts.map(f => `- ${f.join('：')}`).join('\n')}\n\n${PAGES[0].body.map(([h, xs]) => `## ${h}\n\n${xs.map(flat).join('\n\n')}`).join('\n\n')}\n`,
};
module.exports = { PAGES, files, game, demo };
// 固定的牌局，重拍也一樣；SEED 是挑過的，雙方分數好看、輪到玩家
const SEED = 430532273;
function demo(E, Bot, seed) {
  const next = () => (seed = seed * 48271 % 2147483647) / 2147483647, g = E.newMatch(3, n => Math.floor(next() * n));
  for (let i = 0; i < 200 && g.phase === 'play' && (g.deck.length > 7 || g.turn !== 0); i++) { const p = g.turn, a = Bot.pick(E.view(g, p), 1, { rnd: next }); if (E.act(g, p, a)) throw new Error('出牌不合法'); }
  return g;
}
// 牌桌截圖：兩個電腦打到一半的牌局，不連外
async function shot() {
  const { chromium } = require('playwright'), E = require('../engine.js'), Bot = require('../bot.js');
  const g = demo(E, Bot, SEED);
  const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
  const server = http.createServer((q, r) => {
    const f = path.join(root, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    let body = fs.readFileSync(f); if (f.endsWith('net.js')) body = body.toString().replace(/const RELAYS = \[[^\]]*\]/, "const RELAYS = ['ws://127.0.0.1:9']");
    r.setHeader('content-type', TYPE[f.split('.').pop()] || 'text/plain'); r.end(body);
  }).listen(0, '127.0.0.1', async () => {
    const b = await chromium.launch();
    for (const p of PAGES) {
      const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: p.tag === 'en' ? 'en-US' : 'zh-TW' }), t = await c.newPage();
      await t.addInitScript(game => { localStorage.setItem('kaidan.solo', JSON.stringify({ role: 'solo', code: 'solo', level: 1, known: [], game })); localStorage.setItem('kaidan.mode', '"bot"'); }, g);
      await t.goto(`http://127.0.0.1:${server.address().port}/`); await t.click('#goon'); await t.waitForTimeout(2500);
      await t.screenshot({ path: path.join(root, p.shot), type: 'jpeg', quality: 80 }); await c.close();
    }
    await b.close(); server.close();
  });
}
if (require.main === module) {
  for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); }
  if (process.argv.includes('--shot')) shot();
}
