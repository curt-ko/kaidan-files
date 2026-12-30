// 畫面與對局流程。開房的裝置是「主持端」，保有完整牌局；加入的裝置只收到自己看得到的部分。
// 跟電腦玩（role 是 solo）時不連線，由 bot.js 代替對手出牌。
{
const E = Engine, $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('kaidan.' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('kaidan.' + k, JSON.stringify(v)); } catch {} },
};
const cleanName = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 12);

// ---- 狀態 ----
let S = null;      // 房間：{ role, code, id, name, opp, rounds, guest?, game? }
let net = null, view = null, session = 0;
let moves = [], movesKey = '';
let sel = null, pend = null, mark = null, /* 左右鍵挑到的棄置區 */ sending = null, fresh = null, seenAt = 0, wasOn = false, wasGone = false, notice = '';
let lateT = 0, late = false, noted = 0;    // 加入房間等太久的計時；中繼站上字條的時間
let downT = 0, down = false;               // 一直連不上中繼站的計時
let own = null;                          // 自己剛抽的牌正在飛進手牌
let fx = null, quiet = null;            // 對手動作的動畫；玩家已經動手的那一手（不再跳提示）
let peek = false, heap = null, reveal = false; // 結算時亮牌：收起結算框看整桌；heap 是點開的棄置區；reveal 是剛翻開那一下
let pressed = false, dirty = false;      // 手指或滑鼠按著時先不重畫，免得點擊落空

// ---- 牌面 ----
const { face, scene } = Art;
const cardName = id => W.places[E.colorOf(id)] + ' ' + (E.valueOf(id) || W.pact);
const card = (id, cls = '') => `<div class="card k${E.colorOf(id)} ${cls}">${face(id)}</div>`;

// ---- 語言：文字都在 text.js；切換後把目前的畫面用新的語言重畫 ----
// 沒取名字的玩家存空字串，由看的人用自己的語言顯示「調查員」
const plain = n => Lang.PAIRS.investigator.includes(n) ? '' : n || '';
const oppName = () => S.lesson ? W.opponent : S.role === 'solo' ? W.levels[S.level].who : plain(S.opp) || (S.opp === undefined ? W.opponent : W.investigator);
const why = code => W.errors[code] || String(code); // 舊版的對手會直接傳文字
const switcher = () => `<button class="lang" lang="${Lang.otherTag}" aria-label="${W.switchTo}" title="${W.switchTo}">${Icons.Globe}${W.other}</button>`;
// 首頁右上角：線上人數、對局紀錄、語言；等待室只有人數和語言
const crowd = () => `<p id="crowd" class="crowd"></p>`;
// 首頁左上是對局紀錄（線上人數放在隨機配對旁邊）；等待的畫面左上是線上人數
const tools = (full = false) => `<div class="tools">${full ? `<button class="past" id="past">${Icons.History}${W.records}</button><button class="spread" id="spread">${Icons.Share}${W.tell}</button>` : crowd()}${switcher()}</div>`;
function manual() {
  const [title, lead, cards, cardsText, turn, step1, step2, build, up, first, low, score, scoreText, cost, multiply, count, bonus, none, sum, ok] = W.book;
  const ex = (i, ids, cls = '') => `<div class="ex ${cls}" role="img" aria-label="${W.bookCards[i]}">${ids.map(id => card(id)).join('')}</div>`;
  return `<div class="book">
    <header><div><h2 id="rules-h" tabindex="-1" autofocus>${title}</h2>${switcher()}</div><p>${lead}</p></header>
    <section><h3>${cards}</h3>${ex(0, [3, 19, 35, 51, 52], 'big')}<p>${cardsText}</p></section>
    <section><h3>${turn}</h3><ol class="steps"><li>${step1}</li><li>${step2}</li></ol></section>
    <section><h3>${build}</h3><ul class="ways"><li>${ex(1, [43, 46, 50])}${up}</li><li>${ex(2, [0, 4, 7])}${first}</li><li class="no">${ex(3, [59, 57])}${low}</li></ul></section>
    <section><h3>${score}</h3><p>${scoreText}</p>
      <table><tr><th scope="row">${cost}</th><td>−20</td></tr>
        <tr><th scope="row">${multiply}</th><td>${[1, 2, 3].map(n => `<span>${count(n)}</span>×${n + 1}`).join('<br>')}</td></tr>
        <tr><th scope="row">${bonus}</th><td>+20</td></tr></table>
      <p>${none}</p>
      <div class="eg">${ex(4, [26, 32, 34, 35, 37])}<p>${sum}</p></div>
      <p class="more"><a href="${Lang.tag === 'en' ? 'en' : 'guide'}/" target="_blank">${W.guide}</a></p></section>
  </div><form method="dialog"><button class="main">${ok}</button></form>`;
}
function speak() {
  document.documentElement.lang = Lang.tag;
  document.title = W.title; $('meta[name=description]').content = W.about;
  $('#rules').innerHTML = manual();
}
function askLeave() {
  const [ask, note, stay, go, note2] = W.leaveBox;
  $('#leave').innerHTML = `<h2 id="leave-h">${ask}</h2><p>${S.random ? note2 : note}</p><form method="dialog" class="row"><button value="no">${stay}</button><button value="yes" class="main">${go}</button></form>`;
  $('#leave').showModal();
}
function redraw() {
  speak();
  if (S) return render();
  if (hunt) return seekRoom();
  const kept = [...app.querySelectorAll('input:checked')].map(i => `[name=${i.name}][value="${i.value}"]`), code = $('#code')?.value;
  home(invite);
  for (const q of kept) $('#app ' + q).checked = true; // 選到一半的局數、強度和房號留著
  if (code) $('#code').value = code;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.lang'); if (!b) return;
  const inBook = !!b.closest('#rules'); if ($('#name')?.value) store.set('name', plain(cleanName($('#name').value)));
  Lang.toggle(); redraw(); $(inBook ? '#rules .lang' : '#app .lang')?.focus(); people();
});
addEventListener('languagechange', () => { if (Lang.follow()) redraw(); });
speak();

let toastT;
function toast(t, sound = 'error') { Sound.play(sound); const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => { el.classList.remove('on'); toastT = setTimeout(() => { el.textContent = ''; }, 250); }, 2600); }

// ---- 首頁 ----
// 電腦版右邊的一手牌：五個地點各一張，數字越大人影越近
const fan = () => `<div class="fan" aria-hidden="true">${[4, 19, 34, 49, 64].map(id => card(id)).join('')}</div>`;
const cover = () => `<header class="glass">${Art.hall}<div class="title"><h1 aria-label="${W.title}">${Logo[Lang.tag]}</h1><p>${W.motto}</p></div>${fan()}</header>`;
new Image().src = 'img/back.webp?v=2'; // 先載入牌背，對手第一次抽牌時才不會空白
// 跟朋友、跟電腦各有一組局數（電腦版會同時出現），選了哪邊兩邊都一樣
const rounds = () => store.get('rounds') === 1 ? 1 : 3;
const roundPick = k => `<fieldset class="rounds">${[3, 1].map(n => `<label><input type="radio" name="${k}" id="${k}${n}" value="${n}" ${rounds() === n ? 'checked' : ''}>${n === 3 ? W.three : W.one}</label>`).join('')}</fieldset>`;
let invite = ''; // 目前首頁是不是邀請連結打開的
function home(code = '') {
  invite = code; stopSeek(); document.body.className = ''; document.title = W.headline;
  const old = store.get('room3'), solo = store.get('solo'), bot = !code && store.get('mode') === 'bot', lv = store.get('level') ?? 1;
  const going = solo?.game && solo.game.phase !== 'matchEnd';
  const nameBox = `<label>${W.yourName}<input type="text" id="name" maxlength="12" autocomplete="nickname" value="${esc(plain(store.get('name')))}" placeholder="${W.investigator}"></label>`;
  const invited = () => `<div class="modes invite">${nameBox}<h2>${W.invited} <span class="num">${code}</span></h2><button class="main" id="joinlink">${W.joinInvite}</button><button class="link" id="nolink">${W.ownRoom}</button></div>`;
  // 名字和局數兩邊都用得到；下面依「跟誰玩」分成兩區
  const withFriend = () => `<h2>${W.friendHead}</h2><div class="open">${nameBox}${roundPick('r')}</div>
    <section class="way"><header><h3>${W.withFriend}</h3>${old ? `<button class="link" id="resume">${W.backTo(esc(old.code))}</button>` : ''}</header>
      <button class="main" id="create">${W.create}</button>
      <form class="joinrow" id="join"><input type="text" id="code" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${W.friendCode}" placeholder="${W.friendCode}"><button>${W.join}</button></form></section>
    <section class="way anyone"><header><h3>${W.withAnyone}</h3>${crowd()}</header>
      <button id="seek">${W.random}</button></section>`;
  const withBot = () => `<h2>${W.botHead}</h2><fieldset class="levels"><legend>${W.level}</legend>${W.levels.map((l, i) => `<label${i === 3 ? ' class="hell"' : ''}><input type="radio" name="l" value="${i}" ${i === lv ? 'checked' : ''}><span><b>${l.name}</b><small>${l.about}</small></span>${i === 3 ? Art.eye('-shut') + Art.eye('-s') : ''}</label>`).join('')}</fieldset>
    <div class="open">${roundPick('rb')}${going ? `<div class="pair"><button class="main" id="goon" aria-label="${W.resumeLabel(W.levels[solo.level].name, solo.game.round)}">${W.resume(solo.game.round)}</button><button id="solo">${W.restart}</button></div>` : `<button class="main" id="solo">${W.start}</button>`}</div>`;
  // 手機用分頁一次看一邊；電腦版夠寬，兩邊同時攤開（版面都在 style.css）
  app.innerHTML = `<div class="lobby">${tools(true)}${cover()}
  <div class="desk home"><section class="sheet"><div class="top">
    ${code ? '' : `<div class="tabs" role="tablist"><button role="tab" id="t-friend" aria-selected="${!bot}">${W.friendTab}</button><button role="tab" id="t-bot" aria-selected="${bot}">${W.botTab}</button></div>`}
    <button class="help" id="help">${Icons.BookOpen}${W.rules}</button></div>
    <button class="learn" id="learn"><span class="mini" aria-hidden="true">${[30, 33, 37].map(id => card(id)).join('')}</span><span><b>${W.learn}</b><small>${W.learnSub}</small></span>${Icons.ArrowRight}</button>
    ${code ? invited() : `<div class="modes"><div class="mode ${bot ? '' : 'off'}">${withBot()}</div><div class="mode ${bot ? 'off' : ''}">${withFriend()}</div></div>`}
  </section></div></div>`;
  const name = () => { const n = plain(cleanName($('#name').value)); store.set('name', n); return n; };
  // 局數和強度一選就記住，切換分頁或打完回來都還在
  for (const i of app.querySelectorAll('.rounds input,.levels input')) i.onchange = () => {
    store.set(i.name === 'l' ? 'level' : 'rounds', +i.value);
    if (i.name !== 'l') for (const x of app.querySelectorAll(`.rounds [value="${i.value}"]`)) x.checked = true;
  };
  const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
  const tab = (id, mode) => on(id, () => { if ($('#name')?.value) name(); store.set('mode', mode); home(); $(id).focus(); });
  tab('#t-friend', 'friend'); tab('#t-bot', 'bot');
  on('#create', () => enter({ role: 'host', code: Net.newCode(), id: Net.newId(), name: name(), rounds: +$('[name=r]:checked').value }));
  on('#seek', () => findMatch(+$('[name=r]:checked').value, name()));
  on('#past', () => openRecords());
  on('#spread', () => tell());
  on('#joinlink', () => joinRoom(code, name()));
  on('#nolink', () => { history.replaceState(null, '', location.pathname + location.search); home(); });
  on('#resume', () => { old.name = name(); enter(old); });
  on('#solo', () => {
    const level = +$('input[name=l]:checked').value;
    enterSolo({ role: 'solo', code: 'solo', level, known: [], game: E.newMatch(+$('[name=rb]:checked').value) });
  });
  on('#goon', () => enterSolo(solo));
  on('#learn', () => { if ($('#name')?.value) name(); learn(code); });
  on('#help', () => $('#rules').showModal());
  if ($('#join')) $('#join').onsubmit = e => {
    e.preventDefault();
    const c = Net.cleanCode($('#code').value);
    if (c.length !== 6) return toast(W.badCode);
    joinRoom(c, name());
  };
  people();
}
// 還沒連上房主的房間先放在 'trying'；真的連上才蓋掉首頁「回到房間」記著的那一間
const known = code => ['room3', 'trying', 'random'].map(store.get).find(r => r && r.code === code);
function joinRoom(code, name) {
  const old = known(code);
  enter(old ? { ...old, name } : { role: 'guest', code, id: Net.newId(), name }, true);
}

// ---- 進房與連線 ----
// typed：輸入房號或點邀請連結進來的。如果是同一個瀏覽器開的房間，要說明為什麼你是房主
let ownRoom = false, joinedAt = 0;
async function enter(room, typed = false) {
  if (!globalThis.crypto?.subtle) return toast(W.needHttps);
  const mine = ++session; stopSeek(); joinedAt = Date.now();
  endFx(); endOwn(); S = room; view = null; seenAt = 0; notice = ''; wasOn = false; clearMove(); clearTimeout(lateT); lateT = 0; late = false; noted = 0; clearTimeout(downT); downT = 0; down = false; ownRoom = typed && S.role === 'host';
  save(); history.replaceState(null, '', '#' + S.code);
  // 10 秒還連不上任何一個中繼站，就說明連不上；背後仍然繼續試，連上就接著走
  const watch = up => {
    if (up) { clearTimeout(downT); downT = 0; down = false; }
    else if (!downT) downT = setTimeout(() => { if (mine === session && !view) { down = true; render(); } }, 10000);
  };
  watch(false);
  if (S.role === 'host' && S.game) view = E.view(S.game, 0);
  render();
  net?.stop(); net = null;
  const n = await Net.join(S.code, S.id, m => mine === session && receive(m), up => {
    if (mine !== session) return;
    watch(up);
    // 連上網路後 8 秒還沒有房主的消息，就說明可能的原因；背後仍然繼續等
    if (up && !lateT && S.role === 'guest') lateT = setTimeout(() => { if (mine === session && !view) { late = true; render(); } }, 8000);
    greet(); render();
  });
  if (mine !== session) return n.stop();
  net = n; greet();
  if (S.role === 'host' && !S.guest) n.note({ t: 'open', at: Date.now() });
}
// ---- 跟電腦玩 ----
function enterSolo(room) {
  session++; stopSeek(); endFx(); endOwn(); net?.stop(); net = null;
  S = room; view = null; notice = ''; clearMove(); history.replaceState(null, '', '#solo');
  setView(E.view(S.game, 0)); save(); render(); botTurn();
}
function botTurn() {
  const g = S.game;
  if (S.role !== 'solo' || S.lesson || g.phase !== 'play' || g.turn !== 1) return;
  const v = g.v, mine = session;
  // 只記得玩家公開拿走的牌，跟真人對手看得到的一樣多
  if (S.knownAt !== v) { S.known = g.last ? Bot.remember(S.known, g.last) : []; if (!g.last) S.shown = []; S.knownAt = v; save(); }
  const pause = new Promise(ok => setTimeout(ok, g.last ? 1350 : 1600)); // 等玩家的抽牌動畫演完
  Promise.all([Bot.think(E.view(g, 1), S.level, S.known, undefined, S.shown), pause]).then(([a]) => {
    if (mine !== session || g.v !== v) return;
    if (E.act(g, 1, a)) return toast(W.botFailed);
    S.shown = Bot.remember(S.shown || [], g.last); // 玩家看過電腦拿走哪些牌
    hostChanged(); render();
  });
}
function leave() {
  if (S?.lesson) return unlearn();
  if (S?.random) {
    // 隨機配到的人不會再見：告訴對方我走了，也不留「回到房間」
    const n = net; net = null; store.set('random', null);
    n?.send({ t: 'bye' }).then(() => setTimeout(() => n.stop(), 400));
  }
  endFx(); endOwn(); hideTurn(); session++; net?.stop(); net = null; S = null; view = null; history.replaceState(null, '', location.pathname + location.search); home();
}
const save = () => S && !S.lesson && store.set(S.role === 'solo' ? 'solo' : S.random ? 'random' : S.role === 'guest' && !S.met ? 'trying' : 'room3', S);
const oppOn = () => S.role === 'solo' || Date.now() - seenAt < 13000;
// 隨機配到的對手按了離開，或 40 秒沒消息，就當作走了；人回來會自動接上
const gone = () => !!S?.random && (S.bye || Date.now() - Math.max(seenAt, joinedAt) > 40000);

function greet() {
  if (!net || !S) return;
  if (S.role === 'guest') net.send({ t: 'hello', name: S.name, v: view ? view.v : 0 });
  else if (S.guest) net.send({ t: 'here', to: S.guest, name: S.name, v: S.game.v });
}
const pushState = () => net?.send({ t: 'state', to: S.guest, name: S.name, view: E.view(S.game, 1) });

function receive(m) {
  if (S.role === 'host') {
    if (typeof m.from !== 'string') return;
    if (!S.guest && m.t === 'hello' && (!S.expect || m.from === S.expect)) {
      S.guest = m.from; S.game = E.newMatch(S.rounds); net.note(null); // 人到齊，字條撕掉
      setView(E.view(S.game, 0));
    }
    if (m.from !== S.guest) { if (m.t === 'hello') net.send({ t: 'full', to: m.from }); return; }
    if (m.t === 'bye') { S.bye = true; save(); return render(); }
    seenAt = Date.now(); S.bye = false;
    S.opp = plain(cleanName(m.name));
    if (m.t === 'hello') { if (m.v !== S.game.v) pushState(); else greet(); }
    if (m.t === 'act') {
      const err = m.v === S.game.v ? E.act(S.game, 1, m.a) : null;
      if (err) net.send({ t: 'reject', to: S.guest, v: m.v, why: err }); else hostChanged();
    }
    if (m.t === 'next') { if (m.v === S.game.v) E.next(S.game); hostChanged(); }
    save(); render();
  } else {
    if (m.t === 'open') { if (m.at > noted) noted = m.at; return render(); }
    if (m.t === 'full') { notice = 'full'; return render(); }
    if (m.t === 'reject') { if (sending && sending.v === m.v) { clearMove(); toast(why(m.why)); render(); } return; }
    if (m.t === 'bye' && S.random) { S.bye = true; save(); return render(); }
    if (m.t !== 'state' && m.t !== 'here') return;
    seenAt = Date.now(); S.bye = false; notice = ''; S.met = true;
    S.opp = plain(cleanName(m.name)); save();
    if (m.t === 'state' && m.view && (!view || m.view.v > view.v)) setView(m.view);
    else if (m.t === 'here' && (!view || m.v > view.v)) greet();
    render();
  }
}
function hostChanged() {
  if (!view || S.game.v > view.v) setView(E.view(S.game, 0));
  save(); pushState(); botTurn();
}
function setView(v) {
  const was = view;
  endFx(); endOwn(); peek = false; heap = null;
  fresh = was && v.phase === 'play' && was.round === v.round && was.hand.length
    ? v.hand.find(c => !was.hand.includes(c)) ?? null : null;
  view = v; clearMove(); keepRecord(v); Stats.game(S, v);
  const key = S.code + '/' + v.round;
  if (key !== movesKey || !v.last) { moves = []; movesKey = key; }
  if (v.last && moves[0]?.v !== v.v) { moves.unshift({ v: v.v, ...v.last }); moves.length = Math.min(moves.length, 12); }
  // 先演完對手的動作，再提示輪到自己或公布結果
  const l = v.last, starts = v.phase === 'play' && v.myTurn && (!was || !was.myTurn || was.phase !== 'play');
  const ended = v.phase !== 'play' && was?.phase === 'play';
  const then = () => { if (view !== v) return; if (ended) resultSound(v); else if (starts && quiet !== v) myTurnStarts(); };
  if (l && !l.mine && was?.phase === 'play' && was.round === v.round) {
    if (document.hidden || calm.matches) { Sound.play(oppSound(l)); setTimeout(then, 500); }
    else fx = { ...l, then, timers: [], started: false, landed: false, took: false };
  } else if (l?.mine && was?.phase === 'play' && was.round === v.round && !document.hidden && !calm.matches) {
    own = { card: v.hand.find(c => !was.hand.includes(c)), from: l.draw, then, timers: [], started: false };
  } else if (!l) { Sound.play('deal'); setTimeout(then, 750); }
  else setTimeout(then, was ? 300 : 0);
}
// 每打完一局就收進「對局紀錄」，之後離開或重新開始也還在；沒打完的那一局不算
function fileRecord(s) {
  const r = s?.rec, n = r?.totals?.[0]?.length;
  if (!n || s.lesson || r.kept === true || r.kept >= n) return false; // 舊版整場收過的是 true
  if (s.role !== 'solo') r.opp = plain(s.opp);
  r.kept = n; store.set('log', Rec.add(store.get('log'), Rec.closed(r)));
  return true;
}
// 上次關掉前打完、還沒收進去的局，一打開就補上
for (const k of ['solo', 'room3', 'random']) { const s = store.get(k); if (fileRecord(s)) store.set(k, s); }
function keepRecord(v) {
  if (S.lesson) return;
  const was = S.rec, solo = S.role === 'solo';
  S.rec = Rec.note(was, v, solo ? S.game : null, solo ? { level: S.level } : {});
  fileRecord(S);
}
function resultSound(v) {
  const [me, op] = v.phase === 'matchEnd' ? v.totals.map(E.sum) : v.totals.map(t => t[t.length - 1]);
  Sound.play(me === op ? 'tie' : (v.phase === 'matchEnd' ? 'match' : '') + (me > op ? (v.phase === 'matchEnd' ? 'Win' : 'win') : (v.phase === 'matchEnd' ? 'Lose' : 'lose')));
}

// ---- 對手的動作：牌飛進來、停一下、拍到桌上，再看得到對手抽了哪裡 ----
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const oppSound = l => l.to === 'discard' ? 'oppDiscard' : E.valueOf(l.card) ? 'oppPlay' : 'oppBounty';
const T = { hold: 220, slam: 640, land: 820, draw: 1040 };
const mid = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
const pileAt = k => mid(app.querySelector(`[data-pile="${k}"] :is(.card,.void)`));
function fly(html, frames, duration) { // frames：[中心 x, 中心 y, 縮放, 旋轉, 時間點, 曲線, 透明度]
  const layer = $('#fx');
  layer.insertAdjacentHTML('beforeend', html);
  const el = layer.lastElementChild, w = el.offsetWidth / 2, h = el.offsetHeight / 2;
  el.animate(frames.map(([x, y, scale, rot, offset, easing, opacity = 1]) => ({ transform: `translate(${x - w}px,${y - h}px) rotate(${rot}deg) scale(${scale})`, offset, easing, opacity })), { duration, fill: 'both' });
  return el;
}
function startFx() {
  const f = fx, layer = $('#fx'), board = $('.board').getBoundingClientRect(), c = E.colorOf(f.card);
  f.started = true;
  const at = (ms, fn) => f.timers.push(setTimeout(() => fx === f && fn(), ms));
  const caption = (text, x, y) => { layer.insertAdjacentHTML('beforeend', `<p>${text}</p>`); const p = layer.lastElementChild; const w = p.offsetWidth / 2 + 8; p.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; p.style.top = y + 'px'; return p; };

  const cx = board.left + board.width / 2, ch = app.querySelector('.pile :is(.card,.void)').offsetHeight;
  const big = Math.min(2.1, innerHeight * 0.4 / ch), cy = Math.max(board.top + ch * big / 2 + 6, innerHeight * 0.34);
  const [x, y] = f.to === 'play' ? mid(app.querySelector('.card.away')) : pileAt(c), tilt = f.to === 'play' ? -5 : 9;
  Sound.play('oppIn');
  const flying = fly(card(f.card, 'fly'), [
    [cx, -ch * big, big * 0.8, tilt * 3, 0, 'cubic-bezier(.15,.8,.3,1)'],
    [cx, cy, big, tilt, T.hold / T.land, 'linear'],
    [cx, cy, big * 1.06, tilt * 0.6, T.slam / T.land, 'cubic-bezier(.6,0,.9,.5)'],
    [x, y, 1, 0, 1, 'linear']], T.land);
  const says = caption(W.oppDid(esc(oppName()), f.to === 'play', cardName(f.card)), cx, cy + ch * big / 2 + 12);
  at(T.slam, () => says.remove());
  at(T.land, () => {
    f.landed = true; Sound.play(oppSound(f)); render(); flying.remove();
    fly('<i class="ring"></i>', [[x, y, 1, 0, 0, 'ease-out'], [x, y, f.to === 'play' ? 1.7 : 1.35, 0, 1, 'linear', 0]], 420);
    if (f.to === 'play') app.querySelector(`.lane.opp:nth-child(${c + 1})`)?.animate([{ transform: 'none' }, { transform: 'translateY(9px)', offset: 0.25 }, { transform: 'translateY(-3px)', offset: 0.6 }, { transform: 'none' }], 260);
  });
  at(T.draw, () => {
    const up = -ch * 1.5;
    if (f.draw === 'deck') {
      Sound.play('oppDraw');
      const [dx, dy] = mid($('#deck'));
      fly('<div class="card back"></div>', [[dx, dy, 0.6, 0, 0, 'ease-out', 0], [dx, dy - ch * 0.4, 1, -4, 0.2, 'cubic-bezier(.4,0,.7,.6)'], [cx, up, 0.9, -14, 1, 'linear']], 460);
      return at(400, finish);
    }
    Sound.play('oppTake');
    const [px, py] = pileAt(f.draw), py2 = py - ch * 0.35;
    f.took = true; render();
    fly(card(f.got, 'fly'), [[px, py, 1, 0, 0, 'ease-out'], [px, py2, 1.4, -4, 0.25, 'linear'], [px, py2, 1.45, -4, 0.62, 'cubic-bezier(.5,0,.8,.5)'], [cx, up, 0.9, -14, 1, 'linear']], 860);
    const p = caption(W.oppTook(esc(oppName()), cardName(f.got)), px, py + ch * 0.55);
    at(560, () => p.remove());
    at(800, finish);
  });
  const finish = () => { endFx(); render(); f.then(); };
}
function endFx() {
  if (!fx) return;
  fx.timers.forEach(clearTimeout); fx = null; $('#fx').replaceChildren();
}
// ---- 自己抽牌：從牌庫抽會先翻面，停在手牌上方讓你看清楚，再落進手裡 ----
function startOwn() {
  const o = own, slot = app.querySelector('.hand .away');
  o.started = true;
  if (!slot) return endOwn();
  const [x, y] = mid(slot), w = slot.offsetWidth, h = slot.offsetHeight, deck = o.from === 'deck';
  const [sx, sy] = deck ? mid($('#deck')) : pileAt(o.from), k = Math.min(1.7, 190 / h);
  const px = Math.max(w * k / 2 + 10, Math.min(innerWidth - w * k / 2 - 10, x + (sx - x) * 0.2)), py = y - h * (0.62 + k / 2);
  const size = `style="width:${w}px;height:${h}px"`, ms = deck ? 980 : 860;
  o.el = fly(`<div class="hand drawn" ${size}><div class="flip"><div class="card k${E.colorOf(o.card)}" ${size}>${face(o.card)}</div>${deck ? `<div class="card back" ${size}></div>` : ''}</div></div>`, deck ? [
    [sx, sy, 0.5, 0, 0, 'ease-out', 0], [sx, sy - h * 0.55, 0.85, -7, 0.17, 'cubic-bezier(.3,0,.2,1)'],
    [px, py, k, 3, 0.5, 'linear'], [px, py, k * 1.03, 1, 0.76, 'cubic-bezier(.6,0,.8,.6)'], [x, y, 1, 0, 1, 'linear']] : [
    [sx, sy, app.querySelector('.pile :is(.card,.void)').offsetHeight / h, 0, 0, 'cubic-bezier(.3,0,.2,1)'],
    [px, py, k, 4, 0.42, 'linear'], [px, py, k * 1.03, 2, 0.72, 'cubic-bezier(.6,0,.8,.6)'], [x, y, 1, 0, 1, 'linear']], ms);
  if (deck) o.el.firstChild.animate([{ transform: 'rotateY(180deg)', offset: 0 }, { transform: 'rotateY(180deg)', offset: 0.2, easing: 'ease-in-out' }, { transform: 'none', offset: 0.5 }, { transform: 'none', offset: 1 }], { duration: ms, fill: 'both' });
  o.timers.push(setTimeout(() => {
    if (own !== o) return;
    endOwn(); Sound.play('got'); render();
    app.querySelector(`[data-card="${o.card}"]`)?.animate([{ transform: 'none' }, { transform: 'translateY(7px)', offset: 0.35 }, { transform: 'none' }], 220);
    o.then();
  }, ms));
}
function endOwn() { if (!own) return; own.timers.forEach(clearTimeout); own.el?.remove(); own = null; }

// 輪到自己：聲音、震動，加上畫面中央的眼睛
let turnT;
function myTurnStarts() {
  Sound.play('turn');
  if (S.lesson) return; // 教學有自己的說明，不蓋住畫面
  navigator.vibrate?.([60, 90, 60]);
  const el = $('#turn');
  el.innerHTML = `<div>${Art.eye()}<b>${W.myTurn}</b></div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(turnT); turnT = setTimeout(hideTurn, 1700);
}
function hideTurn() { clearTimeout(turnT); $('#turn').classList.remove('on'); $('#turn').textContent = ''; }
function clearMove() { sel = null; pend = null; sending = null; }

function submit(msg) {
  if (S.role !== 'guest') {
    if (msg.t === 'next') S.known = S.shown = [];
    const err = msg.t === 'act' ? E.act(S.game, 0, msg.a) : E.next(S.game);
    if (err) { clearMove(); toast(why(err)); } else { if (S.lesson) S.lesson.step++; hostChanged(); }
  } else {
    sending = { ...msg, v: view.v, name: S.name };
    net?.send(sending);
  }
  render();
}

// ---- 隨機配對限時：每一手 10 秒，等動畫演完才開始算 ----
const LIMIT = 10000, SLOW = 18000; // SLOW：客人的時間由房主多等一會兒（動畫、網路），還沒動作就替他出
let clock = null, ticked = 0, guest = { v: 0, at: 0 };
const timed = () => !!S?.random && view?.phase === 'play' && !gone();
function runClock() {
  if (!timed()) { clock = null; return; }
  const now = Date.now(), key = S.code + '/' + view.v;
  if (S.role === 'host' && S.game.turn === 1) {
    if (guest.v !== S.game.v || !oppOn()) guest = { v: S.game.v, at: now }; // 斷線另外算，不在這裡催
    else if (now - guest.at > SLOW) { E.act(S.game, 1, E.idle(E.view(S.game, 1))); hostChanged(); return render(); }
  }
  if (fx || own || sending) return showClock();
  if (clock?.key !== key) {
    // 自己的期限記在房間裡，重新整理不會多出時間
    clock = view.myTurn && S.clock?.key === key ? S.clock : { key, end: now + LIMIT }; ticked = 4;
    if (view.myTurn) { S.clock = clock; save(); }
  }
  showClock();
  const left = Math.ceil((clock.end - now) / 1000);
  if (!view.myTurn) return;
  if (left <= 0) return timeUp();
  if (left < ticked) { ticked = left; Sound.play('tick'); }
}
function showClock() {
  const el = $('#secs'), bar = $('#time'); if (!el) return;
  const on = !!clock && clock.key === S.code + '/' + view.v && !sending && !fx, ms = on ? Math.max(0, clock.end - Date.now()) : 0, left = String(Math.ceil(ms / 1000));
  el.hidden = bar.hidden = !on; if (!on) return;
  if (el.textContent !== left) el.textContent = left;
  $('.act').classList.toggle('hurry', view.myTurn && ms <= 3000);
  bar.style.transform = `scaleX(${Math.min(1, ms / LIMIT)})`;
}
function timeUp() {
  const a = pend ? { ...pend, draw: 'deck' } : E.idle(view);
  toast(pend ? W.timeDraw : W.timeUp(cardName(a.card)), 'discard');
  hideTurn(); sel = null; pend = { card: a.card, to: a.to }; quiet = view; submit({ t: 'act', a }); // 跟自己按的一樣，牌先放上去等對方收到
}
setInterval(runClock, 200);

// 心跳：讓對方知道我在線上，也補送沒送到的動作
setInterval(() => {
  if (!S || !net) return;
  if (sending) net.send(sending); else greet();
  if (oppOn() !== wasOn || gone() !== wasGone) render();
}, 4000);
const wake = () => {
  if (document.visibilityState !== 'visible') return lobby.sleep();
  if (net) { net.wake(); greet(); }
  if (street) { street.wake(); if (street.online) lobby.join(); }
};
document.addEventListener('visibilitychange', wake);
addEventListener('online', wake);

// ---- 房間畫面 ----
for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'blur']) addEventListener(t, () => {
  pressed = t === 'pointerdown';
  if (!pressed && dirty) setTimeout(() => { if (dirty && !pressed) render(); });
}, true);
function render() {
  if (!S) return;
  if (pressed) { dirty = true; return; }
  dirty = false;
  wasOn = oppOn(); wasGone = gone();
  if (view) return table();
  if (S.random) return pairing();
  document.body.className = '';
  const link = location.origin + location.pathname + '#' + S.code, up = net?.online;
  // 等太久：中繼站上有一天內的字條，或以前連上過，代表房間是真的、只是房主不在；沒有就多半是房號打錯
  const stuck = late && up && !notice && S.role === 'guest', away = stuck && (S.met || Date.now() - noted < 864e5), lost = stuck && !away, cut = down && !up;
  // 左邊說明狀況，右邊是能按的（電腦版橫排，手機照順序往下）
  const host = S.role === 'host', code = `<span class="num">${esc(S.code)}</span>`;
  const status = notice === 'full' ? W.roomFull : !up ? W.connecting : host ? W.waitGuest : away ? W.waitAway : W.waitHost;
  const say = cut ? `<h2>${W.noNet}</h2><p>${W.noNetWhy}</p>${host ? '' : `<p>${W.unchecked(esc(S.code))}</p>`}`
    : host ? `<h2>${ownRoom ? W.mine : W.sendCode}</h2>${ownRoom ? `<p>${W.mineWhy}</p>` : ''}<div class="roomcode num">${S.code}</div>`
    : lost ? `<h2>${W.noRoom} ${code}</h2><p>${W.noRoomWhy}</p>`
    : `<h2>${away ? W.hostAway : W.joining} ${code}</h2>${away ? `<p>${W.hostAwayWhy}</p>` : ''}`;
  const act = cut ? `<button class="main" id="again">${W.retry}</button>` : lost ? `<button class="main" id="retype">${W.retype}</button>`
    : `${host ? `<button class="main" id="share">${navigator.share ? Icons.Share + W.share : Icons.Copy + W.copy}</button>` : ''}<p class="wait"><span class="dot ${up ? 'on' : ''}"></span>${status}</p>`;
  app.innerHTML = `<div class="lobby">${tools()}${cover()}<div class="desk"><section class="sheet room"><div class="say">${say}</div>
    ${host && !cut ? '<div class="qr"></div>' : ''}<div class="do">${act}<button class="link" id="back">${W.goHome}</button></div></section></div></div>`;
  $('#back').onclick = leave;
  if (cut) { $('#again').onclick = () => enter(S, ownRoom); return; }
  if (lost) $('#retype').onclick = () => { const c = S.code; store.set('mode', 'friend'); leave(); $('#code').value = c; $('#code').select(); };
  if (S.role === 'host') {
    if (window.qrcode) { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('.qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
    $('#share').onclick = async () => {
      try {
        if (navigator.share) await navigator.share({ title: W.title, text: W.shareText(S.code), url: link });
        else { await navigator.clipboard.writeText(link); toast(W.copied, 'ok'); }
      } catch (e) { if (e.name !== 'AbortError') toast(W.copyFailed); }
    };
  }
}
addEventListener('load', () => S && !view && render());

// ---- 線上人數與隨機配對：規則在 lobby.js，這裡負責公開頻道的連線和畫面 ----
const page = (() => { try { return sessionStorage['kaidan.id'] ||= Net.newId(); } catch { return Net.newId(); } })();
let street = null, crowded = false, hunt = null, huntT = 0; // hunt：正在找對手 { name, at }
const lobby = Lobby.make({ newId: Net.newId, newCode: Net.newCode, send: m => street?.send(m), onChange: people, onMatch: matched });
if (globalThis.crypto?.subtle) Net.join('kaidan-street-2', page, m => lobby.hear(m), up => {
  if (!up) { crowded = false; return people(); }
  // 等其他人報到完再顯示，才不會先跳出「1 人在線」
  if (!document.hidden || hunt) lobby.join();
  setTimeout(() => { crowded = !!street?.online; people(); }, 2500);
}).then(n => { street = n; if (n.online) lobby.join(); });
setInterval(() => { lobby.tick(); if (hunt) seekText(); }, 1000);
function people() {
  const el = $('#crowd'); if (!el) return;
  el.innerHTML = crowded ? `<span class="dot on"></span>${W.crowd(lobby.count)}` : '';
  const b = $('#seek'); if (b) b.textContent = crowded && lobby.waiting ? W.randomNow : W.random;
}
function findMatch(rounds, name) {
  if (!globalThis.crypto?.subtle) return toast(W.needHttps);
  hunt = { name, at: Date.now() }; lobby.seek(rounds); seekRoom();
}
function stopSeek() { if (!hunt) return; hunt = null; lobby.cancel(); }
function matched({ role, code, id, other, rounds }) {
  const { name } = hunt; hunt = null;
  Sound.play('open'); navigator.vibrate?.([60, 90, 60]);
  enter({ role, code, id, name, random: true, ...(role === 'host' ? { rounds, expect: other } : {}) });
  huntT = setTimeout(() => { if (S?.code === code && !view) retry(); }, 15000); // 說好了卻連不上，重新找
}
// 換下一位對手：局數沿用上次選的
function retry() {
  const name = S?.name ?? plain(store.get('name'));
  clearTimeout(huntT); store.set('mode', 'friend'); leave(); findMatch(rounds(), name);
}
const sheet = (say, act) => { app.innerHTML = `<div class="lobby">${tools()}${cover()}<div class="desk"><section class="sheet room"><div class="say">${say}</div><div class="do">${act}</div></section></div></div>`; people(); };
function seekRoom() {
  document.body.className = '';
  sheet(`<h2 id="seek-h" tabindex="-1"></h2><p id="seek-p"></p>`, `<p class="wait"><span class="dot"></span><span id="seek-n"></span></p><button id="tobot">${W.tryBot}</button><button class="link" id="back">${W.stopSeek}</button>`);
  $('#back').onclick = () => home();
  $('#tobot').onclick = () => { store.set('mode', 'bot'); home(); };
  seekText(); $('#seek-h').focus({ preventScroll: true });
}
function seekText() {
  const put = (id, t) => { const el = $(id); if (el && el.textContent !== t) el.textContent = t; };
  const up = street?.online, long = Date.now() - hunt.at, cut = !up && long > 10000, alone = up && long > 20000 && lobby.waiting < 2;
  put('#seek-h', cut ? W.noNet : W.seeking); put('#seek-p', cut ? W.noNetWhy : alone ? W.seekAlone : W.seekNote);
  put('#seek-n', up ? W.queue(lobby.waiting) : W.connecting); $('.wait .dot')?.classList.toggle('on', !!up);
}
// 配對成功，還沒看到牌桌
function pairing() {
  document.body.className = '';
  if (gone()) { sheet(`<h2>${W.oppLeft}</h2><p>${W.oppLeftWhy}</p>`, `<button class="main" id="rematch">${W.nextOpp}</button><button class="link" id="back">${W.goHome}</button>`); $('#rematch').onclick = retry; }
  else sheet(`<h2>${W.found}</h2>`, `<p class="wait"><span class="dot ${net?.online ? 'on' : ''}"></span>${net?.online ? W.waitStart : W.connecting}</p><button class="link" id="back">${W.goHome}</button>`);
  $('#back').onclick = leave;
}

// ---- 對局紀錄 ----
const recWho = r => r.level === undefined ? r.opp || W.investigator : W.levels[r.level].who;
const recDate = r => { const d = new Date(r.at), two = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const recKind = r => r.level === undefined ? W.vsHuman : W.vsBot(W.levels[r.level].name);
const recSums = r => r.totals.map(E.sum);
const recPart = r => r.games.length < r.rounds ? W.recPart(r.games.length, r.rounds) : '';
const recCards = ids => sortHand(ids).map(cardName).join(W.comma);
const recMove = (r, m) => W.recMove(m[0] ? recWho(r) : W.you, !!m[2], cardName(m[1]), m[4] === null ? '' : cardName(m[4]), m[3] === 5);
const recHead = (r, i) => W.recRound(i + 1, r.totals[0][i], r.totals[1][i], r.games[i].h ? r.games[i].first ? recWho(r) : W.you : '');
// 複製出去的是純文字，看得懂，也足夠把整場重打一遍
function recText(r) {
  const [me, op] = recSums(r);
  return [[W.title, recWho(r), recKind(r), recDate(r), W.recScore(signed(me), signed(op)), ...(recPart(r) ? [recPart(r)] : [])].join(' | '), ...(r.gap ? [W.recGap] : []),
    ...r.games.flatMap((g, i) => ['', recHead(r, i), ...(g.h ? [W.recHand(W.you, recCards(g.h))] : []), ...(g.o ? [W.recHand(recWho(r), recCards(g.o))] : []), ...g.m.map((m, k) => `${k + 1}. ${recMove(r, m)}`)])].join('\n');
}
const chip = id => `<span class="k${E.colorOf(id)}"><span class="sw">${E.valueOf(id) || W.pactMark}</span></span>`;
const recChips = (who, ids) => `<div class="held" role="img" aria-label="${esc(W.recHand(who, recCards(ids)))}"><p>${esc(W.recOpen(who))}</p>${sortHand(ids).map(chip).join('')}</div>`;
function recBody(r) {
  return `${r.gap ? `<p>${W.recGap}</p>` : ''}${r.games.map((g, i) => `<h3>${esc(recHead(r, i))}</h3>${g.h ? recChips(W.you, g.h) : ''}${g.o ? recChips(recWho(r), g.o) : ''}
    <ol>${g.m.map(m => `<li>${chip(m[1])}<span>${esc(recMove(r, m))}</span></li>`).join('')}</ol>`).join('')}`;
}
function openRecords(first = false) {
  const list = store.get('log') || [], el = $('#records');
  const row = (r, i) => {
    const [me, op] = recSums(r), end = me === op ? W.recTie : me > op ? W.recWin : W.recLose;
    return `<details data-i="${i}"><summary><b>${end} <span class="num">${W.recScore(signed(me), signed(op))}</span></b><small>${esc(recWho(r))} · ${recKind(r)} · ${recDate(r)}${recPart(r) && ' · ' + recPart(r)}</small></summary><div class="moves"></div><button data-copy="${i}">${Icons.Copy}${W.copyOne}</button></details>`;
  };
  el.innerHTML = `<div class="book"><header><h2 id="records-h" tabindex="-1" autofocus>${W.records}</h2><p>${list.length ? W.recLead(Rec.KEEP) : W.recEmpty}</p></header>${list.map(row).join('')}</div>
    <form method="dialog"><button class="main">${W.close}</button>${list.length > 1 ? `<button type="button" data-copy="all">${Icons.Copy}${W.copyAll}</button>` : ''}</form>`;
  // 每一手很長，打開那一場才畫
  for (const d of el.querySelectorAll('details')) d.addEventListener('toggle', () => { const box = d.querySelector('.moves'); if (d.open && !box.firstChild) box.innerHTML = recBody(list[d.dataset.i]); });
  for (const b of el.querySelectorAll('[data-copy]')) b.onclick = async () => {
    const pick = b.dataset.copy === 'all' ? list : [list[b.dataset.copy]], was = b.innerHTML;
    try { await navigator.clipboard.writeText(pick.map(recText).join('\n\n\n')); b.innerHTML = W.recCopied; } catch { b.innerHTML = W.recCopyFailed; }
    setTimeout(() => { b.innerHTML = was; }, 1800);
  };
  if (first && list.length) el.querySelector('details').open = true;
  el.showModal();
}

// 分享到社群。遊戲用首頁，戰績用 s/ 底下各種結果的網址（有自己的縮圖，見 tools/build-results.js）。
// 不能用 location.href：網址裡的房號是連線的鑰匙
const HOME = 'https://www.kaidan-files.com/';
const SPOTS = [
  ['Threads', 'BrandThreads', (t, u) => `https://www.threads.com/intent/post?text=${t}&url=${u}`],
  ['LINE', 'BrandLine', (t, u) => `https://social-plugins.line.me/lineit/share?url=${u}&text=${t}`],
  ['Facebook', 'BrandFacebook', (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`],
  ['WhatsApp', 'BrandWhatsapp', (t, u) => `https://wa.me/?text=${t}%0A${u}`],
  ['X', 'BrandX', (t, u) => `https://x.com/intent/post?text=${t}&url=${u}`],
  ['Telegram', 'BrandTelegram', (t, u) => `https://t.me/share/url?url=${u}&text=${t}`],
];
const TONES = [null, 0, 2, 3, 4]; // 底色：夜色，或某個地點的顏色（醫院太淺，不用）
const look = { kind: 0, tone: 0 }; // 上次選的樣式，下一場沿用
function boast() {
  const [me, op] = view.totals.map(E.sum), w = W.tellWho, a = signed(me), b = signed(op);
  const end = me === op ? 2 : me > op ? 0 : 1, who = S.role === 'solo' ? ['easy', 'normal', 'hard', 'hell'][S.level] : S.random ? 'random' : 'friend';
  const foe = S.role === 'solo' ? w.bot(W.levels[S.level].name) : who === 'friend' && plain(S.opp) || w[who], line = W.tellEnd(end, foe);
  const own = who === 'hell' ? [W.tellHell[end]] : who === 'friend' ? [W.tellFriend(foe[0].toUpperCase() + foe.slice(1))[end]] : [];
  tell({ hooks: [...own, ...W.tellHooks[end]], post: hook => W.tellDone(hook, line, a, b), lines: [line, `${a} : ${b}`], link: `${HOME}s/${['win', 'lose', 'tie'][end]}-${who}${Lang.tag === 'en' ? '-en' : ''}`,
    board: { exp: view.exp, names: [W.tellMe, foe], round: view.rounds > 1 ? W.round(view.round, view.rounds).replace(/<[^>]+>/g, '') : '' } });
}
// board 是這一局的牌桌，畫進分享圖（poster.js），可以選樣式和底色；從首頁分享時沒有
function tell({ hooks = [''], post = () => W.tellPost, lines = W.storyGame, link = HOME, board = null } = {}) {
  const el = $('#tell'), phone = matchMedia('(pointer:coarse)').matches, base = link; let at = 0, files, own = null, turn = 0;
  const spot = (id, icon, name) => `<button id="${id}"><i>${Icons[icon]}</i><span>${name}</span></button>`;
  el.className = board ? '' : 'plain';
  el.innerHTML = `<header><h2 id="tell-h" tabindex="-1" autofocus>${board ? W.tellResult : W.tell}</h2><form method="dialog"><button class="shut" aria-label="${W.close}" title="${W.close}">${Icons.X}</button></form></header>
    <div class="shot"><img alt=""${board ? '' : ' src="img/share.jpg?v=2"'}></div>
    <div class="picks">${board ? `<div class="looks"><div class="kinds" role="group" aria-label="${W.tellKind}">${W.tellKinds.map((n, i) => `<button data-kind="${i}">${n}</button>`).join('')}</div>
      <div class="tones" role="group" aria-label="${W.tellTone}">${TONES.map((c, i) => `<button data-tone="${i}" ${c === null ? '' : `class="k${c}" `}aria-label="${W.tellTones[i]}" title="${W.tellTones[i]}"><i></i></button>`).join('')}</div></div>
    <div class="hook"><small>${W.tellSays}</small><p></p><button id="tellnext" aria-label="${W.tellNext}" title="${W.tellNext}">${Icons.Refresh}</button></div>` : ''}
    <div class="spots">${spot('tellcopy', 'Copy', W.tellCopy)}${spot('igstory', 'BrandInstagram', W.tellStory)}${SPOTS.map(([n, icon]) => `<a target="_blank" rel="noopener noreferrer"><i>${Icons[icon]}</i><span>${n}</span></a>`).join('')}${spot('tellcard', 'Download', W.tellCard)}${phone && navigator.share ? spot('tellmore', 'MoreHorizontal', W.tellMore) : `<a id="tellmail"><i>${Icons.Mail}</i><span>${W.tellMail}</span></a>`}</div>
    <p class="said" role="status"></p></div>`;
  const pic = el.querySelector('.shot img'), said = el.querySelector('.said'), ig = $('#igstory'), card = $('#tellcard'), links = [...el.querySelectorAll('.spots a')];
  const say = (m, strong = true) => { said.textContent = m; said.classList.toggle('on', strong); };
  const use = () => { if (own) own.used = true; };
  const show = src => { if (pic.src.startsWith('blob:')) URL.revokeObjectURL(pic.src); pic.src = src; };
  const text = () => post(hooks[at]);
  // 貼文和連結寫進每個按鈕，按鈕的選取狀態也一起更新
  const fill = () => {
    const t = encodeURIComponent(text()), u = encodeURIComponent(link);
    links.forEach((a, i) => { a.href = SPOTS[i] ? SPOTS[i][2](t, u) : `mailto:?subject=${encodeURIComponent(W.title)}&body=${t}%0A%0A${u}`; });
    if (!board) return;
    el.querySelector('.hook p').textContent = hooks[at];
    for (const k of ['kind', 'tone']) for (const b of el.querySelectorAll(`[data-${k}]`)) b.setAttribute('aria-pressed', +b.dataset[k] === look[k]);
  };
  const hold = on => { for (const b of [...links, $('#tellcopy'), $('#tellmore'), ig].filter(Boolean)) b.classList.toggle('wait', on); };
  // 圖要先做好：系統分享選單只能在按下去的當下打開，等圖做完才開會被擋
  const make = async () => {
    const n = ++turn, now = () => n === turn && el.open; files = null; ig.disabled = card.disabled = true;
    const style = { score: look.kind === 1, tone: TONES[look.tone], hook: hooks[at] };
    const got = await poster(lines, board, style, file => { if (now()) show(URL.createObjectURL(file)); }).catch(() => null);
    if (n !== turn) return;
    files = got; ig.disabled = card.disabled = false;
    if (!board) return;
    // 戰績連結換成這張圖專屬的網址，縮圖才會一樣。等一下下，還沒換好先不能按；換不了就用原本的。連續換樣式時只存最後一張
    if (got) await new Promise(ok => setTimeout(ok, own ? 500 : 0));
    if (!now()) return;
    const kept = got && await publish(got[2], base.split('/').pop(), JSON.stringify([lines, board, style.score, style.tone, style.score && style.hook]));
    if (!now()) { if (kept && kept !== own && !kept.used) kept.drop(); return; }
    if (kept) { if (own && own !== kept && !own.used) own.drop(); own = kept; link = kept.link; fill(); if (!said.classList.contains('on')) say(W.tellNote, false); }
    hold(false);
  };
  const again = () => { fill(); hold(true); make(); };
  el.onclose = () => { turn++; if (own && !own.used) own.drop(); if (pic.src.startsWith('blob:')) URL.revokeObjectURL(pic.src); };
  for (const b of el.querySelectorAll('[data-kind],[data-tone]')) b.onclick = () => { const k = b.dataset.kind ? 'kind' : 'tone'; if (look[k] === +b.dataset[k]) return; look[k] = +b.dataset[k]; again(); };
  if (board) $('#tellnext').onclick = () => { at = (at + 1) % hooks.length; if (look.kind === 1) again(); else fill(); };
  links.forEach(a => { a.onclick = use; });
  const copy = () => { use(); return navigator.clipboard.writeText(link); };
  $('#tellcopy').onclick = async () => {
    const b = $('#tellcopy span');
    try { await copy(); b.textContent = W.recCopied; } catch { b.textContent = W.recCopyFailed; }
    setTimeout(() => { b.textContent = W.tellCopy; }, 1800);
  };
  if ($('#tellmore')) $('#tellmore').onclick = () => { use(); navigator.share({ title: W.title, text: text(), url: link }).catch(() => {}); };
  // 限動要從手機的系統分享選單送進 IG；下載圖片在 iPhone 也走同一個選單（裡面有「儲存影像」），其他直接下載。
  // App 內建的瀏覽器兩種都不行，改成長按上面的圖片儲存
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const give = (n, menu, saved, after) => {
    if (!files) { say(W.storyFailed); return board ? again() : make(); }
    const file = files[n], can = phone && navigator.canShare?.({ files: [file] });
    if (can && menu) { after?.(); return navigator.share({ files: [file] }).catch(() => {}); }
    const src = URL.createObjectURL(file);
    if (phone && !can) { say(W.storyHold); show(src); return; }
    const a = document.createElement('a'); a.href = src; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(src), 9000); say(saved);
  };
  ig.onclick = () => give(0, true, W.storySaved, () => copy().then(() => say(W.storyLink), () => {}));
  card.onclick = () => give(board ? 1 : 0, ios, W.cardSaved);
  if (!el.open) el.showModal();
  fill(); if (board) hold(true); make();
}

const sortHand = h => h.slice().sort((a, b) => a - b);
const signed = n => (n < 0 ? '−' + -n : String(n));

function moveText(l) {
  if (!l) return '';
  return W.moved(l.mine ? W.you : esc(oppName()), l.to === 'play', cardName(l.card), l.draw === 'deck' ? '' : cardName(l.got));
}
function table() {
  const at = document.activeElement?.closest?.('#app button'), focusKey = at && (at.id ? '#' + at.id : ['card', 'play', 'pile'].filter(k => at.dataset[k]).map(k => `[data-${k}="${at.dataset[k]}"]`)[0]);
  const v = view, my = v.phase === 'play' && v.myTurn && !sending && !fx, who = esc(oppName());
  const hid = fx && !fx.landed ? fx.card : -1; // 還在飛的牌先不出現在桌上
  document.body.className = 'playing' + (my ? ' myturn' : '');
  document.title = (my ? W.myTurn + ' · ' : '') + W.title;
  const picking = my && sel !== null && !pend, drawing = my && pend;
  if (!drawing) mark = null;
  const sc = picking ? E.colorOf(sel) : -1;
  const lane = (p, c) => {
    const pin = pend && pend.to === 'play' && p === 0 && E.colorOf(pend.card) === c;
    const r = pin ? [...v.exp[p][c], pend.card] : v.exp[p][c], seen = r.filter(i => i !== hid), pts = E.scoreRoute(seen);
    const l = v.last, hot = !pend && l && l.to === 'play' && l.mine === (p === 0) ? l.card : -1;
    const ok = p === 0 && c === sc && E.canPlay(v.exp[0][c], sel);
    const inner = r.map(id => `<div class="slot">${card(id, id === hid ? 'away' : pin && id === pend.card ? 'pend' : id === hot ? 'new' : '')}</div>`).join('')
      + (ok ? `<span class="tag">${W.playHere}</span>` : '') + `<span class="pt num ${pts < 0 ? 'neg' : ''} ${seen.length ? '' : 'none'}">${seen.length ? signed(pts) : '–'}</span>`;
    const label = W.laneLabel(p === 0, who, W.places[c], r.map(i => E.valueOf(i) || W.pact).join(W.comma) || W.noCards, pts);
    return p ? `<div class="lane opp" role="img" aria-label="${label}">${inner}</div>`
      : `<button class="lane ${ok ? 'go' : ''}" data-play="${c}" ${ok ? '' : 'disabled'} aria-label="${label}">${inner}</button>`;
  };
  const pile = c => {
    const pin = pend && pend.to === 'discard' && E.colorOf(pend.card) === c;
    const d = pin ? [...v.disc[c], pend.card] : fx && !fx.took && fx.draw === c ? [...v.disc[c], fx.got] : v.disc[c].filter(i => i !== hid), top = d[d.length - 1];
    const ok = c === sc || (drawing && d.length > 0 && !pin), look = peek && d.length > 0;
    const l = v.last, hot = !pend && l && l.to === 'discard' && l.card === top;
    return `<button class="pile k${c} ${ok ? 'go' : ''} ${look && heap === c ? 'looked' : ''} ${ok && mark === c ? 'mark' : ''}" data-pile="${c}" ${ok || look ? '' : 'disabled'} ${look ? `aria-pressed="${heap === c}"` : ''} aria-label="${W.pileLabel(W.places[c], d.length ? E.valueOf(top) || W.pact : '')}">
      ${d.length ? card(top, pin ? 'pend' : hot ? 'new' : '') : `<div class="void">${scene(c)}</div>`}
      ${d.length > 1 ? `<span class="cnt num">${d.length}</span>` : ''}<b>${!ok ? W.places[c] : drawing ? W.takeThis : W.discard}</b></button>`;
  };
  const linked = S.role === 'solo' || net?.online, left = v.phase === 'play' && gone();
  const five = f => [0, 1, 2, 3, 4].map(f).join('');
  const msg = sending ? W.sending : fx ? W.oppPlaying(who) : !my ? (S.role === 'solo' ? W.oppThinking : oppOn() ? W.oppWait : W.oppGone)(who) : drawing ? W.nowDraw : picking ? W.nowPlace : W.nowPick;
  const live = p => E.sum(v.totals[p]) + (v.phase === 'play' ? E.scoreAll(v.exp[p].map(r => r.filter(i => i !== hid))) : 0);
  const held = (name, ids, cls) => `<div class="held-row ${cls} ${reveal ? 'reveal' : ''}" role="img" aria-label="${W.handLabel(name, recCards(ids))}">${sortHand(ids).map(i => card(i)).join('')}</div>`;
  app.innerHTML = `<div class="table ${my ? 'mine' : ''} ${mark === null ? '' : 'marking'} ${peek ? 'peeking' : ''}">
    <div class="bar"><div class="who">${S.role === 'solo' ? '' : `<span class="dot ${oppOn() ? 'on' : ''}" role="img" aria-label="${oppOn() ? W.online : W.offline}"></span>`}<span class="nm">${who}</span><b class="num">${signed(live(1))}</b></div>
      <div class="you"><span class="nm">${W.you}</span><b class="num">${signed(live(0))}</b></div>${v.rounds > 1 ? `<span class="rd" aria-label="${W.roundLabel(v.round, v.rounds)}">${W.round(v.round, v.rounds)}</span>` : ''}
      <button id="sound" aria-label="${W.sound}" aria-pressed="${Sound.on}" title="${Sound.on ? W.mute : W.unmute}">${Sound.on ? Icons.Volume : Icons.VolumeOff}<span class="lbl">${Sound.on ? W.soundIsOn : W.soundIsOff}</span></button><button id="help" aria-label="${W.rules}" title="${W.rules}">${Icons.BookOpen}<span class="lbl">${W.rules}</span></button><button id="exit" aria-label="${W.leave}" title="${W.leave}">${Icons.LogOut}<span class="lbl">${W.leave}</span></button></div>
    ${peek && v.oppCards ? held(who, v.oppCards, 'theirs') : ''}<div class="board">${five(c => lane(1, c))}${five(pile)}${five(c => lane(0, c))}</div>
    <aside class="log"><h2>${W.log}</h2>${moves.length ? `<ol>${moves.map(m => `<li class="k${E.colorOf(m.card)}"><span class="sw">${E.valueOf(m.card) || W.pactMark}</span><span>${moveText(m)}</span></li>`).join('')}</ol>` : `<p>${W.logEmpty}</p>`}
      <p class="keys">${(drawing ? [['Shift'], ['←', '→'], ['↑', '↓'], ['1', '5'], ['/']] : [['←', '→'], ['1', '8'], ['↑'], ['↓']]).map((k, i) => `<span>${k.map(x => `<kbd>${x}</kbd>`).join(k[0] === '1' ? '–' : ' ')} ${(drawing ? W.keysDraw : W.keysPlay)[i]}</span>`).join(' ')}</p></aside>
    ${peek ? `<div class="act"><p>${heap === null ? (v.oppCards ? `${W.shown(who)}<small>${W.pileTip}</small>` : W.pileTip) : `${W.pileOpen(W.places[heap])}<span class="heap">${v.disc[heap].map(chip).join('')}</span>`}</p>
      <button class="deck" id="tally">${W.backToScore}</button></div>${held(W.you, v.hand, 'ours')}` : `<div class="act">${timed() && !left ? `<i id="time" hidden></i>` : ''}<p>${timed() && !left ? `<b id="secs" class="num" role="timer" hidden></b>` : ''}${msg}<small class="${linked ? '' : 'lost'}">${linked ? moveText(v.last) : Icons.WifiOff + W.lost}</small></p>
      ${pend && !sending ? `<button class="undo" id="undo">${Icons.Undo}${W.undo}</button>` : ''}
      <button class="deck ${drawing ? 'go' : ''} ${v.deck <= 8 ? 'low' : ''}" id="deck" ${drawing ? '' : 'disabled'} aria-label="${W.deckLabel(v.deck)}">${Icons.Layers}${W.deck} <span class="num">${v.deck}</span></button></div>
    <div class="hand">${sortHand(v.hand).filter(i => !pend || i !== pend.card).map(i => `<button class="card k${E.colorOf(i)} ${i === sel ? 'sel' : ''} ${own?.card === i ? 'away' : i === fresh ? 'new' : ''}" data-card="${i}" aria-pressed="${i === sel}" aria-label="${cardName(i)}">${face(i)}</button>`).join('')}</div>`}
  </div>${left ? leftBox() : v.phase === 'play' || fx || own || peek ? '' : result()}`;
  reveal = false; if (peek) spread();
  if (focusKey) app.querySelector(focusKey)?.focus({ preventScroll: true });
  if (fx && !fx.started) startFx();
  if (own && !own.started) startOwn();
  showClock(); coach();
}
// 亮牌時每一張都要看得到數字：檔案太長、疊起來會切到數字時，整桌改排成小方塊
function spread() {
  const lanes = [...app.querySelectorAll('.lane')], ids = i => view.exp[i < 5 ? 1 : 0][i % 5];
  const cut = lanes.some(l => {
    const s = [...l.querySelectorAll('.slot')]; if (s.length < 2) return false;
    const c = getComputedStyle(l), px = k => parseFloat(c[k]), row = c.flexDirection === 'row';
    return row ? (s.length - 1) * 25 + s.at(-1).offsetWidth > l.clientWidth - px('paddingLeft') - px('paddingRight')
      : (s.length - 1) * (parseFloat(getComputedStyle(s[0].querySelector('.n')).lineHeight) + 1) + 30 > l.clientHeight - px('paddingTop') - px('paddingBottom');
  });
  if (cut) lanes.forEach((l, i) => { l.querySelectorAll('.slot').forEach(s => s.remove()); l.insertAdjacentHTML('afterbegin', `<span class="heap">${ids(i).map(chip).join('')}</span>`); });
}
addEventListener('resize', () => peek && render());
// 隨機配到的對手走了：可以繼續等，或換下一位
function leftBox() {
  return `<div class="veil"><section class="result left" role="dialog" aria-label="${W.oppLeft}"><h2>${W.oppLeft}</h2><p>${W.oppLeftWhy}</p>
    <button class="main" id="rematch">${W.nextOpp}</button><button class="link" id="quit">${W.goHome}</button></section></div>`;
}
function result() {
  if (S.lesson) return graduate();
  const v = view, [me, op] = v.totals.map(E.sum), done = v.phase === 'matchEnd', n = v.totals[0].length - 1;
  const a = v.totals[0][n], b = v.totals[1][n], who = esc(oppName());
  const title = done ? (me === op ? W.tie : me > op ? W.win : W.lose(who)) : a === b ? W.roundTie(v.round) : W.roundLead(v.round, a > b, who, Math.abs(a - b));
  const row = (h, x, y, c = '') => `<tr class="${c}"><th scope="row">${h}</th><td>${x}</td><td>${y}</td></tr>`;
  const pts = (p, c) => v.exp[p][c].length ? signed(E.scoreRoute(v.exp[p][c])) : '–';
  return `<div class="veil"><section class="result" role="dialog" aria-label="${W.scoring}"><div class="corner">${done ? `<button id="boast" aria-label="${W.tellResult}" title="${W.tellResult}">${Icons.Share}</button>` : ''}<button id="${gone() ? 'quit' : 'exit2'}" aria-label="${W.leave}" title="${W.leave}">${Icons.LogOut}</button></div><h2>${title}</h2>
    <table><thead><tr><th></th><th scope="col">${W.you}</th><th scope="col">${who}</th></tr></thead><tbody>
    ${W.places.map((p, c) => row(`<span class="sw k${c}">${Icons[Art.ICON[c]]}</span>${p}`, pts(0, c), pts(1, c))).join('')}
    ${v.rounds > 1 ? row(W.thisRound, signed(a), signed(b)) : ''}${row(W.total, signed(me), signed(op), 'sum')}</tbody></table>
    ${gone() ? `<p>${W.oppLeft}</p><button class="main" id="rematch">${W.nextOpp}</button>` : `<button class="main" id="next" ${sending ? 'disabled' : ''}>${sending ? W.preparing : done ? W.again : W.nextRound}</button>`}
    <div class="links"><button class="link" id="peek">${W.showCards}</button>${S.rec?.kept && (done || S.role === 'solo') ? `<button class="link" id="seerec">${W.seeRecord}</button>` : ''}</div></section></div>`;
}

// ---- 新手教學：劇本在 lesson.js，這裡負責聚光燈、說明框，以及只讓亮起的地方能點 ----
function learn(back = '') {
  enterSolo({ role: 'solo', code: 'learn', lesson: { step: 0, back }, known: [], game: Lesson.start() });
  history.replaceState(null, '', '#learn');
}
function unlearn() {
  const { back } = S.lesson;
  endFx(); endOwn(); session++; S = null; view = null; coachOff();
  history.replaceState(null, '', location.pathname + location.search + (back ? '#' + back : '')); home(back);
}
function coachOff() { $('#coach').className = $('#aim').className = ''; $('#coach').replaceChildren(); }
// 目前這一步要亮的地方與要說的話；輪到玩家動作時，跟著「選牌、出牌、抽牌」走，按了收回也接得上
function cue() {
  const t = Lesson.STEPS[S.lesson.step];
  if (!t || fx || own || sending || view.phase !== 'play') return null;
  if (t.say) return { ...t, say: Lang.pick(t.say), button: t.button && Lang.pick(t.button) };
  if (!t.move) return null;
  const m = t.move, c = E.colorOf(m.card), k = pend ? 2 : sel === m.card ? 1 : 0;
  return { say: Lang.pick(t.text[k]), tap: true, aim: [`[data-card="${m.card}"]`, `[data-${m.to === 'play' ? 'play' : 'pile'}="${c}"]`, m.draw === 'deck' ? '#deck' : `[data-pile="${m.draw}"]`][k] };
}
function coach() {
  if (!S?.lesson) return;
  const t = Lesson.STEPS[S.lesson.step], q = cue();
  if (!q) {
    coachOff();
    // 最後一步做完到結算前，對手還要抽一張牌：先說明教學已經完成
    if (S.lesson.step >= Lesson.STEPS.length - 1 && (view.phase === 'play' || fx || own)) {
      const el = $('#coach'), b = app.querySelector('.hand').getBoundingClientRect();
      el.innerHTML = `<p>${W.ending}</p>`; el.className = 'on tap';
      el.style.left = Math.max(8, (b.left + b.right - el.offsetWidth) / 2) + 'px';
      el.style.top = Math.min(innerHeight - el.offsetHeight - 8, (b.top + b.bottom - el.offsetHeight) / 2) + 'px';
    }
    if (!t || fx || own || S.lesson.busy) return;
    if (t.jump) { S.lesson.step++; S.game = t.jump(); view = null; setView(E.view(S.game, 0)); return render(); }
    if (t.opp) {
      const mine = session; S.lesson.busy = true;
      setTimeout(() => { if (mine !== session) return; S.lesson.busy = false; E.act(S.game, 1, t.opp); S.lesson.step++; hostChanged(); render(); }, 900);
    }
    return;
  }
  const el = $('#coach'), n = Lesson.STEPS.filter(x => !x.jump && !x.opp), at = n.indexOf(t) + 1;
  el.innerHTML = `<p>${q.say}</p><div>${q.tap ? '' : `<button class="main">${q.button || W.next}</button>`}<button class="link" id="skip">${W.skip}</button><span class="num" aria-label="${W.step(at, n.length)}">${at}/${n.length}</span></div>`;
  el.className = 'on' + (q.tap ? ' tap' : '');
  $('#skip').onclick = leave;
  const go = $('#coach .main');
  if (go) { go.onclick = () => { S.lesson.step++; render(); }; go.focus({ preventScroll: true }); }
  spot();
}
// 聚光燈對準目標，說明框放在目標上方；放不下就放下方，再不行放旁邊
function spot() {
  if (!S?.lesson || !view) return;
  const q = cue(), el = $('#coach'), aim = $('#aim'); if (!q) return;
  const W = innerWidth, H = innerHeight, w = el.offsetWidth, h = el.offsetHeight, gap = 16;
  const put = (x, y) => { el.style.left = Math.max(8, Math.min(W - w - 8, x)) + 'px'; el.style.top = Math.max(8, Math.min(H - h - 8, y)) + 'px'; };
  const goal = q.aim && app.querySelector(q.aim);
  if (!goal) { aim.className = 'on all'; aim.style.cssText = ''; return put((W - w) / 2, (H - h) / 2); }
  const b = goal.getBoundingClientRect(), next = goal.dataset.card && goal.nextElementSibling?.getBoundingClientRect();
  const r = next && next.left < b.right ? next.left + 2 : b.right, m = 4; // 手機上手牌互相疊住，只框看得到的部分
  aim.className = 'on' + (q.tap ? ' tap' : '');
  aim.style.cssText = `left:${b.left - m}px;top:${b.top - m}px;width:${r - b.left + m * 2}px;height:${b.height + m * 2}px`;
  const mid = (b.left + r) / 2 - w / 2;
  if (b.top - gap - h >= 8) put(mid, b.top - gap - h);
  else if (b.bottom + gap + h <= H - 8) put(mid, b.bottom + gap);
  else put(b.left > W - r ? b.left - gap - w : r + gap, (b.top + b.bottom) / 2 - h / 2);
}
addEventListener('resize', () => spot());
// 教學中只有亮起的地方有反應；其他地方晃一下說明框提醒
function lessonClick(b) {
  if (b.id === 'exit' || b.id === 'exit2') { leave(); return false; }
  if (b.id === 'again') { learn(S.lesson.back); return false; }
  if (b.id === 'first') {
    const { back } = S.lesson;
    if (back) leave(); else { store.set('mode', 'bot'); store.set('level', 0); enterSolo({ role: 'solo', code: 'solo', level: 0, known: [], game: E.newMatch(1) }); }
    return false;
  }
  if (fx) { endFx(); render(); return false; }
  const q = cue();
  if (b.id === 'undo' || (q?.tap && b.matches(q.aim))) return true;
  if (q) { Sound.play('error'); $('#coach').animate([0, -9, 8, -5, 0].map(x => ({ transform: `translateX(${x}px)` })), 260); }
  return false;
}
function graduate() {
  const [me, op] = view.totals.map(E.sum);
  return `<div class="veil"><section class="result done" role="dialog" aria-label="${W.done}"><h2>${W.doneTitle}</h2>
    <p class="score"><span>${W.you} <b class="num">${signed(me)}</b></span><span>${W.opponent} <b class="num">${signed(op)}</b></span></p>
    <div class="eg">${Lang.pick(Lesson.SUMS).map(x => `<p>${x}</p>`).join('')}</div>
    <div><h3>${W.remember}</h3><ul>${Lang.pick(Lesson.TIPS).map(x => `<li>${x}</li>`).join('')}</ul></div>
    <button class="main" id="first">${S.lesson.back ? W.toFriend : W.toEasy}</button>
    <div class="links"><button class="link" id="again">${W.relearn}</button><button class="link" id="exit2">${W.goHome}</button></div></section></div>`;
}

app.addEventListener('click', e => {
  if (!view || !S) return;
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const my = view.phase === 'play' && view.myTurn && !sending;
  if (b.id === 'help') return $('#rules').showModal();
  if (b.id === 'sound') { toast(Sound.toggle() ? W.soundOn : W.soundOff, 'ok'); return render(); }
  if (S.lesson && !lessonClick(b)) return;
  if (b.id === 'exit' || b.id === 'exit2') return askLeave();
  if (b.id === 'rematch') return retry();
  if (b.id === 'quit') return leave();
  if (b.id === 'seerec') return openRecords(true);
  if (b.id === 'boast') return boast();
  if (b.id === 'next') return submit({ t: 'next' });
  if (b.id === 'peek') { peek = reveal = true; heap = null; Sound.play('deal'); render(); return $('#tally').focus({ preventScroll: true }); }
  if (b.id === 'tally') { peek = false; render(); return $('#peek')?.focus({ preventScroll: true }); }
  if (peek) { if (b.dataset.pile) { heap = heap === +b.dataset.pile ? null : +b.dataset.pile; Sound.play('pick'); render(); } return; }
  if (fx) { if (view.phase !== 'play') return; endFx(); render(); } // 直接動手就跳過對手的動畫
  quiet = view;
  if (b.id === 'undo') { Sound.play('undo'); sel = pend.card; pend = null; return render(); }
  if (b.id === 'deck') Sound.play('draw');
  if (b.id === 'deck') return submit({ t: 'act', a: { ...pend, draw: 'deck' } });
  if (b.dataset.card) {
    if (!my) return toast(sending ? W.stillSending : W.notYourTurn);
    if (pend) return toast(W.drawFirst);
    hideTurn(); const id = +b.dataset.card; sel = sel === id ? null : id; Sound.play(sel === null ? 'drop' : 'pick'); fresh = null; return render();
  }
  if (b.dataset.play) { Sound.play(E.valueOf(sel) ? 'place' : 'bounty'); pend = { card: sel, to: 'play' }; sel = null; return render(); }
  if (b.dataset.pile) {
    Sound.play(pend ? 'take' : 'discard');
    if (pend) return submit({ t: 'act', a: { ...pend, draw: +b.dataset.pile } });
    pend = { card: sel, to: 'discard' }; sel = null; return render();
  }
});
// 其餘按鈕共用一般音效；進出房間是開門聲
document.addEventListener('click', e => {
  const b = e.target.closest?.('button,input[type=radio]');
  if (!b || b.matches('#sound,#deck,#undo,#peek,[data-card],[data-play],[data-pile]')) return;
  Sound.play(b.matches('#create,#seek,#rematch,#joinlink,#resume,#solo,#goon,[value=yes]') ? 'open' : 'ui');
});
// 鍵盤操作：等同點按畫面上對應的位置
// 看按下的是鍵盤上哪個鍵，不看打出來的字：開著中文輸入法時，1 會變成「ㄅ」或 Process，空白可能是全形
const keyOf = e => {
  const c = e.code || '', n = /^(?:Digit|Numpad)(\d)$/.exec(c);
  if (/^Arrow/.test(c)) return c;
  if (c === 'Slash' || c === 'NumpadDivide') return e.shiftKey ? '?' : '/';
  return n ? (e.shiftKey ? '' : n[1]) : { Space: ' ', ShiftLeft: 'Shift', ShiftRight: 'Shift', Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Escape' }[c] ?? e.key;
};
const press = (e, s) => { const el = app.querySelector(s); if (el && !el.disabled) { e.preventDefault(); el.click(); } };
const canKey = e => view && S && !e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector('dialog[open]') && !e.target.closest?.('input');
// Shift 抽牌庫：單獨按一下、放開時才算；跟別的鍵或滑鼠一起按（截圖、切換焦點）不算
let shift = false;
addEventListener('keydown', e => { if (keyOf(e) !== 'Shift') shift = false; else if (!e.repeat) shift = !!canKey(e); }, true);
for (const t of ['pointerdown', 'blur']) addEventListener(t, () => { shift = false; });
addEventListener('keyup', e => {
  if (keyOf(e) !== 'Shift' || !shift) return;
  shift = false;
  if (canKey(e) && view.phase === 'play' && pend) press(e, '#deck');
});
// 左右鍵：出牌前在手牌之間移動，抽牌時在拿得到的棄置區之間移動，到底會繞回另一頭
function step(d) {
  let all = [...app.querySelectorAll(pend ? '.pile.go' : '.hand .card')];
  if (S.lesson) { const q = cue(); all = all.filter(x => q?.tap && x.matches(q.aim)); } // 教學只停在這一步要點的地方
  const at = all.findIndex(x => pend ? +x.dataset.pile === mark : +x.dataset.card === sel), to = all[at < 0 ? (d > 0 ? 0 : all.length - 1) : (at + d + all.length) % all.length];
  if (!to || to === all[at]) return;
  const key = pend ? `[data-pile="${to.dataset.pile}"]` : `[data-card="${to.dataset.card}"]`;
  if (pend) { mark = +to.dataset.pile; Sound.play('pick'); render(); } else to.click();
  app.querySelector(key)?.focus({ preventScroll: true });
}
addEventListener('keydown', e => {
  if (!canKey(e)) return;
  const k = keyOf(e), side = { ArrowLeft: -1, ArrowRight: 1 }[k];
  if (e.repeat && !side) return;
  if (e.target.closest?.('button') && (k === 'Enter' || k === ' ')) return;
  const hit = s => press(e, s);
  if (S.lesson && k === 'Enter' && $('#coach.on .main')) { e.preventDefault(); return $('#coach .main').click(); }
  if (view.phase !== 'play') { if (k === 'Enter') hit(peek ? '#tally' : '#next'); else if (k === 'Escape' && peek) hit('#tally'); return; }
  const my = view.myTurn && !sending;
  if (side) { e.preventDefault(); if (my) step(side); }
  else if (k === 'ArrowUp' || k === 'ArrowDown') { // 上丟牌、下放進檔案；挑好棄牌時兩個都是拿走
    if (!my || (!pend && sel === null)) return;
    e.preventDefault();
    if (!pend) hit(k === 'ArrowUp' ? '.pile.go' : 'button.lane.go'); else if (mark !== null) hit('.pile.mark');
  }
  else if (pend && /^[1-5]$/.test(k)) hit(`.pile.go[data-pile="${k - 1}"]`); // 出完牌要抽牌時，數字鍵直接拿棄置區
  else if (/^[1-8]$/.test(k)) hit(`.hand .card:nth-child(${k})`);
  else if (k === '/' || k === 'Escape') { e.preventDefault(); hit(pend ? '#undo' : '.hand .sel'); }
});
$('#leave').addEventListener('close', e => { if (e.target.returnValue === 'yes') leave(); e.target.returnValue = ''; });

// ---- 開始：網址帶房號就直接加入；重新整理會自動回到原本的房間 ----
function boot(typed = performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  const code = Net.cleanCode(location.hash.slice(1)), old = known(code);
  if (location.hash === '#learn') learn();
  else if (location.hash === '#solo' && store.get('solo')?.game) enterSolo(store.get('solo'));
  else if (code.length === 6 && old) enter(old, typed);
  else home(code.length === 6 ? code : '');
}
addEventListener('hashchange', () => { const c = Net.cleanCode(location.hash.slice(1)); if (c.length === 6 && (!S || S.code !== c)) { session++; net?.stop(); net = null; S = null; view = null; boot(true); } });
boot();
if (Stats.flipped !== null) toast(Stats.flipped ? W.countOff : W.countOn, 'ok');
}
