// 對局紀錄：邊打邊記，整場結束才收進這台裝置的清單。
// 一局 = { h: 我的起手, o: 對手起手（只有跟電腦玩才知道）, first: 誰先（0 我，1 對手）, m: 每一手 }
// 一手 = [誰, 出的牌, 1 放檔案／0 丟掉, 抽哪裡（5 是牌庫）, 抽到的牌（對手從牌庫抽的看不到，是 null）]
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Rec = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const KEEP = 30;
  // v：我看到的牌局；g：完整牌局（只有跟電腦玩才給）。同一個 v 來幾次都只記一次。
  // 中途才開始記的牌局不記（回傳 null），斷線漏掉幾手就標上 gap
  function note(rec, v, g, about) {
    const start = !v.last && v.phase === 'play';
    if (start && v.round === 1 && rec?.v !== v.v) rec = { at: Date.now(), rounds: v.rounds, ...about, games: [], totals: [[], []], v: v.v - 1 };
    if (!rec || rec.done || v.v <= rec.v) return rec || null;
    if (v.v !== rec.v + 1) rec.gap = true;
    while (rec.games.length < v.round) rec.games.push({ h: null, o: null, first: 0, m: [] });
    const now = rec.games[v.round - 1];
    if (start) Object.assign(now, { h: v.hand.slice(), o: g ? g.hands[1].slice() : null, first: v.myTurn ? 0 : 1 });
    else if (v.last) {
      const l = v.last, p = l.mine ? 0 : 1;
      const got = l.got ?? (g ? g.hands[p][g.hands[p].length - 1] : p || v.v !== rec.v + 1 ? null : v.hand.find(c => !rec.hand.includes(c)) ?? null);
      now.m.push([p, l.card, l.to === 'play' ? 1 : 0, l.draw === 'deck' ? 5 : l.draw, got]);
    }
    rec.v = v.v; rec.hand = v.hand.slice(); rec.totals = v.totals.map(t => t.slice());
    if (v.phase === 'matchEnd') { rec.done = true; delete rec.hand; }
    return rec;
  }
  const add = (list, rec) => [rec, ...(Array.isArray(list) ? list : [])].slice(0, KEEP);
  return { note, add, KEEP };
});
