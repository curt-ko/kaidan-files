// 把 GoatCounter 公開統計整理成 stats.json，給 stats.html 畫圖。由 .github/workflows/stats.yml 每小時執行。
// 用法：node tools/fetch-stats.mjs 輸出檔（只讀公開頁面，不需要密碼）
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const SITE = 'https://kaidan-files.goatcounter.com', ZONE = 'Asia/Taipei', SINCE = '2026-12-30';
export const RANGES = { week: 7, month: 30, year: 365 };
const KINDS = ['learn', 'easy', 'normal', 'hard', 'hell', 'friend', 'random'];
const plain = s => s.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

// 版面如果改了就丟出錯誤，讓這次執行失敗、保留上次的資料，不要存成 0
export function pages(html) {
  const rows = [...html.matchAll(/<tr id="([^"]*)"[^>]*?data-count="(\d+)"[^]*?data-stats="([^"]*)"/g)]
    .map(([, path, n, stats]) => ({ path: plain(path), n: +n, days: JSON.parse(plain(stats)).map(d => [d.day, d.hourly.reduce((a, b) => a + b, 0)]) }));
  if (!rows.length && !html.includes('Nothing to display')) throw new Error('看不懂頁面清單的格式');
  return rows;
}
export function bars(html) {
  const rows = [...html.matchAll(/data-key="([^"]*)">[^]*?class="cutoff">([^]*?)<\/span>[^]*?<span class="col-count">([^<]*)<\/span>/g)]
    .map(([, key, name, n]) => ({ key: plain(key), name: plain(name), n: +n.replace(/\D/g, '') }));
  if (!rows.length && !html.includes('Nothing to display')) throw new Error('看不懂長條的格式');
  return rows.filter(r => r.n);
}

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date());
const back = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
async function widget(n, from, to, filter, more = {}) {
  await new Promise(ok => setTimeout(ok, 300)); // 慢慢問，不給對方負擔
  const q = new URLSearchParams({ widget: n, total: 0, 'period-start': from, 'period-end': to, filter, ...more });
  const r = await fetch(`${SITE}/load-widget?${q}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`GoatCounter 回應 ${r.status}`);
  return (await r.json()).html;
}
export async function collect() {
  const to = today(), out = { since: SINCE, today: to, days: [], ranges: {} }, list = { max: 10, exclude: '' };
  for (const [name, n] of Object.entries(RANGES)) {
    const start = back(to, n - 1), from = start < SINCE ? SINCE : start;
    const visits = pages(await widget(0, from, to, 'is:pageview', list)), home = visits.find(r => r.path === '/');
    const games = [...pages(await widget(0, from, to, 'start-', list)), ...pages(await widget(0, from, to, 'done-', list))];
    const count = (what, k) => games.find(g => g.path === `${what}-${k}`)?.n || 0;
    // total 是 0 的話對方會回空的。來源、地區、螢幕是用世界標準時間分日，台灣早上八點前的來訪會落在前一天，剛上線那天要往前多讀一天
    const wide = from === SINCE ? back(from, 1) : from, small = async n => bars(await widget(n, wide, to, 'is:pageview', { total: home?.n || 1 }));
    if (name === 'year') out.days = home?.days || [];
    out.ranges[name] = {
      from, visits: home?.n || 0, games: KINDS.map(k => [k, count('start', k), count('done', k)]),
      refs: (await small(2)).map(r => [r.name, r.n]),
      places: (await small(6)).map(r => [r.key, r.name, r.n]),
      screens: (await small(8)).map(r => [r.key, r.n]),
    };
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2], data = await collect();
  let old = {}; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  const { updated, ...was } = old;
  if (JSON.stringify(was) === JSON.stringify(data)) console.log('沒有變動');
  else { fs.writeFileSync(file, JSON.stringify({ updated: new Date().toISOString(), ...data }) + '\n'); console.log('已更新'); }
}
