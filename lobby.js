// 線上人數與隨機配對。大家在同一個公開頻道報到，沒有伺服器：
// 聽得到幾個人就是幾個人在線；剛來的人還沒聽完一輪，先用別人報的人數。
// 等對手的人照編號排好，兩個兩個一組，前面的當房主，把新房號交給後面的。
// 邀請（pair）、答應（ok）、確認（go）三步都說完才進房，不會有人進了房間卻沒有對手。
// 這些話大家都聽得到，正在談的人就先跳過，才不會全擠去找同一個人。
// 這裡只管規則，不碰網路與時鐘：send 送訊息、hear 收訊息、tick 每秒叫一次。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Lobby = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const BEAT = 25000, PER = 500, FEW = 4, CALL = 2500, CALLPER = 100, OFFER = 3000, SKIP = 10000, MAX = 5000;
  const isId = x => typeof x === 'string' && /^[0-9a-f]{8,32}$/.test(x);

  // onChange()：人數變了；onMatch({ role, code, id, other, rounds })：配對成功
  function make({ send, newId, newCode, onChange, onMatch, now = Date.now, rand = Math.random }) {
    const here = new Map(), want = new Map(), busy = new Map(); // 誰在線、誰在等對手、誰正在談 → 到期時間
    let heard = [], heardFrom = 0, heardTill = 0; // 剛來時別人報的人數
    let last = null; // 剛談成的那一位：確認可能沒送到，對方再問就再說一次
    let mine = null, on = false, awake = true, beatAt = 0, replyAt = 0, shown = '';
    const count = () => {
      const n = heard.length && now() < heardTill ? heard.slice().sort((a, b) => a - b)[heard.length >> 1] : 0; // 取中間的，一個人亂報沒有用
      return Math.max(1 + here.size, n);
    };
    const every = () => Math.max(BEAT, count() * PER); // 人越多報到越稀疏，整個頻道每秒最多兩則
    const calls = () => Math.max(CALL, want.size * CALLPER);
    const keep = (map, k, v) => { if (map.has(k) || map.size < MAX) map.set(k, v); };
    const waiting = () => want.size + (mine ? 1 : 0);
    const told = () => { const s = count() + '/' + waiting(); if (s !== shown) { shown = s; onChange(); } };
    function beat(t = 'on') { beatAt = now() + every() * (.8 + .2 * rand()); replyAt = 0; send({ t, ttl: Math.ceil(every() * 2.4 / 1000), n: count() }); }
    function call() { mine.called = now(); send({ t: 'seek', id: mine.id, rounds: mine.rounds }); }
    // 換我邀請嗎？照編號排好，單數位邀請下一位；等太久沒人來邀，就自己找一個
    function pick(t = now()) {
      if (!on || !mine || mine.deal) return;
      const free = m => !((busy.get(m) || 0) > t) && !((mine.skip.get(m) || 0) > t);
      const line = [...want.keys()].filter(free); if (!line.length) return;
      line.push(mine.id); line.sort();
      const i = line.indexOf(mine.id), to = i % 2 === 0 ? line[i + 1] : t - mine.idle >= OFFER ? line[i - 1] : 0;
      if (!to) return;
      mine.deal = { host: true, to, code: newCode(), until: t + OFFER }; mine.asked.set(mine.deal.code, to);
      send({ t: 'pair', id: mine.id, for: to, code: mine.deal.code, rounds: mine.rounds });
    }
    const drop = () => { mine.deal = null; mine.idle = now(); };
    const say = () => send({ t: 'ok', id: mine.id, for: mine.deal.to, code: mine.deal.code, rounds: mine.rounds });
    function matched(role, m, code, rounds) {
      const { id } = mine; rounds = Math.min(mine.rounds, rounds === 1 ? 1 : 3); // 局數不同，就打少的那一種
      mine = null; want.delete(m.id); told(); onMatch({ role, code, id, other: m.id, rounds });
    }
    return {
      get count() { return count(); },
      get waiting() { return waiting(); },
      get seeking() { return !!mine; },
      // 剛連上，或從背景回來：請大家報到
      join() { on = awake = true; heard = []; heardFrom = now(); heardTill = heardFrom + BEAT * 1.2; beat('hi'); if (mine) call(); },
      // 切到背景就不算在線；正在等對手的話繼續等
      sleep() { if (mine) return; awake = false; if (on) send({ t: 'off' }); },
      seek(rounds) { mine = { id: newId(), rounds: rounds === 1 ? 1 : 3, called: 0, idle: now(), deal: null, asked: new Map(), said: new Map(), skip: new Map() }; if (on) call(); pick(); told(); },
      cancel() { if (!mine) return; if (on) send({ t: 'quit', id: mine.id }); mine = null; told(); },
      tick() {
        const t = now();
        for (const [k, until] of here) if (until <= t) here.delete(k);
        for (const [k, until] of want) if (until <= t) want.delete(k);
        for (const [k, until] of busy) if (until <= t) busy.delete(k);
        if (on && (awake || mine) && (t >= beatAt || (replyAt && t >= replyAt))) beat();
        if (on && mine) {
          if (mine.deal && t >= mine.deal.until) { mine.skip.set(mine.deal.to, t + SKIP); drop(); }
          if (mine.deal && !mine.deal.host) say(); // 還沒等到確認，再答應一次
          if (t - mine.called >= calls()) call();
          pick(t);
        }
        told();
      },
      hear(m) {
        if (!m || !isId(m.from)) return;
        const t = now();
        if (m.t === 'off') { here.delete(m.from); heard = heard.map(n => n - 1); return told(); }
        if (m.t === 'quit') { want.delete(m.id); if (mine?.deal?.to === m.id) drop(); return told(); }
        if (m.t === 'on' || m.t === 'hi') {
          const fresh = !here.has(m.from);
          keep(here, m.from, t + Math.min(3600, Math.max(10, +m.ttl || 60)) * 1000);
          if (m.t === 'hi') { if (fresh) heard = heard.map(n => n + 1); }
          else if (t < heardTill && m.n >= 1 && m.n <= MAX) {
            heard.push(Math.floor(m.n)); if (heard.length > 9) heard.shift();
            heardTill = heardFrom + every() * 1.2; // 聽完整整一輪，才改用自己數的
          }
          // 有人剛來：幾個人回報就夠，回報裡有人數；人多時本來就一直有人在報到，回的人再少一點
          if (m.t === 'hi' && awake && !replyAt && rand() < (count() < 200 ? FEW : FEW / 2) / here.size) replyAt = t + 1 + rand() * 1500;
          return told();
        }
        if (!isId(m.id)) return;
        if (m.t === 'seek') {
          const fresh = !want.has(m.id), till = t + 3.6 * calls();
          keep(here, m.from, Math.max(here.get(m.from) || 0, till));
          keep(want, m.id, till); told();
          if (!mine || m.id === mine.id) return;
          if (fresh && want.size < 4 && t - mine.called >= 500) call(); // 讓剛來的人也聽到我
          if (want.size < 3) pick(t); // 人少馬上邀；人多等下一秒，先聽清楚有誰
          return;
        }
        if (!isId(m.for)) return;
        if (m.t === 'pair' || m.t === 'ok') { busy.set(m.id, t + OFFER); busy.set(m.for, t + OFFER); }
        if (m.t === 'go') { want.delete(m.id); if (m.for !== mine?.id) want.delete(m.for); told(); }
        if (last && m.t === 'ok' && m.for === last.id && m.id === last.to && t < last.until) return send(last.go);
        if (!mine) return;
        const deal = mine.deal, same = deal?.to === m.id;
        if (m.for !== mine.id) { if (same) { drop(); pick(t); } return; } // 我找的人已經在跟別人談
        if (m.t === 'pair' && (!deal || (same && deal.host && m.id < mine.id)) && /^[2-9A-HJ-NP-Z]{6}$/.test(m.code)) {
          mine.deal = { host: false, to: m.id, code: m.code, until: t + OFFER }; mine.said.set(m.code, { to: m.id, rounds: m.rounds }); return say();
        }
        // 答應來晚了也算數，只要我還沒跟別人談
        if (m.t === 'ok' && mine.asked.get(m.code) === m.id && (!deal || (same && deal.host && deal.code === m.code))) {
          last = { id: mine.id, to: m.id, until: t + SKIP, go: { t: 'go', id: mine.id, for: m.id, code: m.code } };
          send(last.go); return matched('host', m, m.code, m.rounds);
        }
        // 對方確認了就是談成：就算我剛好等不及、改找別人了也照算，不讓他一個人等
        const yes = m.t === 'go' && mine.said.get(m.code);
        if (yes && yes.to === m.id) return matched('guest', m, m.code, yes.rounds);
      },
    };
  }
  return { make };
});
