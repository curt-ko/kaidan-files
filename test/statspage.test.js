const test = require('node:test'), assert = require('node:assert');
const load = () => import('../tools/fetch-stats.mjs');
test('統計頁：讀得懂頁面清單，也認得沒有資料', async () => {
  const { pages } = await load();
  const row = `<tr id="start-hell" data-id="9" data-count="12"\n\t\tclass=" event"\n\t>\n<td><div class="chart"\n data-max="10" data-stats="[{&#34;day&#34;:&#34;2026-12-30&#34;,&#34;hourly&#34;:[0,5,7],&#34;daily&#34;:12}]"\n></div></td></tr>`;
  assert.deepEqual(pages(row), [{ path: 'start-hell', n: 12, days: [['2026-12-30', 12]] }]);
  assert.deepEqual(pages('<tr><td><em>Nothing to display</em></td></tr>'), []);
  assert.throws(() => pages('<p>改版了</p>'));
});
test('統計頁：讀得懂長條，去掉 0，千分位不會讀錯', async () => {
  const { bars } = await load();
  const row = (k, name, n) => `<div class="" data-key="${k}">\n<span class="col-count col-perc">1%</span><span class="col-name"><a href="#"><span class="bar"></span><span class="bar-c"><span class="cutoff">${name}</span> </span></a></span>\n<span class="col-count">${n}</span></div>`;
  assert.deepEqual(bars(row('TW', 'Taiwan', '1,204') + row('US', 'United States', '3') + row('JP', 'Japan', '0')), [{ key: 'TW', name: 'Taiwan', n: 1204 }, { key: 'US', name: 'United States', n: 3 }]);
  assert.deepEqual(bars('<em>Nothing to display</em>'), []);
  assert.throws(() => bars('<p>改版了</p>'));
});
