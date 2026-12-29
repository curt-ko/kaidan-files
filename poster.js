// 分享用的圖：限動圖（1080×1920）和戰績圖（1080×1350，從限動圖裁下來）。底圖由 tools/build-story.js 產生。
// 首頁分享用 img/story-*，只寫兩行字；戰績用 img/board-*，中間畫上這一局打完的牌桌。
{
const NIGHT = '#0f191c', FOG = '#e8ede7', SOFT = '#b1bcb6', RED = '#e5484d';
const LEFT = 97, COL = 150, GAP = 34, FULL = 192, TOP = 664, ROOM = 724, BAND = 84; // 牌桌的範圍；FULL 是整張牌的高（跟遊戲同比例），BAND 是中間寫各地點分數的地方
const colX = c => LEFT + c * (COL + GAP), xml = n => new XMLSerializer().serializeToString(n);
const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
// 找出放得下的排法：最下面那張維持整張牌的比例，牌多時先縮露出來的牌頂；真的太多才把最下面那張裁短
function fit(sides) {
  const most = sides.map(s => Math.max(1, ...s.map(r => r.length))), tall = (peek, last) => most.map(n => (n - 1) * peek + last);
  let peek = 46, last = FULL;
  while (tall(peek, last)[0] + tall(peek, last)[1] > ROOM - BAND) { if (peek > 25) peek -= 1; else if (last > 150) last -= 2; else if (peek > 17) peek -= 1; else last -= 2; }
  return { peek, high: tall(peek, last) };
}
// 牌面沿用遊戲裡的向量圖，整桌組成一張 SVG 再畫上去；數字用遊戲字體，由 write() 寫
function cards(list, peek) {
  const probe = document.body.appendChild(document.createElement('div')), box = document.createElement('template');
  const css = [0, 1, 2, 3, 4].map(c => { probe.className = 'k' + c; const s = getComputedStyle(probe); return `.k${c}{${['c', 't', 'd', 'e', 'l'].map(v => `--${v}:${s.getPropertyValue('--' + v)}`).join(';')}}`; }).join('');
  probe.remove();
  const one = ({ id, x, y, h, end }, i) => {
    box.innerHTML = Art.face(id); const [art, icon] = [box.content.querySelector('.art'), box.content.querySelector('.i svg')];
    for (const [k, v] of Object.entries({ x, y, width: COL, height: end ? h : FULL })) art.setAttribute(k, v);
    const side = end ? 33 : Math.min(33, peek - 11);
    for (const [k, v] of Object.entries({ x: x + COL - 10 - side, y: y + 6, width: side, height: side })) icon.setAttribute(k, v);
    const r = `x="${x}" y="${y}" width="${COL}" height="${h}" rx="13"`;
    return `<clipPath id="card${i}"><rect ${r}/></clipPath><g class="k${Engine.colorOf(id)}"><g clip-path="url(#card${i})"><rect ${r} style="fill:var(--c)"/>${xml(art)}</g><g style="color:var(--t)">${xml(icon)}</g><rect ${r} fill="none" stroke="${NIGHT}" stroke-width="4"/></g>`;
  };
  const defs = document.querySelector('#place0').closest('defs');
  return load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><style>${css}</style>${xml(defs)}${list.map(one).join('')}</svg>`));
}
// 寫一行字，太寬就縮小；縮到最小還放不下才截斷
function write(g, text, x, y, size, { weight = 700, color = FOG, align = 'center', wide = 960, min = 26 } = {}) {
  g.textAlign = align; g.fillStyle = color;
  const set = () => { g.font = `${weight} ${size}px Kaidan, sans-serif`; };
  for (set(); g.measureText(text).width > wide && size > min;) { size--; set(); }
  if (g.measureText(text).width > wide) { let t = [...text]; while (t.length && g.measureText(t.join('') + '…').width > wide) t.pop(); text = t.join('') + '…'; }
  g.fillText(text, x, y);
}
async function drawBoard(g, { exp, names, round }) {
  const sides = [exp[1], exp[0]], { peek, high } = fit(sides); // 對手在上、自己在下，跟牌桌一樣
  const y0 = TOP + (ROOM - BAND - high[0] - high[1]) / 2, mid = y0 + high[0], low = mid + BAND, list = [];
  sides.forEach((side, p) => side.forEach((route, c) => {
    const y = p ? low : mid - high[0];
    g.fillStyle = '#203134b3'; g.beginPath(); g.roundRect ? g.roundRect(colX(c), y, COL, high[p], 13) : g.rect(colX(c), y, COL, high[p]); g.fill();
    route.forEach((id, i) => list.push({ id, x: colX(c), y: y + i * peek, h: i === route.length - 1 ? Math.min(FULL, high[p] - i * peek) : peek + 16, end: i === route.length - 1 }));
  }));
  if (list.length) g.drawImage(await cards(list, peek), 0, 0, 1080, 1920);
  for (const { id, x, y, h, end } of list) {
    const v = Engine.valueOf(id), dark = [1, 3].includes(Engine.colorOf(id)) ? NIGHT : FOG, size = Math.min(42, peek - 3);
    write(g, String(v || W.pactFace), x + 12, y + Math.min(25, peek / 2 + .5), v ? size : size * .7, { weight: v ? 800 : 700, color: dark, align: 'left', wide: COL - 56, min: 12 });
    if (!v && end && h > 100) { // 懸賞牌的印章
      const w = 104, t = 58, sy = y + h - t - 16; g.fillStyle = '#f7f1e3'; g.strokeStyle = '#140b0b'; g.lineWidth = 4;
      g.fillRect(x + (COL - w) / 2, sy, w, t); g.strokeRect(x + (COL - w) / 2, sy, w, t); write(g, W.pactSeal, x + COL / 2, sy + t / 2 + 2, 38, { weight: 800, color: '#c3202c', wide: w - 16 });
    }
  }
  const pts = sides.map(s => s.map(r => r.length ? Engine.scoreRoute(r) : null));
  pts.forEach((row, p) => row.forEach((n, c) => write(g, n === null ? '–' : n < 0 ? '−' + -n : String(n), colX(c) + COL / 2, mid + (p ? 63 : 22), 34, { weight: 800, color: n === null ? SOFT : n < 0 ? RED : FOG })));
  g.fillStyle = '#667d7b'; g.fillRect(LEFT, mid + BAND / 2 - 1, 1080 - LEFT * 2, 2);
  write(g, names[1], LEFT, y0 - 26, 34, { color: SOFT, align: 'left', wide: 700 });
  if (round) write(g, round, 1080 - LEFT, y0 - 26, 30, { weight: 600, color: SOFT, align: 'right', wide: 240 });
  write(g, names[0], LEFT, low + high[1] + 28, 34, { color: SOFT, align: 'left', wide: 700 });
}
async function poster([small, big], board) {
  const words = small + big + (board ? board.names.join('') + W.pactFace + W.pactSeal : '') + '0123456789−–';
  const [base] = await Promise.all([load(`img/${board ? 'board' : 'story'}-${Lang.tag}.jpg?v=2`), document.fonts.load('700 40px Kaidan', words)]);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = 1920;
  g.drawImage(base, 0, 0, 1080, 1920); g.textBaseline = 'middle';
  if (board) { write(g, small, 540, 446, 56, { color: FOG }); write(g, big, 540, 542, 130, { weight: 800 }); await drawBoard(g, board); }
  else { write(g, small, 540, 935, 60, { weight: 600, color: SOFT, wide: 900 }); write(g, big, 540, 1058, 104, { weight: 800, wide: 900 }); }
  const save = (x, name) => new Promise((ok, no) => x.toBlob(b => b ? ok(new File([b], name, { type: 'image/jpeg' })) : no(), 'image/jpeg', .92));
  if (!board) return [await save(c, 'kaidan-files-story.jpg')];
  const d = document.createElement('canvas'); d.width = 1080; d.height = 1350; d.getContext('2d').drawImage(c, 0, -240);
  return Promise.all([save(c, 'kaidan-files-story.jpg'), save(d, 'kaidan-files.jpg')]);
}
window.poster = poster;
}
