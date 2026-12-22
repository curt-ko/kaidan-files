#include "g.h"
#include "brain.h"
static NET net;static BR br;static HS hs;static uint8_t in[400];static uint16_t wb[NP];
#define X(n) __attribute__((export_name(#n)))
static float half(uint16_t h){uint32_t s=(h&0x8000u)<<16,e=h>>10&31,m=h&1023;if(!e)return(s?-1.f:1.f)*(float)m*5.9604645e-8f;union{uint32_t i;float f;}u={s|(e+112)<<23|m<<13};return u.f;}
X(input) uint8_t*input(){return in;}
X(weights) uint16_t*weights(){return wb;}
X(size) int size(){return NP;}
X(init) void winit(){init();float*p=(float*)&net;for(size_t i=0;i<NP;i++)p[i]=half(wb[i]);}
// 輸入：依序是 我的手牌、對手已知的牌、對手看過我拿走的牌、對手手牌數、牌庫數、雙方檔案（10 條）、棄置區（5 疊），每段前面是張數
static void parse(G*o){G g;memset(&g,0,sizeof g);uint8_t*q=in,see[65]={0};int n;
 n=*q++;while(n--){int i=*q++;see[i]=1;g.h[0][i/13]|=1<<i%13;}n=*q++;while(n--){int i=*q++;see[i]=1;g.h[1][i/13]|=1<<i%13;g.kn[1][i/13]|=1<<i%13;}n=*q++;while(n--){int i=*q++;if(g.h[0][i/13]>>i%13&1)g.kn[0][i/13]|=1<<i%13;}
 int need=*q++;for(int c=0;c<5;c++)need-=CNT(g.kn[1][c]);g.deck=*q++;
 for(int p=0;p<2;p++)for(int c=0;c<5;c++){n=*q++;while(n--){int i=*q++,k=i%13;see[i]=1;g.e[p][c]|=1<<k;g.top[p][c]=num(k);g.n[p][c]++;if(k<3)g.b[p][c]++;g.s[p][c]+=num(k);}}
 for(int c=0;c<5;c++){n=*q++;while(n--){int i=*q++;see[i]=1;g.dp[c][g.dl[c]++]=i%13;g.dm[c]|=1<<i%13;}}
 int d=0;for(int i=0;i<65;i++)if(!see[i]){if(need>0){need--;g.h[1][i/13]|=1<<i%13;}else if(d<g.deck)g.pile[d++]=i;}
 *o=g;}
#define SEED (u64)(uint32_t)seed*0x9E3779B97F4A7C15ull
X(start) void start(int seed,int K,float tau,int ahead,int only){G g;parse(&g);deckOnly=only;cut=ahead;bstart(&br,&net,&g,0,K,tau,SEED);}
X(round) int wround(){return bround(&br,&net);}
X(rounds) int wrounds(){return br.rounds;}
X(used) int wused(){return br.used;}
X(best) int wbest(){return bbest(&br);}
// 多執行緒用：每個候選的 [動作, 網路估分, 差距總和, 差距平方和, 輪數]
static double sm[80];X(sums) double*wsums(){for(int j=0;j<br.n;j++){double*o=sm+j*5;o[0]=br.a[j].a;o[1]=br.a[j].x;o[2]=br.t[j];o[3]=br.q[j];o[4]=br.m[j];}return sm;}
X(count) int wcount(){return br.n;}
// 困難
X(hstart) void whstart(int seed){G g;parse(&g);hbegin(&hs,&g,0,SEED);}
X(hround) int whround(){return hstep(&hs,25);}
X(hbest) int whbest(){return hs.c[0].a;}
