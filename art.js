// 原創插畫：五個怪談地點、隨異常指數越站越近的人影、首頁的霧面玻璃。
{
const ICON = ['Train', 'Hospital', 'RadioReceiver', 'TreePine', 'FilmReel'];

// 地點照片。用在空的棄置區
const scene = c => `<img class="scene" src="img/place${c}.webp?v=3" alt="" draggable="false">`;

// 眼睛：首頁的地獄選項與「輪到你」的提示。1 閉著，其餘睜開並充血
const N = '#0f191c', OPEN = 'M2 20Q30 -10 58 20Q30 50 2 20z';
const VEINS = 'M4 20l9-2 4 2M8 23l8 0 3 2M56 20l-9-2-4 2M52 23l-8 0-3 2M12 14l6 3M48 14l-6 3';
const eye = v => `<svg class="eye" viewBox="0 0 60 40" aria-hidden="true">${v === 1
  ? '<path d="M4 18Q30 31 56 18M12 23 8 30M21 26 19 33M30 27V35M39 26 41 33M48 23 52 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  : `<path d="${OPEN}" fill="#f7f1e3"/><path d="${VEINS}" fill="none" stroke="#c3202c" stroke-width="1.200"/><circle cx="30" cy="20" r="10.500" fill="#c3202c"/><circle cx="30" cy="20" r="5.200" fill="#140b0b"/><circle cx="33.500" cy="16.500" r="1.800" fill="#fff"/><path d="${OPEN}" fill="none" stroke="#140b0b" stroke-width="2.400" stroke-linejoin="round"/>`}</svg>`;

// 牌面場景：每個地點一個，平塗色塊。顏色是牌色的深淺階（style.css 的 --d 深、--e 更深、--l 亮）
const D = 'var(--d)', E = 'var(--e)', L = 'var(--l)';
const fill = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const PLACE = [
  // 地下鐵：隧道盡頭的光
  fill('M8 74V42Q8 4 50 4T92 42V74z', E) + fill('M36 46V32Q36 18 50 18T64 32V46z', L) + fill('M42 46H58L80 74H20z', D) + line('M45 46L31 74M55 46L69 74', L, 1.8) + line('M40 52H60M36 59H64M30 68H70', E, 2.4) + line('M8 74V42Q8 4 50 4T92 42V74', D, 3),
  // 廢棄醫院：走廊與病房門
  fill('M34 16H66V46H34z', L) + line('M0 -4L34 16M100 -4L66 16M0 74L34 46M100 74L66 46M34 16V46H66V16z', D, 1.8) + fill('M43 2H57L54 10H46z', L) + fill('M5 13L18 20V60L5 70zM23 23L29 26V50.500L23 55zM95 13L82 20V60L95 70zM77 23L71 26V50.500L77 55z', D) + fill('M8 22L15 25.500V36L8 35zM92 22L85 25.500V36L92 35z', E),
  // 深夜廣播：月亮在正中間，鐵塔退到左邊，才不會跟人影疊在一起
  `<circle cx="54" cy="31" r="25" fill="${L}"/>` + fill('M0 60Q50 46 100 60V74H0z', D) + line('M15 8L7 58M15 8L23 58M12.700 22H17.300M10.400 36H19.600M8.500 49H21.500M12.700 22L19.600 36L8.500 49M17.300 22L10.400 36L21.500 49M15 8V1', N, 1.8) + `<circle cx="15" cy="1.500" r="1.800" fill="${L}"/>`,
  // 山林禁區：樹幹之間拉著封鎖繩
  fill('M0 52Q50 43 100 52V74H0z', D) + fill('M27 -2H34L35 54H26zM68 -2H74L75 53H67z', D) + fill('M41 -2H44.500L45 47H40.500zM57 -2H60L60.500 47H56z', D, 'opacity=".55"') + fill('M4 -2H18L22 74H0zM81 -2H96L100 74H78z', E) + line('M19 28Q50 41 81 26', N, 1.8),
  // 舊戲院：布幕與聚光燈
  fill('M36 0H64L86 60H14z', L) + fill('M0 58H100V74H0z', E) + `<ellipse cx="50" cy="61" rx="36" ry="6.500" fill="${L}"/>` + fill('M0 0H28Q26 36 12 62H0zM100 0H72Q74 36 88 62H100z', D) + line('M7 0Q8 34 3 60M17 0Q16 34 8 60M93 0Q92 34 97 60M83 0Q84 34 92 60', 'var(--c)', 2.4),
];
const CHAIR = line('M45 40V58M45 50H55V58M45 41H54V50', N, 1.8);

// 人影：異常指數 1 還沒出現，數字越大站得越近，7 開始看得到眼睛。頭一直在視平線上
const TALL = [0, 0, 14, 18, 23, 30, 39, 52, 70, 96, 136];
function man(v, y) {
  if (v < 2) return '';
  const h = TALL[v], r = h * .105, w = h * .17, x = 50, n = k => +k.toFixed(1), at = (a, b) => `${n(x + a)} ${n(y + b)}`;
  const body = `M${at(-r * .42, r * .7)}L${at(r * .42, r * .7)}L${at(r * .5, r * 1.35)}Q${at(w, r * 1.5)} ${at(w, r * 2.9)}L${at(w * .78, h * .5)}L${at(w * .6, h * .9)}L${at(w * .1, h * .9)}L${at(0, h * .56)}L${at(-w * .1, h * .9)}L${at(-w * .6, h * .9)}L${at(-w * .78, h * .5)}L${at(-w, r * 2.9)}Q${at(-w, r * 1.5)} ${at(-r * .5, r * 1.35)}z`;
  const arm = v < 4 ? '' : `M${at(w * .72, r * 1.9)}Q${at(w * 1.35, h * .3)} ${at(w * 1.12, h * .68)}L${at(w * .8, h * .68)}L${at(w * .6, h * .3)}z`; // 一隻過長的手
  const look = v < 7 ? '' : [-1, 1].map(s => `<circle cx="${n(x + s * r * .36)}" cy="${n(y)}" r="${n(r * [.12, .13, .14, .15][v - 7])}" fill="#e5484d"/>`).join('');
  return `<ellipse cx="${x}" cy="${y}" rx="${n(r * .92)}" ry="${n(r * 1.06)}" fill="${N}"/>` + fill(body + arm, N) + look;
}
const art = (c, v) => `<svg class="art" viewBox="0 0 100 74" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${PLACE[c]}${c === 4 && v === 1 ? CHAIR : ''}${man(v, 33)}</svg>`;
// 懸賞牌：沒有人影的場景，蓋上米色紙底紅字的印章，和數字牌一眼就分得開
const seal = () => `<svg class="art seal" viewBox="8 6 44 28" aria-hidden="true"><rect x="9" y="7" width="42" height="26" rx="3" fill="#f7f1e3" stroke="#140b0b" stroke-width="2"/><text x="30" y="${Lang.at ? 28 : 26}" text-anchor="middle" font-size="${Lang.at ? 23 : 17}" font-weight="900" fill="#c3202c">${W.pactSeal}</text></svg>`;

// 牌面：數字與地點圖示都靠左，手牌重疊時仍看得到
function face(id) {
  const c = Engine.colorOf(id), v = Engine.valueOf(id);
  return `${art(c, v)}${v ? '' : seal()}<span class="n ${v ? 'num' : 'g'}">${v || W.pactFace}</span><span class="i">${Icons[ICON[c]]}</span>`; // 場景先畫，數字才在上面
}

// 首頁：霧面玻璃後面的一排人
const hall = '<img class="hall" src="img/hall.webp?v=2" alt="" draggable="false">';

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
    const img = new Image(), deep = some(.28), near = deep ? R(3, 5) : R(.3, 1), full = deep ? R(.5, .7) : R(.85, 1);
    let k; do k = 1 + Math.floor(Math.random() * 4); while (k === last); last = k;
    img.src = `img/hand${k}.webp`; img.alt = ''; img.draggable = false;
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
