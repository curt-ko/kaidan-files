# 只留遊戲用到的字，做成 fonts/*.woff2。改了畫面文字之後重跑：
#   pip install fonttools brotli && python3 tools/build-fonts.py
# 沒收到的字（例如玩家自己取的名字）會自動改用手機或電腦內建的字體。
import io,re,sys,urllib.request
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT=Path(__file__).resolve().parent.parent
FONTS={'title':'UoqMunThenKhung','note':'LXGW+WenKai+TC:wght@700','text':'Noto+Sans+TC:wght@400','bold':'Noto+Sans+TC:wght@700','num':'Barlow+Condensed:wght@700'}
src=''.join((ROOT/f).read_text() for f in ['index.html','app.js','lesson.js','bot.js','engine.js'])
src=re.sub(r'(?m)(^|\s)//.*$|/\*.*?\*/|<!--.*?-->','',src)
chars=sorted({c for c in src if ord(c)>126}|{chr(i) for i in range(32,127)}|set('，。、：；！？「」『』（）…—－–−×＝＋％●'))
(ROOT/'fonts/chars.txt').write_text(''.join(chars))
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'curl/8'})).read()
for name,fam in FONTS.items():
    url=re.search(r'url\((https://[^)]+\.ttf)\)',get('https://fonts.googleapis.com/css2?family='+fam).decode()).group(1)
    font=TTFont(io.BytesIO(get(url)));have=font.getBestCmap()
    o=subset.Options();o.flavor='woff2';o.layout_features=['kern','liga','palt','locl','ccmp','mark','mkmk'];o.name_IDs=[0,1,2,3,4,5,6,13,14];o.hinting=False
    s=subset.Subsetter(o);s.populate(text=''.join(chars));s.subset(font);out=ROOT/f'fonts/{name}.woff2';subset.save_font(font,str(out),o)
    print(name,out.stat().st_size//1024,'KB','缺',''.join(c for c in chars if ord(c) not in have))
