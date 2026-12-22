#include "robot.cpp"
#include "common.inc"
int main(){ const long J=1782900000; /* 01/07/2026 10:00 UTC */ EtatCompte k; string n; const long D1=86400;
 neuf(J);deal(J-20*D1,100000,2);LireCompte(k,0,1,1);ok("compte neuf : capital, solde, plus haut 100 000",eq(k.capital,100000)&&eq(k.haut,100000)&&eq(k.minuit,100000)&&k.complet);
 ok("risque plein 1 500",eq(RisqueAutorise(k,1500,true,3,2.8,n),1500)&&n=="");
 deal(J-5*D1,4000);deal(J-4*D1,-3500);LireCompte(k,0,1,1);ok("plus haut 104 000, solde 100 500",eq(k.haut,104000)&&eq(k.solde,100500));ok("une étape : frein actif à 3 % sous le plus haut",FreinActif(k,true,3)&&eq(RisqueAutorise(k,1500,true,3,2.8,n),750));ok("deux étapes : frein inactif",!FreinActif(k,false,3)&&eq(RisqueAutorise(k,2000,false,3,4.6,n),2000));
 neuf(J);deal(J-20*D1,100000,2);deal(J-9*D1,9000);deal(J-8*D1,-9000,2);deal(J-7*D1,-1000);LireCompte(k,0,1,1);ok("après un versement, le plus haut repart de 100 000",eq(k.haut,100000)&&eq(k.solde,99000)&&!FreinActif(k,true,3)&&eq(k.capital,100000));
 neuf(J);deal(J-20*D1,100000,2);deal(J-3600*3,5000);LireCompte(k,0,1,1);ok("un gain du jour ne compte pas encore dans le plus haut",eq(k.haut,100000)&&eq(k.minuit,100000));
 neuf(J);deal(J-20*D1,100000,2);deal(J-3600*3,-1500);LireCompte(k,0,1,1);ok("perte du jour -1 500 : place (2800-1500)/1,1 = 1 181",eq(PlaceJour(k,2.8),1300/1.1)&&eq(RisqueAutorise(k,1500,true,3,2.8,n),1300/1.1)&&StringFind(n,"réduit")>0);
 pos(1,2000,1990);LireCompte(k,0,1,1);ok("+ position Desk Key de 1 000 $ : plus de place, refus",eq(k.risque,1000)&&RisqueAutorise(k,1500,true,3,2.8,n)==0);
 neuf(J);deal(J-20*D1,100000,2);pos(1,2000,1990);ord(2,2000,2005,3,7710900);LireCompte(k,0,7711000,7711000);ok("ordre en attente de Desk Key compté (vente limite 1 000 $)",eq(k.risque,2000));LireCompte(k,0,7710900,7710901);ok("ses propres ordres en attente ne sont pas comptés",eq(k.risque,1000));
 pos(1,2000,2010);LireCompte(k,0,1,1);ok("stop en gain : risque nul",eq(k.risque,2000));pos(1,2000,0);LireCompte(k,0,1,1);ok("position sans stop : refus",k.sansStop&&RisqueAutorise(k,1500,true,3,2.8,n)==0);ok("garde-fou coupé : pas de refus",eq(RisqueAutorise(k,1500,true,3,GardePct(true,-1),n),1500));
 neuf(1764547200-3600-600);deal(1764547200-3600*30,100000,2);deal(1764547200-3600-1800,-500);LireCompte(k,0,1,1);ok("minuit de Paris : 30/11 22:30 UTC = 23:30 Paris, même jour",eq(k.minuit,100000));neuf(1764547200+1800);deal(1764547200-3600*30,100000,2);deal(1764547200-3600-1800,-500);LireCompte(k,0,1,1);ok("après minuit de Paris, la perte est de la veille",eq(k.minuit,99500));
 neuf(J);deal(J-20*D1,100000,2);BAL=95000;LireCompte(k,0,1,1);ok("historique incohérent signalé",!k.complet);
 string o;ok("NFP liste",JourNfp(2026,7,2,"",o)&&!JourNfp(2026,7,3,"",o)&&JourNfp(2025,12,16,"",o));ok("NFP 2027 : 8 janvier, 5 février, pas le 1er janvier",JourNfp(2027,1,8,"",o)&&!JourNfp(2027,1,1,"",o)&&JourNfp(2027,2,5,"",o)&&!JourNfp(2027,2,12,"",o));ok("NFP date ajoutée",JourNfp(2027,5,12,"2027.05.12",o)&&JourNfp(2026,12,4,"",o));
 const char*F[]={"2026-11-26","2026-11-27","2025-12-24","2026-05-25","2024-09-02","2026-01-19"};long f[]={1795690800,1795777200,1766570400,1779703200,1725271200,1768816800};for(int i=0;i<6;i++){TS={(datetime)f[i]+7200};ok((string("jour court ")+F[i]+" : fermeture 18:45").c_str(),JourCourt(f[i])&&Hm(HeureFermeture(f[i]))=="18:45");}
 ok("jour normal : 22:00",Hm(HeureFermeture(J))=="22:00");ok("décalage d'heure d'été (17/03/2026) : 21:40",Hm(HeureFermeture(1773745200))=="21:40");
 TMODE=2;ok("compte réel refusé",CompteRefuse()!="");TMODE=0;ok("compte démo accepté",CompteRefuse()=="");
 printf(ko?"\n%d ECHECS\n":"\nTout est bon\n",ko);return ko;}
