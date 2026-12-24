const test = require('node:test'), assert = require('node:assert');
const E = require('../engine.js');
const id = (c, v, n = 0) => c * 13 + (v ? v + 2 : n);

test('牌組：65 張，每個地點 3 張懸賞協議加 1–10', () => {
  for (let c = 0; c < 5; c++) {
    const vs = Array.from({ length: 13 }, (_, k) => E.valueOf(c * 13 + k));
    assert.deepEqual(vs, [0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  }
});
test('計分', () => {
  assert.equal(E.scoreRoute([]), 0);
  assert.equal(E.scoreRoute([id(0, 2)]), -18);
  assert.equal(E.scoreRoute([id(0, 0, 0)]), -40);
  assert.equal(E.scoreRoute([id(0, 0, 0), id(0, 0, 1), id(0, 0, 2)]), -80);
  assert.equal(E.scoreRoute([id(0, 0, 0), id(0, 10), ]), -20);
  const all = Array.from({ length: 13 }, (_, k) => k);
  assert.equal(E.scoreRoute(all), (55 - 20) * 4 + 20);
  assert.equal(E.scoreRoute(all.slice(3, 11)), 36 - 20 + 20); // 剛好 8 張有獎勵
  assert.equal(E.scoreRoute(all.slice(3, 10)), 28 - 20);      // 7 張沒有
});
test('出牌必須遞增，懸賞協議只能在數字前', () => {
  assert.ok(E.canPlay([id(1, 0, 0)], id(1, 0, 1)));
  assert.ok(E.canPlay([id(1, 0, 0)], id(1, 2)));
  assert.ok(!E.canPlay([id(1, 5)], id(1, 4)));
  assert.ok(!E.canPlay([id(1, 5)], id(1, 0, 0)));
});
test('違規動作被擋下且不改變狀態', () => {
  const s = E.newMatch(1), p = s.turn, before = JSON.stringify(s), card = s.hands[p][0];
  const bad = [
    [1 - p, { card: s.hands[1 - p][0], to: 'discard', draw: 'deck' }],
    [p, { card: s.hands[1 - p][0], to: 'discard', draw: 'deck' }],
    [p, { card, to: 'discard', draw: E.colorOf(card) }],
    [p, { card, to: 'play', draw: 2 }],
    [p, { card, to: 'x', draw: 'deck' }],
    [p, { card, to: 'play', draw: '__proto__' }],
    [p, null],
  ];
  for (const [who, a] of bad) assert.ok(E.act(s, who, a));
  assert.equal(JSON.stringify(s), before);
});
test('對手的手牌只在一局打完後才給，下一局又看不到', () => {
  const s = E.newMatch(3);
  while (s.phase === 'play') { for (const p of [0, 1]) assert.ok(!('oppCards' in E.view(s, p))); E.act(s, s.turn, E.idle(E.view(s, s.turn))); }
  for (const p of [0, 1]) assert.deepEqual(E.view(s, p).oppCards, s.hands[1 - p]);
  E.next(s); for (const p of [0, 1]) assert.ok(!('oppCards' in E.view(s, p)));
});
test('view 不洩漏對手手牌與牌庫', () => {
  const s = E.newMatch(3), v = E.view(s, 0), seen = JSON.stringify(v);
  assert.ok(!('hands' in v)); assert.equal(v.deck, 49); assert.equal(v.oppHand, 8);
  const shown = [...v.hand, ...v.exp.flat(2), ...v.disc.flat()];
  assert.ok(!s.hands[1].some(c => shown.includes(c)), seen);
});
test('隨機打 500 場三局制都能正常結束，牌數守恆', () => {
  for (let g = 0; g < 500; g++) {
    const s = E.newMatch(3); let n = 0;
    while (s.phase !== 'matchEnd') {
      if (s.phase === 'roundEnd') { assert.equal(E.next(s), null); continue; }
      const p = s.turn, h = s.hands[p], card = h[Math.floor(Math.random() * 8)], c = E.colorOf(card);
      const to = E.canPlay(s.exp[p][c], card) && Math.random() < .6 ? 'play' : 'discard';
      const piles = [0, 1, 2, 3, 4].filter(i => s.disc[i].length && !(to === 'discard' && i === c));
      const draw = piles.length && Math.random() < .3 ? piles[0] : 'deck';
      assert.equal(E.act(s, p, { card, to, draw }), null);
      const all = [...s.deck, ...s.hands.flat(), ...s.exp.flat(2), ...s.disc.flat()];
      assert.equal(new Set(all).size, 65); assert.equal(all.length, 65);
      assert.ok(++n < 5000);
    }
    assert.equal(s.totals[0].length, 3);
    const v = s.v; E.next(s); assert.ok(s.v > v); assert.equal(s.round, 1);
  }
});
test('時間到自動出的一手一定合法：先丟放不進去的牌，再丟最小的', () => {
  const v = { hand: [id(0, 9), id(1, 3), id(2, 5), id(3, 0, 1)], exp: [[[], [], [id(2, 7)], [], []]] };
  assert.equal(E.idle(v).card, id(2, 5));
  v.exp[0][2] = []; assert.equal(E.idle(v).card, id(1, 3));
  v.hand = [id(3, 0, 1), id(3, 0, 2)]; assert.ok(v.hand.includes(E.idle(v).card));
  for (let k = 0; k < 50; k++) { const s = E.newMatch(3); while (s.phase !== 'matchEnd') if (s.phase === 'play') assert.equal(E.act(s, s.turn, E.idle(E.view(s, s.turn))), null); else E.next(s); }
});
