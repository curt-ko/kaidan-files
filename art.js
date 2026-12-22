// 原創插畫：五個怪談地點、會隨異常指數張開的眼睛、首頁的霧面玻璃。
{
const ICON = ['Train', 'Hospital', 'RadioReceiver', 'TreePine', 'FilmReel'];

// 地點照片。用在首頁的案件照片與空的棄置區
const scene = c => `<img class="scene" src="img/place${c}.webp" alt="" draggable="false">`;

// 眼睛：異常指數 1 完全閉著，10 完全睜開並充血
const lid = v => { const o = 3 + v * 2.7; return `M2 20Q30 ${20 - o} 58 20Q30 ${20 + o} 2 20z`; };
const defs = document.createElement('div');
defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => `<clipPath id="lid${v}"><path d="${lid(v)}"/></clipPath>`).join('')}</svg>`;
document.body.prepend(defs.firstChild);
const VEINS = 'M4 20l9-2 4 2M8 23l8 0 3 2M56 20l-9-2-4 2M52 23l-8 0-3 2M12 14l6 3M48 14l-6 3';
const shut = '<svg class="eye" viewBox="0 0 60 40" aria-hidden="true"><path d="M4 18Q30 31 56 18M12 23 8 30M21 26 19 33M30 27V35M39 26 41 33M48 23 52 30" fill="none" stroke="#140b0b" stroke-width="3" stroke-linecap="round"/></svg>';
const eye = v => v === 1 ? shut : `<svg class="eye" viewBox="0 0 60 40" aria-hidden="true"><path d="${lid(v)}" fill="#f7f1e3"/><g clip-path="url(#lid${v})">${v >= 8 ? `<path d="${VEINS}" fill="none" stroke="#c3202c" stroke-width="1.200"/>` : ''}<circle cx="30" cy="20" r="10.500" fill="#c3202c"/><circle cx="30" cy="20" r="${2 + v * .32}" fill="#140b0b"/><circle cx="33.500" cy="16.500" r="1.800" fill="#fff"/></g><path d="${lid(v)}" fill="none" stroke="#140b0b" stroke-width="2.400" stroke-linejoin="round"/></svg>`;
const seal = () => `<svg class="eye" viewBox="0 0 60 40" aria-hidden="true"><rect x="${Lang.at ? 3 : 9}" y="7" width="${Lang.at ? 54 : 42}" height="26" rx="3" fill="#f7f1e3" stroke="#140b0b" stroke-width="2"/><text x="30" y="${Lang.at ? 25 : 26}" text-anchor="middle" font-size="${Lang.at ? 14.5 : 17}" font-weight="900" fill="#c3202c">${W.pactSeal}</text></svg>`;

// 牌面：數字與地點圖示都靠左，手牌重疊時仍看得到
function face(id) {
  const c = Engine.colorOf(id), v = Engine.valueOf(id);
  return `<span class="n ${v ? 'num' : 'g'}">${v || W.pactFace}</span><span class="i">${Icons[ICON[c]]}</span>${v ? eye(v) : seal()}`;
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
