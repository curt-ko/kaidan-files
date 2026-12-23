// 原創插畫：五個怪談地點、隨異常指數越站越近的人影、首頁的霧面玻璃。
{
const ICON = ['Train', 'Hospital', 'RadioReceiver', 'TreePine', 'FilmReel'];

// 地點照片。用在空的棄置區
const scene = c => `<img class="scene" src="img/place${c}.webp?v=4" alt="" draggable="false">`;

// 眼睛：首頁的地獄選項與「輪到你」的提示。1 閉著，其餘睜開並充血
const defs = document.createElement('div'); document.body.prepend(defs);
const N = '#0f191c', OPEN = 'M2 20Q30 -10 58 20Q30 50 2 20z';
const VEINS = 'M4 20l9-2 4 2M8 23l8 0 3 2M56 20l-9-2-4 2M52 23l-8 0-3 2M12 14l6 3M48 14l-6 3';
const eye = v => `<svg class="eye" viewBox="0 0 60 40" aria-hidden="true">${v === 1
  ? '<path d="M4 18Q30 31 56 18M12 23 8 30M21 26 19 33M30 27V35M39 26 41 33M48 23 52 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  : `<path d="${OPEN}" fill="#f7f1e3"/><path d="${VEINS}" fill="none" stroke="#c3202c" stroke-width="1.200"/><circle cx="30" cy="20" r="10.500" fill="#c3202c"/><circle cx="30" cy="20" r="5.200" fill="#140b0b"/><circle cx="33.500" cy="16.500" r="1.800" fill="#fff"/><path d="${OPEN}" fill="none" stroke="#140b0b" stroke-width="2.400" stroke-linejoin="round"/>`}</svg>`;

// 牌面場景：畫滿整張牌（viewBox 0 0 100 128），由遠到近一層疊一層，色塊只重疊、不邊靠邊；
// 上半部融進牌色的霧，數字與圖示才清楚。顏色是牌色的深淺階（style.css 的 --d 深、--e 更深、--l 亮）
const C = 'var(--c)', D = 'var(--d)', E = 'var(--e)', L = 'var(--l)';
const fill = (d, c, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const line = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const n = k => +k.toFixed(2), EYE = 84; // 視平線：人影的眼睛、透視的消失點都在這個高度
const all = (list, f) => list.map(f).join('');
// 每個地點共用的漸層：sky 往下變深、fog 上緣的霧、glow 光暈、ray 往下淡掉的光、fold 布幕的皺褶
const paint = k => {
  const stop = (o, c, a = 1) => `<stop offset="${o}" style="stop-color:${c};stop-opacity:${a}"/>`;
  const down = (id, y1, y2, s) => `<linearGradient id="${id}${k}" class="k${k}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">${s}</linearGradient>`;
  return down('sky', 50, 124, stop(0, C) + stop(.55, D) + stop(1, E)) + down('fog', ...(k === 3 ? [48, 80] : [56, 86]), stop(0, C) + stop(.35, C, .72) + stop(1, C, 0)) + down('ray', 92, 130, stop(0, L, .95) + stop(1, L, .12)) + down('beam', 46, 114, stop(0, L, 0) + stop(.45, L, .42) + stop(1, L, .82))
    + `<radialGradient id="glow${k}" class="k${k}">${stop(0, L, .85) + stop(.4, L, .32) + stop(1, L, 0)}</radialGradient>`
    + `<linearGradient id="fold${k}" class="k${k}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="7.5" y2=".6" spreadMethod="repeat">${stop(0, E) + stop(.3, D) + stop(.55, C) + stop(.78, D) + stop(1, E)}</linearGradient>`;
};
const url = (id, k) => `url(#${id}${k})`;
const sky = k => fill('M-4 40H104V132H-4z', url('sky', k)), fog = k => fill('M-4 -4H104V90H-4z', url('fog', k));
const glow = (k, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${url('glow', k)}"/>`;

// 地下鐵：一圈一圈往內變暗的隧道，盡頭有光，鐵軌反光
const subway = () => {
  const arch = (w, y = 88) => `M${50 - w} 132V${y}A${w} ${n(w * .94)} 0 0 1 ${50 + w} ${y}V132z`;
  const tie = y => { const h = (y - EYE) * .085, w = (y - EYE) * .82; return `M${n(50 - w)} ${y}H${n(50 + w)}L${n(50 + w * 1.09)} ${n(y + h)}H${n(50 - w * 1.09)}z`; };
  return sky(0) + all([47, 38, 30, 23, 17], w => fill(arch(w), E, .42) + line(arch(w), L, .7, .16)) + fog(0)
    + glow(0, 50, 86, 34) + fill('M43 94H57L92 132H8z', E, .75) + fill('M41 95V86A9 8.500 0 0 1 59 86V95z', L)
    + all([97, 100.5, 105, 111, 119, 129], y => fill(tie(y), D)) + fill('M46.300 94.500H47.500L29 132H23.500zM53.700 94.500H52.500L71 132H76.500z', url('ray', 0));
};
// 廢棄醫院：一點透視的走廊，兩側是病房門，盡頭的門透光
const hospital = () => {
  const y = (x, f) => { const r = Math.abs(x - 50); return n(EYE - r * 1.27 + f * r * 2.18); }; // f：0 天花板，1 地板
  const quad = (a, b, f, g) => all([x => x, x => 100 - x], s => `M${s(a)} ${y(a, f)}L${s(b)} ${y(b, f)}V${y(b, g)}L${s(a)} ${y(a, g)}z`);
  const lamp = (p, q) => { const w = t => n((EYE - t) * .24); return `M${50 - w(p)} ${p}H${50 + w(p)}L${50 + w(q)} ${q}H${50 - w(q)}z`; };
  return fill('M-4 40H104V132H-4z', C) + fill(quad(61, 106, 0, 1), D, .62) + fill(quad(61, 106, .72, 1), D, .7)
    + fill(quad(64, 68.5, .3, 1), E, .55) + fill(quad(73, 81, .3, 1), E, .66) + fill(quad(88, 104, .3, 1), E, .78)
    + fill(quad(65.3, 67.2, .4, .56), L, .7) + fill(quad(75.4, 78.8, .4, .56), L, .6) + fill(quad(92.5, 99, .4, .56), L, .5)
    + fill(`M50 ${EYE}L106 ${y(106, .995)}V140H-6V${y(-6, .995)}z`, C) + fill(`M50 ${EYE}L106 ${y(106, .995)}V140H-6V${y(-6, .995)}z`, L, .5) + fill('M41 92H59L76 132H24z', url('ray', 1))
    + fog(1) + glow(1, 50, 82, 26) + fill(lamp(67.5, 65), L) + fill(lamp(60, 54), L)
    + fill('M39 94.200V70H61V94.200z', L) + line('M39 94V70H61V94M50 70V94', D, 1);
};
// 深夜廣播：月亮、雲、三層山稜；電塔在右邊送出電波
const radio = () => {
  const X = 85, half = y => (y - 59) * .165, ys = [66, 73, 81, 90, 101, 113];
  const at = (s, y) => `${n(X + s * half(y))} ${y}`;
  return sky(2) + fog(2) + glow(2, 48, 82, 40) + `<circle cx="48" cy="82" r="21" fill="${L}"/>` + fill('M39 72a4 4 0 1 0 .1 0zM56 88a5.500 5.500 0 1 0 .1 0zM54 70a2.200 2.200 0 1 0 .1 0z', C, .14)
    + fill('M18 78H44a2 2 0 0 1 0 4H18a2 2 0 0 1 0-4zM52 91H76a1.700 1.700 0 0 1 0 3.400H52a1.700 1.700 0 0 1 0-3.400z', C, .5)
    + fill('M-4 104Q10 92 24 98T52 100 78 95 104 100V132H-4z', D, .75) + fill('M-4 112Q16 101 38 108T76 106 104 109V132H-4z', D)
    + line(`M${X} 59L${at(-1, 113)}M${X} 59L${at(1, 113)}` + all(ys.slice(0, 5), (y, i) => `M${at(-1, y)}L${at(1, y)}M${at(-1, y)}L${at(1, ys[i + 1])}M${at(1, y)}L${at(-1, ys[i + 1])}`), N, 1.3) + line(`M${X} 59V54`, N, 1.3)
    + line('M80.800 56.800a4.800 4.800 0 0 1 0-6M89.200 56.800a4.800 4.800 0 0 0 0-6M77.600 59.300a9 9 0 0 1 0-11M92.400 59.300a9 9 0 0 0 0-11', L, 1.3, .7) + `<circle cx="${X}" cy="53.800" r="1.700" fill="${L}"/>`
    + fill('M-4 122Q20 112 46 117T104 113V132H-4z', E);
};
// 山林禁區：霧裡一層比一層近的樹幹
const woods = () => {
  const trunk = (x, w, foot) => `M${x - w * .38} 36L${x - w * .5} ${foot - 9}Q${x - w * .56} ${foot} ${x - w * .95} ${foot + 4}H${x + w * .95}Q${x + w * .56} ${foot} ${x + w * .5} ${foot - 9}L${x + w * .38} 36z`;
  return sky(3) + glow(3, 50, 82, 44) + all([29, 37, 43.5, 57, 64, 72], x => fill(trunk(x, 2.4, 95), D, .42)) + fill('M-4 98Q24 92 50 96T104 94V132H-4z', D, .6)
    + all([33, 68], x => fill(trunk(x, 5, 102), D)) + all([19, 81], x => fill(trunk(x, 6.5, 105), D) + fill(trunk(x, 6.5, 105), E, .5)) + line('M20 70Q26 66 28 60M80 74Q74 70 72 63M33 66Q30 62 29 58', D, 1.6) + fill('M-4 107Q22 100 52 105T104 103V132H-4z', D)
    + all([4, 96], x => fill(trunk(x, 15, 116), E)) + line('M1 60Q3 84 0 108M8 56Q6 84 9 110M93 58Q95 86 92 110M100 60Q98 84 101 106', C, .9, .3) + fog(3)
    + fill('M-4 121Q18 112 48 118T104 114V132H-4z', E) + line('M14 118l-1.500-6M17 118l1-7M20 118l3-5M76 119l-2-6M79 119l.5-7M82 119l3-5', E, 1.4);
};
// 封鎖繩：人影 5 以前還在繩子後面，6 開始已經跨過來，9 以後近到看不見繩子
const rope = line('M22 86Q50 102 78 86M16 86.500q3 1.400 6 0M16 89q3 1.400 6 0M78 86.500q3 1.400 6 0M78 89q3 1.400 6 0', N, 1.4)
  + fill('M34 91l3.400 1.100v3.300l-1.500-.3.800 3.900-1.700-.4.500 3.600-3.200-5.600 1.600.4-.7-3.700zM66 91l-3.400 1.100v3.300l1.500-.3-.8 3.900 1.700-.4-.5 3.600 3.200-5.600-1.600.4.700-3.700z', L);
// 舊戲院：布幕打開一半，聚光燈打在舞台上
const theater = () => {
  const drape = 'M-6 38H32C32 66 29 90 18 113Q15 117 11.500 115T4.500 117 -6 116z';
  return sky(4) + fill('M-4 44H104V110H-4z', E, .8) + fill('M-4 106H104V132H-4z', E) + line('M-4 106H104', D, 1.2) + line('M36 107L22 132M50 107V132M64 107L78 132M22 107L-4 128M78 107L104 128', D, .8, .8)
    + fill(drape, url('fold', 4)) + `<g transform="matrix(-1 0 0 1 100 0)">${fill(drape, url('fold', 4))}</g>` + fog(4)
    + fill('M46 44H54L82 112A32 7 0 0 1 18 112z', url('beam', 4)) + `<ellipse cx="50" cy="112" rx="32" ry="7" fill="${L}"/>`;
};
const chair = `<ellipse cx="50" cy="113.500" rx="9" ry="1.800" fill="${D}" opacity=".5"/>` + line('M45 92V113M55 104V113M45 104H55M45 93H47.500V104M45 98H47.500M47.500 104V110M53 104V110', N, 1.5);
defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${all([0, 1, 2, 3, 4], paint)}${all([subway, hospital, radio, woods, theater], (f, i) => `<symbol id="place${i}" viewBox="0 0 100 128" overflow="visible">${f()}</symbol>`)}</defs></svg>`;

// 人影：眼睛是 (0,0)、身高約 100。異常指數 1 還沒出現，數字越大站得越近，7 開始看得到眼睛；兩隻手都太長
const HALF = [[3, -7.6, 4.9, -5.4, 4.9, -1.8], [4.9, 1.6, 4.3, 4.2, 3.1, 6], [3, 7.4, 3, 8.6, 3.3, 9.4], [4.6, 11.2, 9.6, 11.6, 12.4, 13.6], [14.8, 15.6, 14.8, 26, 15.4, 37], [15.9, 46, 15.5, 53, 15.6, 60], [15.4, 64.5, 12.8, 64.5, 12.4, 60], [12, 50, 11.4, 40, 10, 27], [9.4, 36, 9.8, 44, 9.4, 54], [9, 68, 7.8, 80, 7.9, 90], [8.4, 92, 8.6, 93, 8.4, 94], [6, 94.6, 4, 94.6, 2.4, 94], [2.2, 80, 1.6, 66, 0, 55]];
const back = HALF.map((p, i) => { const e = i ? HALF[i - 1] : [0, 0, 0, 0, 0, -7.6]; return [p[2], p[3], p[0], p[1], e[4], e[5]]; }).reverse();
const BODY = 'M0 -7.6' + all(HALF, p => `C${p.join(' ')}`) + all(back, p => `C${p.map((q, i) => i % 2 ? q : -q).join(' ')}`) + 'z';
const NEAR = [0, 0, .17, .22, .28, .355, .45, .62, .98, 1.65, 2.75];
function man(v) {
  if (v < 2) return '';
  const s = NEAR[v], foot = EYE + 94 * s;
  return (foot < 130 ? `<ellipse cx="50" cy="${n(foot)}" rx="${n(15 * s)}" ry="${n(3 * s)}" fill="${N}" opacity=".35"/>` : '')
    + `<g transform="translate(50 ${EYE}) scale(${s})"><path d="${BODY}" fill="${N}" stroke="${v > 6 ? L : N}" stroke-opacity="${v > 6 ? .45 : 1}" stroke-width="${n((v > 6 ? 1.1 : .5) / s)}" stroke-linejoin="round" paint-order="stroke"/>`
    + (v < 7 ? '' : all([-2, 2], x => `<circle cx="${x}" r="${n(1.7 - v * .06)}" fill="#e5484d" opacity=".3"/><circle cx="${x}" r="${n(1.25 - v * .06)}" fill="#ff5a5f"/>`)) + '</g>';
}
const art = (c, v) => `<svg class="art" viewBox="0 0 100 128" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><use href="#place${c}" width="100" height="128"/>${c === 4 && v === 1 ? chair : ''}${c !== 3 ? man(v) : v < 6 ? man(v) + rope : v < 9 ? rope + man(v) : man(v)}</svg>`;
// 懸賞牌：沒有人影的場景，蓋上米色紙底紅字的印章，和數字牌一眼就分得開
const seal = () => `<svg class="art seal" viewBox="8 6 44 28" aria-hidden="true"><rect x="9" y="7" width="42" height="26" rx="3" fill="#f7f1e3" stroke="#140b0b" stroke-width="2"/><text x="30" y="${Lang.at ? 28 : 26}" text-anchor="middle" font-size="${Lang.at ? 23 : 17}" font-weight="900" fill="#c3202c">${W.pactSeal}</text></svg>`;

// 牌面：數字與地點圖示都靠左，手牌重疊時仍看得到
function face(id) {
  const c = Engine.colorOf(id), v = Engine.valueOf(id);
  return `${art(c, v)}${v ? '' : seal()}<span class="n ${v ? 'num' : 'g'}">${v || W.pactFace}</span><span class="i">${Icons[ICON[c]]}</span>`; // 場景先畫，數字才在上面
}

// 首頁：霧面玻璃後面的一排人
const hall = '<img class="hall" src="img/hall.webp?v=5" alt="" draggable="false">';

// 電腦版首頁兩側：手在不固定的時間、位置與角度貼上玻璃，停一下又退回霧裡
{
  const layer = document.createElement('div'); layer.className = 'hands'; layer.setAttribute('aria-hidden', 'true');
  const wide = matchMedia('(min-width:860px) and (min-height:521px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const R = (a, b) => a + Math.random() * (b - a), some = p => Math.random() < p;
  let last = 0, alive = [], timer = 0;
  function place() {
    const W = document.querySelector('.glass').clientWidth, H = innerHeight, left = some(.5);
    const size = Math.min(210, Math.max(110, W * .17)) * R(.68, 1.15);
    let x, y = R(.08, .46) * H, turn;
    if (some(.3)) { x = R(-.03, .05) * W; turn = R(42, 82); } else { x = R(.05, .22) * W; turn = R(-30, 30); } // 從畫面外橫伸進來，或直接貼上玻璃；中間留給人影
    if (!left) { x = W - x; turn = -turn; }
    return { x, y, turn, size };
  }
  function show(still) {
    let p, n = 0;
    do p = place(); while (alive.some(q => Math.hypot(q.x - p.x, q.y - p.y) < (q.size + p.size) * .62) && ++n < 12);
    if (n >= 12) return;
    const img = new Image(), deep = some(.22), near = deep ? R(2, 3.2) : R(.3, 1), full = deep ? R(.8, .9) : R(.9, 1);
    let k; do k = 1 + Math.floor(Math.random() * 4); while (k === last); last = k;
    img.src = `img/hand${k}.webp?v=3`; img.alt = ''; img.draggable = false;
    img.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.size}px`;
    const flip = some(.5) ? -1 : 1, at = (s, d) => `translate(-50%,-32%) rotate(${p.turn}deg) scale(${s * flip},${s}) translateY(${d}px)`;
    layer.append(img); alive.push(p);
    if (still) { Object.assign(img.style, { opacity: full, filter: `blur(${near}px)`, transform: at(1, 0) }); return; }
    const come = R(350, 1300), stay = R(2800, 8000), go = R(900, 2200), all = come + stay + go;
    img.animate([
      { opacity: 0, filter: 'blur(14px)', transform: at(.9, 0), easing: 'cubic-bezier(.2,.8,.3,1)' },
      { opacity: full, filter: `blur(${near}px)`, transform: at(1, 0), offset: come / all },
      { opacity: full, filter: `blur(${near}px)`, transform: at(1, R(2, 14)), offset: (come + stay) / all, easing: 'ease-in' },
      { opacity: 0, filter: 'blur(12px)', transform: at(.95, R(10, 26)) },
    ], { duration: all, fill: 'both' }).onfinish = () => { img.remove(); alive = alive.filter(q => q !== p); };
  }
  function tick() {
    clearTimeout(timer);
    if (!layer.isConnected || !wide.matches || calm.matches) return;
    if (!document.hidden && alive.length < 4) { show(); if (some(.22)) setTimeout(() => layer.isConnected && show(), R(120, 420)); }
    timer = setTimeout(tick, some(.2) ? R(3500, 6500) : R(500, 2600));
  }
  function start() {
    layer.replaceChildren(); alive = [];
    if (!wide.matches || !layer.isConnected) return;
    if (calm.matches) for (let i = 0; i < 4; i++) show(true); else tick();
  }
  // 首頁每次重畫都把同一層放回背景後面，手不會因為切換分頁而消失
  new MutationObserver(() => {
    const h = document.querySelector('.lobby .hall'); if (!h || h.nextSibling === layer) return;
    const back = alive.length; h.after(layer); if (back) tick(); else start();
  }).observe(document.querySelector('#app'), { childList: true });
  wide.addEventListener('change', start); calm.addEventListener('change', start);
}

window.Art = { ICON, scene, face, hall, eye };
}
