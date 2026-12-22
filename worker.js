// 電腦對手的背景執行緒：想滿分配到的量就回報（見 bot.js 的 think）
importScripts('brain.js' + location.search);
onmessage = ({ data: { id, v, level, known, shown, only, ms, work } }) => {
  Brain.load();
  const t = performance.now(); let r;
  for (const x of level === 2 ? Brain.hard(v, known, Math.random) : Brain.think(v, known, shown, Math.random, only)) {
    r = x; if (x.sure || x.work >= work || (x.round >= 24 && performance.now() - t >= ms)) break;
  }
  postMessage({ id, r: level === 2 ? r.a : Brain.sums() });
};
