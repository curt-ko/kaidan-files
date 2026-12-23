# 產生首頁標準字 logo.js：python3 tools/logo/build.py（需要 numpy、fonttools）
# zh.py、en.py 逐筆畫出中英文字形，參數 'B' 是定案的明體；紅色眼縫是「查」的日字中橫與 E 的中橫
import json, pathlib, re
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
import zh, en

def signed(d):
    "第一個輪廓的面積：各筆要同方向，疊在一起才不會挖空"
    p = RecordingPen(); parse_path(d.split('Z')[0] + 'Z', p); a = AreaPen(); p.replay(a); return a.value

def svg(strokes, eye):
    b = BoundsPen(None)
    for _, ds in strokes:
        for d in ds: parse_path(d, b)
    x0, y0, x1, y1 = b.bounds
    def path(ds):
        out = SVGPathPen(None, ntos=lambda v: str(round(v)))
        for d in ds:
            t = TransformPen(out, (1, 0, 0, 1, -x0, -y0)); parse_path(d, t if signed(d) > 0 else ReverseContourPen(t))
        return out.getCommands()
    body, slit = [d for i, ds in strokes if i != eye for d in ds], [d for i, ds in strokes if i == eye for d in ds]
    assert slit
    return f'<svg viewBox="0 0 {round(x1 - x0)} {round(y1 - y0)}" fill="currentColor" aria-hidden="true"><path d="{path(body)}"/><path class="slit" d="{path(slit)}"/></svg>'

out = {'zh-Hant': svg(zh.draw('B').G, 'char06_sun_eye'), 'en': svg(en.letters('B')[0], 'e_eye')}
f = pathlib.Path(__file__).parents[2] / 'logo.js'
f.write_text('// 由 tools/logo/build.py 產生，請勿手動修改。首頁的中英文標準字\nwindow.Logo = ' + json.dumps(out, indent=1) + ';\n')
print(f.stat().st_size, [re.search('viewBox="[^"]*"', v)[0] for v in out.values()])
