const test = require('node:test'), assert = require('node:assert');
const E = require('../engine.js'), L = require('../lesson.js');
const all = s => [...s.hands.flat(), ...s.deck, ...s.exp.flat(2), ...s.disc.flat()].sort((a, b) => a - b);
const full = Array.from({ length: 65 }, (_, i) => i);

test('教學：從頭到尾每一步都合法，分數和說明一致', () => {
  let s = L.start(), told = 0; const seen = [];
  assert.deepEqual(all(s), full);
  for (const t of L.STEPS) {
    if (t.jump) { assert.equal(s.phase, 'play'); s = t.jump(); assert.deepEqual(all(s), full); assert.deepEqual(s.hands.map(h => h.length), [8, 8]); }
    if (t.move) { assert.equal(t.text.length, 3); assert.equal(E.act(s, 0, t.move), null); }
    if (t.opp) assert.equal(E.act(s, 1, t.opp), null);
    const says = (zh, en) => { const has = [zh, en].map((x, i) => !!t.say?.[i].includes(x)); assert.equal(has[0], has[1], `中英文不一致：${zh}`); return has[0] && ++told; };
    if (says('−16', '−16')) { assert.equal(E.scoreRoute(s.exp[0][2]), -16); assert.ok(s.hands[0].includes(2 * 13 + 4), '抽到廣播 2'); }
    if (says('−15', '−15')) assert.equal(E.scoreRoute(s.exp[1][3]), -15);
    if (says('−40', '−40')) assert.equal(E.scoreRoute(s.exp[0][4]), -40);
    if (says('只剩 2 張', 'Only 2 cards left')) assert.equal(s.deck.length, 2);
    seen.push(s.phase);
  }
  assert.equal(told, 4);
  assert.equal(s.phase, 'matchEnd'); assert.equal(seen.indexOf('matchEnd'), seen.length - 1);
  assert.deepEqual([E.scoreRoute(s.exp[0][2]), E.scoreRoute(s.exp[0][4])], [10, 26]);
  assert.deepEqual(s.totals, [[36], [17]]);
});
