// 分享用的圖，在玩家的瀏覽器裡畫：限動圖（1080×1920）、戰績圖（1080×1350，從限動圖裁下來）、連結縮圖（1200×630）。
// 首頁分享用 img/story-*（由 tools/build-story.js 產生），只寫兩行字；戰績用首頁那張底圖，有「牌局」「比分」兩種樣式和五種底色。
// 限動圖的上方 250、下方 340 會被 IG 的按鈕蓋住，不放重點
{
const FOG = '#e8ede7', SOFT = '#b1bcb6', RED = '#e5484d';
// 戰績的排法跟結算表一樣：五個地點各一列，自己在左、對手在右，中間是地點和兩邊的分數；牌是純色的數字牌，不放插畫
const EDGE = 44, SIDE = 360, TOP = 672, ROW = 146, CX = 540;
const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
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
// 底：首頁的照片染上選的顏色，再往下漸暗。photo 是照片的高、左、上；stops 是從上到下的暗度
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
async function ground(g, w, h, color, [ph, px, py], stops) {
  const deep = color ? mix('#0f191c', color, .24) : '#0f191c', hall = await load('img/hall.webp');
  g.fillStyle = deep; g.fillRect(0, 0, w, h); g.drawImage(hall, px, py, ph * 2200 / 1238, ph);
  if (color) { g.globalCompositeOperation = 'color'; g.fillStyle = color; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = mix(color, '#ffffff', .3); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; } // 染色後亮部會變粉，再壓暗
  const fade = g.createLinearGradient(0, 0, 0, h); for (const [y, a] of stops) fade.addColorStop(y / h, deep + Math.round(a * 255).toString(16).padStart(2, '0'));
  g.fillStyle = fade; g.fillRect(0, 0, w, h);
}
async function mark(g, x, y, w) {
  const svg = Logo[Lang.tag], [, vw, vh] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg), h = w * vh / vw;
  g.drawImage(await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" color="${FOG}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" `).replace(/var\(--slit[^)]*\)/g, RED))), x, y, w, h);
}
// 「比分」樣式：一句話和比分都放大靠左。一句話在標點後面換行，兩行一樣大；最後一行的中線在 y，回傳最上面一行的中線
function shout(g, hook, x, y, size, wide) {
  const rows = hook.split(/(?<=[\uff0c\u3002.,])\s*/).filter(Boolean);
  const fits = () => { g.font = `800 ${size}px Kaidan, sans-serif`; return rows.every(r => g.measureText(r).width <= wide); };
  while (!fits() && size > 40) size--;
  rows.forEach((r, i) => write(g, r, x, y - (rows.length - 1 - i) * size * 1.24, size, { weight: 800, align: 'left', wide }));
}
async function drawStory([small, big], board, { score, hook }, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = 1920;
  if (score) {
    await ground(g, 1080, 1920, color, [1480, -760, 150], [[0, 1], [150, 1], [330, .1], [700, 0], [1060, .72], [1330, .96], [1500, 1], [1920, 1]]); g.textBaseline = 'middle';
    shout(g, hook, 72, 1040, 104, 936); write(g, big, 72, 1222, 210, { weight: 800, align: 'left', wide: 936 });
    write(g, board.round ? `${small}  ${board.round}` : small, 72, 1376, 44, { weight: 600, color: SOFT, align: 'left', wide: 936 });
    g.fillStyle = '#667d7b66'; g.fillRect(72, 1430, 936, 2); await mark(g, 72, 1470, 330); write(g, 'www.kaidan-files.com', 1008, 1498, 34, { weight: 600, color: SOFT, align: 'right', wide: 520 });
  } else {
    await ground(g, 1080, 1920, color, [1300, -500, 48], [[0, 1], [50, 1], [240, .2], [330, .2], [500, .85], [760, 1], [1920, 1]]); g.textBaseline = 'middle';
    write(g, small, 540, 440, 60); write(g, big, 540, 546, 140, { weight: 800 }); await drawBoard(g, board);
    await mark(g, 350, 1446, 380); write(g, 'www.kaidan-files.com', 540, 1537, 34, { weight: 600, color: SOFT });
  }
  return c;
}
async function drawThumb(lines, board, { score, hook }, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1200; c.height = 630;
  if (score) {
    await ground(g, 1200, 630, color, [860, -110, -70], [[0, .1], [630, .35]]);
    // 字在左邊，照片裡的人在右邊
    const deep = color ? mix('#0f191c', color, .24) : '#0f191c', side = g.createLinearGradient(0, 0, 1200, 0); side.addColorStop(0, deep); side.addColorStop(.38, deep + 'e6'); side.addColorStop(.72, deep + '00'); g.fillStyle = side; g.fillRect(0, 0, 1200, 630);
    g.textBaseline = 'middle'; await mark(g, 56, 48, 250);
    shout(g, hook, 56, 316, 66, 620); write(g, lines[1], 56, 446, 150, { weight: 800, align: 'left', wide: 700 });
    write(g, board.round ? `${lines[0]}  ${board.round}` : lines[0], 56, 562, 36, { weight: 600, color: SOFT, align: 'left', wide: 700 });
  } else {
    await ground(g, 1200, 630, color, [743, -66, -60], [[0, .35], [90, .55], [210, .92], [300, 1], [630, 1]]);
    g.textBaseline = 'middle'; await mark(g, 40, 30, 236); await drawLink(g, lines, board);
  }
  return c;
}
const save = (x, name) => new Promise((ok, no) => x.toBlob(b => b ? ok(new File([b], name, { type: 'image/jpeg' })) : no(), 'image/jpeg', .92));
// 回傳 [限動圖, 戰績圖, 連結縮圖]，從首頁分享只有限動圖。戰績圖先好，交給 first 預覽
async function poster(lines, board, style = {}, first) {
  const words = lines.join('') + (board ? board.names.join('') + board.round + (style.hook || '') + W.places.join('') + W.pactMark : '') + '0123456789−–.';
  await document.fonts.load('700 40px Kaidan', words);
  if (!board) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = 1920;
    g.drawImage(await load(`img/story-${Lang.tag}.jpg?v=1`), 0, 0, 1080, 1920); g.textBaseline = 'middle';
    write(g, lines[0], 540, 935, 60, { weight: 600, color: SOFT, wide: 900 }); write(g, lines[1], 540, 1058, 104, { weight: 800, wide: 900 });
    return [await save(c, 'kaidan-files-story.jpg')];
  }
  const color = style.tone == null ? null : (await places())[style.tone].back;
  const c = await drawStory(lines, board, style, color), d = document.createElement('canvas'); d.width = 1080; d.height = 1350; d.getContext('2d').drawImage(c, 0, -240);
  const card = await save(d, 'kaidan-files.jpg'); first?.(card);
  return [await save(c, 'kaidan-files-story.jpg'), card, await save(await drawThumb(lines, board, style, color), 'kaidan-files-link.jpg')];
}
// 把連結縮圖存到 share.kaidan-files.com（程式在 share/），換到這一場專屬的網址；存不了就回 null，改用 s/ 底下的固定網址。
// 同一張圖只存一次；換了樣式或關掉視窗時，沒用到的圖會刪掉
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
