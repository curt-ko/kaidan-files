#include "g.h"
// ./eval 甲 乙 局數（偶數；同一副牌兩邊各坐一次）。玩家：q=公式舊 t=公式新 hN=困難N輪 n:檔=網路 s:檔:K:輪:深=網路+搜尋
typedef struct{char k;int a,b,d,e;NET*w;}PL;
static NET*load(const char*f){FILE*p=fopen(f,"rb");NET*w=malloc(sizeof*w);fseek(p,16,0);if(fread(w,sizeof*w,1,p)!=1)exit(1);fclose(p);return w;}
static PL parse(char*s){PL p={s[0],0,0,0,0,0};if(s[0]=='h')p.a=atoi(s+1);if(s[0]=='n')p.w=load(s+2);if(s[0]=='s'||s[0]=='m'||s[0]=='o'||s[0]=='b'){char*f=strtok(s+2,":");p.w=load(f);p.a=atoi(strtok(0,":"));p.b=atoi(strtok(0,":"));p.d=atoi(strtok(0,":"));p.e=atoi(strtok(0,":"));}return p;}
static int cx(const void*a,const void*b){float x=((AX*)a)->x,y=((AX*)b)->x;return x<y?1:x>y?-1:0;}
// 檔:K:輪:牌庫上限:先驗誤差x10。只有網路第一名以外的動作「合併後」更好才換
static int srch(PL*P,const G*g,int p,R*r){if(g->deck>P->d)return greedy(P->w,g,p);AX a[100];int n=evals(P->w,g,p,a);qsort(a,n,sizeof*a,cx);if(n>P->a)n=P->a;float tau=P->e/10.f;while(n>1&&a[n-1].x<a[0].x-3*tau)n--;if(n<2)return a[0].a;double t[100]={0},q2[100]={0};
 for(int i=0;i<P->b;i++){G d=*g;redeal(&d,p,r);double z0=0;for(int j=0;j<n;j++){G e=d;mv(&e,p,a[j].a);int q=1-p,k=0;
   for(;e.deck>0&&k<120;q=1-q,k++)mv(&e,q,P->k=='m'?quick(&e,q,&TT,0):P->k=='o'&&q!=p?quick(&e,q,&OLD,0):greedy(P->w,&e,q));
   double z=marg(&e,p);if(!j)z0=z;else{z-=z0;t[j]+=z;q2[j]+=z*z;}}}
 int b=0;double bx=0,N=P->b;for(int j=1;j<n;j++){double m=t[j]/N,v=(q2[j]/N-m*m)/N+.01,x=((a[j].x-a[0].x)/(tau*tau)+m/v)/(1/(tau*tau)+1/v);if(x>bx){bx=x;b=j;}}return a[b].a;}
#include "brain.h"
static int bigact(PL*P,const G*g,int p,R*r){BR B;bstart(&B,P->w,g,p,P->a,P->e/10.f,rn(r));while(!bround(&B,P->w)&&B.used<P->b);return bbest(&B);}
static int act(PL*P,const G*g,int p,R*r){switch(P->k){case'q':return quick(g,p,&OLD,0);case't':return quick(g,p,&TT,0);case'h':return hard(g,p,P->a,r);case'n':return greedy(P->w,g,p);case'b':return bigact(P,g,p,r);default:return srch(P,g,p,r);}}
int main(int c,char**v){init();static PL A,B;A=parse(v[1]);B=parse(v[2]);int N=atoi(v[3]);int*z=calloc(N,4),*sa=calloc(N,4),*sb=calloc(N,4);time_t t0=time(0);
 dispatch_apply(N,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t i){R r={(i/2)*1000003+5555},r2={i*77777+1};G g;deal(&g,&r);int s=i&1;for(int p=0,k=0;g.deck>0&&k<200;p=1-p,k++)mv(&g,p,act(p==s?&A:&B,&g,p,&r2));z[i]=marg(&g,s);sa[i]=score(&g,s);sb[i]=score(&g,1-s);});
 double S=0,Q=0,x=0,y=0;int w=0;for(int i=0;i<N;i++){S+=z[i];Q+=(double)z[i]*z[i];w+=z[i]>0;x+=sa[i];y+=sb[i];}double m=S/N,sd=sqrt(Q/N-m*m);
 printf("%s 對 %s：%d 局，單局勝率 %.1f%%，平均 %.1f 比 %.1f，差 %.1f±%.1f，估計三局制勝率 %.1f%%（%lds）\n",v[1],v[2],N,100.*w/N,x/N,y/N,m,sd/sqrt(N),50*(1+erf(sqrt(3)*m/sd/sqrt(2))),time(0)-t0);}
