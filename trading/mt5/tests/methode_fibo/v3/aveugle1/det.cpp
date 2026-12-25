// Streaming detector: at each M1 bar i, (1) check fill of pending orders with state <= i-1, (2) update state with bar i. NO P&L here.
#include <bits/stdc++.h>
using namespace std; typedef double D; typedef long long L;
struct B{D t,o,h,l,c;}; vector<B>m;
int lastSun(int y,int mo){ // day of last sunday
  tm x{};x.tm_year=y-1900;x.tm_mon=mo-1;x.tm_mday=31;time_t t=timegm(&x);gmtime_r(&t,&x);return 31-x.tm_wday;}
map<int,pair<L,L>>dst;
L paris(L t){time_t q=t;tm x;gmtime_r(&q,&x);int y=x.tm_year+1900;if(!dst.count(y)){tm a{};a.tm_year=y-1900;a.tm_mon=2;a.tm_mday=lastSun(y,3);a.tm_hour=1;tm b=a;b.tm_mon=9;b.tm_mday=lastSun(y,10);dst[y]={timegm(&a),timegm(&b)};}
  auto&p=dst[y];return t+((t>=p.first&&t<p.second)?7200:3600);}
int ymd(L lt){time_t q=lt;tm x;gmtime_r(&q,&x);return (x.tm_year+1900)*10000+(x.tm_mon+1)*100+x.tm_mday;}
// ---- parameters (frozen in rules.md)
const int KD=2,K4=2,K1=3,KM=3; const D PREM=0.75, NEAR=0.25, PIERCE=0.5, BELOW=0.30, RMIN=1.5, RMAX=1.25, BUF=0.5; const int W_SWEEP=60,W_ORD=60;
struct Zone{D lo,hi;int kind;/*+1 made from a swing low,-1 from a swing high*/int st;/*0 intact 1 closed through*/int tf;L born;bool dead;};
struct Lev{D p;int side;/*-1 low,+1 high*/int type;/*1 accum 2 session 3 prevday 4 H1 5 H4*/L exp;};
vector<Zone>Z;vector<Lev>V;
struct TF{int k,tf;vector<B>b;D atr=0;int trend=0;D sh=1e18,sl=-1e18; // close-based swings
  vector<pair<int,D>>ph,pl; // wick pivots (index, price)
};
TF d1{KD,0},h4{K4,2},h1{K1,1};
void closeBar(TF&T,B x,L now){ auto&b=T.b; D tr=x.h-x.l; if(b.size())tr=max(x.h,b.back().c)-min(x.l,b.back().c);
  T.atr=b.size()<14?(T.atr*b.size()+tr)/(b.size()+1):(T.atr*13+tr)/14; b.push_back(x);int n=b.size(),k=T.k,p=n-1-k;
  if(x.c>T.sh)T.trend=1; if(x.c<T.sl)T.trend=-1;
  if(T.tf)for(auto&z:Z)if(z.tf==T.tf||T.tf==1){ if(z.kind>0){if(!z.st&&x.c<z.lo)z.st=1;else if(z.st&&x.c>z.hi)z.dead=true;} else {if(!z.st&&x.c>z.hi)z.st=1;else if(z.st&&x.c<z.lo)z.dead=true;}}
  if(p<k)return; bool ch=1,cl=1,wh=1,wl=1; for(int j=p-k;j<=p+k;j++)if(j!=p){if(b[j].c>b[p].c||(j<p&&b[j].c==b[p].c))ch=0;if(b[j].c<b[p].c||(j<p&&b[j].c==b[p].c))cl=0;if(b[j].h>b[p].h||(j<p&&b[j].h==b[p].h))wh=0;if(b[j].l<b[p].l||(j<p&&b[j].l==b[p].l))wl=0;}
  if(ch)T.sh=b[p].c; if(cl)T.sl=b[p].c; if(!T.tf)return; L life=T.tf==2?30*86400:10*86400;
  D wmin=.1*T.atr,wmax=.5*T.atr;
  if(wl){T.pl.push_back({p,b[p].l});D w=min(max(min(b[p].o,b[p].c)-b[p].l,wmin),wmax);Z.push_back({b[p].l,b[p].l+w,1,0,T.tf,now,false});V.push_back({b[p].l,-1,T.tf==2?5:4,now+life});}
  if(wh){T.ph.push_back({p,b[p].h});D w=min(max(b[p].h-max(b[p].o,b[p].c),wmin),wmax);Z.push_back({b[p].h-w,b[p].h,-1,0,T.tf,now,false});V.push_back({b[p].h,1,T.tf==2?5:4,now+life});}
}
// main trendline: last two confirmed wick pivots, ascending lows (dir=1)/descending highs, no close beyond since the first
bool trendline(TF&T,int dir,D&val){auto&P=dir>0?T.pl:T.ph;if(P.size()<2)return false;auto a=P[P.size()-2],b=P.back();if(dir*(b.second-a.second)<=0)return false;D s=(b.second-a.second)/(b.first-a.first);int n=T.b.size();
  for(int j=a.first;j<n;j++)if(dir*(T.b[j].c-(a.second+s*(j-a.first)))<0)return false;val=a.second+s*(n-a.first);return true;}
// H4 zigzag (3 ATR) for the big fibonacci
struct ZZ{int dir=0;D hi=-1e18,lo=1e18,ph=0,pl=0;bool a=0,b=0;void up(B x,D atr){D q=3*atr;if(dir==0){hi=max(hi,x.h);lo=min(lo,x.l);if(x.c-lo>q){dir=1;pl=lo;b=1;ph=hi=x.h;a=1;}else if(hi-x.c>q){dir=-1;ph=hi;a=1;pl=lo=x.l;b=1;}return;}
  if(dir>0){hi=max(hi,x.h);if(hi-x.l>q){dir=-1;ph=hi;a=1;lo=x.l;}}else{lo=min(lo,x.l);if(x.h-lo>q){dir=1;pl=lo;b=1;hi=x.h;}}}
  bool rng(D p,D&A,D&C){if(!a||!b)return false;if(dir>0){A=pl;C=hi;}else{A=lo;C=ph;} /*down leg: keep the prior low if deeper*/ if(dir<0)A=min(A,pl);else C=max(C,ph);A=min(A,p);C=max(C,p);return C>A;}}zz;
struct Sweep{bool on=0;int s=0;D lev=0;int type=0;D ext=0;int ei=0;};
struct Ord{bool on=0;int c=0;D ext,H;int ei=0,lt=0,setup=0,bias=0,zt=0;D lev,pos,ch,atr1,p1,p2;int i1,i2;};
Sweep sw[2];Ord od[2]; map<string,int>fun;
D fibo(D e,D H,D x){return e+(H-e)*x;}
void emit(FILE*f,int j,int side,Ord&o,D lim,const char*tag){int s=side?-1:1; D stop=o.ext-s*BUF,R=s*(lim-stop); // targets from liquidity known at j-1
  D best=0;int bt=0;for(auto&v:V)if(v.side==s&&v.type>=2){D d=s*(v.p-lim);if(d>=3*R&&(!bt||d<best)){best=d;bt=v.type;}}
  D tl=bt?lim+s*best:lim+s*4*R; time_t q=(time_t)m[min(j,(int)m.size()-1)].t;
  fprintf(f,"%s,%d,%d,%d,%.6f,%.6f,%.6f,%.6f,%.6f,%d,%d,%d,%d,%.4f,%.4f,%.4f,%.4f,%d,%d,%d,%.4f,%d,%.4f,%d,%.4f\n",tag,j,s,o.c,lim,stop,tl,fibo(o.ext,o.H,1.618),fibo(o.ext,o.H,2.618),bt,o.lt,o.setup,o.bias,o.pos,o.lev,o.ext,o.H,o.ei,o.zt,ymd(paris((L)m[o.c].t)),o.p1,o.i1,o.p2,o.i2,o.atr1);}
int main(int c,char**a){ // det m1.bin news out N
  L N=atoll(a[4]);FILE*f=fopen(a[1],"rb");fseek(f,0,2);L tot=ftell(f)/40;rewind(f);if(N<=0||N>tot)N=tot;m.resize(N);if(fread(m.data(),40,N,f)!=(size_t)N)return 1;fclose(f);
  set<int>news;{ifstream g(a[2]);int x;while(g>>x)news.insert(x);} FILE*out=fopen(a[3],"w");
  fprintf(out,"tag,j,s,c,lim,stop,tliq,t161,t261,ttype,ltype,setup,bias,pos,lev,ext,H,ei,ztype,day,p1,i1,p2,i2,atr1\n");
  B b1{},b4{},bd{},b5{};L k1=-1,k4=-1,kd=-1,k5=-1;deque<B>q5;D sess_h[3],sess_l[3];for(int i=0;i<3;i++)sess_h[i]=-1e18,sess_l[i]=1e18;int cs=-1; D atrm=0;
  vector<pair<int,D>>mh,ml; auto add=[&](B&b,const B&x){b.h=max(b.h,x.h);b.l=min(b.l,x.l);b.c=x.c;};
  for(int i=0;i<N;i++){const B&x=m[i];L t=(L)x.t,lt=paris(t);int day=ymd(lt),mod=lt%86400/60;
    // 1. fills, only with state up to i-1
    for(int side=0;side<2;side++){Ord&o=od[side];if(!o.on)continue;int s=side?-1:1;if(i-o.c>W_ORD||t-(L)m[o.c].t>W_ORD*60||mod<480||mod>=1200){o.on=0;fun["order expired"]++;continue;}
      D lim=(o.ext+o.H)/2,R=s*(lim-o.ext)+BUF;if(R>RMAX*o.atr1){o.on=0;fun["risk too large"]++;continue;}
      if(s>0?x.l<=lim:x.h>=lim){o.on=0;if(R<RMIN){fun["risk<1.5"]++;continue;}fun["FILLED"]++;emit(out,i,side,o,lim,"F");}
      else if(s>0)o.H=max(o.H,x.h);else o.H=min(o.H,x.l);}
    // 2. higher timeframes closed by the arrival of a new bucket
    L dk=lt/86400;if((dk+3)%7==6)dk++; /*sunday->monday*/ L K1b=t/3600,K4b=lt/14400,K5=t/300;
    if(K5!=k5){if(k5>=0){q5.push_back(b5);if(q5.size()>24)q5.pop_front();
        // accumulation: longest window 8..24 M5 bars, height<=0.6 ATR H1, >=2 separated touches each side
        for(int n=q5.size();n>=8;n--){D H=-1e18,Lw=1e18;int z=q5.size();for(int j=z-n;j<z;j++)H=max(H,q5[j].h),Lw=min(Lw,q5[j].l);if(H-Lw>.6*h1.atr)continue;D e=.2*(H-Lw);int th=0,tl=0,lh=-9,ll=-9;for(int j=z-n;j<z;j++){if(q5[j].h>=H-e){if(j-lh>=2)th++;lh=j;}if(q5[j].l<=Lw+e){if(j-ll>=2)tl++;ll=j;}}
          if(th>=2&&tl>=2){for(auto&v:V)if(v.type==1&&fabs(v.p-(v.side>0?H:Lw))<.1*h1.atr)v.exp=0;V.push_back({H,1,1,t+8*3600});V.push_back({Lw,-1,1,t+8*3600});break;}}}
      b5=x;k5=K5;}else add(b5,x);
    if(K1b!=k1){if(k1>=0)closeBar(h1,b1,t);b1=x;k1=K1b;}else add(b1,x);
    if(K4b!=k4){if(k4>=0){closeBar(h4,b4,t);zz.up(b4,h4.atr);}b4=x;k4=K4b;}else add(b4,x);
    if(dk!=kd){if(kd>=0){closeBar(d1,bd,t);V.push_back({bd.h,1,3,t+5*86400});V.push_back({bd.l,-1,3,t+5*86400});}bd=x;kd=dk;}else add(bd,x);
    int ns=mod<480?0:mod<840?1:mod<1320?2:-1;if(ns!=cs){if(cs>=0&&sess_h[cs]>0){V.push_back({sess_h[cs],1,2,t+3*86400});V.push_back({sess_l[cs],-1,2,t+3*86400});}if(ns>=0)sess_h[ns]=-1e18,sess_l[ns]=1e18;cs=ns;}
    if(cs>=0){sess_h[cs]=max(sess_h[cs],x.h);sess_l[cs]=min(sess_l[cs],x.l);}
    if(i%60==0){Z.erase(remove_if(Z.begin(),Z.end(),[&](const Zone&z){return z.dead||t-z.born>(z.tf==2?30:10)*86400;}),Z.end());}
    atrm=i?atrm+(max(x.h,m[i-1].c)-min(x.l,m[i-1].c)-atrm)/30:x.h-x.l;
    // M1 swings
    int p=i-KM;if(p>=KM){bool h=1,l=1;for(int j=p-KM;j<=i;j++)if(j!=p){if(m[j].h>m[p].h||(j<p&&m[j].h==m[p].h))h=0;if(m[j].l<m[p].l||(j<p&&m[j].l==m[p].l))l=0;}if(h)mh.push_back({p,m[p].h});if(l)ml.push_back({p,m[p].l});}
    // 3. sweeps: intact level traded through
    for(auto&v:V){if(v.exp<=t)continue;if(v.side<0?x.l<v.p:x.h>v.p){int q=v.side<0?0:1;Sweep&w=sw[q];int s=q?-1:1;if(!w.on){w.on=1;w.ext=s>0?1e18:-1e18;w.ei=i;w.lev=v.p;w.type=v.type;w.s=i;}else{if(w.s!=i||v.type>w.type)w.type=v.type;w.lev=w.s==i?(s>0?max(w.lev,v.p):min(w.lev,v.p)):v.p;w.s=i;}v.exp=0;}}
    V.erase(remove_if(V.begin(),V.end(),[&](const Lev&v){return v.exp<=t;}),V.end());
    // 4. CHoCH
    for(int q=0;q<2;q++){Sweep&w=sw[q];if(!w.on)continue;int s=q?-1:1;D e=s>0?x.l:x.h;if(s*(e-w.ext)<0){w.ext=e;w.ei=i;}
      if(i-w.ei>W_SWEEP||t-(L)m[w.ei].t>W_SWEEP*60){w.on=0;continue;}
      auto&P=s>0?mh:ml;int n=P.size()-1;while(n>=0&&P[n].first>=w.ei)n--;if(n<1)continue;auto p2=P[n],p1=P[n-1];
      if(s*(x.c-p2.second)<=.1*atrm||s*(x.c-x.o)<.5*(x.h-x.l))continue; // clean break of last swing
      if(s*(x.c-w.lev)<=0)continue; // not reclaimed yet
      bool in=mod>=480&&mod<1200&&day>=20240101&&!news.count(day);w.on=0;if(!in)continue;
      fun["01 sweep+CHoCH in session"]++;
      if(s*(p1.second-p2.second)<=0||w.ei-p1.first<10){continue;}fun["02 micro-trend"]++;
      Ord o;o.on=1;o.c=i;o.ext=w.ext;o.ei=w.ei;o.H=s>0?-1e18:1e18;for(int j=w.ei;j<=i;j++)o.H=s>0?max(o.H,m[j].h):min(o.H,m[j].l);
      if(s*(o.H-o.ext)<3*atrm)continue;fun["03 impulse>=3ATR"]++;
      int bias=d1.trend+h4.trend+h1.trend;if(s*bias<=0)continue;fun["04 trend majority"]++;
      // zone
      D A=h1.atr;int setup=0,zt=0;for(auto&z:Z)if(!z.dead){bool sup=(z.kind==s&&!z.st)||(z.kind==-s&&z.st);if(!sup)continue;D top=s>0?z.hi:-z.lo,bot=s>0?z.lo:-z.hi,ex=s*w.ext;if(ex<=top+NEAR*A&&ex>=bot-PIERCE*A){int st=z.kind==s?1:2;if(z.tf>zt||(z.tf==zt&&st==2)){zt=z.tf;setup=st;}}}
      D tv;for(TF*T:{&h1,&h4})if(trendline(*T,s,tv)&&fabs(w.ext-tv)<=NEAR*A){setup=3;zt=max(zt,T->tf);}
      if(!setup)continue;fun["05 zone/trendline"]++;
      D lo,hi;if(!zz.rng(x.c,lo,hi))continue;D pos=(x.c-lo)/(hi-lo);if(s<0)pos=1-pos;if(pos>PREM)continue;fun["06 not in premium"]++;
      bool bad=0;for(auto&v:V)if(v.side==-s&&v.type>=2&&s*(w.ext-v.p)>=0&&s*(w.ext-v.p)<=BELOW*A)bad=1;if(bad)continue;fun["07 no intact liquidity just behind stop"]++;
      o.lev=w.lev;o.lt=w.type;o.setup=setup;o.zt=zt;o.bias=bias;o.pos=pos;o.atr1=A;o.p1=p1.second;o.i1=p1.first;o.p2=p2.second;o.i2=p2.first;od[q]=o;}
  }
  for(int side=0;side<2;side++)if(od[side].on)emit(out,N,side,od[side],(od[side].ext+od[side].H)/2,"P");
  fclose(out);if(c>5)for(auto&k:fun)printf("%-45s %d\n",k.first.c_str(),k.second);}
