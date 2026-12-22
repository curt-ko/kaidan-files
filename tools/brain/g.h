// 規則 + 公式電腦 + 神經網路。牌 = 地點*13 + k，k<3 是懸賞
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#ifndef __wasm__
#include <dispatch/dispatch.h>
#include <time.h>
#endif
typedef uint64_t u64;
typedef struct{u64 s;}R;
static inline u64 rn(R*r){u64 z=(r->s+=0x9E3779B97F4A7C15ull);z=(z^z>>30)*0xBF58476D1CE4E5B9ull;z=(z^z>>27)*0x94D049BB133111EBull;return z^z>>31;}
static inline int ri(R*r,int n){return(int)((rn(r)>>32)*(u64)n>>32);}
static inline float rf(R*r){return(rn(r)>>40)*(1.f/16777216.f);}
typedef struct{uint16_t h[2][5],e[2][5],kn[2][5],dm[5];uint8_t dp[5][13],dl[5],top[2][5],n[2][5],b[2][5];int16_t s[2][5];int deck;uint8_t pile[50];}G;
#define num(k) ((k)<3?0:(k)-2)
#define CNT(x) __builtin_popcount(x)
static uint8_t SUM[8192];
static void init(){for(int m=1;m<8192;m++){int k=31-__builtin_clz(m);SUM[m]=SUM[m&~(1<<k)]+num(k);}}
static inline int above(int t){return 8191&~((1<<(t+3))-1);}
static inline int canp(const G*g,int p,int c,int k){int t=g->top[p][c],v=num(k);return v?v>t:!t;}
static void deal(G*g,R*r){uint8_t d[65];for(int i=0;i<65;i++)d[i]=i;for(int i=64;i>0;i--){int j=ri(r,i+1);uint8_t t=d[i];d[i]=d[j];d[j]=t;}
 memset(g,0,sizeof*g);for(int i=0;i<16;i++)g->h[i&1][d[i]/13]|=1<<d[i]%13;g->deck=49;memcpy(g->pile,d+16,49);}
// 動作：牌 | 放 <<7 | 抽 <<8（5=牌庫）
static inline void mv(G*g,int p,int a){int i=a&127,c=i/13,k=i%13,d=a>>8;g->h[p][c]&=~(1<<k);g->kn[p][c]&=~(1<<k);
 if(a&128){g->e[p][c]|=1<<k;g->top[p][c]=num(k);g->n[p][c]++;if(k<3)g->b[p][c]++;g->s[p][c]+=num(k);}else{g->dp[c][g->dl[c]++]=k;g->dm[c]|=1<<k;}
 if(d==5){int j=g->pile[--g->deck];g->h[p][j/13]|=1<<j%13;}else{int j=g->dp[d][--g->dl[d]];g->dm[d]&=~(1<<j);g->h[p][d]|=1<<j;g->kn[p][d]|=1<<j;}}
static inline int rs(int s,int b,int n){return n?(s-20)*(1+b)+(n>=8?20:0):0;}
static int marg(const G*g,int p){int t=0;for(int c=0;c<5;c++)t+=rs(g->s[p][c],g->b[p][c],g->n[p][c])-rs(g->s[1-p][c],g->b[1-p][c],g->n[1-p][c]);return t;}
static int score(const G*g,int p){int t=0;for(int c=0;c<5;c++)t+=rs(g->s[p][c],g->b[p][c],g->n[p][c]);return t;}
// ---- 公式 ----
typedef struct{float q,off,pad,padT,gift,deck,tempo,deny,ex,exAt,stall,rushAt,rushX,lateAt,late,bnt,open,g0,g1,gb,gb1,gs,skip,race;}W;
static const W OLD={.8,8,3,0,.5,3,.3,.3,12,7.5,4,1,1,4,15,0,0,1,.25,3,4,1,0,0};
static const W TT={.77,10.66,.81,1.4,.65,3.88,1.06,.26,10,7.72,7.83,1.27,.5,4.96,17.55,.96,4.21,.89,.4,4,5.55,1.11,-.04,2.39};
typedef struct{float x;int a;}AX;typedef struct{int na,nd;AX a[16],d[6];}LS;
static inline float val(const G*g,const W*w,float q,float pad,int c,int top,int n,int b,int s,int h){int ab=above(top);if(!top)ab=8191&~7;int dead=g->e[0][c]|g->e[1][c];
 int mine=ab&h,live=ab&~h&~dead,hb=top?0:CNT(h&7);float sum=s+SUM[mine]+q*SUM[live],cnt=n+CNT(mine)+q*CNT(live),ex=cnt+hb>=w->exAt?w->ex:0;
 if(n)return(sum-20)*(1+b+(sum>20?hb:0))+ex;float r=(sum-20-pad)*(1+hb)+ex;return r>0?r:0;}
static inline float lure(const G*g,const W*w,int p,int c,int v){int t=g->top[p][c];if(v?v<=t:t)return 0;if(g->n[p][c])return v?v*(1+g->b[p][c])*w->gs:w->gb1;return v?w->g0+v*w->g1:w->gb;}
static int quick(const G*g,int p,const W*w,LS*L){int o=1-p,left=(g->deck+1)>>1;float q=w->q*left/(g->deck+w->off),pad=w->pad+w->padT*(1-left/25.f);int pend=0;
 for(int c=0;c<5;c++)if(g->n[p][c])pend+=CNT(g->h[p][c]&(g->top[p][c]?above(g->top[p][c]):8191));
 int rush=pend>=left-w->rushAt;float stall=pend>left?w->stall:0;int d1=5,d2=5,a=-1;float x1=w->deck+(pend<left?w->race:0),x2=-1e9,ax=-1e9;
 if(L){L->na=L->nd=0;L->d[L->nd++]=(AX){x1,5};}
 for(int c=0;c<5;c++){int h=g->h[p][c],top=g->top[p][c],n=g->n[p][c],b=g->b[p][c],s=g->s[p][c],l=g->dl[c];if(!h&&!l)continue;float base=val(g,w,q,pad,c,top,n,b,s,h);
  if(l){int k=g->dp[c][l-1],v=num(k);float y=((v?v>top:!top)?val(g,w,q,pad,c,top,n,b,s,h|1<<k)-base:0)+w->deny*lure(g,w,o,c,v)+stall;if(L)L->d[L->nd++]=(AX){y,c};
   if(y>x1){d2=d1;x2=x1;d1=c;x1=y;}else if(y>x2){d2=c;x2=y;}}
  for(int m=h;m;m&=m-1){int k=__builtin_ctz(m),v=num(k),rest=h&~(1<<k),i=c*13+k;
   if(v?v>top:!top){float y=val(g,w,q,pad,c,v,n+1,b+(v?0:1),s+v,rest)-base+w->tempo+(v?-w->skip*(v-top-1):w->bnt);
    if(!n)y-=w->open+(left<=w->lateAt?w->late:0);else if(rush)y+=v*(1+b)*w->rushX;if(L)L->a[L->na++]=(AX){y,i|128};if(y>ax){ax=y;a=i|128;}}
   float y=val(g,w,q,pad,c,top,n,b,s,rest)-base-w->gift*lure(g,w,o,c,v);if(L)L->a[L->na++]=(AX){y,i};if(y>ax){ax=y;a=i;}}}
 return a|(((a&128)||(a&127)/13!=d1)?d1:d2)<<8;}
// 把 p 看不到的牌重新隨機分配
static void redeal(G*g,int p,R*r){uint8_t u[65];int n=0,o=1-p,need=0;
 for(int c=0;c<5;c++){int hid=g->h[o][c]&~g->kn[o][c];need+=CNT(hid);for(int m=hid;m;m&=m-1)u[n++]=c*13+__builtin_ctz(m);g->h[o][c]=g->kn[o][c];}
 for(int i=0;i<g->deck;i++)u[n++]=g->pile[i];
 for(int i=n-1;i>0;i--){int j=ri(r,i+1);uint8_t t=u[i];u[i]=u[j];u[j]=t;}
 for(int i=0;i<need;i++)g->h[o][u[i]/13]|=1<<u[i]%13;memcpy(g->pile,u+need,g->deck);}
// 困難：跟 bot.js 的 search 同樣做法，固定推演輪數
typedef struct{int a;float x;double t,q;int n;}CD;
static int cdx(const void*a,const void*b){float x=((CD*)a)->x,y=((CD*)b)->x;return x<y?1:x>y?-1:0;}
typedef struct{G g;CD c[96];int p,n,t;R r;}HS;
static void hbegin(HS*h,const G*g,int p,u64 seed){LS L;quick(g,p,&OLD,&L);CD*c=h->c;int n=0;for(int i=0;i<L.na;i++)for(int j=0;j<L.nd;j++)if((L.a[i].a&128)||L.d[j].a!=(L.a[i].a&127)/13)c[n++]=(CD){L.a[i].a|L.d[j].a<<8,L.a[i].x+L.d[j].x,0,0,0};
 qsort(c,n,sizeof*c,cdx);h->n=n>12?12:n;h->g=*g;h->p=p;h->t=0;h->r.s=seed;}
// 再推演 m 輪；回傳 1 = 只剩一個選項
static int hstep(HS*h,int m){CD*c=h->c;int n=h->n,p=h->p;
 for(;m>0&&n>1;m--,h->t++){G d=h->g;redeal(&d,p,&h->r);for(int i=0;i<n;i++){G e=d;mv(&e,p,c[i].a);for(int q=1-p,k=0;e.deck>0&&k<160;q=1-q,k++)mv(&e,q,quick(&e,q,&OLD,0));int z=marg(&e,p);c[i].t+=z;c[i].q+=z*z;c[i].n++;}
  if(h->t%25==24){double se[12];for(int i=0;i<n;i++)c[i].x=c[i].t/c[i].n;qsort(c,n,sizeof*c,cdx);for(int i=0;i<n;i++){double v=c[i].q/c[i].n-c[i].x*c[i].x;se[i]=sqrt((v>1?v:1)/c[i].n);}
   int k=1;for(int i=1;i<n;i++)if(c[i].x+1.5*se[i]>=c[0].x-1.5*se[0])c[k++]=c[i];n=k;}}
 h->n=n;return n<2;}
static int hbest(HS*h){for(int i=0;i<h->n;i++)if(h->c[i].n)h->c[i].x=h->c[i].t/h->c[i].n;qsort(h->c,h->n,sizeof(CD),cdx);return h->c[0].a;}
static int hard(const G*g,int p,int rounds,R*r){HS h;hbegin(&h,g,p,rn(r));hstep(&h,rounds);return hbest(&h);}
// ---- 神經網路：每個地點共用同一個編碼器，相加後再過一層 ----
#define NI 128
#define H1 96
#define H2 64
#define H3 64
typedef struct{float a[NI][H1],ab[H1],b[H1][H2],bb[H2],c[H2][H3],cb[H3],d[H3],db;}NET;
#define NP (sizeof(NET)/sizeof(float))
#define SC 40.f
// 地點 c 的輸入，p 的視角
static inline void bits(float*x,int m){int b=CNT(m&7);for(int i=0;i<3;i++)x[i]=b>i;for(int k=3;k<13;k++)x[k]=m>>k&1;}
static const int DT[12]={1,2,3,4,6,8,10,14,18,24,32,40};
static void feat(const G*g,int p,int c,int fromDeck,float*x){int o=1-p;memset(x,0,NI*4);
 bits(x,g->h[p][c]);bits(x+13,g->e[p][c]);bits(x+26,g->e[o][c]);bits(x+39,g->kn[o][c]);bits(x+52,g->dm[c]);bits(x+65,g->kn[p][c]);
 int l=g->dl[c];if(l){int k=g->dp[c][l-1];x[78+num(k)]=1;}if(l>1){int k=g->dp[c][l-2];x[89+num(k)]=1;}
 float*y=x+100;y[0]=g->s[p][c]/20.f;y[1]=g->s[o][c]/20.f;y[2]=g->n[p][c]/8.f;y[3]=g->n[o][c]/8.f;y[4]=g->b[p][c]/3.f;y[5]=g->b[o][c]/3.f;y[6]=g->top[p][c]/10.f;y[7]=g->top[o][c]/10.f;
 y[8]=rs(g->s[p][c],g->b[p][c],g->n[p][c])/SC;y[9]=rs(g->s[o][c],g->b[o][c],g->n[o][c])/SC;y[10]=g->n[p][c]>0;y[11]=g->n[o][c]>0;
 float*z=x+112;z[0]=g->deck/49.f;z[1]=fromDeck;for(int i=0;i<12;i++)z[2+i]=g->deck<=DT[i];}
static void enc(const NET*w,const float*x,float*h1,float*h2){memcpy(h1,w->ab,sizeof w->ab);for(int i=0;i<NI;i++){float v=x[i];if(v)for(int j=0;j<H1;j++)h1[j]+=v*w->a[i][j];}
 memcpy(h2,w->bb,sizeof w->bb);for(int j=0;j<H1;j++){float v=h1[j]=h1[j]>0?h1[j]:0;if(v)for(int k=0;k<H2;k++)h2[k]+=v*w->b[j][k];}for(int k=0;k<H2;k++)h2[k]=h2[k]>0?h2[k]:0;}
static float head(const NET*w,const float*s,float*h3){memcpy(h3,w->cb,sizeof w->cb);for(int k=0;k<H2;k++){float v=s[k];if(v)for(int j=0;j<H3;j++)h3[j]+=v*w->c[k][j];}float y=w->db;for(int j=0;j<H3;j++){h3[j]=h3[j]>0?h3[j]:0;y+=h3[j]*w->d[j];}return y;}
// 只補上跟 base 不同的輸入，不必整個重算；out 是投影到第三層的結果（相加後才過 ReLU，所以能直接加減）
static inline void l2(const NET*w,const float*p1,float*out){float h2[H2];memcpy(h2,w->bb,sizeof h2);for(int j=0;j<H1;j++){float v=p1[j];if(v>0)for(int k=0;k<H2;k++)h2[k]+=v*w->b[j][k];}
 memset(out,0,H3*4);for(int k=0;k<H2;k++){float v=h2[k];if(v>0)for(int j=0;j<H3;j++)out[j]+=v*w->c[k][j];}}
static inline void delta(const NET*w,const float*x,const float*bx,const float*bp,float*p1,float*out){memcpy(p1,bp,H1*4);for(int i=0;i<NI;i++){float v=x[i]-bx[i];if(v)for(int j=0;j<H1;j++)p1[j]+=v*w->a[i][j];}l2(w,p1,out);}
static inline float top3(const NET*w,const float*s){float y=w->db;for(int j=0;j<H3;j++)y+=(s[j]>0?s[j]:0)*w->d[j];return y;}
// 列出 p 的所有動作與估值（單位：分）。回傳動作數
static int evals(const NET*w,const G*g0,int p,AX*out){G g=*g0;float X[2][5][NI],P1[2][5][H1],E[2][5][H3],S[2][H3],D[5][H3],x[NI],t1[H1];int n=0;
 for(int f=0;f<2;f++){g.deck=g0->deck-f;memcpy(S[f],w->cb,sizeof S[f]);for(int c=0;c<5;c++){feat(&g,p,c,f,X[f][c]);
   if(f)delta(w,X[1][c],X[0][c],P1[0][c],P1[1][c],E[1][c]);
   else{memcpy(P1[0][c],w->ab,sizeof w->ab);for(int i=0;i<NI;i++){float v=X[0][c][i];if(v)for(int j=0;j<H1;j++)P1[0][c][j]+=v*w->a[i][j];}l2(w,P1[0][c],E[0][c]);}
   for(int k=0;k<H3;k++)S[f][k]+=E[f][c][k];}}
 g.deck=g0->deck;// D[c]：只拿棄置區 c 的牌，先扣掉原本的 E
 for(int c=0;c<5;c++)if(g.dl[c]){int j=g.dp[c][--g.dl[c]];g.dm[c]&=~(1<<j);g.h[p][c]|=1<<j;g.kn[p][c]|=1<<j;feat(&g,p,c,0,x);delta(w,x,X[0][c],P1[0][c],t1,D[c]);for(int q=0;q<H3;q++)D[c][q]-=E[0][c][q];g.dl[c]++;g.dm[c]|=1<<j;g.h[p][c]&=~(1<<j);g.kn[p][c]&=~(1<<j);}
 for(int c=0;c<5;c++){int sb=0;for(int m=g0->h[p][c];m;m&=m-1){int k=__builtin_ctz(m);if(k<3){if(sb)continue;sb=1;}int v=num(k);
  for(int pl=0;pl<2;pl++){if(pl&&!canp(g0,p,c,k))continue;G t=*g0;t.h[p][c]&=~(1<<k);t.kn[p][c]&=~(1<<k);
   if(pl){t.e[p][c]|=1<<k;t.top[p][c]=v;t.n[p][c]++;if(k<3)t.b[p][c]++;t.s[p][c]+=v;}else{t.dp[c][t.dl[c]++]=k;t.dm[c]|=1<<k;}
   int code=c*13+k|pl<<7;float e2[H3],s[H3];
   if(g0->deck==1)out[n++]=(AX){marg(&t,p),code|5<<8};
   else{t.deck=g0->deck-1;feat(&t,p,c,1,x);delta(w,x,X[1][c],P1[1][c],t1,e2);for(int q=0;q<H3;q++)s[q]=S[1][q]-E[1][c][q]+e2[q];out[n++]=(AX){top3(w,s)*SC,code|5<<8};}
   t.deck=g0->deck;int any=0;for(int d=0;d<5;d++)any|=g0->dl[d]&&d!=c;if(any){feat(&t,p,c,0,x);delta(w,x,X[0][c],P1[0][c],t1,e2);for(int q=0;q<H3;q++)e2[q]+=S[0][q]-E[0][c][q];}
   for(int d=0;d<5;d++){if(!g0->dl[d])continue;if(d==c){if(!pl)continue;G u=t;int j=u.dp[c][--u.dl[c]];u.dm[c]&=~(1<<j);u.h[p][c]|=1<<j;u.kn[p][c]|=1<<j;feat(&u,p,c,0,x);delta(w,x,X[0][c],P1[0][c],t1,s);for(int q=0;q<H3;q++)s[q]+=S[0][q]-E[0][c][q];}
    else for(int q=0;q<H3;q++)s[q]=e2[q]+D[d][q];
    out[n++]=(AX){top3(w,s)*SC,code|d<<8};}}}}
 return n;}
static int greedy(const NET*w,const G*g,int p){AX a[100];int n=evals(w,g,p,a),b=0;for(int i=1;i<n;i++)if(a[i].x>a[b].x)b=i;return a[b].a;}
