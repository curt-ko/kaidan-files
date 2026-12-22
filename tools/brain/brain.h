// 地獄的思考：網路先挑，再推演（自己照網路打、對手照公式打）；只有合併後更好才推翻網路
typedef struct{G g;int p,n,rounds,used;float tau;AX a[16];double t[16],q[16],post[16];int on[16],m[16];R r;}BR;
static __thread int cut=120; // 往前看幾步後改用網路估分
static int deckOnly; // 1 = 這手一定要抽牌庫（避免無限拖延）
static int cxa(const void*a,const void*b){float x=((AX*)a)->x,y=((AX*)b)->x;return x<y?1:x>y?-1:0;}
static void bstart(BR*B,const NET*w,const G*g,int p,int K,float tau,u64 seed){memset(B,0,sizeof*B);B->g=*g;B->p=p;B->tau=tau;B->r.s=seed;AX a[100];int n=evals(w,g,p,a);if(deckOnly){int m=0;for(int i=0;i<n;i++)if(a[i].a>>8==5)a[m++]=a[i];n=m;}
 for(int i=0;i<n&&i<K;i++){int b=i;for(int j=i+1;j<n;j++)if(a[j].x>a[b].x)b=j;AX t=a[i];a[i]=a[b];a[b]=t;if(a[i].x<a[0].x-3*tau)break;B->a[i]=a[i];B->on[i]=1;B->post[i]=a[i].x-a[0].x;B->n=i+1;}}
// 推演一輪；回傳 1 = 已經確定
static int bround(BR*B,const NET*w){if(B->n<2)return 1;G d=B->g;int p=B->p;redeal(&d,p,&B->r);double z0=0;
 for(int j=0;j<B->n;j++)if(B->on[j]){G e=d;mv(&e,p,B->a[j].a);double z=0;int leaf=0;B->used++;for(int q=1-p,k=1;e.deck>0&&k<=120;q=1-q,k++){if(q!=p){mv(&e,q,quick(&e,q,&OLD,0));continue;}AX b[100];int m=evals(w,&e,q,b),c=0;for(int i=1;i<m;i++)if(b[i].x>b[c].x)c=i;B->used++;if(k>=cut){z=b[c].x;leaf=1;break;}mv(&e,q,b[c].a);}if(!leaf)z=marg(&e,p);if(!j)z0=z;else{z-=z0;B->t[j]+=z;B->q[j]+=z*z;}B->m[j]++;}
 int N=++B->rounds,left=0;if(N%10)return 0;float it=1/(B->tau*B->tau),pv[16];int b=0;pv[0]=0;
 for(int j=1;j<B->n;j++)if(B->on[j]){double m=B->t[j]/N,v=(B->q[j]/N-m*m)/N+(N<30?20.0/N:.01);B->post[j]=((B->a[j].x-B->a[0].x)*it+m/v)/(it+1/v);pv[j]=1/(it+1/v);if(B->post[j]>B->post[b])b=j;}
 for(int j=1;j<B->n;j++)if(B->on[j]){float g=B->post[b]-B->post[j];if(j!=b&&g*g>4*(pv[j]+(b?pv[b]:0)))B->on[j]=0;else left++;}
 if(b&&left==1&&B->post[b]*B->post[b]>6.25f*pv[b])return 1;return left==0;}
static int bbest(const BR*B){int b=0;for(int j=1;j<B->n;j++)if(B->on[j]&&B->post[j]>B->post[b])b=j;return B->a[b].a;}
