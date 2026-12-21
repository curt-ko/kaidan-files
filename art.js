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
const seal = `<svg class="eye" viewBox="0 0 60 40" aria-hidden="true"><rect x="9" y="7" width="42" height="26" rx="3" fill="#f7f1e3" stroke="#140b0b" stroke-width="2"/><text x="30" y="26" text-anchor="middle" font-size="17" font-weight="900" fill="#c3202c">加倍</text></svg>`;

// 牌面：數字與地點圖示都靠左，手牌重疊時仍看得到
function face(id) {
  const c = Engine.colorOf(id), v = Engine.valueOf(id);
  return `<span class="n ${v ? 'num' : 'g'}">${v || '懸賞'}</span><span class="i">${Icons[ICON[c]]}</span>${v ? eye(v) : seal}`;
}

// 首頁：霧面玻璃後面的一排人
const hall = '<img class="hall" src="img/hall.webp" alt="" draggable="false">';

window.Art = { ICON, scene, face, hall, eye };
}
