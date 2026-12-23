# 標準字的繪圖工具：變寬筆畫、曲線擬合、路徑平移
import numpy as np, math
R=lambda v:int(round(v))
def P(pts): return 'M'+' L'.join(f'{R(x)},{R(y)}' for x,y in pts)+' Z'
def bez(p,t):
    p=[np.array(q,float) for q in p];n=len(p)-1
    return sum(math.comb(n,k)*((1-t)**(n-k)*t**k)[:,None]*p[k] for k in range(n+1))
def fit(Q,t0,t1):
    Q=np.array(Q);d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))];L=d[-1];u=d/L
    a,b=Q[0],Q[-1];t0=t0/np.hypot(*t0);t1=t1/np.hypot(*t1)
    for _ in range(12):
        B=[(1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3]
        A1=B[1][:,None]*t0;A2=-B[2][:,None]*t1
        T=Q-(B[0]+B[1])[:,None]*a-(B[2]+B[3])[:,None]*b
        M=np.array([[ (A1*A1).sum(),(A1*A2).sum()],[(A1*A2).sum(),(A2*A2).sum()]]);v=np.array([(A1*T).sum(),(A2*T).sum()])
        try:s=np.linalg.solve(M,v)
        except Exception:s=[L/3,L/3]
        if min(s)<L*.05: s=[L/3,L/3]
        c=[a,a+s[0]*t0,b-s[1]*t1,b]
        S=bez(c,np.linspace(0,1,200));ds=((Q[:,None]-S[None])**2).sum(2);u=ds.argmin(1)/199.;u[0]=0;u[-1]=1
    return c
def blade(cl,ws,we,pw=1.0,cs=None,ce=None,wm=None):
    """中心線 cl(3或4點)、起寬 ws、收寬 we；cs/ce=切口方向角(度,由水平量,y向下)；wm=中段寬"""
    t=np.linspace(0,1,60);C=bez(cl,t)
    n=len(cl)-1;D=np.gradient(C,axis=0);D/=np.hypot(*D.T)[:,None];N=np.c_[-D[:,1],D[:,0]]
    w=ws+(we-ws)*t**pw
    if wm: w=w+4*t*(1-t)*(wm-(ws+we)/2)
    A=C+N*w[:,None]/2;B=C-N*w[:,None]/2
    def cut(i,ang,W):
        # 把兩端點沿切線滑到指定切口角
        if ang is None:return
        c=C[i];d=D[i];v=np.array([math.cos(math.radians(ang)),math.sin(math.radians(ang))])
        k=v@N[i];
        if abs(k)<.2:return
        v=v/k*W/2
        return c+v,c-v
    r=cut(0,cs,ws)
    if r:
        a,b=r
        A=np.vstack([a,A[((A-a)@D[0])>4]]);B=np.vstack([b,B[((B-b)@D[0])>4]])
    r=cut(-1,ce,we)
    if r:
        a,b=r
        A=np.vstack([A[((A-a)@D[-1])<-4],a]);B=np.vstack([B[((B-b)@D[-1])<-4],b])
    fa=fit(A,A[1]-A[0],A[-1]-A[-2]);fb=fit(B[::-1],B[-2]-B[-1],B[0]-B[1])
    f=lambda p:f'{R(p[0])},{R(p[1])}'
    return f'M{f(fa[0])} C{f(fa[1])} {f(fa[2])} {f(fa[3])} L{f(fb[0])} C{f(fb[1])} {f(fb[2])} {f(fb[3])} Z'
def pts(d):
    import re
    return [tuple(map(float,m)) for m in re.findall(r'(-?[\d.]+),(-?[\d.]+)',d)]
def shift(d,dx,dy):
    import re
    return re.sub(r'(-?[\d.]+),(-?[\d.]+)',lambda m:f'{R(float(m[1])+dx)},{R(float(m[2])+dy)}',d)
