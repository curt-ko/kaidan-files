// 流量統計：只送「來了一次」「開了一場」「打完一場」這種次數給 GoatCounter，不用 cookie、不留識別碼。
// 房號是連線的鑰匙，名字是私人的，所以網址和房間資料一律不送，只送下面寫死的名稱。
// CODE 是 GoatCounter 的網站代號（代號.goatcounter.com），留空就完全不送。
(function () {
  const CODE = 'kaidan-files', HOST = 'www.kaidan-files.com', OFF = 'kaidan.nocount';
  const NAMES = {
    learn: '新手教學', easy: '電腦：簡單', normal: '電腦：普通', hard: '電腦：困難', hell: '電腦：地獄', friend: '跟朋友', random: '隨機配對',
  };
  // 站長開一次 網址/#nocount，這台裝置就不列入統計；再開一次恢復
  let flipped = null;
  try {
    if (location.hash === '#nocount') {
      flipped = !localStorage.getItem(OFF);
      if (flipped) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF);
      history.replaceState(null, '', location.pathname + location.search);
    }
  } catch {}
  const mute = () => { try { return !!localStorage.getItem(OFF); } catch { return false; } };
  const live = () => CODE && location.hostname === HOST && !navigator.webdriver && !mute();
  function send(q) {
    if (!live()) return;
    const u = new URL(`https://${CODE}.goatcounter.com/count`);
    for (const k in q) u.searchParams.set(k, q[k]);
    u.searchParams.set('rnd', Math.random().toString(36).slice(2, 7));
    try { navigator.sendBeacon(u); } catch {}
  }
  // 從哪個網站來的，只留網域
  // 從分享戰績的網址（s/）進來時會先轉到首頁，真正的來源由那一頁記在 kaidan.from
  const from = () => { try { let h = new URL(document.referrer).hostname; if (h.endsWith('kaidan-files.com')) { h = sessionStorage.getItem('kaidan.from') || ''; sessionStorage.removeItem('kaidan.from'); } return h.endsWith('kaidan-files.com') ? '' : h; } catch { return ''; } };
  function visit() { send({ p: '/', t: '怪談檔案調查', r: from(), s: screen.width }); }
  if (document.visibilityState === 'visible') visit();
  else document.addEventListener('visibilitychange', function f() { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', f); visit(); } });

  const kind = s => s.lesson ? 'learn' : s.role === 'solo' ? ['easy', 'normal', 'hard', 'hell'][s.level] : s.random ? 'random' : 'friend';
  const event = (what, word, k) => NAMES[k] && send({ p: `${what}-${k}`, t: `${word}｜${NAMES[k]}`, e: 'true', ns: 'true', s: screen.width });
  // s 是這一場（會存起來，重新整理不會重算），v 是目前的牌局。兩個人連線只由房主算一次
  function game(s, v) {
    if (s.role === 'guest') return;
    if (v.phase === 'play' && !s.counted) { s.counted = true; if (v.round === 1 && !v.last) event('start', '開始', kind(s)); }
    if (v.phase === 'matchEnd' && s.counted) { s.counted = false; event('done', '打完', kind(s)); }
  }
  window.Stats = { game, flipped };
})();
