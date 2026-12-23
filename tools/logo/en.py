from eng import *
from zh import style,tan
H0=700
def ribbon(segs,ws):
    "segs: 連續三次曲線；ws: 各節點筆寬"
    A,Bk=[],[]
    for i,c in enumerate(segs):
        t=np.linspace(0,1,60);C=bez(c,t);D=np.gradient(C,axis=0);D/=np.hypot(*D.T)[:,None]
        e=np.array(c[1],float)-c[0];D[0]=e/np.hypot(*e);e=np.array(c[3],float)-c[2];D[-1]=e/np.hypot(*e)
        N=np.c_[-D[:,1],D[:,0]];w=ws[i]+(ws[i+1]-ws[i])*(3*t*t-2*t**3)
        for L,s in((A,1),(Bk,-1)):
            Q=C+s*N*w[:,None]/2;L.append(fit(Q,D[0],D[-1]))
    f=lambda p:f'{R(p[0])},{R(p[1])}'
    d='M'+f(A[0][0])+''.join(f' C{f(q[1])} {f(q[2])} {f(q[3])}' for q in A)+' L'+f(Bk[-1][3])+''.join(f' C{f(q[2])} {f(q[1])} {f(q[0])}' for q in Bk[::-1])
    return d+' Z'
def letters(k,br=True):
    s=style(k);W,T={'A':(82,44),'B':(120,42),'C':(136,82)}[k];h=H0
    c30,c14=tan(30),tan(14);sf=34 if k=='B' else 0;sh=58
    def stem(x,y0=0,y1=h,w=W,top=1,foot=1,l=1,r=1,cut=None):
        "直筆：黑體斜切，明體楔形襯線"
        if k=='B':
            p=[]
            p+=[(x-sf*l,y0),(x+w+sf*r,y0),(x+w,y0+sh)] if top else [(x,y0),(x+w,y0)]
            p+=[(x+w,y1-sh),(x+w+sf*r,y1),(x-sf*l,y1),(x,y1-sh)] if foot else [(x+w,y1),(x,y1)]
            if top:p.append((x,y0+sh))
            return P(p)
        k0=w*c14 if top else 0;k1=w*(c14 if cut is None else cut) if foot else 0
        return P([(x,y0),(x+w,y0+k0),(x+w,y1-k1),(x,y1)])
    def arm(x0,x1,y,up=0):
        "橫臂：右端 30° 斜切；明體末端加楔形。up=-1 頂臂、1 底臂、0 中臂"
        if k=='B':
            e=88
            if up==-1:return P([(x0,y),(x1,y),(x1+6,y+T+e),(x1-46,y+T),(x0,y+T)])
            if up==1:return P([(x0,y),(x1-46,y),(x1+10,y-e),(x1,y+T),(x0,y+T)])
            return P([(x0,y),(x1-34,y),(x1,y-46),(x1,y+T+46),(x1-34,y+T),(x0,y+T)])
        if up==1:return P([(x0,y),(x1-T*c30,y),(x1,y+T),(x0,y+T)]) if 0 else P([(x0,y),(x1,y),(x1-T*c30,y+T),(x0,y+T)])
        return P([(x0,y),(x1,y),(x1-T*c30,y+T),(x0,y+T)])
    L=[];m=(h-T)/2
    def K():
        g=[]
        if k=='C' and br:
            g.append(('stem',[P([(0,95),(W,95+W*c14),(W,h+95-W*c30),(0,h+95)])]))
            x=W+46;j=h*.53
            g.append(('arms',[P([(x,j-70),(330,0),(488,0),(x+128,j-14),(512,h),(346,h),(x,j+72)])]));return g,512
        g.append(('stem',[stem(0)]))
        t=T*1.25 if k!='C' else T*1.35;w=460 if k!='C' else 500
        g.append(('arm',[P([(W-14,h*.60),(w-60-t*.2,0),(w-30+t*.95,0),(W-14,h*.60+t*1.15)]) if k!='B' else P([(W-14,h*.60),(w-108,44),(w-26,44),(W-14,h*.60+t*1.15)])]))
        x0=W+88 if k!='C' else W+70
        if k=='B': g.append(('leg',[P([(x0+6,h*.47),(x0+30,h*.36),(x0+92,h*.33),(w+18,h-34),(w+58,h),(w-128,h)])]));g.append(('serif',[P([(w-150,0),(w+40,0),(w-22,54),(w-114,54)])]))
        else: g.append(('leg',[P([(x0,h*.475),(x0+W*.62,h*.35),(w+24,h),(w+24-W*1.2,h)])]))
        return g,w+(40 if k=='B' else 22)
    def A():
        w={'A':540,'B':580,'C':580}[k];a=W*1.06;tn=T*1.12 if k!='C' else T*1.3;ap=w*.5
        g=[('right',[P([(ap-a*.62,0),(ap+a*.42,0),(w,h),(w-a*1.08,h)])]),('left',[P([(ap-a*.62,0) if k!='B' else (ap-30,40),(ap,0) if k!='B' else (ap+10,60),(tn*1.12,h),(0,h)])])]
        y=h*.63;ins=lambda yy:(tn*1.1+(ap-tn*1.1)*(1-yy/h),0)[0]
        xl=ins(y)-tn*.55;xr=ap-a*.6+(w-a*1.08-(ap-a*.6))*(y/h)+24
        g.append(('bar',[P([(xl-tn*.1,y),(xr,y),(xr+10,y+T),(xl-tn*.35,y+T)])]))
        if k=='B':g.append(('serifs',[P([(-42,h),(tn+66,h),(68,h-50),(17,h-50)]),P([(w-a*1.08-44,h),(w+42,h),(w-18,h-54),(w-a*1.08-18,h-54)])]))
        return g,w
    def I(): return [('stem',[stem(0)])],W
    def D():
        w={'A':500,'B':560,'C':520}[k]
        q=lambda x0,x1,y0,y1,rx:(f'M{R(x0)},{R(y0)} L{R(x1-rx)},{R(y0)} C{R(x1-rx*.42)},{R(y0)} {R(x1)},{R(y0+(y1-y0)*.2)} {R(x1)},{R((y0+y1)/2)} C{R(x1)},{R(y1-(y1-y0)*.2)} {R(x1-rx*.42)},{R(y1)} {R(x1-rx)},{R(y1)} L{R(x0)},{R(y1)} Z')
        o=q(0,w,0,h,w*.62);i=[(W,T),(W,h-T)];xi=w-W*1.04;rx=(xi-W)*.72
        inn=f'M{R(W)},{R(T)} L{R(W)},{R(h-T)} L{R(xi-rx)},{R(h-T)} C{R(xi-rx*.4)},{R(h-T)} {R(xi)},{R(T+(h-2*T)*.8)} {R(xi)},{R(h/2)} C{R(xi)},{R(T+(h-2*T)*.2)} {R(xi-rx*.4)},{R(T)} {R(xi-rx)},{R(T)} Z'
        g=[('bowl',[o+' '+inn])]
        if k=='B':g.append(('serifs',[P([(-sf,0),(20,0),(20,sh),(0,sh)]),P([(-sf,h),(20,h),(20,h-sh),(0,h-sh)])]))
        return g,w
    def N():
        w={'A':510,'B':570,'C':540}[k];t=(T*1.35 if k!='C' else W*.86);a=W*1.12
        g=[('left',[stem(0,0,h,t,top=0,r=.8) if k!='B' else P([(0,30),(t,30),(t,h-46),(t+38,h),(-38,h),(0,h-46)])]),('right',[P([(w-t,0),(w,0),(w,h),(w-t,h)]) if k!='B' else P([(w-t-38,0),(w+38,0),(w,46),(w,h),(w-t,h),(w-t,46)])]),
           ('diagonal',[P([(0,0),(a,0),(w,h-(0 if k!='B' else 0)),(w-a*.98,h)] if k!='B' else [(-44,0),(a-10,0),(w,h-150),(w,h+8),(w-t*1.1,h+8),(0,46)])])]
        if k!='B': g[2]=('diagonal',[P([(0,0),(a*.92,0),(w,h-a*.35),(w,h),(w-a*.92,h),(0,a*.35)])])
        return g,w
    def F():
        w={'A':400,'B':440,'C':420}[k];d=190 if (k=='A' and br) else 0
        return [('stem',[stem(0,0,h+d,cut=c30 if d else None,top=0) if k!='B' else stem(0,r=.0) if 0 else P([(-sf,0),(W,0),(W,h-sh),(W+sf,h),(-sf,h),(0,h-sh),(0,sh)])]),('arm_top',[arm(W/2,w,0,-1)]),('arm_mid',[arm(W/2,w-70,h*.46)])],w
    def Lt():
        w={'A':390,'B':440,'C':410}[k]
        return [('stem',[stem(0,foot=0) if k!='B' else P([(-sf,0),(W+sf,0),(W,sh),(W,h),(-sf,h),(0,h-sh),(0,sh)])]),('arm_base',[arm(W/2,w,h-T,1)])],w
    def Et():
        w={'A':410,'B':460,'C':430}[k];y=(h-T)/2-6
        st=stem(0,top=0,foot=0) if k!='B' else P([(-sf,0),(W,0),(W,h),(-sf,h),(0,h-sh),(0,sh)])
        g=[('stem',[st]),('arm_top',[arm(W/2,w-14,0,-1)])]
        if k=='B' and br:
            a,b,yy,e=W+34,w-32,h/2-4,46
            g.append(('eye',[f'M{a},{R(yy)} C{a+56},{R(yy-e)} {b-56},{R(yy-e)} {b},{R(yy)} C{b-56},{R(yy+e)} {a+56},{R(yy+e)} {a},{R(yy)} Z']))
        else: g.append(('arm_mid',[arm(W/2,w-64,y)]))
        return g+[('arm_base',[arm(W/2,w+4,h-T,1)])],w
    def St():
        w={'A':430,'B':450,'C':470}[k];t=T;a,b=W*.46,w-W*.46;o=8;y0,y1=t/2-o,h-t/2+o;u=W*.92
        n=[(w-T*.6-14,h*.235),(w*.50,y0),(a,h*.262),(w*.5,h*.497),(b,h*.735),(w*.47,y1),(T*.5+6,h*.755)]
        segs=[[n[0],(w-T*.6-50,h*.09),(w*.66,y0),n[1]],[n[1],(w*.24,y0),(a,h*.12),n[2]],[n[2],(a,h*.40),(w*.33,h*.445),n[3]],[n[3],(w*.70,h*.558),(b,h*.60),n[4]],[n[4],(b,h*.88),(w*.76,y1),n[5]],[n[5],(w*.28,y1),(T*.5+40,h*.92),n[6]]]
        e=T if k!='B' else T*2.3
        g=[('spine',[ribbon(segs,[e,t,u*.98,W*1.16,u*1.02,t,e])])]
        return g,w
    seq=[('k',K),('a',A),('i',I),('d',D),('a2',A),('n',N),(' ',None),('f',F),('i2',I),('l',Lt),('e',Et),('s',St)]
    sp={'A':100,'B':122,'C':70}[k];kern={'A':{'k':-66,'a':-26,'d':-50,'a2':-24,'f':-14,'l':-22,'e':-18},'B':{'k':-22,'a':-14,'d':-34,'a2':-4,'n':0,'f':-28,'l':-36,'e':-30},'C':{'k':-34,'a':-14,'d':-20,'a2':-10}}[k]
    if k=='C' and br:kern['k']=-14
    x=40;out=[]
    for n,fn in seq:
        if fn is None:x+={'A':170,'B':190,'C':170}[k];continue
        g,w=fn()
        for nm,ds in g:out.append((f'{n}_{nm}',[shift(d,x,60) for d in ds]))
        x+=w+sp+kern.get(n,0)
    return out,x-sp+40
