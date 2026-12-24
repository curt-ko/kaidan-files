# 充血的眼睛，照牌面的畫法：色塊一層疊一層、柔光、收尖的摺線。「小」給地獄鈕用，血絲較少
# python3 tools/build-eye.py img/eye.svg；python3 tools/build-eye.py img/eye-s.svg 小；python3 tools/build-eye.py img/eye-shut.svg 小 閉
import sys, math, random
SM='小' in sys.argv
N,F,C,D,E,L,R,S='#0f191c','#e8ede7','#832834','#5b1c26','#38141b','#e6bfae','#b0202b','#e5484d'
f=lambda v:f'{v:.2f}'.rstrip('0').rstrip('.')
P=lambda d,c,o=1:f'<path d="{d}" fill="{c}"'+(f' opacity="{o}"' if o<1 else '')+'/>'
Q=lambda d,c,w,o=1:f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'+(f' opacity="{o}"' if o<1 else '')+'/>'
M0,M1,M2='#2e4143','#5d6f6d','#b1bcb6' # 閉眼的眼皮：牆面到霧的三階
X,Y=30.5,20.2; RI=10.2
ball='M4.500 22.500C11 12.500 19 7 29.500 7S49 11 55.500 19.500C49.500 28.500 41 33.500 31 33.500S11.500 29 4.500 22.500z'.replace('00 ',' ')
lid='M.8 23.400C8 10.500 17 3.600 29.500 3.600S51.500 8.400 59.200 18.600C52.500 29.500 42.500 35 31 35S9.500 30.500 .8 23.400z'
# 血絲：由粗到細的一條實心形，兩側各幾條主幹，主幹再分叉
def curve(p): # 相鄰兩點的中點當端點，轉折就圓了
    o=f'{f(p[0][0])} {f(p[0][1])}'
    for (a,b),(c,d) in zip(p[1:-1],p[2:]): o+=f'Q{f(a)} {f(b)} {f((a+c)/2)} {f((b+d)/2)}'
    return o+f'L{f(p[-1][0])} {f(p[-1][1])}'
rnd=random.Random(5 if SM else 8); veins=[]
def vein(x,y,a,w,steps,lv):
    pts=[(x,y)];st=1.15;kids=[]
    for i in range(steps):
        want=math.atan2(Y-y,X-x); a+=rnd.uniform(-.42,.42)+.25*math.sin(want-a); x+=math.cos(a)*st;y+=math.sin(a)*st
        if math.hypot(x-X,y-Y)<RI+1.1: break
        pts.append((x,y))
        if lv<2 and i>1 and rnd.random()<(.34 if not SM else .16): kids.append((x,y,a+rnd.choice([-1,1])*rnd.uniform(.5,.9),w*(1-i/steps)*.75,int((steps-i)*.8)+1,lv+1))
    if len(pts)<3: return
    l,r=[],[]
    for i,(px,py) in enumerate(pts):
        qx,qy=pts[min(i+1,len(pts)-1)]; ox,oy=pts[max(i-1,0)]; t=math.atan2(qy-oy,qx-ox); h=w*(1-i/(len(pts)-1))/2+.03
        l.append((px-math.sin(t)*h,py+math.cos(t)*h)); r.append((px+math.sin(t)*h,py-math.cos(t)*h))
    veins.append('M'+curve(l)+'L'+curve(r[::-1])+'z')
    for k in kids: vein(*k)
W=.95 if SM else .74
roots=[(3.4,22.2,-.45),(3.2,22.6,0),(5.5,24.6,.1),(9,15.2,.45),(12.500,30.6,-.75),(56.8,18.8,3.5),(57,19.6,3.1),(54,22.8,2.95),(50.5,11.6,2.5),(46.5,31.8,-2.2)]
if not SM: roots+=[(16,9.2,.9),(20.5,33.2,-1.05),(43.5,7.4,2.3),(39,33.8,-2),(6.4,18.4,.1),(53.4,14.8,2.9),(8.5,27.6,-.3),(51,26.8,-2.8)]
for i,(x,y,a) in enumerate(roots): vein(x,y,a,W*(1 if i<10 else .7),13,0)
# 虹膜：像布幕一摺一摺往瞳孔收的尖角
def rays(m,r0,r1,wd,ph,j):
    g=random.Random(j);o=''
    for i in range(m):
        a=(i+ph)/m*2*math.pi+g.uniform(-.04,.04); b=wd/m*math.pi; k=r1+g.uniform(-.9,.9)
        o+=f'M{f(X+math.cos(a-b)*r0)} {f(Y+math.sin(a-b)*r0)}L{f(X+math.cos(a)*k)} {f(Y+math.sin(a)*k)}L{f(X+math.cos(a+b)*r0)} {f(Y+math.sin(a+b)*r0)}z'
    return o
m=14 if SM else 26
iris=f'<circle cx="{X}" cy="{Y}" r="{RI}" fill="{E}"/><circle cx="{X}" cy="{Y}" r="{RI-.9}" fill="{R}"/>'
iris+=P(rays(m,RI-.8,5.6,.62,0,1),D)+P(rays(m,RI-.8,7.4,.8,.5,2),E,.75)+f'<circle cx="{X}" cy="{Y}" r="7.4" fill="url(#g)"/>'
iris+=P(rays(m,3.4,6.2,.5,.5,3),'#ff8f7d',.8)
iris+=f'<circle cx="{X}" cy="{Y}" r="3.4" fill="{N}"/>'
# 反光是一道門的光，門裡站著牌上的那個人影
door='M33 12.700L36.900 13.300L36.500 18.500L32.900 18z'
man='M34.900 14.100a.8 .95 0 0 1 .42 1.720Q36 16.100 36.050 18.450L33.600 18.100Q33.700 16 34.450 15.800A.8 .95 0 0 1 34.900 14.100z'
glint=P(door,F)+('' if SM else P(man,N))
shade=P('M0 0H60V19.500C50 13 41 11 30 11S11 14.500 3 25z',E,.34)+P('M0 0H60V18.500C49 10.700 40 8.900 30 8.900S11 12 2 24.500z',E,.5)
SHUT='閉' in sys.argv
if SHUT: # 同一個外框，睜眼時在上緣的黑眼瞼跟著眼皮蓋下來；眼皮上暗下亮、兩道摺線，睫毛垂在下眼皮上，接縫漏一線紅
    seam='M.8 23.400C10 25.600 20 26.400 31 26S50 22.900 59.200 18.600C50 26.600 41 29.800 31 29.800S10 28 .8 23.400z'
    fold=P('M0 0H60V18.500C51 11 41 8.200 30 8.200S10 13.200 0 24.500z',M0,.75)+P('M9 17.200C16 11.400 23 9 30.500 9S45 11 51.500 15.500C45 12 38 10 30.500 10S16 12.700 9 17.200z',N)+P('M15.500 17.300C21 14.200 26 13 31 13S40 14 45 16.200C40 14.700 36 13.800 31 13.800S21 14.900 15.500 17.300z',M0,.9)
    low=P('M.8 23.400C10 28 20 29.500 31 29.500S50 26 59.200 18.600L60 40H0z',M0,.55)
    lash=''.join(f'M{f(x-.6)} {f(y-1)}L{f(x+.6)} {f(y-1)}L{f(x+dx)} {f(y+h)}z' for x,y,dx,h in [(11,27.8,-2.2,2.6),(17.500,29.1,-1.6,3.4),(24.500,29.6,-.8,3.9),(31.500,29.7,.1,4.1),(38.500,29.2,1,3.9),(45,27.6,1.9,3.5),(50.500,25.2,2.500,2.7)])
    red=P('M15 27.700C21 28.500 26 28.700 31 28.600S42 27.600 47 25.600C42 28.500 37 29.400 31 29.400S21 29.100 15 27.700z',S)
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" width="60" height="40"><defs><clipPath id="b"><path d="{lid}"/></clipPath><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="9" x2="0" y2="29"><stop offset="0" stop-color="{M1}"/><stop offset=".62" stop-color="{M2}"/><stop offset="1" stop-color="{M1}"/></linearGradient></defs><g clip-path="url(#b)">{P(lid,'url(#g)')}{fold}{low}{P(seam+lash,N)}{red}</g></svg>'''
else: svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" width="60" height="40"><defs><clipPath id="b"><path d="{ball}"/></clipPath><radialGradient id="g"><stop offset=".4" stop-color="{S}"/><stop offset=".7" stop-color="{S}" stop-opacity=".45"/><stop offset="1" stop-color="{S}" stop-opacity="0"/></radialGradient><radialGradient id="w" gradientUnits="userSpaceOnUse" cx="{X}" cy="{Y}" r="27"><stop offset=".42" stop-color="{L}" stop-opacity="0"/><stop offset=".68" stop-color="{L}" stop-opacity=".85"/><stop offset="1" stop-color="{R}" stop-opacity=".75"/></radialGradient></defs>{P(lid,N)}<g clip-path="url(#b)">{P(ball,F)}{P(ball,'url(#w)')}{P(''.join(veins),R)}{iris}{shade}{glint}{Q('M11.500 28.200C17 31.700 23.500 32.700 31 32.700S43 31.300 48 27.700',L,.7,.9)}</g>{Q('M3.500 24.200C12 31.200 21 34.200 31 34.200S50 30.500 56.800 20.800',C,.55,.95)}</svg>'''
open(sys.argv[1],'w').write(svg)
