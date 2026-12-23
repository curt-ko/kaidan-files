// 新手教學：一局排好的牌。每一步寫好要說什麼、亮哪裡、要玩家做什麼；畫面由 app.js 負責。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./engine.js'));
  else root.Lesson = make(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  // 地點：0 地下鐵（青綠）、1 廢棄醫院（骨白）、2 深夜廣播（紫）、3 山林禁區（赭黃）、4 舊戲院（酒紅）；數字 0 = 懸賞協議
  const id = (c, v) => c * 13 + (v ? v + 2 : 0);
  const [SUB, HOS, RAD, WOOD, FILM] = [0, 1, 2, 3, 4];
  const ids = (c, ...v) => v.map(x => id(c, x));

  function table(hands, exp, deck) {
    const used = new Set([...hands.flat(), ...exp.flat(2), ...deck]), rest = [];
    for (let i = 0; i < 65; i++) if (!used.has(i)) rest.push(i);
    return { s: { v: 1, rounds: 1, round: 1, totals: [[], []], hands: hands.map(h => h.slice()), deck: deck.slice(), exp, disc: [[], [], [], [], []], turn: 0, phase: 'play', last: null }, rest };
  }
  // 開局：牌庫由後往前抽，最後六張依序是玩家與對手會抽到的牌
  function start() {
    const next = [id(RAD, 2), id(HOS, 10), id(SUB, 5), id(FILM, 8), id(SUB, 3), id(FILM, 9)];
    const { s, rest } = table([
      [...ids(RAD, 4, 9, 10), ...ids(FILM, 0, 6), id(SUB, 1), id(WOOD, 3), id(HOS, 2)],
      [id(RAD, 7), ...ids(WOOD, 5, 6, 8, 10), ...ids(HOS, 3, 6, 9)],
    ], [[[], [], [], [], []], [[], [], [], [], []]], next);
    s.deck = [...rest, ...next.reverse()];
    return s;
  }
  // 快轉後：牌庫剩兩張
  function late() {
    const { s, rest } = table([
      [id(FILM, 10), ...ids(SUB, 1, 4, 7), ...ids(HOS, 2, 5), id(RAD, 2), id(WOOD, 3)],
      [id(HOS, 10), ...ids(SUB, 3, 5, 8), ...ids(RAD, 3, 5), id(WOOD, 1), id(FILM, 3)],
    ], [
      [[], [], ids(RAD, 4, 7, 9, 10), [], ids(FILM, 0, 6, 8, 9)],
      [[], ids(HOS, 3, 6, 9), [], ids(WOOD, 5, 6, 8, 10), []],
    ], [id(SUB, 10), id(SUB, 9)]);
    for (const i of rest) s.disc[E.colorOf(i)].push(i);
    s.v = 100;
    return s;
  }

  const hand = c => `[data-card="${c}"]`, lane = c => `[data-play="${c}"]`, pile = c => `[data-pile="${c}"]`;
  // say：說明，按「下一步」繼續。move：玩家要做的動作，text 依序是選牌、出牌、抽牌三句話。opp：對手的動作。jump：換到另一個牌局
  // 每句話都是 [中文, 英文]
  const STEPS = [
    { say: ['<strong>歡迎，新來的調查員</strong>桌上有五個怪談地點，每個地點一種顏色。你要替它們建立檔案，最後<b>總分比對手高</b>就贏。',
      '<strong>Welcome, investigator</strong>There are five haunted places on the table, one color each. Build files on them. The <b>higher total</b> wins.'] },
    { say: ['<strong>這是你的手牌</strong>固定 8 張。牌的顏色代表地點，數字是 1 到 10。',
      '<strong>This is your hand</strong>You always hold 8 cards. The color is the place. Numbers run from 1 to 10.'], aim: '.hand' },
    { say: ['<strong>每回合只做兩件事</strong>先<b>出一張牌</b>，再<b>抽一張牌</b>。我們來試一次。',
      '<strong>Each turn has two steps</strong>First <b>play a card</b>, then <b>draw a card</b>. Let’s try it.'] },
    { move: { card: id(RAD, 4), to: 'play', draw: 'deck' }, text: [
      ['<strong>第一件事：出牌</strong>你有三張紫色的「深夜廣播」：4、9、10。點一下 <b>4</b>。',
        '<strong>Step one: play</strong>You have three purple Radio cards: 4, 9 and 10. Tap the <b>4</b>.'],
      ['點這一格，把它放進你的深夜廣播檔案。', 'Tap here to add it to your Radio file.'],
      ['<strong>第二件事：抽牌</strong>點「牌庫」，補回 8 張。', '<strong>Step two: draw</strong>Tap the deck to get back to 8 cards.']] },
    { say: ['<strong>分數變成 −16？</strong>別擔心。每開一份檔案都要先付 <b>20 分成本</b>，放進去的數字會慢慢賺回來：4 − 20 ＝ −16。',
      '<strong>A score of −16?</strong>Don’t worry. Opening a file <b>costs 20 points</b>, and the numbers you add earn it back: 4 − 20 = −16.'], aim: lane(RAD) },
    { say: ['<strong>數字只能越放越大</strong>你抽到廣播 2，可是檔案裡已經有 4，<b>2 就放不進去了</b>。跳號沒關係，但不能往回放。',
      '<strong>Numbers only go up</strong>You drew Radio 2, but your file already has a 4, so <b>the 2 no longer fits</b>. You can skip numbers, but never go back.'], aim: hand(id(RAD, 2)) },
    { opp: { card: id(RAD, 7), to: 'discard', draw: 'deck' } },
    { say: ['<strong>好機會！</strong>對手把廣播 7 丟進棄置區。每一疊<b>最上面那張</b>，兩個人都可以拿。',
      '<strong>A lucky break!</strong>Your opponent discarded Radio 7. Either player can take the <b>top card</b> of a discard pile.'], aim: pile(RAD) },
    { move: { card: id(HOS, 2), to: 'discard', draw: RAD }, text: [
      ['要先出牌才能抽牌。醫院 2 用不太到，點它。', 'You must play before you draw. Hospital 2 isn’t much use, so tap it.'],
      ['這次不放進檔案，改丟到<b>棄置區</b>。丟之前想一下：對手也拿得到。', 'Don’t add it to a file this time. Put it on the <b>discard pile</b>. Think first, though: your opponent can take it.'],
      ['抽牌不一定要抽牌庫。點<b>廣播 7</b>，把它拿走。', 'You don’t have to draw from the deck. Tap <b>Radio 7</b> to take it.']] },
    { opp: { card: id(WOOD, 5), to: 'play', draw: 'deck' } },
    { say: ['對手也開了一份檔案，一樣先付 20 分，所以是 −15。上半邊是對手的，下半邊是你的。',
      'Your opponent opened a file too and paid the same 20 points, so it’s at −15. Their files are at the top. Yours are at the bottom.'], aim: '.lane.opp:nth-child(4)' },
    { move: { card: id(RAD, 7), to: 'play', draw: 'deck' }, text: [
      ['把剛拿到的<b>廣播 7</b> 放進檔案。先放 7，後面的 9 和 10 才接得上。', 'Now play the <b>Radio 7</b> you took. Play it before the 9 and 10, or it won’t fit.'],
      ['點你的深夜廣播檔案。', 'Tap your Radio file.'],
      ['再抽一張牌。', 'Draw another card.']] },
    { opp: { card: id(WOOD, 6), to: 'play', draw: 'deck' } },
    { say: ['<strong>這張是「懸賞協議」</strong>它是加倍牌：先簽 1 張，那份檔案的分數就<b>變成 2 倍</b>，2 張是 3 倍，3 張是 4 倍。',
      '<strong>This card is a Pact</strong>It multiplies a file’s score. One Pact <b>doubles</b> it, two make it ×3, and three make it ×4.'], aim: hand(id(FILM, 0)) },
    { move: { card: id(FILM, 0), to: 'play', draw: 'deck' }, text: [
      ['懸賞協議要在<b>放數字之前</b>簽。你有好幾張酒紅色的「舊戲院」，值得賭一把。點它。', 'Pacts go in <b>before any number</b>. You hold several wine-red Theater cards, so it’s worth the risk. Tap it.'],
      ['點你的舊戲院檔案。', 'Tap your Theater file.'],
      ['抽一張牌。', 'Draw a card.']] },
    { say: ['<strong>注意，賠錢也會加倍</strong>成本 20 分變成 −40。同一個地點的大牌夠多，才適合簽。',
      '<strong>Losses are doubled too</strong>The 20-point cost is now −40. Only sign a Pact when you hold plenty of high cards for that place.'], aim: lane(FILM) },
    { say: ['接下來就是一直重複：出一張、抽一張。<br>我們<b>快轉</b>到這一局快結束的時候。',
      'From here it’s the same every turn: play one, draw one.<br>Let’s <b>skip ahead</b> to the end of the round.'], button: ['快轉', 'Skip ahead'] },
    { jump: late },
    { say: ['<strong>過了好幾回合</strong>廣播檔案是 4＋7＋9＋10 ＝ 30，扣掉成本 20，<b>賺了 10 分</b>。',
      '<strong>Several turns later</strong>Your Radio file is 4 + 7 + 9 + 10 = 30. Take away the 20-point cost and you’ve <b>earned 10</b>.'], aim: lane(RAD) },
    { say: ['<strong>牌庫只剩 2 張</strong>牌庫一抽完，這一局<b>立刻結束</b>。留在手上的牌不算分，所以別太晚才放。',
      '<strong>Only 2 cards left in the deck</strong>The round <b>ends at once</b> when it runs out. Cards still in your hand score nothing, so don’t hold them too long.'], aim: '#deck' },
    { move: { card: id(FILM, 10), to: 'play', draw: 'deck' }, text: [
      ['最後一次出牌！點<b>戲院 10</b>。', 'Your last play! Tap <b>Theater 10</b>.'],
      ['放進你的舊戲院檔案，分數會加倍。', 'Add it to your Theater file, where it counts double.'],
      ['抽一張牌，結束你的回合。', 'Draw a card to end your turn.']] },
    { opp: { card: id(HOS, 10), to: 'play', draw: 'deck' } },
  ];
  const SUMS = [['<b>深夜廣播</b>4＋7＋9＋10 ＝ 30，減 20，得 <b>10 分</b>', '<b>舊戲院</b>6＋8＋9＋10 ＝ 33，減 20 剩 13，懸賞協議加倍，得 <b>26 分</b>'],
    ['<b>Radio</b>4 + 7 + 9 + 10 = 30, minus 20 is <b>10 points</b>', '<b>Theater</b>6 + 8 + 9 + 10 = 33, minus 20 is 13, doubled by the Pact to <b>26 points</b>']];
  const TIPS = [['一個地點湊得到 20 分以上再開，不用五個都開。沒放牌的地點不扣分。', '一份檔案放到 8 張牌，再加 20 分。', '小的先放，大的後放。'],
    ['Open a file only if you can get past 20 points. Places with no cards cost nothing.', 'A file with 8 cards earns 20 more points.', 'Play low cards first and high cards last.']];
  return { start, late, STEPS, SUMS, TIPS };
});
