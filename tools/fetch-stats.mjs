// 備用的統計：把 GoatCounter 公開統計存成 stats.json，由 .github/workflows/stats.yml 定時執行。
// 統計頁平常直接讀即時的數字（share/ 的 /stats），讀不到才用這一份。用法：node tools/fetch-stats.mjs 輸出檔（只讀公開頁面，不需要密碼）
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RANGES, SINCE, read, today } from '../stats-read.mjs';

const wait = ms => new Promise(ok => setTimeout(ok, ms));
// 斷線或對方忙的時候，隔幾秒再試，最多三次
export async function retry(job, pause = 5000, times = 3) {
  for (let i = 1; ; i++) { try { return await job(); } catch (e) { if (i === times) throw e; await wait(pause); } }
}
let line = Promise.resolve();
// 一個一個慢慢問，不給對方負擔
const ask = ({ widget, from, to, filter, total }) => line = line.catch(() => {}).then(() => retry(async () => {
  await wait(300);
  const q = new URLSearchParams({ widget, total, 'period-start': from, 'period-end': to, filter, max: 10, exclude: '' });
  const r = await fetch(`https://kaidan-files.goatcounter.com/load-widget?${q}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`GoatCounter 回應 ${r.status}`);
  return (await r.json()).html;
}));
export async function collect() {
  const to = today(), out = { since: SINCE, today: to, ranges: {} };
  for (const name of Object.keys(RANGES)) out.ranges[name] = await read(ask, name, to);
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2], data = await collect();
  let old = {}; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  const { updated, ...was } = old;
  if (JSON.stringify(was) === JSON.stringify(data)) console.log('沒有變動');
  else { fs.writeFileSync(file, JSON.stringify({ updated: new Date().toISOString(), ...data }) + '\n'); console.log('已更新'); }
}
