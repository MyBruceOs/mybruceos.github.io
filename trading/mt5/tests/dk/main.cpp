// Banc d'essai de Desk Key : ancienne et nouvelle version, un ou deux graphiques, prix rejoué par petits pas à partir des bougies M1.
#include <functional>
#include "shim.h"
std::map<string,Mkt> MK;Mkt*CM;long NOW=0;string _Symbol;int _Digits=2;double _Point=.01;int TEST=0,CONN=1;double BAL=50000;int TMODE=0;bool g_log=false,CALOK=true;std::vector<Pos> POS;std::vector<Ord> ORD;std::vector<Deal> DEALS;int SELP,SELO;std::vector<int> HSEL;std::map<string,GO> OBJ;FILE*WEB=nullptr,*NOTIF=nullptr;int WEBR=200;string REP="[]";std::vector<Cal> CAL;std::map<string,double> GV;int REFUS=0,SUPPR_KO=0;long NREQ=0;
namespace A{
#include "nouveau.cpp"
}
namespace B{
#include "nouveau.cpp"
}
namespace V{
#include "ancien.cpp"
}
bool UsEte(long u){static long j=-1;static bool v;if(u/86400!=j){j=u/86400;v=A::UsSummer(j*86400+43200);}return v;}
FILE*out=stdout;
void Ferme(size_t i,double px,int raison){Pos p=POS[i];double g=(p.type?-1:1)*(px-p.open)*MK[p.sym].contrat*p.vol;BAL+=g;DEALS.push_back({DEALS.size()+1,TimeTradeServer(),g,p.type?0:1,raison==3?p.magic:0,p.tk,px,p.vol,1,p.sym,raison});
 fprintf(out,"T,%ld,%d,%ld,%ld,%.3f,%.3f,%.3f,%.3f,%.2f,%.2f,%d\n",p.magic,p.type?-1:1,(long)p.t-OffS(p.t-7200),NOW,p.open,p.sl,p.tp,px,p.vol,g,raison);POS.erase(POS.begin()+i);}
void charge(const string&sym,const string&f,int dg,double tick,double contrat,double spr){Mkt&m=MK[sym];m.sym=sym;m.dg=dg;m.pt=pow(10,-dg);m.tick=tick;m.contrat=contrat;m.spr=spr;FILE*h=fopen(f.c_str(),"rb");if(!h){perror(f.c_str());exit(1);}Bar5 b;while(fread(&b,sizeof b,1,h)==1)m.M.push_back(b);fclose(h);for(auto&x:m.M)m.TS.push_back((datetime)x.t+OffS((long)x.t));}
void sym(const string&s){CM=&MK[s];_Symbol=s;_Digits=CM->dg;_Point=CM->pt;}
void prix(double b){CM->bid=NormalizeDouble(b,CM->dg);CM->ask=NormalizeDouble(b+CM->spr,CM->dg);}
// exécution par le serveur : ordres limites, stops, objectifs, expirations
void Marche(){for(size_t i=ORD.size();i-->0;){Ord o=ORD[i];if(o.sym!=_Symbol)continue;if(o.tt==ORDER_TIME_SPECIFIED&&TimeTradeServer()>=o.ex){ORD.erase(ORD.begin()+i);continue;}bool a=o.type==ORDER_TYPE_BUY_LIMIT;if(a?CM->ask<=o.open+1e-9:CM->bid>=o.open-1e-9){ORD.erase(ORD.begin()+i);POS.push_back({o.tk,o.magic,a?0:1,o.vol,o.open,o.sl,o.tp,TimeTradeServer(),o.sym,o.cmt});DEALS.push_back({DEALS.size()+1,TimeTradeServer(),0,a?0:1,o.magic,o.tk,o.open,o.vol,0,o.sym,3});}}
 for(size_t i=POS.size();i-->0;){Pos&p=POS[i];if(p.sym!=_Symbol)continue;double q=p.type?CM->ask:CM->bid;if(p.sl>0&&(p.type?q>=p.sl-1e-9:q<=p.sl+1e-9))Ferme(i,p.sl,4);else if(p.tp>0&&(p.type?q<=p.tp+1e-9:q>=p.tp-1e-9))Ferme(i,p.tp,5);}}
struct EA{std::function<int()> init;std::function<void()> tick,timer;};
#define REGLE(N,prof) [&]{N::InpProfil=(N::ENUM_DK_PROFIL)(prof);N::InpAuto=true;N::InpRisqueMode=N::RISQUE_POURCENT;N::InpRisque=1.35;N::InpNotifPush=true;N::InpAlertePC=false;N::InpHistJours=HIST;}()
int HIST=7;
int main(int c,char**v){ // banc <mode> <profils> <symbole> <fichier> <debut> <fin> ; mode : ancien | nouveau | deux (or + Or 5R) | scan | plages
 string mode=v[1];int prof=atoi(v[2]);string sy=v[3];long d0=atol(v[5]),d1=atol(v[6]);if(getenv("LOG"))g_log=true;if(getenv("HIST"))HIST=atoi(getenv("HIST"));if(getenv("WEB"))WEB=fopen(getenv("WEB"),"w");if(getenv("NOTIF"))NOTIF=fopen(getenv("NOTIF"),"w");
 bool au=sy=="XAUUSD",uk=sy=="UK100.cash";charge(sy,v[4],2,.01,au?100:uk?1.3:1,getenv("SPR")?atof(getenv("SPR")):au?.35:uk?1:sy=="US100.cash"?1.5:.5);sym(sy);double pas=getenv("PAS")?atof(getenv("PAS")):au?.05:uk?.5:sy=="US100.cash"?1:.25;
 std::vector<EA> E;REGLE(A,prof);REGLE(B,6);REGLE(V,prof);if(getenv("MANUEL"))A::InpAuto=B::InpAuto=false;if(getenv("GARDE")){double g=atof(getenv("GARDE"));A::InpRegles=B::InpRegles=g>0;A::InpGardeFou=B::InpGardeFou=g;V::InpGardeJour=g;}if(getenv("FREIN"))A::InpFrein=B::InpFrein=atof(getenv("FREIN"));
 if(mode=="ancien")E.push_back({V::OnInit,V::OnTick,V::OnTimer});if(mode=="nouveau"||mode=="deux")E.push_back({A::OnInit,A::OnTick,A::OnTimer});if(mode=="deux"||mode=="or3")E.push_back({B::OnInit,B::OnTick,B::OnTimer});
 if(getenv("INV"))std::reverse(E.begin(),E.end());   // le second graphique reçoit le prix en premier
 Mkt&m=*CM;m.cur=std::lower_bound(m.M.begin(),m.M.end(),(double)d0,[](const Bar5&b,double t){return b.t<t;})-m.M.begin();NOW=(long)m.M[m.cur].t;prix(m.M[m.cur].o);DEALS.push_back({1,TimeTradeServer()-86400*30,BAL,2,0,0,0,0,0,""});
 if(mode=="garde"){ // protection du compte avec les réglages d'origine : garde-fou du jour, puis risque divisé par deux
  A::OnInit();auto essai=[&](const char*t){double r=A::RisqueRegle(675);printf("%-62s demandé 675 -> autorisé %7.2f  %s\n",t,r,A::g_regle.c_str());};
  printf("réglages : protection %d, type %d, frein %.1f, garde-fou %.1f (actif %.1f), or sans NFP %d\n",(int)A::InpRegles,(int)A::InpType,A::InpFrein,A::InpGardeFou,A::GardeActif(),(int)A::InpSansNfp);
  essai("rien aujourd'hui");
  DEALS.push_back({2,TimeTradeServer()-60,-1350,1,7710100,5,0,0,1,"US100.cash",4});BAL-=1350;essai("2 pertes de 1,35 % fermées");
  POS.push_back({77,7710500,0,1,4000,3999,4003,TimeTradeServer(),"XAUUSD",""});essai("+ une position ouverte, 100 de risque");
  POS.back().vol=6.75;essai("+ la position ouverte a 675 de risque (1,35 %)");
  ORD.push_back({88,7710200,ORDER_TYPE_BUY_LIMIT,1,4000,3990,4030,"XAUUSD","",0,0});essai("+ un ordre en attente (ne compte pas)");
  DEALS.push_back({3,TimeTradeServer()-60,-675,1,7710200,6,0,0,1,"UK100.cash",4});BAL-=675;essai("3 pertes et une position ouverte");
  A::InpGardeFou=-1;A::InpFrein=0;essai("garde-fou et frein coupés");A::InpGardeFou=4.6;A::InpFrein=3;
  // risque divisé par deux : pertes des jours précédents, rien aujourd'hui
  POS.clear();ORD.clear();while(DEALS.size()>1)DEALS.pop_back();BAL=50000;int id=10;
  auto solde=[&](double b){DEALS.push_back({id++,TimeTradeServer()-86400*3+id,b-BAL,1,7710100,id,0,0,1,"US100.cash",4});BAL=b;};
  solde(52000);essai("solde 52 000 (gagnant)");solde(50400);essai("solde 50 400, 3 % sous le plus haut (pas de frein en 2 étapes)");
  solde(48501);essai("solde 48 501");solde(48500);essai("solde 48 500");solde(47000);essai("solde 47 000");solde(48600);essai("solde remonté à 48 600");
  A::InpType=A::UNE_ETAPE;printf("une étape, garde-fou saisi 4,6 : actif %.1f\n",A::GardeActif());A::InpRegles=false;essai("protection éteinte");return 0;}
 if(mode=="scan"){ // règle Or 5R jour par jour sur l'historique complet
  B::ChoisirProfil();B::g_tp=getenv("TP")?atof(getenv("TP")):5;m.cur=m.M.size()-1;Arr<B::Bar> b;b.v.resize(m.M.size());for(size_t i=0;i<m.M.size();i++)b.v[i]={(long)m.M[i].t,m.M[i].o,m.M[i].h,m.M[i].l,m.M[i].c};B::PreparerO3(b,b.v.size());
  for(long j=d0/86400;j<d1/86400;j++){MqlDateTime t;TimeToStruct(j*86400,t);if(t.day_of_week==0||t.day_of_week==6)continue;B::Ctx c;B::HeuresO3(t.year,t.mon,t.day,c);if(getenv("S22"))c.t13=B::ParisToUtc(t.year,t.mon,t.day,22,0);B::Setup s;B::ScanDayO3(b,b.v.size(),c,c.t13+60,s);printf("%04d-%02d-%02d,%s,%d,%ld,%.3f,%.3f,%.2f,%.2f,%ld,%ld,%ld,%s\n",t.year,t.mon,t.day,B::EtapeCode(s.etape).c_str(),c.dir,s.fillT,s.entry,s.sl,s.r3,s.r5,s.x3,s.x5,s.exitT,s.info.c_str());}return 0;}
 // scénarios provoqués (SCEN) : le graphique A tient un ordre d'or fixe pendant que B joue l'Or 5R réel
 int sc=getenv("SCEN")?atoi(getenv("SCEN")):0;double niv=getenv("NIV")?atof(getenv("NIV")):0;static bool fait=false;static long t1=0;
 if(sc){B::InpAuto=sc!=5&&sc!=6&&sc!=7;if(sc==9){CAL.push_back({TimeTradeServer()+16*3600,"consumer-price-index-mm",3});}
  E.insert(E.begin(),EA{[&]{int k=A::OnInit();return k;},[&,sc,niv]{A::S=A::Setup();A::S.etape=A::E_PRET;A::S.ok=true;A::S.entry=niv;A::S.sl=niv-5;A::S.sw=niv+5;A::G.ok=true;A::G.dir=1;long j=NOW/86400*86400;A::G.t10=j+13*3600;A::G.tF=j+21*3600;A::G.t12=A::G.t13=j+22*3600;
    if(sc<=4&&niv>0)A::Gerer();
    if(sc==3&&!fait&&ORD.size()){SUPPR_KO=1;fait=true;} if(sc==4&&!fait){REFUS=2;fait=true;}
    if(sc==8&&!fait&&NOW%86400>18*3600){GV[A::GvOr("verrou")]=7710900;GV[A::GvOr("verrouT")]=NOW+3600;fait=true;}
    if(sc==10&&!fait&&NOW%86400>18*3600){POS.push_back({99999,0,0,.1,CM->ask,0,0,TimeTradeServer(),_Symbol,""});fait=true;}
    if(sc==5||sc==6){if(B::g_o3E.d&&!t1)t1=NOW;if(t1&&!fait&&NOW-t1>=(sc==5?60:200)){fait=true;B::OnChartEvent(CHARTEVENT_KEYDOWN,B::InpTouche[0],0,"");}}
    if(sc==7&&!fait&&NOW%86400>17*3600){fait=true;B::OnChartEvent(CHARTEVENT_KEYDOWN,B::InpTouche[0],0,"");}
    if(sc==11&&!fait&&POS.size()){fait=true;fprintf(stderr,"--- redémarrage ---\n");B::OnDeinit(0);B::g_o3E.d=0;B::g_o3Vu=false;B::g_tradeFait=false;B::OnInit();}
    static size_t no=0,np=0;if(ORD.size()!=no||POS.size()!=np){no=ORD.size();np=POS.size();fprintf(stderr,"%02ld:%02ld:%02ld  Bid %.2f  ordres",(NOW%86400)/3600+1,NOW%3600/60,NOW%60,CM->bid);for(auto&o:ORD)fprintf(stderr," [%ld à %.2f]",o.magic,o.open);fprintf(stderr,"  positions");for(auto&p:POS)fprintf(stderr," [%ld à %.2f]",p.magic,p.open);fprintf(stderr,"\n");}},[]{}});}
 for(auto&e:E)if(e.init()!=0){fprintf(stderr,"OnInit refusé\n");return 1;}
 int hA=getenv("H0")?atoi(getenv("H0")):0,hZ=getenv("H1")?atoi(getenv("H1")):24;   // heures UTC rejouées (hors plage : une minuterie par bougie)
 for(;m.cur<(long)m.M.size()&&m.M[m.cur].t<d1;m.cur++){auto&q=m.M[m.cur];long t0=(long)q.t;int h=t0/3600%24;NOW=t0;prix(q.o);Marche();
  if((h<hA||h>=hZ)&&POS.empty()&&ORD.empty()){if(t0%3600==0)for(auto&e:E)e.timer();continue;}
  double pt[4]={q.o,q.c>=q.o?q.l:q.h,q.c>=q.o?q.h:q.l,q.c};double lg=0;for(int i=0;i<3;i++)lg+=fabs(pt[i+1]-pt[i]);double fait=0;int s0=-1;
  for(auto&e:E)e.tick();for(auto&e:E)e.timer();
  for(int i=0;i<3;i++){double a=pt[i],z=pt[i+1];int k=std::max(1,(int)ceil(fabs(z-a)/pas));for(int j=1;j<=k;j++){double p=a+(z-a)*j/k;fait+=fabs(z-a)/k;NOW=t0+std::min(59L,(long)(lg>0?58*fait/lg:0)+1);prix(p);Marche();for(auto&e:E)e.tick();int sc=(NOW-t0)/20;if(sc!=s0){s0=sc;for(auto&e:E)e.timer();}
    if(mode=="deux"){int n1=0,n3=0;for(auto&x:POS){n1+=x.magic==7710900||x.magic==7710901;n3+=x.magic==7711300;}if(n1&&n3){printf("DEUX TRADES OR %ld\n",NOW);}}}}
  NOW=t0+59;for(auto&e:E)e.timer();}
 printf("FIN solde %.2f requetes %ld positions %zu\n",BAL,NREQ,POS.size());return 0;}
