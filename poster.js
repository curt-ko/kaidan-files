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
// 連結縮圖（1200×630）：比分在上、五列在下，字放大，手機上縮得很小也看得清楚
async function drawLink(g, [small, big], { exp, names, round }) {
  const edge = 40, top = 206, row = 82, side = 424, cx = 600, look = await places();
  write(g, small, cx, 50, 50, { wide: 560 }); write(g, big, cx, 134, 100, { weight: 800, wide: 640 });
  write(g, names[0], edge, top - 30, 36, { align: 'left', wide: 270 }); write(g, names[1], 1200 - edge, top - 30, 36, { align: 'right', wide: 270 });
  if (round) write(g, round, 1200 - edge, 48, 30, { weight: 600, color: SOFT, align: 'right', wide: 240 });
  look.forEach((k, c) => {
    const mid = top + row * c + row / 2;
    g.fillStyle = '#667d7b66'; g.fillRect(edge, top + row * c, 1200 - edge * 2, 2);
    block(g, k.back, cx - 26, mid - 25, 52, 52, 11); g.drawImage(k.icon, cx - 18, mid - 17, 36, 36);
    exp.forEach((side_, p) => { points(g, side_[c], cx + (p ? 78 : -78), mid + 1, 42, 84); tiles(g, side_[c], k, p, p ? 1200 - edge : edge, side, mid + 1, [70, 62, 46], [32, 27], 6); });
  });
}
function points(g, r, x, y, size, wide) {
  const n = r.length ? Engine.scoreRoute(r) : null;
  write(g, n === null ? '–' : n < 0 ? '−' + -n : String(n), x, y, size, { weight: 800, color: n === null ? SOFT : n < 0 ? RED : FOG, wide, min: 20 });
}
// 一邊的數字牌，靠外側對齊；七張以上排成兩行，數字才不會變小
function tiles(g, r, k, right, edge, room, mid, [most, tall, font], [low, small], gap) {
  const two = r.length > 6, per = two ? 7 : r.length, w = Math.min(most, (room - gap * (per - 1)) / per), h = two ? low : tall;
  r.forEach((id, i) => {
    const line = Math.floor(i / per), wide = Math.min(per, r.length - line * per) * (w + gap) - gap;
    const x = (right ? edge - wide : edge) + (i % per) * (w + gap), y = two ? mid - h - 3 + line * (h + 6) : mid - h / 2, v = Engine.valueOf(id);
    block(g, k.back, x, y, w, h, Math.min(10, h / 5));
    write(g, String(v || W.pactMark), x + w / 2, y + h / 2 + 1, (two ? small : font) * (v ? 1 : .88), { weight: 800, color: k.ink, wide: w - 5, min: 16 });
  });
}
async function drawBoard(g, { exp, names, round }) {
  const look = await places();
  look.forEach((k, c) => {
    const mid = TOP + ROW * c + ROW / 2;
    g.fillStyle = '#667d7b66'; g.fillRect(EDGE, TOP + ROW * c, 1080 - EDGE * 2, 2);
    block(g, k.back, CX - 29, mid - 49, 58, 58, 12); g.drawImage(k.icon, CX - 20, mid - 40, 40, 40);
    write(g, W.places[c], CX, mid + 36, 25, { weight: 600, color: SOFT, wide: 112, min: 16 });
    exp.forEach((side, p) => { points(g, side[c], CX + (p ? 92 : -92), mid - 1, 42, 68); tiles(g, side[c], k, p, p ? 1080 - EDGE : EDGE, SIDE, mid, [66, 80, 48], [56, 36], 7); });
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
  const l = document.createElement('canvas'), lg = l.getContext('2d'); l.width = 1200; l.height = 630;
  lg.drawImage(await load(`img/link-${Lang.tag}.jpg?v=1`), 0, 0, 1200, 630); lg.textBaseline = 'middle'; await drawLink(lg, [small, big], board);
  return Promise.all([save(c, 'kaidan-files-story.jpg'), save(d, 'kaidan-files.jpg'), save(l, 'kaidan-files-link.jpg')]);
}
// 把連結縮圖存到 share.kaidan-files.com（程式在 share/），換到這一場專屬的網址；存不了就回 null，改用 s/ 底下的固定網址。
// 同一場只存一次；開了分享視窗卻沒用到連結，就把圖刪掉
const STORE = 'https://share.kaidan-files.com/'; let last = null;
async function publish(file, result, mark) {
  if (last?.mark === mark) return last;
  if (location.hostname !== 'www.kaidan-files.com') return null;
  try {
    const r = await fetch(`${STORE}?r=${result}`, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: file, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const { id, key } = await r.json(); return last = { mark, link: STORE + id, used: false, drop() { if (last === this) last = null; fetch(STORE + id, { method: 'DELETE', headers: { 'x-key': key }, credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(() => {}); } };
  } catch { return null; }
}
Object.assign(window, { poster, publish });
}
