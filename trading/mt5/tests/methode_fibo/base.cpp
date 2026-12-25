// Base : creux sur un niveau H4 / H1 -> impulsion d'au moins K ATR H1 -> retour à 50 % -> achat, stop derrière le 0 %. Ventes = prix retournés. Tout est écrit, le tri se fait après.
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <cmath>
#include <algorithm>
#include <ctime>
using namespace std; struct Bar{double t,o,h,l,c;}; typedef long L64;
static L64 civil(int y,int m,int d){y-=m<=2;L64 e=y/400;unsigned a=y-e*400,b=(153*(m+(m>2?-3:9))+2)/5+d-1,c=a*365+a/4-a/100+b;return e*146097+(L64)c-719468;}
static int yr(L64 t){time_t x=t;return gmtime(&x)->tm_year+1900;}
static L64 sun(int y,int m,int n){if(n){L64 d=civil(y,m,1);int w=(d+4)%7;return d+(7-w)%7+7*(n-1);}L64 d=civil(y,m+1,1)-1;return d-(d+4)%7;}
bool euS(L64 t){int y=yr(t);return t>=sun(y,3,0)*86400+3600&&t<sun(y,10,0)*86400+3600;}
bool usS(L64 t){int y=yr(t);return t>=sun(y,3,2)*86400+7*3600&&t<sun(y,11,1)*86400+6*3600;}
double P(const char*k,double d){const char*v=getenv(k);return v?atof(v):d;}
vector<Bar> agg(const vector<Bar>&M,int s,vector<int>&ix){vector<Bar> R;ix.resize(M.size());L64 last=-1;for(size_t i=0;i<M.size();i++){L64 t=M[i].t,off=usS(t)?10800:7200,k=(t+off)/s*s-off;if(k!=last){R.push_back(M[i]);R.back().t=k;last=k;}else{auto&b=R.back();b.h=max(b.h,M[i].h);b.l=min(b.l,M[i].l);b.c=M[i].c;}ix[i]=R.size()-1;}return R;}
struct Lv{double p;L64 t,cf;};
void piv(const vector<Bar>&Q,int n,int s,vector<Lv>&V){for(size_t p=n;p+n<Q.size();p++){bool h=true,l=true;for(int a=1;a<=n;a++){if(Q[p-a].h>=Q[p].h||Q[p+a].h>Q[p].h)h=false;if(Q[p-a].l<=Q[p].l||Q[p+a].l<Q[p].l)l=false;}if(h)V.push_back({Q[p].h,(L64)Q[p].t,(L64)Q[p+n].t+s});if(l)V.push_back({Q[p].l,(L64)Q[p].t,(L64)Q[p+n].t+s});}}
int main(int c,char**v){int TF=atoi(v[1]);double K=atof(v[2]);int LB=P("LB",24);double FIB=P("FIB",.5),BUF=P("BUF",.5),COST=.35;int WMAX=P("WMAX",2880),HOLD=P("HOLD",0),H0=P("H0",480),H1h=P("H1",1200);
 vector<Bar> M0;{FILE*f=fopen("m1.bin","rb");Bar b;while(fread(&b,sizeof b,1,f)==1)M0.push_back(b);fclose(f);}
 printf("t,d,e,sl,tL,L,tH,H,atr,d4,n4,d1,n1,tr1,tr4,bos,dur,r1,x1,r2,x2,r3,x3,rf1,xf1,rf2,xf2\n");
 for(int d=1;d>=-1;d-=2){vector<Bar> M=M0;if(d<0)for(auto&b:M){double h=b.h;b.o=-b.o;b.h=-b.l;b.l=-h;b.c=-b.c;}int n=M.size();
  vector<int> xT,xH,x4;auto T=agg(M,TF*60,xT);auto H=agg(M,3600,xH);auto Q=agg(M,14400,x4);
  auto sm=[&](vector<Bar>&B,int w){vector<double> o(B.size(),0);double s=0;for(size_t i=0;i<B.size();i++){s+=B[i].c;if((int)i>=w)s-=B[i-w].c;o[i]=(int)i>=w-1?s/w:0;}return o;};auto s1=sm(H,100),s4=sm(Q,50);
  vector<double> atr(H.size());{double a=0;for(size_t i=0;i<H.size();i++){a+=H[i].h-H[i].l;if(i>=14)a-=H[i-14].h-H[i-14].l;atr[i]=a/14;}}
  vector<Lv> A4,A1;piv(Q,6,14400,A4);piv(H,6,3600,A1);vector<int> endM(T.size());for(int i=0;i<n;i++)endM[xT[i]]=i;
  for(int j=LB;j+1<(int)T.size();j++){bool lo=true;for(int a=1;a<=LB&&lo;a++)if(T[j-a].l<=T[j].l)lo=false;if(!lo)continue;
   int mL=endM[j];while(M[mL].l>T[j].l+1e-9)mL--;double L=M[mL].l;L64 tL=M[mL].t;if(yr(tL)<2024&&tL<1703980800)continue;int kh=xH[mL]-1;if(kh<110)continue;double A=atr[kh];
   // dernier sommet confirmé avant le creux (structure)
   double sh=0;for(int p=j-3;p>j-150&&p>5;p--){bool z=true;for(int q=1;q<=3&&z;q++)if(T[p-q].h>=T[p].h||T[p+q].h>T[p].h)z=false;if(z&&T[p].h>T[j].h){sh=T[p].h;break;}}
   double Hi=-1e18;int iH=mL,fi=-1;bool bos=false;double e=0;
   // boucle principale
   for(int i=mL+1;i<n&&M[i].t<=tL+WMAX*60;i++){if(Hi-L>=K*A){double q=L+(1-FIB)*(Hi-L);if(M[i].l<=q){fi=i;e=min(q,M[i].o);break;}}if(M[i].l<=L)break;if(M[i].h>Hi){Hi=M[i].h;iH=i;}if(sh!=0&&M[i].c>sh)bos=true;}
   if(fi<0)continue;L64 tp=M[fi].t+(euS(M[fi].t)?7200:3600);int mn=tp%86400/60;if(mn<H0||mn>=H1h)continue;double sl=L-BUF,R=e-sl;if(R<1.5)continue;
   auto near=[&](vector<Lv>&V,int days,int&nb){double b=1e9,pp=0;for(auto&q:V)if(q.cf<=tL&&tL-q.t<=days*86400L){double z=fabs(q.p-L);if(z<b){b=z;pp=q.p;}}nb=0;for(auto&q:V)if(q.cf<=tL&&tL-q.t<=days*86400L&&fabs(q.p-pp)<=.6*A)nb++;return b/A;};int n4,n1;double d4=near(A4,60,n4),d1=near(A1,20,n1);
   int k=xH[fi]-1,k4=x4[fi]-1;int t1=(H[k].c>s1[k]&&s1[k]>s1[k-10])?1:(H[k].c<s1[k]&&s1[k]<s1[k-10])?-1:0;int t4=k4<60?0:(Q[k4].c>s4[k4]&&s4[k4]>s4[k4-6])?1:(Q[k4].c<s4[k4]&&s4[k4]<s4[k4-6])?-1:0;
   double tg[5]={e+R,e+2*R,e+3*R,L+1.618*(Hi-L),L+2.618*(Hi-L)},r[5];L64 x[5];for(int z=0;z<5;z++)r[z]=NAN;L64 dy=tp/86400;
   L64 lim=HOLD?M[fi].t+HOLD*86400L:0;
   for(int i=fi;i<n;i++){L64 q=M[i].t+(euS(M[i].t)?7200:3600);int wd=(q/86400+4)%7;bool end=HOLD?(M[i].t>=lim||(wd==5&&q%86400>=79200)||wd==6||(wd==0&&q/86400!=dy)):(q/86400!=dy||q%86400>=79200||(i>fi&&M[i].t-M[i-1].t>1800));bool all=true;
     if(i>fi&&end){for(int z=0;z<5;z++)if(isnan(r[z])){r[z]=(M[i-1].c-e)/R;x[z]=M[i-1].t;}break;}
     if(M[i].l<=sl){double f=i>fi?min(sl,M[i].o):sl;for(int z=0;z<5;z++)if(isnan(r[z])){r[z]=(f-e)/R;x[z]=M[i].t;}break;}
     if(i>fi)for(int z=0;z<5;z++)if(isnan(r[z])&&M[i].h>=tg[z]){r[z]=(tg[z]-e)/R;x[z]=M[i].t;}
     for(int z=0;z<5;z++)if(isnan(r[z]))all=false;if(all)break;}
   bool bad=false;for(int z=0;z<5;z++)if(isnan(r[z]))bad=true;if(bad)continue;
   printf("%ld,%d,%.2f,%.2f,%ld,%.2f,%ld,%.2f,%.2f,%.2f,%d,%.2f,%d,%d,%d,%d,%ld",(L64)M[fi].t,d,d*e,d*sl,tL,d*L,(L64)M[iH].t,d*Hi,A,d4,n4,d1,n1,t1,t4,bos?1:0,((L64)M[fi].t-tL)/60);for(int z=0;z<5;z++)printf(",%.3f,%ld",r[z]-COST/R,x[z]);puts("");
  }}}
