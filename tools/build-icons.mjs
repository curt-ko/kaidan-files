// 從 @master/icons 輸出遊戲用到的圖示：20 px、soft 圓角、線寬 1.75。
// 要增減圖示就改 names，再執行 npm run icons。
import { writeFileSync } from 'node:fs';
import * as lib from '@master/icons';

const names = ['ArrowRight', 'Train', 'Hospital', 'RadioReceiver', 'TreePine', 'FilmReel', 'BookOpen', 'LogOut', 'Undo', 'Layers',
  'Share', 'Copy', 'WifiOff', 'Volume', 'VolumeOff', 'Globe', 'History', 'Download', 'X', 'Refresh', 'Mail', 'MoreHorizontal',
  'BrandInstagram', 'BrandThreads', 'BrandLine', 'BrandFacebook', 'BrandX', 'BrandWhatsapp', 'BrandTelegram'];
const out = {};
for (const n of names) {
  if (!lib[n]) throw new Error('目錄裡沒有這個圖示：' + n);
  out[n] = lib.renderSvg(lib[n], { size: 20, corner: 'soft', strokeWidth: 1.75 });
}
writeFileSync(new URL('../icons.js', import.meta.url),
  '// 由 tools/build-icons.mjs 產生，請勿手動修改。圖示來自 Master Icons（MIT），授權見 LICENSE-master-icons.txt\n'
  + 'window.Icons = ' + JSON.stringify(out, null, 1) + ';\n');
console.log(names.length + ' 個圖示');
