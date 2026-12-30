// 畫面上所有的文字，每一項都是 [中文, 英文]。教學的句子在 lesson.js，寫法相同。
// 語言預設跟著系統；手動切換後記住，切回跟系統相同的語言就恢復自動。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else { root.Lang = make(); root.W = root.Lang.words; }
})(typeof self !== 'undefined' ? self : this, function () {
  const PAIRS = {
    title: ['怪談檔案調查', 'Kaidan Files'],
    motto: ['<span>兩名調查員，</span><span>五個不該去的地方</span>', '<span>Two investigators,</span> <span>five forbidden places</span>'],
    headline: ['怪談檔案調查｜雙人線上卡牌對戰桌遊', 'Kaidan Files | Two-player online card game'], // 首頁的分頁標題，也是搜尋結果的標題
    about: ['免費的雙人線上卡牌對戰遊戲，免下載、免註冊。調查五個怪談地點，比誰的檔案追得更深。可以跟情侶、朋友連線，也可以跟電腦玩。', 'A free two-player card game in your browser, no download needed. Investigate five haunted places and build the better case files. Play a friend online or the computer.'],
    guide: ['遊戲介紹與常見問題', 'About the game and FAQ'],
    other: ['EN', '中文'],
    switchTo: ['Switch to English', '切換成中文'],

    // 地點與牌
    places: [['地下鐵', '廢棄醫院', '深夜廣播', '山林禁區', '舊戲院'], ['Subway', 'Hospital', 'Radio', 'Woods', 'Theater']],
    pact: ['懸賞協議', 'Pact'],
    pactFace: ['懸賞', 'Pact'],
    pactMark: ['懸', 'P'],
    pactSeal: ['加倍', '×2'],

    // 電腦對手
    levels: [[
      { name: '簡單', who: '實習調查員', about: '剛學會規則，常常亂開檔案' },
      { name: '普通', who: '資深調查員', about: '會算成本，穩穩累積分數' },
      { name: '困難', who: '檔案室主任', about: '會推演幾十手，還會防你撿牌' },
      { name: '地獄', who: '無名調查員', about: '每一手都想好幾種結局' },
    ], [
      { name: 'Easy', who: 'Trainee', about: 'Still learning the ropes' },
      { name: 'Normal', who: 'Veteran', about: 'Counts the cost, builds steadily' },
      { name: 'Hard', who: 'Archivist', about: 'Plans ahead, guards its discards' },
      { name: 'Hell', who: 'Nameless', about: 'Weighs every ending' },
    ]],

    // 首頁
    investigator: ['調查員', 'Investigator'],
    yourName: ['調查員名字', 'Your name'],
    friendTab: ['跟人類玩', 'Online'],
    botTab: ['跟電腦玩', 'Computer'],
    friendHead: ['跟人類玩', 'Play a human'],
    botHead: ['跟電腦玩', 'Play the computer'],
    rules: ['規則', 'Rules'],
    learn: ['新手教學', 'Tutorial'],
    learnSub: ['第一次玩？跟著打一局就會', 'New? Learn as you play'],
    three: ['三局定勝負', '3 rounds'],
    one: ['只玩一局', '1 round'],
    withFriend: ['跟朋友玩', 'A friend'],
    withAnyone: ['跟線上的人玩', 'A stranger'],
    create: ['開新房間', 'Create a room'],
    random: ['隨機配對', 'Random match'],
    randomNow: ['有人在等對手', 'Match waiting'],
    friendCode: ['朋友給的房號', 'Room code'],
    join: ['加入', 'Join'],
    backTo: [c => `回到房間 ${c}`, c => `Back to ${c}`],
    invited: ['有人邀你進房', 'You’re invited to room'],
    joinInvite: ['加入調查', 'Join the case'],
    ownRoom: ['改成自己開房', 'Start my own room instead'],
    level: ['電腦強度', 'Difficulty'],
    start: ['開始調查', 'Start the case'],
    restart: ['重新開始', 'Start over'],
    resume: [n => `繼續第 ${n} 局`, n => `Resume round ${n}`],
    resumeLabel: [(l, n) => `繼續上次：${l}，第 ${n} 局`, (l, n) => `Resume: ${l}, round ${n}`],

    // 線上人數與隨機配對
    crowd: [n => `${n} 人在線`, n => `${n} online`],
    seeking: ['正在找對手', 'Finding an opponent'],
    seekNote: ['找到就會自動開始。每次出牌限時 10 秒；兩個人選的局數不同時，只打一局。', 'The game starts by itself. You get 10 seconds a turn. If you two picked different lengths, you play one round.'],
    seekAlone: ['目前沒有其他人在等。可以繼續等，或先跟電腦玩。', 'No one else is waiting right now. Keep waiting, or play the computer.'],
    queue: [n => `${n} 人在等對手`, n => `${n} waiting`],
    tryBot: ['改跟電腦玩', 'Play the computer'],
    stopSeek: ['不找了', 'Stop looking'],
    found: ['找到對手了', 'Opponent found'],
    waitStart: ['準備發牌…', 'Dealing the cards…'],
    oppLeft: ['對手離開了', 'Your opponent left'],
    oppLeftWhy: ['這場不會記進對局紀錄。對手如果回來，會自動接上。', 'This match won’t be saved. If they come back, it picks up where you left off.'],
    nextOpp: ['找下一位對手', 'Find another opponent'],

    // 對局紀錄
    records: ['對局紀錄', 'History'],
    seeRecord: ['紀錄', 'Record'],
    recLead: [n => `每打完一局就會記，只存在這台裝置，留最近 ${n} 場。`, n => `Saved after every round, on this device only. The latest ${n} matches are kept.`],
    recEmpty: ['還沒有紀錄。打完一局，每一手都會記在這裡。', 'Nothing here yet. Finish a round and every move is kept here.'],
    recWin: ['贏', 'Won'],
    recLose: ['輸', 'Lost'],
    recTie: ['平手', 'Tie'],
    recPart: [(n, all) => `打了 ${n} 局，共 ${all} 局`, (n, all) => `${n} of ${all} rounds played`],
    recScore: [(a, b) => `${a}：${b}`, (a, b) => `${a} : ${b}`],
    vsHuman: ['連線', 'online'],
    vsBot: [n => `電腦${n}`, n => `computer, ${n}`],
    recRound: [(n, a, b, who) => `第 ${n} 局，${a} 比 ${b}${who && `，${who}先`}`, (n, a, b, who) => `Round ${n}, ${a} to ${b}${who && `, first move: ${who}`}`],
    recHand: [(who, cards) => `${who}的起手：${cards}`, (who, cards) => `Opening hand (${who}): ${cards}`],
    recOpen: [who => `${who}的起手`, who => `Opening hand: ${who}`],
    recMove: [(who, play, card, got, deck) => `${who}${play ? '放了' : '丟了'}${card}，${!deck ? '拿走' + got : got ? '從牌庫抽到' + got : '抽牌庫'}`, (who, play, card, got, deck) => `${who} ${play ? 'played' : 'discarded'} ${card}, ${!deck ? 'took ' + got : got ? 'drew ' + got : 'drew from the deck'}`],
    recGap: ['有幾手沒記到，可能是中間斷線。', 'Some moves are missing, possibly from a dropped connection.'],
    copyOne: ['複製這場', 'Copy this match'],
    copyAll: ['全部複製', 'Copy all'],
    recCopied: ['已複製', 'Copied'],
    recCopyFailed: ['無法複製', 'Couldn’t copy'],
    close: ['關閉', 'Close'],

    // 等待室與連線
    sendCode: ['把房號或連結傳給對手', 'Send this code or link'],
    joining: ['加入房間', 'Joining room'],
    share: ['分享邀請連結', 'Share the invite link'],
    copy: ['複製邀請連結', 'Copy the invite link'],
    shareText: [c => `來玩《怪談檔案調查》，房號 ${c}`, c => `Play Kaidan Files with me. Room code ${c}`],
    // 分享遊戲或戰績到社群。跟朋友玩會寫對方取的名字，沒取就寫「朋友」；隨機配對不寫名字
    tell: ['分享', 'Share'],
    tellResult: ['分享戰績', 'Share result'],
    tellCopy: ['複製連結', 'Copy link'],
    tellMore: ['更多', 'More'],
    tellMail: ['電子郵件', 'Email'],
    tellMe: ['我', 'Me'],
    tellNote: ['連結會顯示這張圖的牌局，30 天後自動刪除。', 'The link shows this game. The image is deleted after 30 days.'],
    tellCard: ['存圖片', 'Save'],
    cardSaved: ['圖片已下載。', 'Image downloaded.'],
    tellStory: ['IG 限動', 'IG Story'],
    // 圖片的樣式與底色；底色沿用地點的顏色
    tellKinds: [['牌局', '比分'], ['Cards', 'Score']],
    tellKind: ['圖片樣式', 'Image style'],
    tellTone: ['底色', 'Color'],
    tellTones: [['夜色', '青', '紫', '金', '紅'], ['Night', 'Teal', 'Purple', 'Gold', 'Red']],
    tellSays: ['貼文', 'Post'],
    tellNext: ['換一句', 'Another line'],
    tellGame: ['《怪談檔案調查》雙人線上紙牌遊戲，免費，打開網頁就能玩。', 'Kaidan Files, a free two-player card game you can play in your browser.'],
    tellWho: [{ bot: n => `電腦（${n}）`, friend: '朋友', random: '隨機配對的玩家' }, { bot: n => `the computer (${n})`, friend: 'a friend', random: 'a random opponent' }],
    tellEnd: [(end, who) => end == 2 ? `跟${who}打平` : (end == 1 ? '輸給' : '贏了') + who, (end, who) => `I ${['beat', 'lost to', 'tied with'][end]} ${who}`],
    // 貼文的第一句，依贏、輸、平手分；打地獄難度和跟朋友玩各有一句專屬的，排在最前面。會寫進「比分」樣式的圖，太長字會變小
    tellHooks: [[
      ['這次是我先走出來', '檔案闔上，這次是我贏', '五個地方都查完了，我還在'],
      ['我進去了，沒能出來', '它還在裡面，等下一個人', '這份檔案，換你接手'],
      ['誰都沒贏，它還在看', '平手，這案子還沒完'],
    ], [
      ['I made it out this time', 'Case closed, and I won', 'Five places searched. I’m still here'],
      ['I went in. I didn’t come out', 'It’s still in there, waiting', 'This file is yours now'],
      ['Nobody won. It’s still watching', 'A tie. This case isn’t over'],
    ]],
    tellHell: [['地獄難度，我走出來了', '地獄難度，我只撐到這裡', '地獄難度，我跟它打平'], ['Hell mode. I made it out', 'Hell mode got me', 'Hell mode. We tied']],
    tellFriend: [who => [`${who}還在裡面，我先走了`, `${who}走出來了，我還在裡面`, `我跟${who}，都沒走出來`], who => [`${who} is still in there. I’m out`, `${who} got out. I didn’t`, `${who} and I never made it out`]],
    // 貼文分成三段：一句話、比分、這是什麼遊戲。每行都短，手機上才不會折在奇怪的地方
    tellDone: [(hook, line, a, b) => `${hook}。\n${a} 比 ${b}，${line}\n\n《怪談檔案調查》雙人紙牌，打開網頁就能玩`, (hook, line, a, b) => `${hook}.\n${line}, ${a} to ${b}\n\nKaidan Files, a two-player card game in your browser`],
    tellPost: ['五個鬧鬼的地方，兩個調查員，一副牌。\n\n《怪談檔案調查》雙人紙牌，打開網頁就能玩', 'Five haunted places. Two investigators. One deck.\n\nKaidan Files, a two-player card game in your browser'],
    // 連結卡片的標題：結果已經畫在縮圖上，標題只邀請人來玩
    tellTitle: ['換你來查｜怪談檔案調查', 'Your turn to investigate | Kaidan Files'],
    // 限動圖上的兩行字；分享戰績時第二行是比分
    storyGame: [['雙人線上紙牌遊戲', '打開網頁就能玩'], ['Two-player card game', 'Play in your browser']],
    storyLink: ['網址已複製，在限動裡加「連結」貼圖貼上，朋友點了就能玩。', 'Link copied. Add a Link sticker to your story and paste it.'],
    storySaved: ['圖片已下載，傳到手機就能發限動。', 'Image downloaded. Send it to your phone to post a story.'],
    storyHold: ['長按上面的圖片存起來，再拿去發文或發限動。', 'Press and hold the image above to save it, then add it to your post or story.'],
    storyFailed: ['圖片做不出來，請再試一次', 'Couldn’t make the image. Try again'],
    connecting: ['正在連線…', 'Connecting…'],
    noNet: ['連不上連線服務', 'Can’t connect'],
    noNetWhy: ['可能是網路斷了，或這個網路、瀏覽器擋住了連線。請換個網路（例如行動網路）或換個瀏覽器再試。', 'You may be offline, or this network or browser may be blocking the connection. Try mobile data or another browser.'],
    unchecked: [c => `房間 ${c} 在不在，要連上才知道。`, c => `We can’t check room ${c} until you’re connected.`],
    retry: ['再試一次', 'Try again'],
    waitGuest: ['等對手進來，會自動開始', 'Starts when your opponent joins'],
    waitHost: ['等開房的人回應…', 'Waiting for the host…'],
    mine: ['這是你開的房間', 'This is your own room'],
    mineWhy: ['房間是在這個瀏覽器開的，所以你是房主。想試試加入，請換一支手機，或開無痕視窗。', 'You opened it in this browser, so you’re the host. To try joining, use another phone or a private window.'],
    noRoom: ['找不到房間', 'Can’t find room'],
    noRoomWhy: ['房號可能打錯了，請跟朋友核對。如果沒打錯，請對方打開遊戲，連上就會自動開始。', 'The code may be wrong, so check it with your friend. If it’s right, ask them to open the game and it will start by itself.'],
    retype: ['重新輸入房號', 'Try another code'],
    hostAway: ['找到房間了', 'Found room'],
    hostAwayWhy: ['房號沒錯，但對方現在不在遊戲畫面上。請對方回到遊戲，連上就會自動開始。', 'The code is right, but your friend isn’t on the game screen. Ask them to go back to it and the game will start by itself.'],
    waitAway: ['等對方回來…', 'Waiting for them to return…'],
    goHome: ['回首頁', 'Back to home'],
    roomFull: ['這個房間已經有兩個人了', 'This room already has two players'],

    // 提示
    needHttps: ['請用 https 網址開啟，瀏覽器才允許加密連線', 'Open the https address so the connection can be encrypted'],
    badCode: ['房號是 6 個英文或數字', 'A room code is 6 letters or digits'],
    copied: ['連結已複製', 'Link copied'],
    copyFailed: ['無法複製，請直接告訴對方房號', 'Couldn’t copy. Tell your friend the room code instead'],
    botFailed: ['電腦出牌出了問題，請重新整理', 'The computer got stuck. Please reload the page'],
    soundOn: ['音效已開啟', 'Sound is on'],
    soundOff: ['音效已關閉', 'Sound is off'],
    countOff: ['這台裝置不列入流量統計', 'This device is no longer counted'],
    countOn: ['這台裝置恢復列入流量統計', 'This device is counted again'],
    stillSending: ['上一步還在送出', 'Your last move is still being sent'],
    notYourTurn: ['還沒輪到你', 'It’s not your turn yet'],
    drawFirst: ['先抽一張牌，或按「收回」', 'Draw a card first, or tap Undo'],
    // 引擎退回動作的原因（代號見 engine.js）
    errors: [{ over: '這一局已經結束', turn: '還沒輪到你', card: '手上沒有這張牌', move: '這個動作不行', low: '不能放更小的數字', back: '不能拿回剛丟掉的牌', empty: '這個棄置區是空的', deck: '牌庫已經空了', playing: '這一局還沒結束' },
      { over: 'This round is over', turn: 'It’s not your turn yet', card: 'That card isn’t in your hand', move: 'That move isn’t allowed', low: 'You can’t play a lower number', back: 'You can’t take back the card you just discarded', empty: 'That discard pile is empty', deck: 'The deck is empty', playing: 'This round isn’t over yet' }],

    // 牌桌
    you: ['你', 'You'],
    opponent: ['對手', 'Opponent'],
    online: ['對手在線上', 'Opponent is online'],
    offline: ['對手離線', 'Opponent is offline'],
    myTurn: ['輪到你了', 'Your turn'],
    round: [(a, b) => `<i>第 </i>${a}/${b}<i> 局</i>`, (a, b) => `<i>Round </i>${a}/${b}`],
    roundLabel: [(a, b) => `第 ${a} 局，共 ${b} 局`, (a, b) => `Round ${a} of ${b}`],
    sound: ['音效', 'Sound'],
    mute: ['關閉音效', 'Turn sound off'],
    unmute: ['開啟音效', 'Turn sound on'],
    soundIsOn: ['聲音開', 'Sound'],
    soundIsOff: ['聲音關', 'Muted'],
    leave: ['離開', 'Leave'],
    playHere: ['放這裡', 'Play'],
    takeThis: ['拿這張', 'Take'],
    discard: ['丟掉', 'Discard'],
    deck: ['牌庫', 'Deck'],
    deckLabel: [n => `牌庫剩 ${n} 張`, n => `Deck, ${n} card${n === 1 ? '' : 's'} left`],
    undo: ['收回', 'Undo'],
    noCards: ['沒有牌', 'no cards'],
    comma: ['、', ', '],
    laneLabel: [(mine, who, place, cards, pts) => `${mine ? '你' : who}的${place}檔案：${cards}，${pts} 分`, (mine, who, place, cards, pts) => `${mine ? 'Your' : who + '’s'} ${place} file: ${cards}. ${pts} point${Math.abs(pts) === 1 ? '' : 's'}`],
    pileLabel: [(place, top) => `${place}棄置區，${top ? '最上面是 ' + top : '空的'}`, (place, top) => `${place} discard pile, ${top ? 'top card ' + top : 'empty'}`],
    sending: ['送出中…', 'Sending…'],
    oppPlaying: [w => `${w}出牌中…`, w => `${w} is playing…`],
    oppThinking: [w => `${w}思考中…`, w => `${w} is thinking…`],
    oppWait: [w => `等${w}出牌`, w => `Waiting for ${w}`],
    oppGone: [w => `${w}離線了，回來會自動接上`, w => `${w} is offline. The game resumes when they return`],
    timeUp: [c => `時間到，自動丟了${c}`, c => `Time’s up. Discarded ${c}`],
    timeDraw: ['時間到，自動從牌庫抽牌', 'Time’s up. Drew from the deck'],
    nowDraw: ['再抽一張<span class="more">：牌庫，或亮起的棄置區</span>', 'Draw a card<span class="more"> from the deck or a lit pile</span>'],
    nowPlace: ['放進檔案，或丟到棄置區', 'Play it to a file, or discard it'],
    nowPick: ['輪到你，選一張手牌', 'Your turn. Pick a card'],
    lost: ['網路中斷，正在重新連線…', 'Connection lost. Reconnecting…'],
    log: ['調查紀錄', 'Case log'],
    logEmpty: ['還沒有人出牌', 'No one has played yet'],
    keysPlay: [['選牌', '直接選', '丟掉', '放進檔案'], ['choose', 'pick', 'discard', 'play']],
    keysDraw: [['抽牌庫', '挑棄牌', '拿走', '直接拿', '收回'], ['draw', 'choose a discard', 'take it', 'take', 'undo']],
    moved: [(who, play, card, got) => `${who}${play ? '放了' : '丟了'}${card}，${got ? '拿走' + got : '抽牌庫'}`, (who, play, card, got) => `${who} ${play ? 'played' : 'discarded'} ${card}, ${got ? 'took ' + got : 'drew from the deck'}`],
    oppDid: [(who, play, card) => `${who}${play ? '放了' : '丟了'}<b>${card}</b>`, (who, play, card) => `${who} ${play ? 'played' : 'discarded'} <b>${card}</b>`],
    oppTook: [(who, card) => `${who}拿走<b>${card}</b>`, (who, card) => `${who} took <b>${card}</b>`],

    // 結算
    scoring: ['計分', 'Scoring'],
    tie: ['平手，兩份報告都存查', 'A tie. Both reports go on file'],
    win: ['結案，你贏了', 'Case closed. You win!'],
    lose: [w => `<span>${w}</span><span>先結案了</span>`, w => `<span>${w}</span> <span>closed the case first</span>`],
    roundTie: [n => `第 ${n} 局平手`, n => `Round ${n} is a tie`],
    roundLead: [(n, mine, who, by) => `<span>第 ${n} 局，</span><span>${mine ? '你' : who}領先 ${by} 分</span>`, (n, mine, who, by) => `<span>Round ${n}:</span> <span>${mine ? 'you lead' : who + ' leads'} by ${by}</span>`],
    thisRound: ['這一局', 'This round'],
    total: ['總分', 'Total'],
    preparing: ['準備中…', 'Getting ready…'],
    again: ['再來一場', 'Play again'],
    showCards: ['亮牌', 'Show cards'],
    backToScore: ['回到結算', 'Scores'],
    shown: [w => `上排是${w}的牌`, w => `Top row: ${w}`],
    pileTip: ['點棄置區可以看整疊', 'Tap a discard pile to open it'],
    pileOpen: [p => `${p}棄置區，由先到後`, p => `${p}, oldest first`],
    handLabel: [(w, cards) => `${w}剩下的牌：${cards}`, (w, cards) => `Cards left (${w}): ${cards}`],
    nextRound: ['開始下一局', 'Next round'],

    // 教學
    next: ['下一步', 'Next'],
    skip: ['跳過教學', 'Skip tutorial'],
    step: [(a, b) => `第 ${a} 步，共 ${b} 步`, (a, b) => `Step ${a} of ${b}`],
    ending: ['<strong>教學步驟都完成了</strong>對手抽走最後一張牌，接著就結算。', '<strong>That’s every step</strong>Your opponent takes the last card, then we add up the scores.'],
    done: ['教學完成', 'Tutorial complete'],
    doneTitle: ['教學完成，你贏了', 'Tutorial complete. You won!'],
    remember: ['記住三件事', 'Three things to remember'],
    toFriend: ['回去加入朋友的房間', 'Join your friend’s room'],
    toEasy: ['跟簡單的電腦玩一局', 'Play an easy round'],
    relearn: ['再學一次', 'Learn again'],

    // 規則頁；cards 是示範牌的編號
    book: [[
      '調查手冊', '追查五個怪談地點，總分高的贏。',
      '認識牌', '一種顏色是一個地點，有 1 到 10，和 <span class="keep">3 張<b>懸賞協議</b>。</span>',
      '輪到你，做兩件事', '<b>出一張牌</b>放進自己的檔案，或丟到棄置區。', '<b>抽一張牌</b>從牌庫抽，或拿棄置區最上面的牌，補回 8 張。<span class="keep">自己剛丟的那張不能拿。</span>',
      '放進檔案的規則', '越放越大，可以跳號', '懸賞協議要最先放', '不能放更小的數字',
      '計分', '牌庫抽完，這一局就結束。每份檔案先把數字加起來，再照順序算：',
      '扣掉開檔成本', '懸賞協議加倍<small>負分也會加倍</small>', n => `${n} 張`, '滿 8 張牌的獎勵<small>懸賞協議也算，最後才加</small>',
      '沒放牌的地點是 0 分，不扣成本。', '（26 − 20）× 2 ＝ <b>12 分</b>', '知道了',
    ], [
      'Field manual', 'Investigate five haunted places. The higher total wins.',
      'The cards', 'Each color is one place, with cards 1 to 10 and three <b>Pacts</b>.',
      'Two steps each turn', '<b>Play a card</b>Add it to your file for that place, or discard it.', '<b>Draw a card</b>Take one from the deck or the top of a discard pile, so you hold 8 again. You can’t take back the card you just discarded.',
      'Building a file', 'Go up. Skipping is fine', 'Pacts go first', 'Never go lower',
      'Scoring', 'The round ends when the deck runs out. For each file, add up the numbers, then work down this list:',
      'Opening cost', 'Pacts multiply<small>Losses are multiplied too</small>', n => `${n} Pact${n === 1 ? '' : 's'}`, 'Bonus for 8+ cards<small>Pacts count. Added last</small>',
      'A place with no cards scores 0 and costs nothing.', '(26 − 20) × 2 = <b>12 points</b>', 'Got it',
    ]],
    bookCards: [['五個地點五種顏色的牌：1、4、7、10 和懸賞協議', '2、5、9', '懸賞協議、2、5', '5 之後放 3，不行', '例子：懸賞協議、4、6、7、9'],
      ['Cards from five places in five colors: 1, 4, 7, 10 and a Pact', '2, 5, 9', 'Pact, 2, 5', '3 after 5 is not allowed', 'Example: Pact, 4, 6, 7, 9']],
    leaveBox: [['要離開這場調查嗎？', '進度會留在這台裝置上，之後可以從首頁回來。', '繼續調查', '離開', '離開後這場就結束，對手會收到通知。'],
      ['Leave this case?', 'Your progress stays on this device. You can come back from the home screen.', 'Keep playing', 'Leave', 'This ends the match, and your opponent will be told.']],
  };

  // 英文斷行：算式、數字和單位不拆開，每段最後兩個字連在一起，才不會剩一個字自己一行。只用在整段的說明（不會被複製出去的文字）
  const NB = '\u00a0';
  const tidy = s => typeof s === 'function' ? Object.defineProperty((...a) => tidy(s(...a)), 'length', { value: s.length }) : Array.isArray(s) ? s.map(tidy) : typeof s !== 'string' ? s
    : s.replace(/ ([+−×=]) (?=[\d−(])/g, `${NB}$1${NB}`).replace(/(\d) (?=(more|cards?|points?|rounds?|seconds|letters|matches|Pacts?)\b)/g, '$1' + NB).replace('1 to 10', `1${NB}to${NB}10`)
      .replace(/ ([^\s<>]{1,10}(?:<\/b>)?[.!?]?)(?=<\/?(?:small|strong|br)\b|$)/g, NB + '$1');
  for (const k of ['learnSub', 'seekNote', 'seekAlone', 'oppLeftWhy', 'recLead', 'recEmpty', 'recGap', 'noNetWhy', 'mineWhy', 'noRoomWhy', 'hostAwayWhy', 'unchecked', 'nowPick', 'nowPlace', 'lost', 'oppGone', 'ending', 'book', 'leaveBox']) PAIRS[k][1] = tidy(PAIRS[k][1]);

  const KEY = 'kaidan.lang', TAGS = ['zh-Hant', 'en'];
  const browser = typeof navigator !== 'undefined' && typeof localStorage !== 'undefined' && typeof document !== 'undefined';
  // 系統語言清單裡先出現中文就用中文，先出現英文就用英文；都沒有就用英文
  // 搜尋引擎沒有語言偏好（瀏覽器設定一律是英文），給它網頁原本的中文；英文有自己的介紹頁 en/
  const crawler = ua => /(^|[^u])bot\b|crawler|spider|slurp|Google-InspectionTool/i.test(ua);
  const pickFrom = list => { for (const l of list) { if (/^zh\b/i.test(l)) return 0; if (/^en\b/i.test(l)) return 1; } return 1; };
  const system = () => browser && !crawler(navigator.userAgent) ? pickFrom(navigator.languages?.length ? navigator.languages : [navigator.language || '']) : 0;
  const saved = () => { try { const i = TAGS.indexOf(localStorage.getItem(KEY)); return i < 0 ? null : i; } catch { return null; } };
  let now = (browser ? saved() : null) ?? system();
  const words = new Proxy({}, { get(_, k) { if (!(k in PAIRS)) throw new Error('text.js 沒有這個文字：' + String(k)); return PAIRS[k][now]; } });
  return {
    PAIRS, TAGS, words, pickFrom, crawler,
    get at() { return now; }, get tag() { return TAGS[now]; }, get otherTag() { return TAGS[1 - now]; },
    pick: pair => now ? tidy(pair[1]) : pair[0], // 教學的句子
    // 手動切換
    toggle() { now = 1 - now; try { if (now === system()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, TAGS[now]); } catch {} },
    // 系統語言變了：沒有手動選過才跟著變。回傳有沒有改變
    follow() { const was = now; now = saved() ?? system(); return now !== was; },
  };
});
