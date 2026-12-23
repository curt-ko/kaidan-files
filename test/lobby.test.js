const test = require('node:test'), assert = require('node:assert'), Lobby = require('../lobby.js');
// 模擬 n 個人在同一個頻道；lose 決定哪些訊息會不見
function world(n, { lose = () => false, seed = 1 } = {}) {
  let t = 1e6, s = seed, k = 0;
  const rand = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, all = [], queue = [];
  const add = (id = (0x10000000 + Math.floor(rand() * 0xe0000000)).toString(16)) => {
    const me = { id, room: null, changes: 0 };
    me.lobby = Lobby.make({ now: () => t, rand, newId: () => (0x10000000 + Math.floor(rand() * 0xe0000000)).toString(16), newCode: () => 'ABCD' + '23456789'[k >> 3 & 7] + '23456789'[k++ & 7],
      send: m => queue.push({ ...m, from: id }), onChange: () => me.changes++, onMatch: r => { me.room = r; } });
    all.push(me); return me;
  };
  for (let i = 0; i < n; i++) add();
  const flush = () => { for (let i = 0; queue.length && i < 1e5; i++) { const m = queue.shift(); api.count?.(m); for (const p of all) if (!p.gone && p.id !== m.from && !lose(m, p, rand)) p.lobby.hear(JSON.parse(JSON.stringify(m))); } };
  const api = { all, add, flush, run(sec) { for (let i = 0; i < sec; i++) { t += 1000; for (const p of all) if (!p.gone) p.lobby.tick(); flush(); } } };
  return api;
}
test('人數：後來的人幾秒內就知道有幾個人在線', () => {
  const w = world(5); w.all.forEach(p => p.lobby.join()); w.run(4);
  const late = w.add(); late.lobby.join(); w.run(4);
  assert.deepEqual(w.all.map(p => p.lobby.count), Array(6).fill(6));
});
test('人數：關掉的人會消失，切到背景的馬上不算，回來再算', () => {
  const w = world(3); w.all.forEach(p => p.lobby.join()); w.run(4);
  w.all[0].lobby.sleep(); w.flush(); assert.equal(w.all[1].lobby.count, 2);
  w.all[0].lobby.join(); w.run(3); assert.equal(w.all[1].lobby.count, 3); assert.equal(w.all[0].lobby.count, 3);
  w.all[2].gone = true; w.run(70); assert.equal(w.all[1].lobby.count, 2);
  w.run(600); assert.equal(w.all[1].lobby.count, 2);
});
test('配對：兩個人進同一間房，一個房主一個客人，局數取少的', () => {
  const w = world(2); w.all.forEach(p => p.lobby.join()); w.all[0].lobby.seek(3); w.run(1); w.all[1].lobby.seek(1); w.run(4);
  const [a, b] = w.all.map(p => p.room);
  assert.deepEqual([a.role, b.role].sort(), ['guest', 'host']); assert.equal(a.code, b.code);
  assert.equal(a.other, b.id); assert.equal(b.other, a.id); assert.deepEqual([a.rounds, b.rounds], [1, 1]);
  assert.equal(w.all[0].lobby.waiting, 0);
});
test('配對：很多人同時等，兩兩成對，沒有人被重複配', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const w = world(9, { seed }); w.all.forEach(p => p.lobby.join()); w.all.forEach(p => p.lobby.seek(3)); w.run(40);
    const rooms = w.all.filter(p => p.room), codes = new Map();
    for (const p of rooms) codes.set(p.room.code, [...(codes.get(p.room.code) || []), p.room.role]);
    assert.equal(rooms.length, 8, '種子 ' + seed);
    for (const r of codes.values()) assert.deepEqual(r.sort(), ['guest', 'host']);
  }
});
test('人數：人很多時，剛來的人馬上看到差不多的人數，也不會大家一起回報', () => {
  const w = world(120); w.all.forEach(p => p.lobby.join()); w.run(90);
  const late = w.add(); let said = 0; w.count = m => { if (m.t === 'on') said++; };
  late.lobby.join(); w.run(5);
  assert.ok(late.lobby.count >= 115 && late.lobby.count <= 125, '看到 ' + late.lobby.count); assert.ok(said < 30, '回報 ' + said);
  late.lobby.hear({ from: 'abcdef12', t: 'on', ttl: 60, n: 4999 }); assert.ok(late.lobby.count < 130, '一個人亂報沒有用');
});
test('配對：六十人同時按，很快就全部配完', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const w = world(60, { seed }); w.all.forEach(p => p.lobby.join()); w.run(3); w.all.forEach(p => p.lobby.seek(3)); w.run(12);
    assert.equal(w.all.filter(p => p.room).length, 60, '種子 ' + seed);
  }
});
test('配對：訊息掉三成還是配得到', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const w = world(2, { seed, lose: (m, p, rand) => m.t !== 'go' && rand() < .3 }); // 最後的確認沒送到時，由首頁的 15 秒重找處理
    w.all.forEach(p => p.lobby.join()); w.all.forEach(p => p.lobby.seek(3)); w.run(60);
    assert.ok(w.all.every(p => p.room), '種子 ' + seed);
  }
});
test('配對：取消後不會再被配到；亂來的訊息不會出錯', () => {
  const w = world(2), [a, b] = w.all; a.lobby.join(); b.lobby.join(); a.lobby.seek(3); w.run(1); a.lobby.cancel(); w.flush(); b.lobby.seek(3); w.run(20);
  assert.equal(a.room, null); assert.equal(b.room, null); assert.equal(b.lobby.waiting, 1);
  for (const m of [null, {}, { from: 1 }, { from: 'zz', t: 'on' }, { from: 'abcdef12', t: 'seek', id: '<b>' }, { from: 'abcdef12', t: 'on', ttl: 1e99 }, { from: 'abcdef12', t: 'pair', id: '00000000', for: 'x', code: '<img>' }]) b.lobby.hear(m);
  assert.equal(b.room, null);
});
