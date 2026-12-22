#include "g.h"
// ./train 局數 權重檔 [起始學習率] [λ]：地獄對地獄自我對局訓練，隨時存檔、可接續
#define T 14
#define PG 4
#define MAXP 160
static NET w,m1,m2,gr[T];
typedef struct{float x[5][NI];float tgt,v;}SM;
static void bwd(NET*g,const SM*s,double*loss){float h1[5][H1],h2[5][H2],S[H2]={0},h3[H3];for(int c=0;c<5;c++){enc(&w,s->x[c],h1[c],h2[c]);for(int k=0;k<H2;k++)S[k]+=h2[c][k];}
 float y=head(&w,S,h3),e=y-s->tgt;*loss+=e*e;float d=e>1?1:e<-1?-1:e,dS[H2],d3[H3];g->db+=d;for(int j=0;j<H3;j++){d3[j]=h3[j]>0?d*w.d[j]:0;g->d[j]+=d*h3[j];g->cb[j]+=d3[j];}
 for(int k=0;k<H2;k++){float q=0,v=S[k];for(int j=0;j<H3;j++){q+=d3[j]*w.c[k][j];g->c[k][j]+=v*d3[j];}dS[k]=q;}
 for(int c=0;c<5;c++){float d2[H2],d1[H1];for(int k=0;k<H2;k++){d2[k]=h2[c][k]>0?dS[k]:0;g->bb[k]+=d2[k];}
  for(int j=0;j<H1;j++){float v=h1[c][j];d1[j]=0;if(v>0){float q=0;for(int k=0;k<H2;k++){q+=d2[k]*w.b[j][k];g->b[j][k]+=v*d2[k];}d1[j]=q;}g->ab[j]+=d1[j];}
  for(int i=0;i<NI;i++){float v=s->x[c][i];if(v)for(int j=0;j<H1;j++)g->a[i][j]+=v*d1[j];}}}
int main(int c,char**v){init();long N=atol(v[1]);float lr0=c>3?atof(v[3]):1e-3,lam=c>4?atof(v[4]):.8;long done=0,step=0;
 static struct{long done,step;NET w,a,b;}ck;FILE*f=fopen(v[2],"rb");if(f){if(fread(&ck,sizeof ck,1,f)!=1)return 1;fclose(f);w=ck.w;m1=ck.a;m2=ck.b;done=ck.done;step=ck.step;printf("接續 %ld 局\n",done);}
 else{R r={42};float*p=(float*)&w;for(size_t i=0;i<NP;i++){float u=0;for(int k=0;k<12;k++)u+=rf(&r);p[i]=(u-6)*.1f;}memset(w.ab,0,sizeof w.ab);memset(w.bb,0,sizeof w.bb);memset(w.cb,0,sizeof w.cb);w.db=0;for(int j=0;j<H3;j++)w.d[j]*=.3;}
 static double ls[T],sc[T],pl[T];static long ns[T];double al=0,as=0,ap=0;long an=0,ag=0;time_t t0=time(0);long start=done;
 double b1=pow(.9,step),b2=pow(.999,step);
 while(done<N){memset(gr,0,sizeof gr);
  dispatch_apply(T,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t t){R r={(u64)done*1000003+t*7919+99};ls[t]=sc[t]=pl[t]=0;ns[t]=0;SM*sm=malloc(sizeof(SM)*MAXP);
   for(int q=0;q<PG;q++){G g;deal(&g,&r);int k=0;float temp=.6f;
    for(int p=0;g.deck>0&&k<MAXP;p=1-p,k++){AX a[100];int n=evals(&w,&g,p,a),b=0,gb=0;float bx=-1e9;
     if(rf(&r)<.004f){b=ri(&r,n);gb=b;}else for(int i=0;i<n;i++){float x=a[i].x-temp*logf(-logf(rf(&r)*.99999f+5e-6f));if(x>bx){bx=x;b=i;}if(a[i].x>a[gb].x)gb=i;}
     int fd=a[b].a>>8==5;G h=g;mv(&h,p,a[b].a);G z=h;if(fd){int j=z.pile[z.deck];z.h[p][j/13]&=~(1<<j%13);}for(int c=0;c<5;c++)feat(&z,p,c,fd,sm[k].x[c]);sm[k].v=a[b].x/SC;g=h;}
    float M=marg(&g,0)/SC;for(int i=k-1;i>=0;i--){float s=(i&1)?-M:M;sm[i].tgt=i+2>=k?s:lam*sm[i+2].tgt+(1-lam)*sm[i+2].v;}
    for(int i=0;i<k;i++)bwd(&gr[t],&sm[i],&ls[t]);ns[t]+=k;sc[t]+=score(&g,0)+score(&g,1);pl[t]+=k;}
   free(sm);});
  long n=0;for(int t=0;t<T;t++){n+=ns[t];al+=ls[t];as+=sc[t];ap+=pl[t];}an+=n;ag+=T*PG;done+=T*PG;step++;b1*=.9;b2*=.999;
  float pr=(float)done/N,lr=lr0*(pr<.4?1:.03f+.97f*(1-pr)/.6f);double B1=b1,B2=b2;
  dispatch_apply(8,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t t){float*p=(float*)&w,*a=(float*)&m1,*b=(float*)&m2;for(size_t i=NP*t/8;i<NP*(t+1)/8;i++){float g=0;for(int q=0;q<T;q++)g+=((float*)&gr[q])[i];g/=n;a[i]=.9f*a[i]+.1f*g;b[i]=.999f*b[i]+.001f*g*g;p[i]-=lr*(a[i]/(1-B1))/(sqrtf(b[i]/(1-B2))+1e-8f);}});
  if(step%500==0||done>=N){printf("%ld 局 %lds 誤差 %.4f 平均分 %.1f 手數 %.1f 每秒 %.0f\n",done,time(0)-t0,al/an,as/ag/2,ap/ag,(done-start)/(double)(time(0)-t0+1));fflush(stdout);al=as=ap=0;an=ag=0;
   ck.done=done;ck.step=step;ck.w=w;ck.a=m1;ck.b=m2;char tmp[300];snprintf(tmp,300,"%s.tmp",v[2]);f=fopen(tmp,"wb");fwrite(&ck,sizeof ck,1,f);fclose(f);rename(tmp,v[2]);}}
}
