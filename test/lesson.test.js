const test = require('node:test'), assert = require('node:assert');
const E = require('../engine.js'), L = require('../lesson.js');
const all = s => [...s.hands.flat(), ...s.deck, ...s.exp.flat(2), ...s.disc.flat()].sort((a, b) => a - b);
const full = Array.from({ length: 65 }, (_, i) => i);

test('教學：從頭到尾每一步都合法，分數和說明一致', () => {
  let s = L.start(); const seen = [];
  assert.deepEqual(all(s), full);
  for (const t of L.STEPS) {
    if (t.jump) { assert.equal(s.phase, 'play'); s = t.jump(); assert.deepEqual(all(s), full); assert.deepEqual(s.hands.map(h => h.length), [8, 8]); }
    if (t.move) { assert.equal(t.text.length, 3); assert.equal(E.act(s, 0, t.move), null); }
    if (t.opp) assert.equal(E.act(s, 1, t.opp), null);
    if (t.say?.includes('−16')) { assert.equal(E.scoreRoute(s.exp[0][2]), -16); assert.ok(s.hands[0].includes(2 * 13 + 4), '抽到廣播 2'); }
    if (t.say?.includes('−15')) assert.equal(E.scoreRoute(s.exp[1][3]), -15);
    if (t.say?.includes('−40')) assert.equal(E.scoreRoute(s.exp[0][4]), -40);
    if (t.say?.includes('只剩 2 張')) assert.equal(s.deck.length, 2);
    seen.push(s.phase);
  }
  assert.equal(s.phase, 'matchEnd'); assert.equal(seen.indexOf('matchEnd'), seen.length - 1);
  assert.deepEqual([E.scoreRoute(s.exp[0][2]), E.scoreRoute(s.exp[0][4])], [10, 26]);
  assert.deepEqual(s.totals, [[36], [17]]);
});
