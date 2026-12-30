const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('字體：畫面上的每個字都有收進字體檔（缺字就重跑 tools/build-fonts.py）', () => {
  const have = new Set(read('fonts/chars.txt'));
  const text = ['text.js', 'lesson.js', 'app.js', 'art.js', 'stats.html', 'guide/index.html', 'en/index.html'].map(read).join('').replace(/(^|\s)\/\/.*$|\/\*[^]*?\*\/|<!--[^]*?-->/gm, '');
  const miss = [...new Set(text)].filter(c => c > '~' && !have.has(c));
  assert.deepEqual(miss, []);
});
