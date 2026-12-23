const test = require('node:test'), assert = require('node:assert'), E = require('../engine.js'), Bot = require('../bot.js'), Rec = require('../record.js');
const seeded = s => n => (s = (s * 1103515245 + 12345) % 2147483648) % n;
// 打完一整場，把每一步的畫面交給 see
function match(rounds, see, seed = 5) {
  const rand = seeded(seed), g = E.newMatch(rounds, rand); see(g);
  for (;;) {
    while (g.phase === 'play') { E.act(g, g.turn, Bot.pick(E.view(g, g.turn), 0, { rnd: () => rand(1e6) / 1e6 })); see(g); }
    if (g.phase === 'matchEnd') return g;
    E.next(g, rand); see(g);
  }
}
// 只靠紀錄把每一局重打一遍，分數要一樣
function replay(rec) {
  rec.games.forEach((r, i) => {
    const s = { v: 1, rounds: 1, round: 1, totals: [[], []], hands: [r.h.slice(), r.o.slice()], deck: r.m.filter(m => m[3] === 5).map(m => m[4]).reverse(), exp: [[], [], [], [], []].map(() => []) && [0, 1].map(() => [[], [], [], [], []]), disc: [[], [], [], [], []], turn: r.first, phase: 'play', last: null };
    for (const [p, card, play, draw, got] of r.m) {
      assert.equal(E.act(s, p, { card, to: play ? 'play' : 'discard', draw: draw === 5 ? 'deck' : draw }), null);
      assert.ok(s.hands[p].includes(got));
    }
    assert.deepEqual(s.totals.map(t => t[0]), rec.totals.map(t => t[i]));
  });
}
test('紀錄：跟電腦玩的整場可以從紀錄完整重打，分數一致', () => {
  for (const rounds of [1, 3]) {
    let rec = null; const g = match(rounds, s => { rec = Rec.note(rec, E.view(s, 0), s, { level: 3 }); rec = Rec.note(JSON.parse(JSON.stringify(rec)), E.view(s, 0), s, { level: 3 }); });
    assert.ok(rec.done && !rec.gap && !rec.hand); assert.equal(rec.games.length, rounds); assert.equal(rec.level, 3);
    assert.deepEqual(rec.totals, g.totals); replay(rec);
  }
});
test('紀錄：連線時只記自己看得到的，兩邊的每一手對得起來', () => {
  const recs = [null, null]; match(3, s => [0, 1].forEach(p => { recs[p] = Rec.note(recs[p], E.view(s, p), null, { opp: 'x' }); }));
  recs[0].games.forEach((a, i) => {
    const b = recs[1].games[i]; assert.equal(a.o, null); assert.equal(a.first, 1 - b.first); assert.equal(a.m.length, b.m.length);
    a.m.forEach((m, j) => {
      const n = b.m[j]; assert.deepEqual(m.slice(1, 4), n.slice(1, 4)); assert.equal(m[0], 1 - n[0]);
      if (m[3] === 5) { assert.equal(m[0] ? m[4] : n[4], null); assert.notEqual(m[0] ? n[4] : m[4], null); } else assert.equal(m[4], n[4]);
    });
  });
});
test('紀錄：漏掉一手會標記，中途才開始的不記，再來一場是新的紀錄', () => {
  let rec = null, n = 0; const seen = []; match(1, s => { n++; seen.push(E.view(s, 0)); if (n !== 10) rec = Rec.note(rec, E.view(s, 0), null, {}); });
  assert.ok(rec.gap && rec.done);
  assert.equal(Rec.note(null, seen[5], null, {}), null);
  const g = E.newMatch(1, seeded(9), 200), next = Rec.note(rec, E.view(g, 0), g, {}); assert.ok(!next.done && !next.gap); assert.notEqual(next, rec);
});
test('紀錄：清單只留最近的', () => {
  let list = null; for (let i = 0; i < Rec.KEEP + 5; i++) list = Rec.add(list, { i });
  assert.equal(list.length, Rec.KEEP); assert.equal(list[0].i, Rec.KEEP + 4); assert.deepEqual(Rec.add('壞掉的資料', { i: 1 }), [{ i: 1 }]);
});
