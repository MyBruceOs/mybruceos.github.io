// Méthode de l'utilisateur : niveau H4 -> cassure nette d'une oblique -> Fibonacci creux/plus haut -> achat à 50 %, stop derrière le 0 %. Ventes = prix retournés.
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <set>
#include <cmath>
#include <algorithm>
#include <ctime>
#include <string>
using namespace std; struct Bar{double t,o,h,l,c;}; typedef long L64;
static L64 civil(int y,int m,int d){y-=m<=2;L64 e=(y>=0?y:y-399)/400;unsigned a=y-e*400,b=(153*(m+(m>2?-3:9))+2)/5+d-1,c=a*365+a/4-a/100+b;return e*146097+(L64)c-719468;}
static int yr(L64 t){time_t x=t;return gmtime(&x)->tm_year+1900;}
static L64 sun(int y,int m,int n){ // n-ième dimanche (n>0) ou dernier (0)
 if(n){L64 d=civil(y,m,1);int w=(d+4)%7;return d+(7-w)%7+7*(n-1);} L64 d=civil(m==12?y+1:y,m==12?1:m+1,1)-1;return d-(d+4)%7;}
bool euS(L64 t){int y=yr(t);return t>=sun(y,3,0)*86400+3600&&t<sun(y,10,0)*86400+3600;}
bool usS(L64 t){int y=yr(t);return t>=sun(y,3,2)*86400+7*3600&&t<sun(y,11,1)*86400+6*3600;}
double P(const char*k,double d){const char*v=getenv(k);return v?atof(v):d;}
vector<Bar> agg(const vector<Bar>&M,int s,bool srv,vector<int>&ix){vector<Bar> R;ix.resize(M.size());static int cy=-1;L64 last=-1;
 for(size_t i=0;i<M.size();i++){L64 t=M[i].t,off=srv?(usS(t)?10800:7200):0,k=(t+off)/s*s-off;if(k!=last){R.push_back({(double)k,M[i].o,M[i].h,M[i].l,M[i].c});last=k;}else{auto&b=R.back();b.h=max(b.h,M[i].h);b.l=min(b.l,M[i].l);b.c=M[i].c;}ix[i]=R.size()-1;}return R;}
int main(int c,char**v){int TF=c>1?atoi(v[1]):5;L64 d0=c>2?atol(v[2]):0,d1=c>3?atol(v[3]):4e9;
 vector<Bar> M0;{FILE*f=fopen("m1.bin","rb");Bar b;while(fread(&b,sizeof b,1,f)==1)M0.push_back(b);fclose(f);}
 {vector<Bar> q;L64 w=(P("AGE",60)+10)*86400;for(auto&b:M0)if(b.t>=d0-w&&b.t<d1+86400)q.push_back(b);M0=q;}
 int W=P("W",TF==1?12:TF==5?5:3),NB=P("NB",TF==1?300:TF==5?300:200),LMIN=P("LMIN",10);double TOL=P("TOL",0.5),LEG=P("LEG",1.0),DROP=P("DROP",1.5),NET=P("NET",0.1),VIOL=P("VIOL",0.15),FIB=P("FIB",0.5);int WAIT=P("WAIT",360),H0=P("H0",480),H1=P("H1",1200),HX=P("HX",1320),ENT=P("ENT",1),SLM=P("SLM",0),BTF=P("BTF",1),RET=P("RET",120),PV=P("PV",3),AGE=P("AGE",60),CB=P("CB",5),NAMD=P("NAMD",0),LVL=P("LVL",1),TL=P("TL",1);double DEEP=P("DEEP",0.70),RW=P("RW",0.6),RG=P("RG",30),COST=P("COST",0.35),BUF=P("BUF",0.5);
 printf("t,d,e,sl,leg,atr,tA,pA,tB,pB,tL,L,tBr,tH,H,niv,dist,amd,box0,box1,boxl,boxh,r1,x1,r2,x2,r3,x3,rf1,xf1,rf2,xf2,rpA,xpA,rpB,xpB,rpC,xpC,tR,RL,tr,nb\n");
 vector<int> ixT,ixH,ix4;
 for(int d=1;d>=-1;d-=2){vector<Bar> M=M0;if(d<0)for(auto&b:M){double h=b.h;b.o=-b.o;b.h=-b.l;b.l=-h;b.c=-b.c;}
  auto T=agg(M,TF*60,false,ixT);auto H=agg(M,3600,true,ixH);auto Q=agg(M,14400,true,ix4);int n=M.size();
  vector<double> atr(H.size(),0),sma(H.size(),0);{double a=0,s=0;for(size_t i=0;i<H.size();i++){a+=H[i].h-H[i].l;if(i>=14)a-=H[i-14].h-H[i-14].l;atr[i]=a/14;s+=H[i].c;if(i>=100)s-=H[i-100].c;sma[i]=i>=99?s/100:0;}}
  struct Lv{double p;L64 t,conf;};vector<Lv> LV;for(size_t p=PV;p+PV<Q.size();p++){bool h=true,l=true;for(int a=1;a<=PV;a++){if(Q[p-a].h>=Q[p].h||Q[p+a].h>Q[p].h)h=false;if(Q[p-a].l<=Q[p].l||Q[p+a].l<Q[p].l)l=false;}L64 cf=Q[p+PV].t+14400;if(h)LV.push_back({Q[p].h,(L64)Q[p].t,cf});if(l)LV.push_back({Q[p].l,(L64)Q[p].t,cf});}
  vector<int> ph;vector<int> endM(T.size());for(int i=0;i<n;i++)endM[ixT[i]]=i;
  set<int> done;
  for(int j=60;j+1<(int)T.size();j++){
   int p=j-W;bool ok=true;for(int a=1;a<=W&&ok;a++)if(T[p-a].h>=T[p].h||T[p+a].h>T[p].h)ok=false;if(ok)ph.push_back(p);
   if(T[j].t<d0||T[j].t>=d1)continue;int im=endM[j];int kh=ixH[im]-1;if(kh<100)continue;double A=atr[kh];
   int bA=-1,bB=-1,bL=-1;
   if(TL){for(int y=(int)ph.size()-1;y>=1;y--){int b=ph[y];if(j-b>NB)break;if(j-b<3)continue;
     for(int x=y-1;x>=0;x--){int a=ph[x];if(j-a>NB)break;if(b-a<LMIN||T[a].h<=T[b].h)continue;double s=(T[b].h-T[a].h)/(b-a);auto ln=[&](int k){return T[a].h+s*(k-a);};
      if(!(T[j].c>ln(j)+NET*A&&T[j-1].c>ln(j-1)&&T[j-2].c<=ln(j-2)))continue;
      int bad=0;for(int k=a+1;k<j-1&&bad<2;k++){if(T[k].c>ln(k)+VIOL*A)bad=2;else if(T[k].h>ln(k)+2*VIOL*A)bad=2;}if(bad)continue;
      int l=b+1;for(int k=b+1;k<=j;k++)if(T[k].l<T[l].l)l=k;if(l>j-1||T[a].h-T[l].l<DROP*A)continue;
      if(bA<0||a<bA){bA=a;bB=b;bL=l;}}}}
   else { // témoin sans oblique : creux récent, deux clôtures au-dessus du dernier sommet confirmé
     if(ph.empty())continue;int b=ph.back();if(j-b>NB||!(T[j].c>T[b].h&&T[j-1].c>T[b].h&&T[j-2].c<=T[b].h))continue;int l=b+1;for(int k=b+1;k<=j;k++)if(T[k].l<T[l].l)l=k;if(l>j-1)continue;bA=bB=b;bL=l;}
   if(bA<0||done.count(bL))continue;double Lo=T[bL].l;
   // le creux doit être un vrai creux : le plus bas depuis le début de l'oblique
   bool low=true;for(int k=bA;k<bL;k++)if(T[k].l<Lo){low=false;break;}if(!low&&TL)continue;
   L64 tl=T[bL].t,tn=T[j].t+TF*60;double niv=0,di=1e9;for(auto&q:LV){if(q.conf>tl)continue;if(tl-q.t>AGE*86400)continue;double z=fabs(q.p-Lo);if(z<di){di=z;niv=q.p;}}
   int nbp=0;for(auto&q:LV)if(q.conf<=tl&&tl-q.t<=AGE*86400&&fabs(q.p-niv)<=0.6*A)nbp++;
   if(LVL&&di>TOL*A)continue;done.insert(bL);
   // rectangle (accumulation) : 30 à 120 min M1 finissant dans la demi-heure avant le creux, puis creux en dessous
   int mL=endM[bL];while(M[mL].l>Lo+1e-9)mL--;int amd=0;double bl=0,bh=0;L64 b0=0,b1=0;for(int len=120;len>=30&&!amd;len-=15)for(int e=mL-1;e>mL-RG&&e-len>0;e-=3){double hi=-1e9,lo=1e9;for(int k=e-len+1;k<=e;k++){hi=max(hi,M[k].h);lo=min(lo,M[k].l);}if(hi-lo<=RW*A*sqrt(len/60.)&&Lo<lo&&T[j].c>lo){amd=1;bl=lo;bh=hi;b0=M[e-len+1].t;b1=M[e].t;break;}}
   double Hi=-1e9;int iH=mL;for(int k=mL;k<=im;k++)if(M[k].h>Hi){Hi=M[k].h;iH=k;}
   if(NAMD&&!amd)continue;
   // ENT : 0 pile à 50 % ; 1 clôture > CB derniers plus hauts ; 2 BOS (clôture > 100 %) ; 3 cassure du petit sommet interne du repli ; 4 retest du 100 % après le BOS. SLM : 0 derrière le 0 %, 1 derrière l'extrême du repli
   int fi=-1,iT=-1,iR=-1,iB=-1;double e=0,RL=1e9;bool bos=false;
   for(int i=im+1;i<n&&M[i].t<=(iT<0?tn:M[iT].t)+WAIT*60;i++){if(M[i].t-M[i-1].t>1800)break;double G=Hi-Lo;
    if(iT<0){double q=Lo+FIB*G;if(M[i].l>q){if(M[i].h>Hi){Hi=M[i].h;iH=i;}continue;}if(G<LEG*A)break;iT=i;if(ENT==0){fi=i;e=min(q,M[i].o);RL=M[i].l;iR=i;break;}}
    if(bos){if(M[i].l<=Hi){fi=i;e=min(Hi,M[i].o);break;}if(M[i].h>=Lo+1.618*G||M[i].t-M[iB].t>RET*60)break;continue;}
    if(M[i].l<RL){RL=M[i].l;iR=i;}
    if(RL<Hi-DEEP*G)break;
    bool up=M[i].c>M[i].o;
    if(ENT==1){if(M[i].h>Hi)break;double hh=-1e9;for(int k=i-CB;k<i;k++)hh=max(hh,M[k].h);if(up&&M[i].c>hh){fi=i;e=M[i].c;break;}}
    if(ENT==2&&M[i].c>Hi&&(BTF<=1||i+1>=n||(L64)(M[i].t/(BTF*60))!=(L64)(M[i+1].t/(BTF*60)))){fi=i;e=M[i].c;break;}
    if(ENT==4&&M[i].c>Hi){bos=true;iB=i;}
    if(ENT==3){ if(M[i].h>Hi)break;double ph3=0;for(int k=iR-1;k>iH+2;k--){if(k+3>i-1)continue;bool z=true;for(int q=1;q<=3&&z;q++)if(M[k-q].h>=M[k].h||M[k+q].h>M[k].h)z=false;if(z){ph3=M[k].h;break;}}
      if(ph3>0&&up&&M[i].c>ph3){fi=i;e=M[i].c;break;}}
   }
   if(fi<0)continue;L64 tp=M[fi].t+(euS(M[fi].t)?7200:3600);int mn=tp%86400/60;if(mn<H0||mn>=H1)continue;
   double X1=Lo+1.618*(Hi-Lo),X2=Lo+2.618*(Hi-Lo),sl=(SLM?RL:Lo)-BUF,R=e-sl;if(R<1.5||X1-e<0.3*R)continue;L64 dy=tp/86400;
   bool lim=(ENT==0||ENT==4);if(lim&&false)continue;
   // une sortie : tp1 (part f, puis stop à l'entrée) et tp2
   auto sim=[&](double t1,double f,double t2,L64&xt){double st=sl,got=0,left=1;for(int i=fi;i<n;i++){if(i>fi){L64 q=M[i].t+(euS(M[i].t)?7200:3600);if(HX<1440&&(q/86400!=dy||q%86400/60>=HX||M[i].t-M[i-1].t>1800)){xt=M[i-1].t;return got+left*(M[i-1].c-e)/R;}}
     else if(!lim)continue;
     if(M[i].l<=st){xt=M[i].t;return got+left*((i>fi?min(st,M[i].o):st)-e)/R;}
     if(i==fi)continue;
     if(f>0&&left==1&&M[i].h>=t1){got=f*(t1-e)/R;left=1-f;st=e;if(M[i].h>=t2){xt=M[i].t;return got+left*(t2-e)/R;}continue;}
     if(M[i].h>=t2){xt=M[i].t;return got+left*(t2-e)/R;}}
     xt=M[n-1].t;return got+left*(M[n-1].c-e)/R;};
   L64 xt[8];double r[8];r[0]=sim(0,0,e+R,xt[0]);r[1]=sim(0,0,e+2*R,xt[1]);r[2]=sim(0,0,e+3*R,xt[2]);r[3]=sim(0,0,X1,xt[3]);r[4]=sim(0,0,X2,xt[4]);r[5]=sim(X1,.5,X2,xt[5]);r[6]=sim(X1,.5,max(X1,e+3*R),xt[6]);r[7]=sim(X1,.5,1e9,xt[7]);
   int kk=ixH[fi]-1;int tr=(H[kk].c>sma[kk]&&sma[kk]>sma[kk-10])?1:(H[kk].c<sma[kk]&&sma[kk]<sma[kk-10])?-1:0;double g=COST/R;
   printf("%ld,%d,%.2f,%.2f,%.2f,%.2f,%ld,%.2f,%ld,%.2f,%ld,%.2f,%ld,%ld,%.2f,%.2f,%.2f,%d,%ld,%ld,%.2f,%.2f",(L64)M[fi].t,d,d*e,d*sl,Hi-Lo,A,(L64)T[bA].t,d*T[bA].h,(L64)T[bB].t,d*T[bB].h,(L64)M[mL].t,d*Lo,tn,(L64)M[iH].t,d*Hi,d*niv,di/A,amd,b0,b1,d*bl,d*bh);
   for(int z=0;z<8;z++)printf(",%.3f,%ld",r[z]-g,xt[z]);printf(",%ld,%.2f,%d,%d\n",(L64)M[iR].t,d*RL,tr,nbp);}
 }}
