// 電腦對手：只用自己看得到的資訊（Engine.view 的內容）決定動作，不看玩家手牌與牌庫。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./engine.js'));
  else root.Bot = make(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  const COL = [], VAL = [];
  for (let i = 0; i < 65; i++) { COL.push(E.colorOf(i)); VAL.push(E.valueOf(i)); }
  const LEVELS = [
    { name: '簡單', who: '實習調查員', about: '剛學會規則，常常亂開檔案' },
    { name: '普通', who: '資深調查員', about: '會算成本，穩穩累積分數' },
    { name: '困難', who: '檔案室主任', about: '會推演後面幾十手，還會防你撿牌' },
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
      yield { a: live[0], round, sure: live.length === 1 };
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
  // 同步版（測試用）：困難以推演次數為限
  function pick(v, level, { known = [], rounds = 60, rnd = Math.random } = {}) {
    if (level < 2) return dull(fromView(v), DULL[level], rnd);
    let r; for (const x of search(v, known, rnd)) { r = x; if (x.sure || x.round >= rounds - 1) break; }
    return strip(r.a);
  }
  // 畫面用：分小段計算，不卡住動畫
  function think(v, level, known = [], ms = 900) {
    if (level < 2) return Promise.resolve(pick(v, level));
    return new Promise(done => {
      const it = search(v, known, Math.random); let spent = 0, r;
      const step = () => {
        const t = performance.now(); let used = 0;
        do { r = it.next().value; used = performance.now() - t; } while (used < 8);
        spent += used;
        if (r.sure || (spent >= ms && r.round >= 24)) done(strip(r.a)); else setTimeout(step, 4);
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
  return { LEVELS, DULL, pick, think, remember };
});
