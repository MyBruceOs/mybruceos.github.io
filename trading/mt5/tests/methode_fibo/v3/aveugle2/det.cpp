// Detector (no P&L inside) + simulator. All decisions for minute i use bars < i only (plus the clock of i).
#include <vector>
#include <deque>
#include <cmath>
#include <algorithm>
#include <cstdint>
using namespace std;
struct C{double o,h,l,c;int64_t b;int i0,i1;};
struct Zone{int tf,type;double bot,top;int birth;int st;}; // st 0 waiting for break,1 active
struct Liq{double p;int i;};
struct Out{double i,s,limit,stop,risk,X,top,xi,ci,chlev,zbot,ztop,ztype,ztf,nz,loc,bias,liq,S,si,p1i,p1h,p2i,atr1h,exp0;};
struct TF{int k;vector<C>v;C cur;bool has=false;int bias=0;vector<int>ph,pl;double atr=0;int64_t b=-1;
  // returns true when a candle closes
  bool push(int64_t bk,bool&n){n=false;if(has&&bk!=cur.b){v.push_back(cur);has=false;n=true;close();}return n;}
  void add(int64_t bk,double o,double h,double l,double c,int i){if(!has){cur={o,h,l,c,bk,i,i};has=true;}else{cur.h=max(cur.h,h);cur.l=min(cur.l,l);cur.c=c;cur.i1=i;}}
  int newpl,newph;
  void close(){newpl=newph=-1;int n=v.size();if(n>=15){double s=0;for(int q=n-14;q<n;q++)s+=max(v[q].h,v[q-1].c)-min(v[q].l,v[q-1].c);atr=s/14;}
    double c=v[n-1].c; if(ph.size()&&c>v[ph.back()].c)bias=1; else if(pl.size()&&c<v[pl.back()].c)bias=-1;
    int p=n-1-k; if(p>=k){bool H=true,L=true;for(int q=p-k;q<=p+k;q++)if(q!=p){if(v[q].c>v[p].c||(q<p&&v[q].c==v[p].c))H=false;if(v[q].c<v[p].c||(q<p&&v[q].c==v[p].c))L=false;}
      if(H){ph.push_back(p);newph=p;} if(L){pl.push_back(p);newpl=p;}}}
};
extern "C" int detect(int n,const double*R,const int64_t*srv,const int*pm,const int*pd,const int*news,int s,int km,double locmax,int peek,Out*out,int maxo){
  vector<double>O(n),H(n),L(n),K(n);
  for(int i=0;i<n;i++){const double*r=R+5*i;O[i]=s*r[1];K[i]=s*r[4];if(s>0){H[i]=r[2];L[i]=r[3];}else{H[i]=-r[3];L[i]=-r[2];}}
  TF T[3];T[0].k=3;T[1].k=2;T[2].k=2;int64_t w[3]={3600,14400,86400};
  vector<Zone>Z;vector<Liq>Q;vector<int>mh,ml; // M1 pivots
  double sesH=-1e18,dayH=-1e18;int sesid=-1;int64_t dayid=-1;double as=0;
  bool P=false;int px=-1,pc=0,ps=0,p1=0,p2=0;double X=0,top=0,chl=0;Zone pz{};int pnz=0;int lastX=-1,no=0;
  for(int i=0;i<n;i++){
    // --- close HTF candles by the clock
    for(int t=0;t<3;t++){bool nw;int64_t bk=srv[i]/w[t];if(T[t].push(bk,nw)&&t<2){TF&f=T[t];double c=f.v.back().c,a=f.atr;
        for(auto&z:Z)if(z.tf==t){if(z.st==0&&c>z.top)z.st=1;else if(z.st==1&&c<z.bot)z.st=2;}
        auto mk=[&](int p,int ty){if(a<=0)return;double b=1e18,t1;double hh=-1e18;for(int q=p-1;q<=p+1;q++){b=min(b,f.v[q].l);hh=max(hh,f.v[q].h);}
          double lo=0.15*a,hi=0.6*a;Zone z;z.tf=t;z.type=ty;z.birth=i;
          if(ty==0){z.bot=b;t1=f.v[p].c;z.top=b+min(max(t1-b,lo),hi);z.st=1;for(int q=p+1;q<(int)f.v.size();q++)if(f.v[q].c<z.bot)z.st=2;}
          else{z.top=hh;t1=f.v[p].c;z.bot=hh-min(max(hh-t1,lo),hi);z.st=0;
            bool intact=true;for(int q=p+2;q<(int)f.v.size();q++)if(f.v[q].h>=hh)intact=false; if(f.has&&f.cur.h>=hh)intact=false; if(intact)Q.push_back({hh,i});}
          Z.push_back(z);};
        if(f.newpl>=1)mk(f.newpl,0); if(f.newph>=1)mk(f.newph,1);
        Z.erase(remove_if(Z.begin(),Z.end(),[&](const Zone&z){return z.st==2||srv[i]-srv[z.birth]>(z.tf==0?14:56)*86400LL;}),Z.end());
      }}
    int m=pm[i];int sid=pd[i]*4+(m<480?0:m<840?1:m<1320?2:3);
    if(sid!=sesid){if(sesid>=0)Q.push_back({sesH,i});sesid=sid;sesH=-1e18;}
    int64_t dd=srv[i]/86400;if(dd!=dayid){if(dayid>=0)Q.push_back({dayH,i});dayid=dd;dayH=-1e18;
      Q.erase(remove_if(Q.begin(),Q.end(),[&](const Liq&q){return srv[i]-srv[q.i]>60*86400LL;}),Q.end());}
    double ah=T[0].atr;
    int b1=T[0].bias,b4=T[1].bias,bd=T[2].bias;bool up=(b1==1)+(b4==1)+(bd==1)>=2;
    // --- pending order for minute i
    if(P){ if(i-pc>60||m>=1200||m<480||pd[i]!=pd[pc]||!up)P=false; }
    if(P){
      double lim=X+0.5*(top-X),stp=X-0.5,rk=lim-stp;
      double hh=T[1].has?T[1].cur.h:-1e18,ll=T[1].has?T[1].cur.l:1e18;int q0=max(0,(int)T[1].v.size()-60);for(int q=q0;q<(int)T[1].v.size();q++){hh=max(hh,T[1].v[q].h);ll=min(ll,T[1].v[q].l);}
      double loc=(lim-ll)/(hh-ll);
      bool ok=loc<=locmax&&rk>=1.0&&rk<=ah;
      if(ok&&(i==peek||(peek<0&&L[i]<=lim))){
        double lq=0;double best=1e18;for(auto&q:Q)if(q.p>=lim+3*rk)best=min(best,q.p);
        for(double q:{sesH,dayH})if(q>=lim+3*rk)best=min(best,q); if(best<1e17)lq=best;
        if(no<maxo)out[no]={(double)i,(double)s,lim,stp,rk,X,top,(double)px,(double)pc,chl,pz.bot,pz.top,(double)pz.type,(double)pz.tf,(double)pnz,loc,(double)(b1+10*b4+100*bd),lq,H[ps],(double)ps,(double)p1,H[p1],(double)p2,ah,0};
        no++;P=false;}
      else if(peek<0&&L[i]<=lim)P=false; // retrace happened while order not allowed
      if(P&&peek<0&&L[i]<X)P=false;
    }
    if(i==peek)return no;
    // --- bar i closes
    for(int t=0;t<3;t++)T[t].add(srv[i]/w[t],O[i],H[i],L[i],K[i],i);
    sesH=max(sesH,H[i]);dayH=max(dayH,H[i]);
    Q.erase(remove_if(Q.begin(),Q.end(),[&](const Liq&q){return H[i]>=q.p;}),Q.end());
    if(i>0){as+=max(H[i],K[i-1])-min(L[i],K[i-1]);if(i>60)as-=max(H[i-60],K[i-61])-min(L[i-60],K[i-61]);}
    double am=as/60;if(P)top=max(top,H[i]);
    int p=i-km;if(p>=km){bool a=true,b=true;for(int q=p-km;q<=p+km;q++)if(q!=p){if(H[q]>H[p]||(q<p&&H[q]==H[p]))a=false;if(L[q]<L[p]||(q<p&&L[q]==L[p]))b=false;}if(a)mh.push_back(p);if(b)ml.push_back(p);}
    if(!up||m<480||m>=1200||news[i]||i<400||ah<=0||K[i]<=O[i])continue;
    // CHoCH test at close of bar i
    int xi=i-1;for(int q=i;q>i-180;q--)if(L[q]<L[xi])xi=q;
    if(xi==i||i-xi>60||xi==lastX)continue;
    int si=xi;for(int q=xi;q>xi-180;q--)if(H[q]>H[si])si=q;
    vector<int>pv;for(int q=(int)mh.size()-1;q>=0&&mh[q]>=si;q--)if(mh[q]<xi)pv.push_back(mh[q]);
    if(pv.size()<2)continue; int l2=pv[0];double lev=H[l2]+0.1*am; if(K[i]<=lev)continue;
    bool first=true;for(int q=xi;q<i;q++)if(K[q]>lev)first=false; if(!first)continue;
    double br=-1e18;int bp=-1;for(size_t q=1;q<pv.size();q++){double r=(H[pv[q]]-H[l2])/(l2-pv[q]);if(r>br){br=r;bp=pv[q];}} if(br<=0)continue;
    bool LLo=false;for(int q=(int)ml.size()-1;q>=0&&ml[q]>si;q--)if(ml[q]<xi&&L[ml[q]]>L[xi])LLo=true; if(!LLo)continue;
    if(H[si]-L[xi]<0.5*ah)continue;
    // zone contact
    int nz=0;Zone bz{};auto hit=[&](double bot,double tp){return L[xi]<=tp&&L[xi]>=bot-0.25*ah&&H[si]>tp;};
    for(auto&z:Z)if(z.st==1&&z.birth<=si&&hit(z.bot,z.top)){if(!nz||z.tf>bz.tf||(z.tf==bz.tf&&z.birth>bz.birth))bz=z;nz++;}
    for(int t=0;t<2;t++){TF&f=T[t];int np=f.pl.size();if(np<2)continue;int b=f.pl[np-1];auto lowof=[&](int q){return min(f.v[q].l,min(f.v[q-1].l,f.v[q+1].l));};
      for(int q=np-2;q>=max(0,np-6);q--){int a=f.pl[q];double la=lowof(a),lb=lowof(b);if(lb<=la)continue;double sl=(lb-la)/(b-a);bool ok=true;for(int r=a;r<(int)f.v.size();r++)if(f.v[r].c<la+sl*(r-a)){ok=false;break;}
        if(!ok)continue;double y=la+sl*((int)f.v.size()-a);Zone z{t,2,y-0.15*ah,y+0.15*ah,0,1};if(hit(z.bot,z.top)){if(!nz)bz=z;nz++;}break;}}
    if(!nz)continue;
    P=true;px=lastX=xi;pc=i;X=L[xi];top=X;for(int q=xi;q<=i;q++)top=max(top,H[q]);chl=H[l2];pz=bz;pnz=nz;ps=si;p1=bp;p2=l2;
  }
  return no;}
// simulate one trade: returns net R; *xe exit index, *why 0 stop 1 target 2 time
extern "C" double sim(int n,const double*R,const int*pm,const int*pd,int i,int s,double e,double st,double tg,double cost,int*xe,int*why){
  double rk=fabs(e-st);int d=pd[i];
  for(int q=i;q<n;q++){const double*r=R+5*q;
    if(q>i&&(pd[q]!=d||pm[q]>=1320)){double p=pd[q]!=d?r[-1]:r[1];*xe=q;*why=2;return (s*(p-e)-cost)/rk;}
    double lo=s>0?r[3]:-r[2],hi=s>0?r[2]:-r[3],op=s*r[1];
    if(lo<=s*st){double p=q>i?min(op,s*st):s*st;*xe=q;*why=0;return(p-s*e-cost)/rk;}
    if(q>i&&hi>=s*tg){*xe=q;*why=1;return(s*(tg-e)-cost)/rk;}}
  *xe=n-1;*why=2;return(s*(R[5*(n-1)+4]-e)-cost)/rk;}
