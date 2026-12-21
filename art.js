// 原創插畫：五個怪談地點、會隨異常指數張開的眼睛、首頁的霧面玻璃門。
{
const ICON = ['Train', 'Hospital', 'RadioReceiver', 'TreePine', 'FilmReel'];

// 地點小景，60×80。用在空的棄置區
const SCENE = [
  // 地下鐵：隧道深處的車頭燈
  `<path fill="#3a2f0c" d="M0 0h60v80H0z"/><path fill="#1b1706" d="M6 80V34a24 24 0 0 1 48 0v46z"/><path fill="#f2b91d" d="M22 38a8 8 0 0 1 16 0v16H22z"/><path fill="#1b1706" d="M25 37a5 5 0 0 1 10 0v5H25z"/><circle cx="25.500" cy="49" r="2" fill="#fffbe6"/><circle cx="34.500" cy="49" r="2" fill="#fffbe6"/><path fill="#f2b91d" opacity=".35" d="M23 54h14l13 26H10z"/><path stroke="#8f7212" stroke-width="2" d="M25 56 15 80M35 56l10 24M21 64h18M17 73h26"/>`,
  // 廢棄醫院：走廊盡頭半開的門
  `<path fill="#49504f" d="M0 0h60v80H0z"/><path fill="#7d8683" d="M0 0h60L38 26H22z"/><path fill="#2b3130" d="M0 80h60L38 52H22z"/><path fill="#e9ece6" d="M22 26h16v26H22z"/><path fill="#2b3130" d="M22 26h7v26h-7zM4 24l10 5v31L4 72zM56 24l-10 5v31l10 12z"/><path fill="#1a1f1e" d="M32 38a2 2 0 1 1 3 0l1 14h-5z"/><path fill="#e9ece6" d="M26 8h8v3h-8zM24 15h12v2H24z"/>`,
  // 深夜廣播：午夜仍在發送的電塔
  `<path fill="#101f45" d="M0 0h60v80H0z"/><circle cx="46" cy="14" r="6" fill="#cfdcff"/><path fill="none" stroke="#7fa2f5" stroke-width="2" stroke-linecap="round" d="M23 18a10 10 0 0 0 0 13M37 18a10 10 0 0 1 0 13M17 13a18 18 0 0 0 0 23M43 24a18 18 0 0 1 0 12"/><path stroke="#cfdcff" stroke-width="2" fill="none" d="M30 25 18 72M30 25l12 47M26 42h8M23 54h14M26 42l11 12M34 42 23 54M23 54l17 13M37 54 20 67"/><circle cx="30" cy="24" r="3" fill="#ff5a5a"/><path fill="#0a1530" d="M0 72h60v8H0z"/>`,
  // 山林禁區：樹幹之間多了一個影子
  `<path fill="#1d4a30" d="M0 0h60v80H0z"/><path fill="#3f7d55" d="M0 34c14-8 40-8 60 0v46H0z"/><path fill="#0b2115" d="M3 0h8l2 80H1zM20 0h5l1 66h-7zM49 0h9l2 80H46zM38 0h4l1 62h-6z"/><path fill="#0b2115" d="M29 36c0-5 5-5 5 0v4l3 28h-3l-1 8h-3l-1-8h-3z"/><path fill="none" stroke="#d9503f" stroke-width="2" d="M0 58c12 6 14 6 22 3s16 5 38-2"/>`,
  // 舊戲院：散場後還亮著的空椅
  `<path fill="#2b0a0c" d="M0 0h60v80H0z"/><path fill="#f3dcae" opacity=".35" d="M27 0h6l14 68H13z"/><path fill="#a5222b" d="M0 0h60v12c-6 6-12 6-15 0-3 6-12 6-15 0-3 6-12 6-15 0-3 6-9 6-15 0z"/><path fill="#8a1a22" d="M0 10c10 14 12 40 6 70H0zM60 10c-10 14-12 40-6 70h6z"/><ellipse cx="30" cy="69" rx="16" ry="4" fill="#f3dcae" opacity=".6"/><path fill="#160405" d="M23 40h14v15H23zM22 55h16v4H22zM23 59h2v11h-2zM35 59h2v11h-2z"/>`,
].map(s => s.replace(/\.500/g, '.5'));
const scene = c => `<svg class="scene" viewBox="0 0 60 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENE[c]}</svg>`;

// 眼睛：異常指數 2 幾乎閉著，10 完全睜開並充血
const lid = v => { const o = 3 + v * 2.7; return `M2 20Q30 ${20 - o} 58 20Q30 ${20 + o} 2 20z`; };
const defs = document.createElement('div');
defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => `<clipPath id="lid${v}"><path d="${lid(v)}"/></clipPath>`).join('')}</svg>`;
document.body.prepend(defs.firstChild);
const VEINS = 'M4 20l9-2 4 2M8 23l8 0 3 2M56 20l-9-2-4 2M52 23l-8 0-3 2M12 14l6 3M48 14l-6 3';
const eye = v => `<svg class="eye" viewBox="0 0 60 40" aria-hidden="true"><path d="${lid(v)}" fill="#f7f1e3"/><g clip-path="url(#lid${v})">${v >= 8 ? `<path d="${VEINS}" fill="none" stroke="#c3202c" stroke-width="1.200"/>` : ''}<circle cx="30" cy="20" r="10.500" fill="#c3202c"/><circle cx="30" cy="20" r="${2 + v * .32}" fill="#140b0b"/><circle cx="33.500" cy="16.500" r="1.800" fill="#fff"/></g><path d="${lid(v)}" fill="none" stroke="#140b0b" stroke-width="2.400" stroke-linejoin="round"/></svg>`;
const seal = `<svg class="eye" viewBox="0 0 60 40" aria-hidden="true"><rect x="9" y="7" width="42" height="26" rx="3" fill="#f7f1e3" stroke="#140b0b" stroke-width="2"/><text x="30" y="26" text-anchor="middle" font-size="17" font-weight="900" fill="#c3202c">加倍</text></svg>`;

// 牌面：數字與地點圖示都靠左，手牌重疊時仍看得到
function face(id) {
  const c = Engine.colorOf(id), v = Engine.valueOf(id);
  return `<span class="n ${v ? 'num' : 'g'}">${v || '懸賞'}</span><span class="i">${Icons[ICON[c]]}</span>${v ? eye(v) : seal}`;
}

// 首頁：檔案室的霧面玻璃門。貼近玻璃的手清楚，站在後面的人模糊
const hand = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><ellipse rx="13" ry="16"/><path d="M-10-8-19-34M-4-13-7-44M3-13 5-45M10-9 17-37M11 3 27-9" stroke-width="7"/><path d="M0 12 2 74" stroke-width="13"/></g>`;
const door = `<svg class="door" viewBox="0 0 600 760" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
  <defs><linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1ea"/><stop offset=".55" stop-color="#b9c7c4"/><stop offset="1" stop-color="#6f8785"/></linearGradient>
  <filter id="far" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="15"/></filter>
  <filter id="mid" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="near" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.500"/></filter></defs>
  <rect width="600" height="760" fill="url(#glass)"/>
  <g fill="#1c2a2c" filter="url(#far)" opacity=".75"><circle cx="118" cy="330" r="34"/><path d="M70 382q48-26 96 0l16 400H54z"/><circle cx="500" cy="352" r="32"/><path d="M452 402q48-26 98 0l14 380H440z"/></g>
  <g fill="#0e1719" stroke="#0e1719" stroke-linecap="round" filter="url(#mid)"><ellipse cx="322" cy="262" rx="35" ry="46" transform="rotate(24 322 262)" stroke="none"/><path stroke="none" d="M288 296 254 342q-26 20-22 90l12 360h122l14-360q4-74-30-92l-36-20z"/><path fill="none" stroke-width="25" d="M246 360 176 480 198 590M368 362l62 106-6 74"/></g>
  <g fill="#131d1f" stroke="#131d1f" stroke-linecap="round" filter="url(#near)" opacity=".9">${hand(196, 604, 176, 1.05)}${hand(424, 552, -172, 1.05)}${hand(58, 470, -14, .95)}${hand(548, 498, 12, .95)}${hand(470, 262, 8, .8)}</g>
  <path d="M0 0h600v14H0zM0 0h14v760H0zM586 0h14v760h-14z" fill="#2a1d14"/><path d="M60 14 0 120V60L30 14zM250 14 14 420v-90L200 14z" fill="#fff" opacity=".16"/>
</svg>`;

window.Art = { ICON, scene, face, door };
}
