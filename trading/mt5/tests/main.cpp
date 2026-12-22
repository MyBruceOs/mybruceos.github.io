#include "robot.cpp"
#include <cstring>
std::vector<Bar5> M;std::vector<Ag> HA,HB;std::vector<int> iA,iB;std::vector<datetime> TS;long cur=0;double SPR=0.35,BID,ASK,BAL=100000;int TEST=1,TMODE=0;bool g_log=false;std::vector<Pos> POS;std::vector<Ord> ORD;std::vector<Deal> DEALS;int SELP,SELO;std::map<string,GO> OBJ;FILE*WEB=nullptr;int SEC=0,CONN=1;std::vector<int> HSEL;
long DEB=0;int CAP4=0,CAPN=0;
int CopyRates(const string&,ENUM_TIMEFRAMES tf,int,int n,Arr<MqlRates>&r){ if(CAP4&&cur-DEB<CAPN&&tf==PERIOD_H4)n=std::min(n,CAP4); if(tf==PERIOD_M1){long a=std::max(0L,cur-n+1);r.v.resize(cur-a+1);for(long i=a;i<=cur;i++){auto&b=M[i];r.v[i-a]=MqlRates{TS[i],b.o,b.h,b.l,b.c,0,0,0};}auto&f=r.v.back();f.high=f.low=f.close=f.open;return r.v.size();}
 auto&H=tf==PERIOD_H1?HA:HB;long k=(tf==PERIOD_H1?iA:iB)[cur],a=std::max(0L,k-n+1);r.v.resize(k-a+1);for(long i=a;i<=k;i++)r.v[i-a]=MqlRates{H[i].t,H[i].o,H[i].h,H[i].l,H[i].c,0,0,0};auto&f=r.v.back();f.high=f.low=f.close=f.open;/* bougie en formation : seul l'open est connu */return r.v.size();}
FILE*out;
void Ferme(size_t i,double px,const char*w){Pos p=POS[i];double g=(p.type?-1:1)*(px-p.open)*100*p.vol;BAL+=g;DEALS.push_back({DEALS.size()+1,TS[cur],g,p.type?0:1,p.magic,p.tk,px,p.vol,1});fprintf(out,"%ld,%d,%.2f,%.2f,%.2f,%.2f,%ld,%s,%.2f,%.2f,%.2f\n",p.sig,p.type?-1:1,p.open,p.sl,p.tp,px,(long)M[cur].t,w,p.vol,g,BAL);POS.erase(POS.begin()+i);}
int main(int c,char**v){ // mode debut fin [frein garde risque]
 FILE*f=fopen("m1.bin","rb");Bar5 b;while(fread(&b,sizeof b,1,f)==1)M.push_back(b);fclose(f);
 for(auto&x:M)TS.push_back((datetime)x.t+(UsSummer((long)x.t)?3:2)*3600);
 for(size_t i=0;i<M.size();i++)for(int q=0;q<2;q++){auto&H=q?HB:HA;long s=q?14400:3600,t=TS[i]/s*s;if(H.empty()||H.back().t!=t)H.push_back({t,M[i].o,M[i].h,M[i].l,M[i].c});else{H.back().h=std::max(H.back().h,M[i].h);H.back().l=std::min(H.back().l,M[i].l);H.back().c=M[i].c;}(q?iB:iA).push_back(H.size()-1);}
 long d0=atol(v[2]),d1=atol(v[3]);out=stdout;long a=0;while(a<(long)M.size()&&M[a].t<d0)a++;if(a<5000)a=5000;
 if(!strcmp(v[1],"signaux")){cur=a;for(;cur<(long)M.size()&&M[cur].t<d1;cur++){BID=M[cur].o;ASK=BID+SPR;UpdateServerOffset();if(!ChargerTout(1500))continue;SignalOr s;ChercherSignal(g_nm-2,s);if(s.ok&&!NfpUtc(s.t))printf("%ld,%d,%.3f,%.3f,%.2f\n",s.t,s.d,s.e,s.sl,s.niveau);}return 0;}

 if(!strcmp(v[1],"apercu")){long sig=0,vu=0,prets=0,donne=0,delai=0,lk=0;std::set<long> okc;std::map<long,long> prem;for(cur=a;cur<(long)M.size()&&M[cur].t<d1;cur++){BID=M[cur].o;ASK=BID+SPR;UpdateServerOffset();if(!ChargerTout(1500))continue;int i=g_nm-2;SignalOr s;ChercherSignal(i,s);
   if(s.ok&&!NfpUtc(s.t)){sig++;Prep p;bool q=Preparation(i-1,s.d,p);if(q&&p.pret&&p.bloque==""&&PC(i,s.d)>p.haut&&fabs(s.d*(p.bas-.5)-s.sl)<1e-6&&g_m[p.k].t==s.tCreux)vu++;else printf("ECART %ld %s\n",s.t,p.bloque.c_str());if(prem.count(s.tCreux*s.d))delai+=(s.t+60-prem[s.tCreux*s.d])/60;okc.insert(s.tCreux*s.d);}
   int d=TendanceH1(g_m[i+1].t);if(!d||NfpUtc(g_m[i+1].t))continue;Prep p;if(Preparation(i,d,p)&&p.bloque==""){long k=g_m[p.k].t*d;if(p.pret&&!prem.count(k)){prem[k]=g_m[i+1].t;prets++;}lk++;}}
  for(auto&x:prem)donne+=okc.count(x.first);printf("signaux %ld annonces a l'avance %ld | trades prets %ld dont declenches %ld | avance moyenne %.1f min\n",sig,vu,prets,donne,double(delai)/std::max(1L,(long)donne));return 0;}
 if(getenv("WEB"))WEB=fopen(getenv("WEB"),"w");
 bool direct=!strcmp(v[1],"direct");if(direct)TEST=0; InpAuto=true;InpFrein=c>4?atof(v[4]):3;InpGardeFou=c>5?atof(v[5]):0;InpRisque=c>6?atof(v[6]):1.5;if(c>7)InpType=(ENUM_RO_TYPE)atoi(v[7]);g_log=c>8;
 if(getenv("H4"))CAP4=atoi(getenv("H4")),CAPN=20;int FT=getenv("FT")?atoi(getenv("FT")):0; // H4=n : historique H4 court les 20 premières minutes ; FT=n : trade fermé à la main après n minutes
 DEB=a;cur=a;BID=M[cur].o;ASK=BID+SPR;DEALS.push_back({1,TS[cur]-86400,100000,2,0,0});if(OnInit()!=0){fprintf(stderr,"OnInit refusé\n");return 1;}
 for(;cur<(long)M.size()&&M[cur].t<d1;cur++){BID=M[cur].o;ASK=BID+SPR;OnTick();if(direct){OnTimer();SEC=10;OnTimer();SEC=20;OnTimer();SEC=0;}if(FT)for(size_t i=POS.size();i-->0;)if(M[cur].t-POS[i].sig>=FT*60)Ferme(i,POS[i].type?ASK:BID,"main");
  for(size_t i=POS.size();i-->0;){Pos&p=POS[i];auto&q=M[cur];double sp=SPR;if(!p.type){if(q.l<=p.sl)Ferme(i,p.sl,"stop");else if(q.h>=p.tp)Ferme(i,p.tp,"objectif");}else{if(q.h+sp>=p.sl-1e-9)Ferme(i,p.sl,"stop");else if(q.l+sp<=p.tp+1e-9)Ferme(i,p.tp,"objectif");}}}
 if(getenv("OBJ")){FILE*g=fopen(getenv("OBJ"),"w");for(auto&x:OBJ){auto&o=x.second;fprintf(g,"%s\t%d\t%ld\t%.3f\t%ld\t%.3f\t%ld\t%ld\t%ld\t%s\t%ld\t%ld\t%ld\t%ld\t%ld\t%ld\t%ld\n",x.first.c_str(),o.typ,o.t[0],o.p[0],o.t[1],o.p[1],o.i[OBJPROP_COLOR],o.i[OBJPROP_STYLE],o.i[OBJPROP_WIDTH],o.s[OBJPROP_TEXT].c_str(),o.i[OBJPROP_FONTSIZE],o.i[OBJPROP_ANCHOR],o.i[OBJPROP_XDISTANCE],o.i[OBJPROP_YDISTANCE],o.i[OBJPROP_XSIZE],o.i[OBJPROP_YSIZE],o.i[OBJPROP_BGCOLOR]);}fclose(g);}
 return 0;}
