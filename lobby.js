// 線上人數與隨機配對。大家在同一個公開頻道報到，沒有伺服器：
// 聽得到幾個人就是幾個人在線；兩個都在等的人，編號小的當房主，把新房號交給對方。
// 這裡只管規則，不碰網路與時鐘：send 送訊息、hear 收訊息、tick 每秒叫一次。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Lobby = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const BEAT = 25000, PER = 250, CALL = 2500, WAIT = 9000, OFFER = 4000, SKIP = 10000, MAX = 5000;
  const isId = x => typeof x === 'string' && /^[0-9a-f]{8,32}$/.test(x);

  // onChange()：人數變了；onMatch({ role, code, id, other, rounds })：配對成功
  function make({ send, newId, newCode, onChange, onMatch, now = Date.now, rand = Math.random }) {
    const here = new Map(), want = new Map(); // 誰在線、誰在等對手 → 到期時間
    let mine = null, on = false, awake = true, beatAt = 0, replyAt = 0, shown = '';
    const every = () => Math.max(BEAT, here.size * PER); // 人越多報到越稀疏，頻道才不會塞住
    const keep = (map, k, v) => { if (map.has(k) || map.size < MAX) map.set(k, v); };
    const waiting = () => want.size + (mine ? 1 : 0);
    const told = () => { const s = here.size + '/' + waiting(); if (s !== shown) { shown = s; onChange(); } };
    function beat(t = 'on') { beatAt = now() + every(); replyAt = 0; send({ t, ttl: Math.ceil(every() * 2.4 / 1000) }); }
    function call() { mine.called = now(); send({ t: 'seek', id: mine.id, rounds: mine.rounds }); }
    function matched(room) {
      const { id } = mine; mine = null; want.delete(room.other);
      send({ t: 'quit', id }); told(); onMatch({ ...room, id });
    }
    return {
      get count() { return 1 + here.size; },
      get waiting() { return waiting(); },
      get seeking() { return !!mine; },
      // 剛連上，或從背景回來：請大家報到
      join() { on = awake = true; beat('hi'); if (mine) call(); },
      // 切到背景就不算在線；正在等對手的話繼續等
      sleep() { if (mine) return; awake = false; if (on) send({ t: 'off' }); },
      seek(rounds) { mine = { id: newId(), rounds: rounds === 1 ? 1 : 3, called: 0, offer: null, skip: new Map() }; if (on) call(); told(); },
      cancel() { if (!mine) return; if (on) send({ t: 'quit', id: mine.id }); mine = null; told(); },
      tick() {
        const t = now();
        for (const [k, until] of here) if (until <= t) here.delete(k);
        for (const [k, until] of want) if (until <= t) want.delete(k);
        if (on && (awake || mine) && (t >= beatAt || (replyAt && t >= replyAt))) beat();
        if (on && mine) {
          if (mine.offer && t >= mine.offer.until) { mine.skip.set(mine.offer.to, t + SKIP); mine.offer = null; call(); }
          else if (!mine.offer && t - mine.called >= CALL) call();
        }
        told();
      },
      hear(m) {
        if (!m || !isId(m.from)) return;
        const t = now();
        if (m.t === 'off') { here.delete(m.from); return told(); }
        if (m.t === 'quit') { want.delete(m.id); return told(); }
        if (m.t === 'on' || m.t === 'hi') {
          keep(here, m.from, t + Math.min(3600, Math.max(10, +m.ttl || 60)) * 1000);
          // 有人剛來：錯開時間回報；人多時只要一部分人回，其他人等下一次報到
          if (m.t === 'hi' && awake && !replyAt && rand() < 40 / (here.size + 1)) replyAt = t + 1 + rand() * 1500;
          return told();
        }
        if (!isId(m.id)) return;
        if (m.t === 'seek') {
          keep(here, m.from, Math.max(here.get(m.from) || 0, t + WAIT));
          keep(want, m.id, t + WAIT); told();
          if (!mine || mine.offer || m.id === mine.id) return;
          if (mine.id > m.id) { if (t - mine.called >= 500) call(); return; } // 讓對方也聽到我，由對方提議
          if ((mine.skip.get(m.id) || 0) > t) return;
          // 兩人選的局數不同，就打少的那一種
          mine.offer = { to: m.id, code: newCode(), rounds: Math.min(mine.rounds, m.rounds === 1 ? 1 : 3), until: t + OFFER };
          return send({ t: 'pair', id: mine.id, for: m.id, code: mine.offer.code, rounds: mine.offer.rounds });
        }
        if (!mine || m.for !== mine.id) return;
        if (m.t === 'pair' && !mine.offer && m.id < mine.id && /^[2-9A-HJ-NP-Z]{6}$/.test(m.code)) {
          send({ t: 'ok', id: mine.id, for: m.id, code: m.code });
          return matched({ role: 'guest', code: m.code, other: m.id, rounds: m.rounds === 1 ? 1 : 3 });
        }
        if (m.t === 'ok' && mine.offer && m.id === mine.offer.to && m.code === mine.offer.code) {
          const { code, rounds } = mine.offer;
          return matched({ role: 'host', code, other: m.id, rounds });
        }
      },
    };
  }
  return { make };
});
