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

// 眼睛：異常指數 1 完全閉著，10 完全睜開並充血
const lid = v => { const o = 3 + v * 2.7; return `M2 20Q30 ${20 - o} 58 20Q30 ${20 + o} 2 20z`; };
const defs = document.createElement('div');
defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => `<clipPath id="lid${v}"><path d="${lid(v)}"/></clipPath>`).join('')}
  <linearGradient id="arm" x1="0" y1="10" x2="0" y2="106" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#131d1f"/><stop offset="1" stop-color="#131d1f" stop-opacity="0"/></linearGradient><filter id="far" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter><filter id="mid" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter><filter id="near" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter></svg>`;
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

// 首頁：檔案室的霧面玻璃門。貼近玻璃的手清楚，站在後面的人模糊
const hand = (x, y, r, s = 1, arm = true) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${arm ? '<path d="M-9 10h20l3 96h-26z" fill="url(#arm)" stroke="none"/>' : ''}
  <path stroke="none" d="M-15-10C-14-19 15-20 16-9L15 9C13 21-10 21-12 10z"/><path fill="none" d="M-11-11-17-38" stroke-width="8"/><path fill="none" d="M-3-14-6-49" stroke-width="8.5"/><path fill="none" d="M5-14 6-48" stroke-width="8.5"/><path fill="none" d="M12-11 18-39" stroke-width="7.5"/><path fill="none" d="M11 6Q22 0 30-13" stroke-width="8.5"/></g>`;
const door = `<svg class="door" viewBox="0 0 900 560" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
  <g fill="#1c2a2c" stroke="#1c2a2c" stroke-linecap="round" stroke-linejoin="round" filter="url(#far)">
    <g opacity=".45" stroke="none"><ellipse cx="62" cy="172" rx="28" ry="35"/><path d="M50 200h24q4 20 36 32l8 368H4l8-368q34-12 38-32z"/><ellipse cx="842" cy="150" rx="29" ry="36"/><path d="M830 180h24q4 20 38 32l8 388H784l8-388q34-12 38-32z"/></g>
    <g opacity=".78"><ellipse cx="240" cy="140" rx="31" ry="39" stroke="none"/><path stroke="none" d="M226 170h28q3 22 40 34 14 6 16 40l8 356H162l8-356q2-34 16-40 37-12 40-34z"/><path fill="none" stroke-width="27" d="M184 226 146 296 150 196"/>
    <ellipse cx="664" cy="158" rx="30" ry="38" stroke="none"/><path stroke="none" d="M650 188h28q3 22 38 34 14 6 16 38l8 340H588l8-340q2-32 16-38 35-12 38-34z"/><path fill="none" stroke-width="27" d="M718 244 760 300 752 214"/></g></g>
  <g fill="#0b1416" stroke="#0b1416" stroke-linecap="round" stroke-linejoin="round" filter="url(#mid)"><ellipse cx="468" cy="66" rx="36" ry="48" transform="rotate(19 468 66)" stroke="none"/><path stroke="none" d="M432 92 430 124Q426 142 386 154 350 166 346 212L356 390 350 600H550L544 390 554 212Q550 168 514 154 478 144 476 122L480 98z"/><path fill="none" stroke-width="29" d="M362 186Q318 262 306 350L304 420M538 186Q584 262 594 350L588 392"/></g>
  <g fill="#131d1f" stroke="#131d1f" stroke-linecap="round" filter="url(#near)" opacity=".92">${hand(303, 440, 184, 1.08)}${hand(588, 412, 174, 1.08)}${hand(151, 168, -7)}${hand(751, 186, 8)}${hand(690, 424, 24, .95)}${hand(196, 470, -20, .95)}</g>
</svg>`;

// 電腦版首頁：整面霧玻璃，一排人站在檔案夾後面往這裡看
const body = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}" stroke="none"><ellipse cx="0" cy="0" rx="31" ry="39"/><path d="M-15 28H15q3 24 42 36 16 6 18 42l12 760H-87l12-760q2-36 18-42 39-12 42-36z"/></g>`;
const hall = `<svg class="hall" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
  <g fill="#1c2a2c" filter="url(#far)">${body(640, 92, .8, .32)}${body(985, 84, .82, .32)}${body(330, 78, .85, .3)}${body(1290, 88, .85, .3)}${body(490, 104, 1.15, .7)}${body(1125, 110, 1.15, .7)}${body(165, 128, 1.3, .62)}${body(1440, 118, 1.3, .62)}</g>
  <g fill="#0b1416" filter="url(#mid)"><ellipse cx="814" cy="74" rx="39" ry="51" transform="rotate(17 814 74)"/><path d="M774 100 772 128Q766 150 716 164 672 178 664 236L640 900H956L934 236Q926 178 886 164 834 150 826 128L830 106z"/></g>
  <g fill="#131d1f" stroke="#131d1f" stroke-linecap="round" filter="url(#near)" opacity=".92">${hand(300, 112, -9, 1.15)}${hand(1010, 106, 8, 1.15)}${hand(72, 330, -12, 1.25)}${hand(1530, 372, 13, 1.25)}${hand(82, 640, 9, 1.15)}${hand(1512, 690, -8, 1.15)}</g>
</svg>`;

window.Art = { ICON, scene, face, door, hall, eye };
}
