// 《怪談檔案調查》規則引擎：純函式，不碰畫面與網路。瀏覽器與 Node 共用。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Engine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const HAND = 8, COST = 20, BONUS_AT = 8, BONUS = 20;

  // 牌編號 0–64：每個地點 13 張，前 3 張是懸賞協議（數值 0），其餘是異常指數 1–10
  const colorOf = id => Math.floor(id / 13);
  const valueOf = id => (id % 13 < 3 ? 0 : id % 13 - 2);
  const isCard = id => Number.isInteger(id) && id >= 0 && id < 65;

  function randomInt(n) {
    const c = globalThis.crypto, limit = Math.floor(2 ** 32 / n) * n, buf = new Uint32Array(1);
    do c.getRandomValues(buf); while (buf[0] >= limit);
    return buf[0] % n;
  }
  function shuffled(rand = randomInt) {
    const d = Array.from({ length: 65 }, (_, i) => i);
    for (let i = 64; i > 0; i--) { const j = rand(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }

  const empty5 = () => [[], [], [], [], []];
  function deal(s, starter, rand) {
    const d = shuffled(rand);
    s.hands = [d.splice(0, HAND), d.splice(0, HAND)];
    s.deck = d;
    s.exp = [empty5(), empty5()];
    s.disc = empty5();
    s.turn = starter;
    s.phase = 'play';
    s.last = null;
  }
  function newMatch(rounds = 3, rand = randomInt, v = 1) {
    const s = { v, rounds, round: 1, totals: [[], []] };
    deal(s, rand(2), rand);
    return s;
  }

  function canPlay(route, id) {
    if (!route.length) return true;
    const top = valueOf(route[route.length - 1]), v = valueOf(id);
    return v > top || (v === 0 && top === 0);
  }
  function scoreRoute(route) {
    if (!route.length) return 0;
    const bounties = route.filter(c => valueOf(c) === 0).length;
    const sum = route.reduce((a, c) => a + valueOf(c), 0);
    return (sum - COST) * (1 + bounties) + (route.length >= BONUS_AT ? BONUS : 0);
  }
  const scoreAll = routes => routes.reduce((a, r) => a + scoreRoute(r), 0);
  const sum = a => a.reduce((x, y) => x + y, 0);

  // 動作 = { card, to: 'play' | 'discard', draw: 'deck' | 0–4 }。合法就改 s 並回傳 null，否則回傳原因的代號（文字在 text.js 的 errors）且不改動
  function act(s, p, a) {
    if (s.phase !== 'play') return 'over';
    if (s.turn !== p) return 'turn';
    if (!a || !isCard(a.card) || !s.hands[p].includes(a.card)) return 'card';
    const c = colorOf(a.card);
    if (a.to !== 'play' && a.to !== 'discard') return 'move';
    if (a.to === 'play' && !canPlay(s.exp[p][c], a.card)) return 'low';
    if (a.draw !== 'deck') {
      if (!Number.isInteger(a.draw) || a.draw < 0 || a.draw > 4) return 'move';
      if (a.to === 'discard' && a.draw === c) return 'back';
      if (!s.disc[a.draw].length) return 'empty';
    } else if (!s.deck.length) return 'deck';

    s.hands[p].splice(s.hands[p].indexOf(a.card), 1);
    (a.to === 'play' ? s.exp[p][c] : s.disc[c]).push(a.card);
    const got = a.draw === 'deck' ? s.deck.pop() : s.disc[a.draw].pop();
    s.hands[p].push(got);
    s.last = { p, card: a.card, to: a.to, draw: a.draw, got: a.draw === 'deck' ? null : got };
    s.turn = 1 - p;
    s.v++;
    if (!s.deck.length) {
      s.totals[0].push(scoreAll(s.exp[0]));
      s.totals[1].push(scoreAll(s.exp[1]));
      s.phase = s.round >= s.rounds ? 'matchEnd' : 'roundEnd';
    }
    return null;
  }

  // 下一局由總分高的人先走；平手就換人先走。整場結束後則重開一場
  function next(s, rand = randomInt) {
    if (s.phase === 'play') return 'playing';
    if (s.phase === 'matchEnd') { Object.assign(s, newMatch(s.rounds, rand, s.v + 1)); return null; }
    const a = sum(s.totals[0]), b = sum(s.totals[1]);
    s.round++; s.v++;
    deal(s, a === b ? s.turn : a > b ? 0 : 1, rand);
    return null;
  }

  // 給玩家 p 看的內容：不含牌庫順序；對手的手牌打完這一局才給（結算時「亮牌」用）
  function view(s, p) {
    const o = 1 - p;
    return {
      v: s.v, rounds: s.rounds, round: s.round, phase: s.phase, myTurn: s.turn === p,
      deck: s.deck.length, hand: s.hands[p].slice(), oppHand: s.hands[o].length,
      exp: [s.exp[p], s.exp[o]], disc: s.disc, totals: [s.totals[p], s.totals[o]],
      last: s.last && { mine: s.last.p === p, card: s.last.card, to: s.last.to, draw: s.last.draw, got: s.last.got },
      ...(s.phase === 'play' ? {} : { oppCards: s.hands[o].slice() }),
    };
  }

  // 時間到時替玩家出的一手：丟掉已經放不進檔案的牌；都還能放，就丟數字最小的。再從牌庫抽一張
  function idle(v) {
    const cards = v.hand.slice().sort((a, b) => valueOf(a) - valueOf(b)), dead = cards.filter(c => !canPlay(v.exp[0][colorOf(c)], c));
    return { card: dead[0] ?? cards.find(valueOf) ?? cards[0], to: 'discard', draw: 'deck' };
  }

  return { idle, colorOf, valueOf, canPlay, scoreRoute, scoreAll, sum, newMatch, act, next, view };
});
