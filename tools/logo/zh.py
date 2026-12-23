from eng import *
import sys,re
class S: pass
def style(k):
    s=S();s.k=k
    if k=='A': s.T,s.W,s.Wd,s.tri=41,76,70,0      # 刀切黑體，細
    if k=='B': s.T,s.W,s.Wd,s.tri=42,112,92,62    # 刻本明體
    if k=='C': s.T,s.W,s.Wd,s.tri=66,122,98,0     # 厚刻黑體
    return s
tan=lambda a:math.tan(math.radians(a))
class Pen:
    def __init__(p,st): p.s=st;p.G=[];p.c=1;p.dx=p.dy=0;p.note={}
    def add(p,name,d):
        i=f'char{p.c:02d}_{name}';d=shift(d,(p.c-1)*1000+p.dx,p.dy)
        for g in p.G:
            if g[0]==i: g[1].append(d);return
        p.G.append((i,[d]))
    def H(p,n,x0,x1,yc,end=1,t=None,tri=None):
        s=p.s;t=t or s.T;y=yc-t/2;b=y+t;h=s.tri if tri is None else tri
        if s.k=='B' and end and h:
            pk=x1-(h+t)/tan(42)
            d=P([(x0,y),(pk-h/tan(55),y),(pk,y-h),(x1,b),(x0+10,b)])
        elif end: d=P([(x0,y),(x1,y),(x1-t*tan(30),b),(x0,b)])
        else: d=P([(x0,y),(x1,y),(x1,b),(x0,b)])
        p.add(n,d)
    def V(p,n,x,y0,y1,w=None,top=1,foot=1):
        s=p.s;w=w or s.W
        if s.k=='B': a=w*tan(18) if top else 0;k=w*tan(14) if foot else 0
        else: a=w*tan(14) if top else 0;k=w*tan(30) if foot else 0
        p.add(n,P([(x,y0),(x+w,y0+a),(x+w,y1-k),(x,y1)]))
    def B(p,n,cl,ws,we,pw=1.,cs=None,ce=None,wm=None):
        s=p.s;f=lambda v:None if v is None else (v*s.W/100 if v>=60 else max(v*s.W/100,s.T*.62))
        a=[np.array(q,float) for q in cl]
        p.add(n,blade(a if len(a)>2 else [a[0],(a[0]+a[1])/2,a[1]],f(ws),f(we),pw,cs,ce,f(wm)))
    def box(p,n,x0,x1,y0,y1,mids=(),w=None,open_=False):
        "口形：y0 上橫中線、y1 下橫中線"
        s=p.s;w=w or s.Wd;t=s.T;a,b=y0-t/2,y1+t/2;f=16 if s.k=='B' else 0
        p.add(n+'_left',P([(x0,a-(w*tan(12) if s.k=='B' else 0)),(x0+w,a),(x0+w,b+f),(x0,b+f)]))
        if s.k=='B':
            h=s.tri*.72;pk=x1-w*.45
            p.add(n+'_turn',P([(x0+w*.5,a),(pk-h/tan(50),a),(pk,a-h),(x1+20,a-h+(x1+20-pk)*tan(40)),(x1,a+t),(x1,b+f),(x1-w,b+f),(x1-w,a+t),(x0+w*.5,a+t)]))
        else: p.add(n+'_turn',P([(x0+w*.5,a),(x1,a),(x1,b),(x1-w,b),(x1-w,a+t),(x0+w*.5,a+t)]))
        p.H(n+'_base',x0+w*.5,x1-w*.5,y1,0)
        for m in mids: p.H(n+'_mid',x0+w*.5,x1-w*.5,m,0)
def speech(p,z=1,x=0):
    k=p.s.k;X=lambda v:R(x+v*z)
    p.B('speech_dot',[(X(166),28),(X(212),64),(X(240),116)],46,80,cs=-28,ce=-28)
    p.H('speech_line1',X(34),X(420),212);p.H('speech_line2',X(78),X(374),334,tri=40);p.H('speech_line3',X(78),X(374),456,tri=40)
    p.box('speech_mouth',X(78),X(374),590,912)
def fire(p,n,y,ye):
    p.B(n+'_dot_left',[(480,y+96),(512,y+170),(532,y+250)],46,82,cs=-28,ce=-28)
    p.B(n+'_dot_right',[(912,y+62),(880,y+160),(828,y+222)],84,30,cs=14)
    p.B(n+'_sweep',[(690,y),(690,y+230),(660,y+380),(436,ye-22)],86,34,cs=10,pw=1.6)
def draw(k,br=True):
    s=style(k);p=Pen(s);W,Wd,T=s.W,s.Wd,s.T
    # 怪
    p.c=1;p.dy=130 if (k=='C' and br) else 0
    hx={'A':0,'B':0,'C':6}[k]
    p.B('heart_dot_left',[(99-hx,232),(89-hx,370),(57-hx,492)],76,52,cs=10,ce=20)
    p.B('heart_dot_right',[(354-hx,196),(384-hx,276),(398-hx,358)],50,78,cs=-28,ce=-28)
    p.V('heart_stem',234-W/2+(12 if k=='C' else 0),36,956,W-(24 if k=='C' else 0))
    p.dy=0
    if k=='B':
        p.add('again',P([(452,64),(774,64),(812,14),(884,72),(826,188),(780,64+T),(452,64+T)]))
    else: p.add('again',P([(444,66),(862,66),(850,66+T),(444,66+T)]))
    p.B('again',[(860-W*.49-(14 if k=='B' else 0),70),(770,340),(620,450),(436,540)],98,30,cs=0,pw=1.3)
    p.B('again_press',[(506,196),(566,330),(730,456),(952,514)],44,100,cs=-20,ce=-66,pw=.8)
    p.H('earth_top',440,940,684);p.V('earth_stem',690-W/2,562,902,top=1,foot=0);p.H('earth_base',404,972,906)
    # 談
    p.c=2;speech(p)
    fire(p,'fireup',36,480);p.B('fireup_press',[(686,276),(786,338),(866,396),(922,454)],64,92,ce=-36)
    fire(p,'firelow',490,932);p.B('firelow_press',[(680,734),(722,822),(820,886),(938,916)],60,96,ce=-60)
    # 檔
    p.c=3;drop=250 if (k=='A' and br) else 0
    p.H('wood_beam',34,372,274);p.V('wood_stem',206-Wd/2,36,956+drop,Wd)
    p.B('wood_sweep',[(200,286),(180,470),(120,600),(46,690)],76,28,cs=0,pw=1.2)
    p.B('wood_dot',[((236 if k=='A' else 250),276),(302,390),(348,492)],54,76,cs=0,ce=-28)
    p.V('crown_stem',680-Wd/2,34,240,Wd,foot=0)
    p.B('crown_dot_left',[(478,50),(514,92),(538,142)],46,78,cs=-28,ce=-28)
    p.B('crown_dot_right',[(890,44),(858,100),(818,148)],80,34,cs=14)
    y=240
    p.add('cover',P([(414,y-T/2),(414+Wd,y-T/2),(414+Wd,356),(414,356+Wd*tan(30))]))
    if k=='B': p.add('cover',P([(440,y-T/2),(890,y-T/2),(920,y-T/2-44),(976,y),(952,352),(952-Wd,352+Wd*.4),(952-Wd,y+T/2),(440,y+T/2)]))
    else: p.add('cover',P([(440,y-T/2),(954,y-T/2),(954,356),(954-Wd,356+Wd*tan(30)),(954-Wd,y+T/2),(440,y+T/2)]))
    p.box('mouth',548,814,354,476,w=Wd*.96)
    p.box('field',444,922,594,912,[752]);p.V('field_stem',683-Wd/2,594,912,Wd,0,0)
    # 案
    p.c=4
    p.B('roof_dot',[(470,26),(512,80),(520,152)],50,96,cs=-28,ce=0)
    y=148
    p.add('roof',P([(48,y-T/2),(48+W,y-T/2),(48+W,232),(48,232+W*tan(30))]))
    if k=='B': p.add('roof',P([(90,y-T/2),(872,y-T/2),(908,y-T/2-52),(976,y+6),(950,226),(950-W,226+W*.45),(950-W,y+T/2),(90,y+T/2)]))
    else: p.add('roof',P([(90,y-T/2),(952,y-T/2),(952,232),(952-W,232+W*tan(30)),(952-W,y+T/2),(90,y+T/2)]))
    q=W/100
    p.add('woman_turn',P([(440,214),(440+92*q,236),(326,480),(196,486)]));p.add('woman_turn',f'M196,486 L330,444 C520,458 730,494 956,552 L{R(956-32*q)},{R(552+72*min(q,1.1))} C690,570 450,506 196,486 Z')
    p.B('woman_sweep',[(742,232),(700,470),(470,580),(60,602)],96,34,cs=12,pw=1.3)
    p.H('woman_beam',38,966,378,tri=40);p.H('wood_beam',38,966,728,tri=46)
    p.V('wood_stem',500-W/2,{'A':640,'B':650,'C':652}[k],966);o=W*.96-14
    p.B('wood_sweep',[(500-o,728),(346,842),(220,904),(54,944)],92,32,cs=0,pw=1.1)
    p.B('wood_press',[(500+W*.91-14,728),(650,836),(790,884),(946,918)],82,98,cs=0,ce=-62)
    # 調
    p.c=5;speech(p,.93,-6)
    x=474;w=W*.92;wi=62 if k=='C' else max(56,Wd*.72);ti=50 if k=='C' else T
    p.B('zhou_left',[(x+w/2,54),(x+w/2,560),(x+w/2-14,790),(400,956)],92,40,cs=0,pw=1.5)
    if k=='B': p.add('zhou_turn',P([(x+30,54),(872,54),(906,10),(976,72),(954,102),(954,960),(870,960),(796,892),(954-Wd,892),(954-Wd,54+T),(x+30,54+T)]))
    else: p.add('zhou_turn',P([(x+30,54),(954,54),(954,958),(806,958),(780,958-T),(954-Wd,958-T),(954-Wd,54+T),(x+30,54+T)]))
    a,b=x+w+42,954-Wd-(40 if k=='A' else 48);m=(a+b)/2
    p.H('earth_top',a+18,b-18,230,0,t=ti);p.V('earth_stem',m-wi/2,142,392,wi,top=0,foot=0);p.H('earth_base',a,b,392,0,t=ti)
    s.T=ti;p.box('mouth',a+6,b-6,548,772,w=wi);s.T=T
    # 查
    p.c=6
    p.H('wood_beam',38,966,176);p.V('wood_stem',500-W/2,30,476)
    p.B('wood_sweep',[(500-o,176),(352,312),(220,420),(44,494)],92,32,cs=0,pw=1.1)
    p.B('wood_press',[(500+W*.91-14,176),(652,312),(790,416),(954,466)],82,98,cs=0,ce=-58)
    if k=='B' and br:
        p.box('sun',240,760,560,812)
        y=686;a,b=240+Wd+30,760-Wd-30;h=52
        p.add('sun_eye',f'M{R(a)},{y} C{R(a+50)},{y-h} {R(b-50)},{y-h} {R(b)},{y} C{R(b-50)},{y+h} {R(a+50)},{y+h} {R(a)},{y} Z')
    else: p.box('sun',252,748,562,806,[684])
    p.H('sun_ground',34,968,926)
    return p
