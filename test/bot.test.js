const test = require('node:test'), assert = require('node:assert');
const E = require('../engine.js'), B = require('../bot.js');

function round(levels, opt = {}) {
  const s = E.newMatch(1), known = [[], []];
  while (s.phase === 'play') {
    const p = s.turn, v = E.view(s, p), before = JSON.stringify(v);
    if (s.last) known[p] = B.remember(known[p], s.last);
    assert.ok(known[p].every(i => s.hands[1 - p].includes(i)), '記得的牌一定還在對手手上');
    const a = B.pick(v, levels[p], { known: known[p], ...opt });
    assert.equal(JSON.stringify(v), before, '思考時不能改動牌局');
    assert.equal(E.act(s, p, a), null);
  }
  return [s.totals[0][0], s.totals[1][0]];
}
test('簡單與普通：每一步都合法，而且普通明顯比較強', () => {
  let win = 0;
  for (let g = 0; g < 600; g++) { const [a, b] = round([1, 0]); win += a > b ? 1 : a === b ? 0.5 : 0; }
  assert.ok(win / 600 > 0.7, '普通對簡單勝率 ' + win / 600);
});
test('困難：每一步都合法', () => { for (let g = 0; g < 8; g++) round([2, 1], { rounds: 25 }); });
test('地獄：每一步都合法，而且穩贏簡單', () => {
  let win = 0;
  for (let g = 0; g < 16; g++) { const [a, b] = round([3, 0], { rounds: 75 }); win += a > b; }
  assert.ok(win >= 12, '地獄對簡單 16 局贏 ' + win);
});
test('think 分段計算也會回傳合法動作', async () => {
  const s = E.newMatch(1);
  for (let k = 0; k < 6; k++) assert.equal(E.act(s, s.turn, await B.think(E.view(s, s.turn), k % 4, [], 60)), null);
});
