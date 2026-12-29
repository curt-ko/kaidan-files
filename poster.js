// 分享用的圖：限動圖（1080×1920）和戰績圖（1080×1350，從限動圖裁下來）。底圖由 tools/build-story.js 產生。
// 首頁分享用 img/story-*，只寫兩行字；戰績用 img/board-*，中間畫上這一局打完的牌桌。
{
const FOG = '#e8ede7', SOFT = '#b1bcb6', RED = '#e5484d';
// 戰績的排法跟結算表一樣：五個地點各一列，自己在左、對手在右，中間是地點和兩邊的分數；牌是純色的數字牌，不放插畫
const EDGE = 44, SIDE = 360, TOP = 672, ROW = 146, CX = 540;
const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
// 牌面沿用遊戲裡的向量圖，整桌組成一張 SVG 再畫上去；數字用遊戲字體，由 write() 寫
// 五個地點的顏色與圖示都取自遊戲本身
function places() {
  const probe = document.body.appendChild(document.createElement('div'));
  const all = Art.ICON.map((name, c) => { probe.className = 'k' + c; const s = getComputedStyle(probe); return { back: s.getPropertyValue('--c').trim(), ink: s.getPropertyValue('--t').trim(), icon: Icons[name] }; });
  probe.remove();
  return Promise.all(all.map(async p => ({ ...p, icon: await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(p.icon.replace(' color="currentColor"', ` color="${p.ink}"`).replace(/width="\d+" height="\d+"/, 'width="72" height="72"'))) })));
}
function block(g, color, x, y, w, h, r) { g.fillStyle = color; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); }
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
  const look = await places();
  look.forEach((k, c) => {
    const mid = TOP + ROW * c + ROW / 2;
    g.fillStyle = '#667d7b66'; g.fillRect(EDGE, TOP + ROW * c, 1080 - EDGE * 2, 2);
    block(g, k.back, CX - 29, mid - 49, 58, 58, 12); g.drawImage(k.icon, CX - 20, mid - 40, 40, 40);
    write(g, W.places[c], CX, mid + 36, 25, { weight: 600, color: SOFT, wide: 112, min: 16 });
    exp.forEach((side, p) => {
      const r = side[c], n = r.length ? Engine.scoreRoute(r) : null;
      write(g, n === null ? '–' : n < 0 ? '−' + -n : String(n), CX + (p ? 92 : -92), mid - 1, 42, { weight: 800, color: n === null ? SOFT : n < 0 ? RED : FOG, wide: 68, min: 20 });
      // 七張以上排成兩行，數字才不會變小
      const gap = 7, per = r.length > 6 ? 7 : r.length, two = r.length > 6, w = Math.min(66, (SIDE - gap * (per - 1)) / per), h = two ? 56 : 80;
      r.forEach((id, i) => {
        const line = Math.floor(i / per), inLine = Math.min(per, r.length - line * per), wide = inLine * (w + gap) - gap;
        const x = (p ? 1080 - EDGE - wide : EDGE) + (i % per) * (w + gap), y = two ? mid - h - 3 + line * (h + 6) : mid - h / 2;
        block(g, k.back, x, y, w, h, 10);
        const v = Engine.valueOf(id); write(g, String(v || W.pactMark), x + w / 2, y + h / 2 + 1, (two ? 36 : 48) - (v ? 0 : two ? 4 : 6), { weight: 800, color: k.ink, wide: w - 5, min: 20 });
      });
    });
  });
  g.fillStyle = '#667d7b66'; g.fillRect(EDGE, TOP + ROW * 5, 1080 - EDGE * 2, 2);
  write(g, names[0], EDGE, TOP - 34, 40, { align: 'left', wide: 370 });
  write(g, names[1], 1080 - EDGE, TOP - 34, 40, { align: 'right', wide: 370 });
  if (round) write(g, round, CX, TOP - 34, 32, { weight: 600, color: SOFT, wide: 220 });
}
async function poster([small, big], board) {
  const words = small + big + (board ? board.names.join('') + W.places.join('') + W.pactMark : '') + '0123456789−–';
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
