// 對局紀錄：邊打邊記，每打完一局就收進這台裝置的清單；同一場只佔一筆，打完下一局會更新。
// 一局 = { h: 我的起手, o: 對手起手（只有跟電腦玩才知道）, first: 誰先（0 我，1 對手）, m: 每一手 }
// 一手 = [誰, 出的牌, 1 放檔案／0 丟掉, 抽哪裡（5 是牌庫）, 抽到的牌（對手從牌庫抽的看不到，是 null）]
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Rec = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const KEEP = 30;
  // v：我看到的牌局；g：完整牌局（只有跟電腦玩才給）。同一個 v 來幾次都只記一次。
  // 沒看到開局（漏收第一個畫面、從第二局才開始記）或斷線漏掉幾手，照樣從看到的地方記起，並標上 gap
  function note(rec, v, g, about) {
    const start = !v.last && v.phase === 'play';
    const other = !rec || rec.v < v.v && (rec.done || v.round < rec.games.length); // 還沒記，或手上這份是上一場的
    if (v.phase === 'play' && (other || start && v.round === 1 && rec.v !== v.v)) {
      rec = { at: Date.now(), rounds: v.rounds, ...about, games: [], totals: [[], []], v: start ? v.v - 1 : v.v - 2 };
      if (v.round > 1) rec.gap = true;
    }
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
  // 只留已經打完的局；一局都還沒打完就是 null
  function closed(rec) {
    const n = rec?.totals?.[0]?.length; if (!n) return null;
    const { hand, v, kept, ...r } = rec;
    return { ...r, games: rec.games.slice(0, n) };
  }
  // 最新的放前面；at 相同就是同一場，換成新的
  const add = (list, rec) => [rec, ...(Array.isArray(list) ? list : []).filter(r => rec.at === undefined || r?.at !== rec.at)].slice(0, KEEP);
  return { note, closed, add, KEEP };
});
