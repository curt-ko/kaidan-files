// 分享用的圖：限動圖（1080×1920）和戰績圖（1080×1350，從限動圖裁下來）。底圖由 tools/build-story.js 產生。
// 首頁分享用 img/story-*，只寫兩行字；戰績用 img/board-*，中間畫上這一局打完的牌桌。
{
const NIGHT = '#0f191c', FOG = '#e8ede7', SOFT = '#b1bcb6', RED = '#e5484d';
// 牌桌：五個地點各一排，自己在左、對手在右，跟上面的比分同方向；中間是地點圖示和兩邊的分數
const EDGE = 44, SIDE = 396, TOP = 664, H = 142, W1 = 111, GAP = 9, CX = 540; // SIDE 每邊的寬；H、W1 整張牌的高與寬，跟遊戲同比例
const xml = n => new XMLSerializer().serializeToString(n);
const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
// 牌面沿用遊戲裡的向量圖，整桌組成一張 SVG 再畫上去；數字用遊戲字體，由 write() 寫
// 牌像手牌一樣橫向攤開，每張都露出左邊的數字；地點圖示只放中間（marks），牌上不重複
function cards(list, marks) {
  const probe = document.body.appendChild(document.createElement('div')), box = document.createElement('template');
  const css = [0, 1, 2, 3, 4].map(c => { probe.className = 'k' + c; const s = getComputedStyle(probe); return `.k${c}{${['c', 't', 'd', 'e', 'l'].map(v => `--${v}:${s.getPropertyValue('--' + v)}`).join(';')}}`; }).join('');
  probe.remove();
  const set = (el, o) => { for (const k in o) el.setAttribute(k, o[k]); return xml(el); };
  const icon = (c, x, y, size) => { box.innerHTML = Icons[Art.ICON[c]]; return `<g style="color:var(--t)">${set(box.content.firstElementChild, { x, y, width: size, height: size })}</g>`; };
  const one = ({ id, x, y }, i) => {
    box.innerHTML = Art.face(id); const c = Engine.colorOf(id);
    const r = `x="${x}" y="${y}" width="${W1}" height="${H}" rx="11"`;
    return `<clipPath id="card${i}"><rect ${r}/></clipPath><g class="k${c}"><g clip-path="url(#card${i})"><rect ${r} style="fill:var(--c)"/>${set(box.content.querySelector('.art'), { x, y, width: W1, height: H })}</g><rect ${r} fill="none" stroke="${NIGHT}" stroke-width="4"/></g>`;
  };
  const mark = (y, c) => `<g class="k${c}"><rect x="${CX - 25}" y="${y - 25}" width="50" height="50" rx="11" style="fill:var(--c)"/>${icon(c, CX - 17, y - 17, 34)}</g>`;
  const defs = document.querySelector('#place0').closest('defs');
  return load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><style>${css}</style>${xml(defs)}${list.map(one).join('')}${marks.map(mark).join('')}</svg>`));
}
// 寫一行字，太寬就縮小；縮到最小還放不下才截斷
function write(g, text, x, y, size, { weight = 700, color = FOG, align = 'center', wide = 960, min = 26 } = {}) {
  g.textAlign = align; g.fillStyle = color;
  const set = () => { g.font = `${weight} ${size}px Kaidan, sans-serif`; };
  for (set(); g.measureText(text).width > wide && size > min;) { size--; set(); }
  if (g.measureText(text).width > wide) { let t = [...text]; while (t.length && g.measureText(t.join('') + '…').width > wide) t.pop(); text = t.join('') + '…'; }
  const m = g.measureText(text), l = m.actualBoundingBoxLeft, e = m.actualBoundingBoxRight; // 照看得到的筆畫對齊，全形括號的空白不算
  g.fillText(text, x + (align === 'left' ? l : align === 'right' ? -e : (l - e) / 2), y);
}
async function drawBoard(g, { exp, names, round }) {
  const list = [], rows = [0, 1, 2, 3, 4].map(c => TOP + c * (H + GAP));
  exp.forEach((side, p) => side.forEach((route, c) => {
    const x0 = p ? 1080 - EDGE - SIDE : EDGE, y = rows[c], step = Math.min(64, (SIDE - W1) / Math.max(1, route.length - 1));
    const wide = route.length ? step * (route.length - 1) + W1 : 0, x = p ? x0 + SIDE - wide : x0; // 兩邊都靠外側對齊，中間留給分數
    g.fillStyle = '#20313499'; g.beginPath(); g.roundRect ? g.roundRect(x0, y, SIDE, H, 11) : g.rect(x0, y, SIDE, H); g.fill();
    route.forEach((id, i) => list.push({ id, x: x + i * step, y, w: i === route.length - 1 ? W1 : step, end: i === route.length - 1 }));
  }));
  g.drawImage(await cards(list, rows.map(y => y + H / 2)), 0, 0, 1080, 1920);
  for (const { id, x, y, w, end } of list) {
    const v = Engine.valueOf(id), color = [1, 3].includes(Engine.colorOf(id)) ? NIGHT : FOG, o = { weight: 800, color, align: 'left', wide: w - 13, min: 10 };
    if (v) write(g, String(v), x + 9, y + 34, 58, o);
    else if (Lang.at) write(g, W.pactFace, x + 9, y + 34, 34, o);
    else [...W.pactFace].forEach((t, i) => write(g, t, x + 9, y + 24 + i * 38, 37, { ...o, weight: 700 }));
    if (!v && end) { // 懸賞牌的印章
      const sw = 78, sh = 44, sx = x + W1 - sw - 9, sy = y + H - sh - 10; g.fillStyle = '#f7f1e3'; g.strokeStyle = '#140b0b'; g.lineWidth = 3;
      g.fillRect(sx, sy, sw, sh); g.strokeRect(sx, sy, sw, sh); write(g, W.pactSeal, sx + sw / 2, sy + sh / 2 + 1, 30, { weight: 800, color: '#c3202c', wide: sw - 10 });
    }
  }
  exp.forEach((side, p) => side.forEach((r, c) => {
    const n = r.length ? Engine.scoreRoute(r) : null;
    write(g, n === null ? '–' : n < 0 ? '−' + -n : String(n), CX + (p ? 63 : -63), rows[c] + H / 2 + 1, 36, { weight: 800, color: n === null ? SOFT : n < 0 ? RED : FOG, wide: 60, min: 20 });
  }));
  write(g, names[0], EDGE, TOP - 32, 40, { align: 'left', wide: 370 });
  write(g, names[1], 1080 - EDGE, TOP - 32, 40, { align: 'right', wide: 370 });
  if (round) write(g, round, CX, TOP - 32, 32, { weight: 600, color: SOFT, wide: 220 });
}
async function poster([small, big], board) {
  const words = small + big + (board ? board.names.join('') + W.pactFace + W.pactSeal : '') + '0123456789−–';
  const [base] = await Promise.all([load(`img/${board ? 'board' : 'story'}-${Lang.tag}.jpg?v=1`), document.fonts.load('700 40px Kaidan', words)]);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = 1920;
  g.drawImage(base, 0, 0, 1080, 1920); g.textBaseline = 'middle';
  if (board) { write(g, small, 540, 440, 60, { color: FOG }); write(g, big, 540, 546, 140, { weight: 800 }); await drawBoard(g, board); }
  else { write(g, small, 540, 935, 60, { weight: 600, color: SOFT, wide: 900 }); write(g, big, 540, 1058, 104, { weight: 800, wide: 900 }); }
  const save = (x, name) => new Promise((ok, no) => x.toBlob(b => b ? ok(new File([b], name, { type: 'image/jpeg' })) : no(), 'image/jpeg', .92));
  if (!board) return [await save(c, 'kaidan-files-story.jpg')];
  const d = document.createElement('canvas'); d.width = 1080; d.height = 1350; d.getContext('2d').drawImage(c, 0, -240);
  return Promise.all([save(c, 'kaidan-files-story.jpg'), save(d, 'kaidan-files.jpg')]);
}
window.poster = poster;
}
