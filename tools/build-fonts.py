# 只留遊戲用到的字，做成一個可變粗細的 fonts/kaidan.woff2（昭源黑體，400～900）。改了畫面文字之後重跑：
#   pip install fonttools brotli && python3 tools/build-fonts.py
# 沒收到的字（例如玩家自己取的名字）會自動改用手機或電腦內建的黑體。
import io,re,urllib.request
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
ROOT=Path(__file__).resolve().parent.parent
URL='https://raw.githubusercontent.com/google/fonts/main/ofl/chironheihk/'
src=''.join((ROOT/f).read_text() for f in ['text.js','lesson.js','app.js','art.js','stats.html','guide/index.html','en/index.html'])
src=re.sub(r'(?m)(^|\s)//.*$|/\*.*?\*/|<!--.*?-->','',src)
chars=sorted({c for c in src if ord(c)>126}|{chr(i) for i in range(32,127)}|set('，。、：；！？「」『』（）…—–−×＝＋％●'))
(ROOT/'fonts/chars.txt').write_text(''.join(chars))
get=lambda f:urllib.request.urlopen(URL+f).read()
font=TTFont(io.BytesIO(get('ChironHeiHK%5Bwght%5D.ttf')));have=font.getBestCmap()
o=subset.Options();o.flavor='woff2';o.layout_features=['kern','liga','locl','ccmp','mark','mkmk'];o.name_IDs=[0,1,2,3,4,5,6,13,14];o.hinting=False
s=subset.Subsetter(o);s.populate(text=''.join(chars));s.subset(font)
font=instantiateVariableFont(font,{'wght':(400,900)});out=ROOT/'fonts/kaidan.woff2';subset.save_font(font,str(out),o)
(ROOT/'fonts/LICENSE.txt').write_bytes(get('OFL.txt'))
print(out.stat().st_size//1024,'KB，缺',''.join(c for c in chars if ord(c) not in have))
