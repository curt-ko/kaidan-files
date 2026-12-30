// 把 GoatCounter 公開統計的畫面讀成數字。統計頁（stats.html）打開時用它讀即時的數字，備用的 stats.json 也用它做（tools/fetch-stats.mjs）。
// ask(參數) 負責去要一塊畫面，回傳 HTML
const ZONE = 'Asia/Taipei';
export const SINCE = '2026-12-30', RANGES = { week: 7, month: 30, year: 365 };
const KINDS = ['learn', 'easy', 'normal', 'hard', 'hell', 'friend', 'random'];
const plain = s => s.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

// 版面如果改了就丟出錯誤，不要當成 0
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

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date());
const back = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
// 一段期間的所有數字；name 是 week、month、year
export async function read(ask, name, to = today()) {
  const start = back(to, RANGES[name] - 1), from = start < SINCE ? SINCE : start;
  const list = filter => ask({ widget: 0, from, to, filter, total: 0 }).then(pages);
  const [visits, began, ended] = await Promise.all([list('is:pageview'), list('start-'), list('done-')]);
  const home = visits.find(r => r.path === '/'), n = (rows, path) => rows.find(g => g.path === path)?.n || 0;
  // total 是 0 的話對方會回空的。來源、地區、螢幕是用世界標準時間分日，台灣早上八點前的來訪會落在前一天，剛上線那天要往前多讀一天
  const small = widget => ask({ widget, from: from === SINCE ? back(from, 1) : from, to, filter: 'is:pageview', total: home?.n || 1 }).then(bars);
  const [refs, places, screens] = await Promise.all([small(2), small(6), small(8)]);
  return {
    from, visits: home?.n || 0, days: home?.days || [], games: KINDS.map(k => [k, n(began, `start-${k}`), n(ended, `done-${k}`)]),
    refs: refs.map(r => [r.name, r.n]), places: places.map(r => [r.key, r.name, r.n]), screens: screens.map(r => [r.key, r.n]),
  };
}
