// 電腦對手：只用自己看得到的資訊（Engine.view 的內容）決定動作，不看玩家手牌與牌庫。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./engine.js'), require('./brain.js'));
  else root.Bot = make(root.Engine, root.Brain);
})(typeof self !== 'undefined' ? self : this, function (E, Brain) {
  const COL = [], VAL = [];
  for (let i = 0; i < 65; i++) { COL.push(E.colorOf(i)); VAL.push(E.valueOf(i)); }
  const LEVELS = [
    { name: '簡單', who: '實習調查員', about: '剛學會規則，常常亂開檔案' },
    { name: '普通', who: '資深調查員', about: '會算成本，穩穩累積分數' },
    { name: '困難', who: '檔案室主任', about: '會推演幾十手，還會防你撿牌' },
    { name: '地獄', who: '無名調查員', about: '每一手都想好幾種結局' },
  ];
  // q 補牌機率折扣、pad 開檔要多出幾分才划算、gift 送牌給對手的代價、deck 抽牌庫的基本價值
  const P = { q: 0.8, pad: 3, gift: 0.5, deck: 3, tempo: 0.3, deny: 0.3 };

  // 牌局的精簡表示，推演時大量複製
  function fromView(v) {
    const st = { h: [v.hand.slice(), []], d: v.disc.map(x => x.slice()), deck: v.deck, pile: null, dead: new Uint8Array(65),
      top: [[], []], n: [[], []], b: [[], []], s: [[], []] };
    for (let p = 0; p < 2; p++) for (let c = 0; c < 5; c++) {
      const r = v.exp[p][c];
      st.top[p][c] = r.length ? VAL[r[r.length - 1]] : 0; st.n[p][c] = r.length;
      st.b[p][c] = r.filter(i => !VAL[i]).length; st.s[p][c] = r.reduce((a, i) => a + VAL[i], 0);
      for (const i of r) st.dead[i] = 1;
    }
    return st;
  }
  const clone = st => ({ h: [st.h[0].slice(), st.h[1].slice()], d: st.d.map(x => x.slice()), deck: st.deck, pile: st.pile && st.pile.slice(), dead: st.dead.slice(),
    top: st.top.map(x => x.slice()), n: st.n.map(x => x.slice()), b: st.b.map(x => x.slice()), s: st.s.map(x => x.slice()) });
  const playable = (st, p, i) => VAL[i] > st.top[p][COL[i]] || (!VAL[i] && !st.top[p][COL[i]]);

  // 這條檔案預計最後能拿幾分。own：手上的牌（1 = 在手上），top 之後的才算
  const own = new Uint8Array(65);
  function worth(st, c, top, n, b, s, q) {
    let sum = s, cnt = n, hb = 0;
    if (!top) for (let k = 0; k < 3; k++) hb += own[c * 13 + k];
    for (let v = top + 1; v <= 10; v++) {
      const i = c * 13 + v + 2;
      if (own[i]) { sum += v; cnt++; } else if (!st.dead[i]) { sum += v * q; cnt += q; }
    }
    const extra = cnt + hb >= 7.5 ? 12 : 0;
    if (n) return (sum - 20) * (1 + b + (sum > 20 ? hb : 0)) + extra;
    return Math.max(0, (sum - 20 - P.pad) * (1 + hb) + extra);
  }

  // 對手拿到這張牌有多好
  function gift(st, o, i) {
    const c = COL[i], v = VAL[i];
    if (!playable(st, o, i)) return 0;
    if (st.n[o][c]) return v ? v * (1 + st.b[o][c]) : 4;
    return v ? 1 + v * 0.25 : 3;
  }

  // 所有合法動作與估計價值
  function options(st, p) {
    const h = st.h[p], o = 1 - p, T = Math.ceil(st.deck / 2), q = P.q * T / (st.deck + 8), base = [], list = [];
    own.fill(0); let pending = 0;
    for (const i of h) { own[i] = 1; if (st.n[p][COL[i]] && playable(st, p, i)) pending++; }
    for (let c = 0; c < 5; c++) base[c] = worth(st, c, st.top[p][c], st.n[p][c], st.b[p][c], st.s[p][c], q);
    const rush = pending >= T - 1; // 快沒時間了，手上能放的先放
    const draws = [{ draw: 'deck', c: -1, x: P.deck }];
    for (let c = 0; c < 5; c++) {
      const d = st.d[c]; if (!d.length) continue;
      const i = d[d.length - 1]; own[i] = 1; st.dead[i] = 0;
      let x = worth(st, c, st.top[p][c], st.n[p][c], st.b[p][c], st.s[p][c], q) - base[c];
      own[i] = 0;
      if (!playable(st, p, i)) x = 0;
      x += P.deny * gift(st, o, i) + (pending > T ? 4 : 0);
      draws.push({ draw: c, c, x });
    }
    draws.sort((a, b) => b.x - a.x);
    for (const i of h) {
      const c = COL[i], v = VAL[i];
      own[i] = 0;
      if (playable(st, p, i)) {
        let x = worth(st, c, v, st.n[p][c] + 1, st.b[p][c] + (v ? 0 : 1), st.s[p][c] + v, q) - base[c] + P.tempo;
        if (rush && st.n[p][c]) x += (v || 0) * (1 + st.b[p][c]);
        if (T <= 4 && !st.n[p][c]) x -= 15;
        list.push({ card: i, to: 'play', x });
      }
      const x = worth(st, c, st.top[p][c], st.n[p][c], st.b[p][c], st.s[p][c], q) - base[c] - P.gift * gift(st, o, i);
      list.push({ card: i, to: 'discard', x });
      own[i] = 1;
    }
    return { list, draws };
  }
  const drawFor = (draws, a) => a.to === 'discard' && draws[0].c === COL[a.card] ? draws[1] || draws[0] : draws[0];

  function best(st, p) {
    const { list, draws } = options(st, p);
    let a = list[0]; for (const b of list) if (b.x > a.x) a = b;
    return { card: a.card, to: a.to, draw: drawFor(draws, a).draw };
  }
  function apply(st, p, a) {
    const h = st.h[p], i = a.card, c = COL[i];
    h.splice(h.indexOf(i), 1);
    if (a.to === 'play') { st.top[p][c] = VAL[i]; st.n[p][c]++; if (!VAL[i]) st.b[p][c]++; st.s[p][c] += VAL[i]; st.dead[i] = 1; } else st.d[c].push(i);
    if (a.draw === 'deck') { h.push(st.pile[--st.deck]); } else h.push(st.d[a.draw].pop());
  }
  function total(st, p) {
    let t = 0;
    for (let c = 0; c < 5; c++) if (st.n[p][c]) t += (st.s[p][c] - 20) * (1 + st.b[p][c]) + (st.n[p][c] >= 8 ? 20 : 0);
    return t;
  }

  // 困難：把看不到的牌隨機分配很多次，每次都把這一局推演到底，選平均淨勝分最高的動作
  function* search(v, known, rnd) {
    const st = fromView(v), { list, draws } = options(st, 0), cand = [];
    for (const a of list) for (const d of draws) if (!(a.to === 'discard' && d.c === COL[a.card])) cand.push({ card: a.card, to: a.to, draw: d.draw, x: a.x + d.x, t: 0, q: 0, n: 0 });
    cand.sort((a, b) => b.x - a.x);
    let live = cand.slice(0, 12);
    const seen = new Uint8Array(65);
    for (const i of [...v.hand, ...v.exp.flat(2), ...v.disc.flat(), ...known]) seen[i] = 1;
    const unseen = []; for (let i = 0; i < 65; i++) if (!seen[i]) unseen.push(i);
    for (let round = 0; ; round++) {
      for (let i = unseen.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [unseen[i], unseen[j]] = [unseen[j], unseen[i]]; }
      const need = v.oppHand - known.length;
      st.h[1] = [...known, ...unseen.slice(0, need)]; st.pile = unseen.slice(need);
      for (const a of live) {
        const g = clone(st); apply(g, 0, a);
        for (let p = 1, k = 0; g.deck > 0 && k < 160; p = 1 - p, k++) apply(g, p, best(g, p));
        const z = total(g, 0) - total(g, 1); a.t += z; a.q += z * z; a.n++;
      }
      // 樣本夠了就淘汰明顯比較差的動作，把時間留給難分高下的
      if (round % 25 === 24) {
        for (const a of live) { a.m = a.t / a.n; a.se = Math.sqrt(Math.max(1, a.q / a.n - a.m * a.m) / a.n); }
        live.sort((a, b) => b.m - a.m);
        live = live.filter(a => a.m + 1.5 * a.se >= live[0].m - 1.5 * live[0].se);
      }
      yield { a: live[0], round, sure: live.length === 1, work: round + 1 };
    }
  }

  // ---- 地獄 ----
  // 平常用 brain.js 的神經網路；裝置不支援 WebAssembly 時才用下面這套公式推演。
  // 跟困難一樣是推演，但有三點不同：估計公式的權重由電腦自我對打調出來；
  // 每個動作都試三種後續打法，用結果最好的那種來評分；想的時間是兩倍。
  // 牌局放在一個 Int16Array、手牌用位元表示，推演比困難快約四倍。
  const T = { q: 0.77, off: 10.66, pad: 0.81, padT: 1.4, gift: 0.65, deck: 3.88, tempo: 1.06, deny: 0.26, ex: 10, exAt: 7.72, stall: 7.83, rushAt: 1.27, rushX: 0.5, lateAt: 4.96, late: 17.55, bnt: 0.96, open: 4.21, g0: 0.89, g1: 0.4, gb: 4, gb1: 5.55, gs: 1.11, skip: -0.04, race: 2.39 };
  const STYLES = [T, { ...T, pad: T.pad + 8, open: T.open + 4 }, { ...T, race: T.race + 5, stall: 0, tempo: T.tempo + 2 }]; // 照常、保守、搶快;
  const SUM = new Uint8Array(8192), CNT = new Uint8Array(8192), ABOVE = [];
  const num = k => k < 3 ? 0 : k - 2;
  for (let m = 1; m < 8192; m++) { const k = 31 - Math.clz32(m), r = m & ~(1 << k); SUM[m] = SUM[r] + num(k); CNT[m] = CNT[r] + 1; }
  for (let t = 0; t <= 10; t++) ABOVE.push(8191 & ~((1 << t + 3) - 1));
  // 各區在陣列裡的起點；前五區是「玩家 * 5 + 地點」：最大數字、張數、懸賞數、總和、手牌
  const TOP = 0, N = 10, BN = 20, S = 30, H = 40, DEAD = 50, PM = 55, PL = 60, DECK = 65, PS = 66, SIZE = 131;

  function pack(v) {
    const g = new Int16Array(SIZE);
    for (const i of v.hand) g[H + COL[i]] |= 1 << i % 13;
    for (let p = 0; p < 2; p++) for (let c = 0; c < 5; c++) {
      const r = v.exp[p][c], x = p * 5 + c;
      g[TOP + x] = r.length ? VAL[r[r.length - 1]] : 0; g[N + x] = r.length;
      for (const i of r) { if (!VAL[i]) g[BN + x]++; g[S + x] += VAL[i]; g[DEAD + c] |= 1 << i % 13; }
    }
    for (let c = 0; c < 5; c++) { g[PL + c] = v.disc[c].length; v.disc[c].forEach((i, k) => { g[PS + c * 13 + k] = i % 13; g[PM + c] |= 1 << i % 13; }); }
    g[DECK] = v.deck;
    return g;
  }
  let fw, fq, fpad; // 目前使用的權重
  function value(g, c, top, n, b, s, h) {
    const ab = ABOVE[top], mine = ab & h, live = ab & ~h & ~g[DEAD + c], hb = top ? 0 : CNT[h & 7];
    const sum = s + SUM[mine] + fq * SUM[live], cnt = n + CNT[mine] + fq * CNT[live], extra = cnt + hb >= fw.exAt ? fw.ex : 0;
    if (n) return (sum - 20) * (1 + b + (sum > 20 ? hb : 0)) + extra;
    return Math.max(0, (sum - 20 - fpad) * (1 + hb) + extra);
  }
  function lure(g, x, v) {
    const t = g[TOP + x];
    if (v ? v <= t : t) return 0;
    if (g[N + x]) return v ? v * (1 + g[BN + x]) * fw.gs : fw.gb1;
    return v ? fw.g0 + v * fw.g1 : fw.gb;
  }
  // 動作編碼：牌 | 放進檔案 << 7 | 抽牌位置 << 8（5 = 牌庫）。給 list 時順便列出所有選項的估計
  function quick(g, p, w, list) {
    const me = p * 5, op = 5 - me, left = g[DECK] + 1 >> 1;
    fw = w; fq = w.q * left / (g[DECK] + w.off); fpad = w.pad + w.padT * (1 - left / 25);
    let pend = 0;
    for (let c = 0; c < 5; c++) { const x = me + c; if (g[N + x]) pend += CNT[g[H + x] & (g[TOP + x] ? ABOVE[g[TOP + x]] : 8191)]; }
    const rush = pend >= left - w.rushAt, stall = pend > left ? w.stall : 0;
    let d1 = 5, x1 = w.deck + (pend < left ? w.race : 0), d2 = 5, x2 = -1e9, a = -1, ax = -1e9;
    if (list) list.d.push([5, x1]);
    for (let c = 0; c < 5; c++) {
      const x = me + c, h = g[H + x], top = g[TOP + x], n = g[N + x], b = g[BN + x], s = g[S + x], l = g[PL + c];
      if (!h && !l) continue;
      const base = value(g, c, top, n, b, s, h);
      if (l) {
        const k = g[PS + c * 13 + l - 1], v = num(k);
        const y = ((v ? v > top : !top) ? value(g, c, top, n, b, s, h | 1 << k) - base : 0) + w.deny * lure(g, op + c, v) + stall;
        if (list) list.d.push([c, y]);
        if (y > x1) { d2 = d1; x2 = x1; d1 = c; x1 = y; } else if (y > x2) { d2 = c; x2 = y; }
      }
      for (let m = h; m; m &= m - 1) {
        const k = 31 - Math.clz32(m & -m), v = num(k), rest = h & ~(1 << k), i = c * 13 + k;
        if (v ? v > top : !top) {
          let y = value(g, c, v, n + 1, b + (v ? 0 : 1), s + v, rest) - base + w.tempo + (v ? -w.skip * (v - top - 1) : w.bnt);
          if (!n) y -= w.open + (left <= w.lateAt ? w.late : 0); else if (rush) y += v * (1 + b) * w.rushX;
          if (list) list.a.push([i, 1, y]);
          if (y > ax) { ax = y; a = i | 128; }
        }
        const y = value(g, c, top, n, b, s, rest) - base - w.gift * lure(g, op + c, v);
        if (list) list.a.push([i, 0, y]);
        if (y > ax) { ax = y; a = i; }
      }
    }
    return a | (a & 128 || COL[a & 127] !== d1 ? d1 : d2) << 8;
  }
  function move(g, p, a, pile) {
    const i = a & 127, c = COL[i], k = i % 13, x = p * 5 + c, d = a >> 8;
    g[H + x] &= ~(1 << k);
    if (a & 128) { g[TOP + x] = num(k); g[N + x]++; if (k < 3) g[BN + x]++; g[S + x] += num(k); g[DEAD + c] |= 1 << k; }
    else { g[PS + c * 13 + g[PL + c]++] = k; g[PM + c] |= 1 << k; }
    if (d === 5) { const j = pile[--g[DECK]]; g[H + p * 5 + COL[j]] |= 1 << j % 13; }
    else { const j = g[PS + d * 13 + --g[PL + d]]; g[PM + d] &= ~(1 << j); g[H + p * 5 + d] |= 1 << j; }
  }
  function margin(g) {
    let t = 0;
    for (let x = 0; x < 10; x++) if (g[N + x]) { const y = (g[S + x] - 20) * (1 + g[BN + x]) + (g[N + x] >= 8 ? 20 : 0); t += x < 5 ? y : -y; }
    return t;
  }
  function* deep(v, known, rnd) {
    const g = pack(v), list = { a: [], d: [] }, tmp = new Int16Array(SIZE), cand = [];
    quick(g, 0, T, list);
    for (const [i, play, x] of list.a) for (const [d, y] of list.d) if (play || d !== COL[i]) cand.push([i | play << 7 | d << 8, x + y]);
    cand.sort((a, b) => b[1] - a[1]);
    let live = [];
    for (const c of cand.slice(0, 16)) for (const w of STYLES) live.push({ c: c[0], w, t: 0, z: [] });
    const seen = new Uint8Array(65);
    for (const i of [...v.hand, ...v.exp.flat(2), ...v.disc.flat(), ...known]) seen[i] = 1;
    const un = [], need = v.oppHand - known.length;
    for (let i = 0; i < 65; i++) if (!seen[i]) un.push(i);
    for (let round = 0; ; round++) {
      for (let i = un.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = un[i]; un[i] = un[j]; un[j] = t; }
      for (let c = 0; c < 5; c++) g[H + 5 + c] = 0;
      for (const i of known) g[H + 5 + COL[i]] |= 1 << i % 13;
      for (let k = 1; k <= need; k++) { const i = un[un.length - k]; g[H + 5 + COL[i]] |= 1 << i % 13; } // 最後幾張給對手，其餘是牌庫
      for (const a of live) {
        tmp.set(g); move(tmp, 0, a.c, un);
        let k = 0;
        for (let p = 1; tmp[DECK] > 0 && k < 160; p = 1 - p, k++) move(tmp, p, quick(tmp, p, p ? T : a.w), un);
        const z = margin(tmp) - k * 0.03; // 分數一樣時選比較快結束的，不拖延
        a.t += z; a.z.push(z);
      }
      // 每個動作都用同樣的牌推演，直接比較差距；明顯落後的就淘汰
      if (round % (round < 500 ? 25 : 200) === (round < 500 ? 24 : 199)) {
        live.sort((a, b) => b.t - a.t);
        const top = live[0], n = top.z.length;
        live = live.filter(a => {
          if (a === top) return true;
          let s = 0, q = 0;
          for (let i = 0; i < n; i++) { const d = top.z[i] - a.z[i]; s += d; q += d * d; }
          const m = s / n, se = Math.sqrt(Math.max(0, q / n - m * m) / n);
          return se > 0 && m < 3 * se;
        });
        if (live.every(a => a.c === top.c)) live = [top];
      }
      const c = live[0].c;
      yield { a: { card: c & 127, to: c & 128 ? 'play' : 'discard', draw: c >> 8 === 5 ? 'deck' : c >> 8 }, round, sure: live.length === 1, work: round * 20 };
    }
  }

  // 簡單與普通：同一套估計，但看得不準。blur 誤差大小、eager 愛出牌、deck 懶得看棄置區的機率
  const DULL = [{ blur: 26, eager: 3, deck: 0.6 }, { blur: 12, eager: 1, deck: 0.15 }];
  function dull(st, { blur, eager, deck }, rnd) {
    const { list, draws } = options(st, 0), miss = () => (rnd() + rnd() + rnd() - 1.5) * blur;
    let a = null, top = -1e9;
    for (const b of list) { const x = b.x + miss() + (b.to === 'play' ? eager : 0); if (x > top) { top = x; a = b; } }
    const d = rnd() < deck ? draws.find(d => d.draw === 'deck') : drawFor(draws, a);
    return { card: a.card, to: a.to, draw: d.draw };
  }

  const strip = a => ({ card: a.card, to: a.to, draw: a.draw });
  const plan = (v, level, known, rnd, shown) => { const net = Brain && Brain.load(); return level < 3 ? net ? Brain.hard(v, known, rnd) : search(v, known, rnd) : net ? Brain.think(v, known, shown, rnd) : deep(v, known, rnd); };
  // 想滿固定的量才出手，手機和電腦才會一樣強。困難算推演輪數，地獄算神經網路估值次數
  const WORK = [0, 0, 4000, 20000];
  const TIME = [0, 0, 4000, 5000]; // 裝置太慢時，最多想幾毫秒
  const enough = (x, level) => x.sure || x.work >= WORK[level];
  // 同步版（測試用）：給 rounds 就只推演那麼多輪，給 ms 就限時
  function pick(v, level, { known = [], shown = [], rounds = Infinity, ms = Infinity, rnd = Math.random } = {}) {
    if (level < 2) return dull(fromView(v), DULL[level], rnd);
    let r; const t = performance.now();
    for (const x of plan(v, level, known, rnd, shown)) { r = x; if (enough(x, level) || x.round >= rounds - 1 || (x.round >= 24 && performance.now() - t >= ms)) break; }
    return strip(r.a);
  }
  // 畫面用：交給背景執行緒，地獄由好幾個一起想；裝置不支援才在畫面這邊分小段計算
  let crew;
  function team() {
    if (crew !== undefined) return crew;
    try {
      const ver = document.querySelector('script[src*="bot.js"]').src.split('?')[1] || '';
      crew = Array.from({ length: Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) }, () => new Worker('worker.js?' + ver));
    } catch { crew = null; }
    return crew;
  }
  let serial = 0;
  const ask = (w, m) => new Promise((ok, no) => {
    const id = ++serial, hear = e => { if (e.data.id === id) { w.removeEventListener('message', hear); ok(e.data.r); } }; // 中途離開再開新局時，不會收到舊的回覆
    w.addEventListener('message', hear); w.onerror = no; w.postMessage({ ...m, id });
  });
  function think(v, level, known = [], ms = TIME[level], shown = []) {
    if (level < 2) return Promise.resolve(pick(v, level));
    const all = Brain && Brain.load() && typeof Worker !== 'undefined' && typeof document !== 'undefined' && team();
    if (!all) return alone(v, level, known, ms, shown);
    const some = level === 2 ? all.slice(0, 1) : all, only = level === 3 && Brain.stall(v);
    return Promise.all(some.map(w => ask(w, { v, level, known, shown, only, ms, work: Math.ceil(WORK[level] / some.length) })))
      .then(r => level === 2 ? r[0] : Brain.merge(r))
      .catch(() => { all.forEach(w => w.terminate()); crew = null; return alone(v, level, known, ms, shown); });
  }
  function alone(v, level, known, ms, shown) {
    return new Promise(done => {
      const it = plan(v, level, known, Math.random, shown); let spent = 0, r;
      const step = () => {
        const t = performance.now(); let used = 0;
        do { r = it.next().value; used = performance.now() - t; } while (used < 8 && !enough(r, level));
        spent += used;
        if (enough(r, level) || (spent >= ms && r.round >= 24)) done(strip(r.a)); else setTimeout(step, 4);
      };
      step();
    });
  }
  // 記住玩家從棄置區拿走、還沒打出來的牌
  function remember(known, last) {
    const k = known.filter(i => i !== last.card);
    if (last.got !== null && last.got !== undefined) k.push(last.got);
    return k;
  }
  return { LEVELS, TIME, DULL, pick, think, remember };
});
