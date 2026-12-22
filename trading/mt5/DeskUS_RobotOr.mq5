//+------------------------------------------------------------------+
//|                                              DeskUS_RobotOr.mq5  |
//|  Robot or : pullback de tendance sur XAUUSD, entrée en M1.       |
//|                                                                  |
//|  Règle du backtest (docs/backtests.md, 4 octogies et suivantes) :|
//|  - Tendance H1 : clôture au-dessus de la MM100, et MM100 plus    |
//|    haute que 10 bougies plus tôt (inverse en vente).             |
//|  - Le creux du repli touche un niveau H4 (pivot de 60 jours).    |
//|  - M1 : prix sous la MM100 au creux, puis cassure de la MM100 et |
//|    du dernier sommet (CHoCH), petit repli, et entrée à la        |
//|    clôture d'une bougie verte au-dessus du dernier plus haut.    |
//|  - Entrée dans l'heure qui suit le creux, entre 8:00 et 20:00    |
//|    Paris, jamais entre 13:00 et 14:30.                           |
//|  - Stop 0,50 $ sous le creux, objectif 3R, fermeture à 22:00     |
//|    (18:45 les jours fériés américains, l'or ferme plus tôt).     |
//|  - Un seul trade à la fois. Aucun trade les jours de NFP.        |
//|                                                                  |
//|  Règles du compte (communes avec Desk Key 1.19) :                |
//|  - Risque divisé par deux quand le compte est à -3 %.            |
//|  - Garde-fou du jour : perte du jour + stops ouverts + nouveau   |
//|    trade sous 2,8 % (une étape) ou 4,6 % (deux étapes).          |
//|                                                                  |
//|  AUTO est coupé par défaut : le robot prévient, sans trader.     |
//|  Version de démonstration : refuse les comptes réels.            |
//+------------------------------------------------------------------+
#property copyright "Desk US"
#property version   "1.00"
#property description "Robot or Desk US : pullback de tendance (H1, niveau H4, entrée M1). AUTO coupé par défaut."

#include <Trade\Trade.mqh>

#define RO_VERSION "1.00"
#define RO_MAGIC   7711000

enum ENUM_RO_TYPE
  {
   UNE_ETAPE   = 1, // Une étape (perte max sous le plus haut solde)
   DEUX_ETAPES = 2  // Deux étapes (perte max depuis le départ)
  };

enum ENUM_RO_HEURE
  {
   HEURE_AUTO = 0, // Automatique : change d'heure avec New York (FTMO)
   HEURE_NY7  = 1, // Serveur = New York + 7 h (pour le testeur de stratégie)
   HEURE_FIXE = 2  // Serveur sans changement d'heure (décalage fixe)
  };

input group          "Exécution"
input bool           InpAuto        = false;      // AUTO au démarrage (sinon : bouton AUTO du panneau)
input bool           InpCompteReel  = false;      // Autoriser un compte réel (non conseillé avec la version démo)
input group          "Risque"
input double         InpRisque      = 1.5;        // Risque par trade (% du capital de départ)
input ENUM_RO_TYPE   InpType        = UNE_ETAPE;  // Type de challenge FTMO
input double         InpFrein       = 3.0;        // Risque divisé par deux à partir de cette baisse (%, 0 = jamais)
input double         InpGardeFou    = 0;          // Garde-fou du jour (%, 0 = 2,8 en une étape, 4,6 en deux ; -1 = coupé)
input double         InpCapital     = 0;          // Capital de départ (0 = premier dépôt du compte)
input group          "Règle"
input double         InpTP          = 3.0;        // Objectif en R
input bool           InpSansNfp     = true;       // Aucun trade les jours de NFP
input string         InpNfpPlus     = "";         // Dates de NFP à ajouter (ex. 2027.05.07,2027.06.04)
input double         InpEcartR      = 0.20;       // Écart maximal entre la clôture du signal et le prix d'entrée (en R)
input double         InpSpreadMax   = 1.00;       // Spread maximal à l'entrée ($)
input group          "Affichage"
input int            InpRejeuJours  = 5;          // Signaux passés à rejouer au démarrage (jours, 0 à 30)
input ENUM_RO_HEURE  InpHeure       = HEURE_AUTO; // Heure du serveur
input bool           InpNotifPush   = true;       // Notification sur le téléphone (application MT5)
input bool           InpAlertePC    = true;       // Fenêtre d'alerte et son sur l'ordinateur
input int            InpCoin        = 0;          // Coin du panneau (0 = haut gauche, 1 = haut droit)

struct Barre { long t; double o, h, l, c; };
struct SignalOr
  {
   bool   ok;          // toutes les règles sont réunies
   bool   motif;       // le motif M1 est complet, même si un filtre le refuse
   int    d;           // 1 achat, -1 vente
   long   t;           // ouverture de la bougie du signal (UTC)
   long   tCreux;      // ouverture de la bougie du creux (ou du sommet)
   double e, sl, r;    // clôture du signal, stop, distance (prix du graphique, Bid)
   double niveau;      // niveau H4 touché
   string refus;       // raison du refus
  };
struct EtatCompte
  {
   double capital, solde, minuit, haut, risque;   // argent
   bool   sansStop;                               // une position du compte n'a pas de stop
   bool   complet;                                // historique du compte cohérent
  };

CTrade trade;
Barre  g_m[], g_h1[], g_h4[];
double g_s[];                    // sommes cumulées des clôtures M1 (moyenne mobile)
int    g_nm = 0, g_n1 = 0, g_n4 = 0;
long   g_srvOff = 0;
datetime g_lastBar = 0;
bool   g_auto = false;
int    g_deinit = -1;
string g_msg = "", g_jour = "", g_nfpNom = "";
bool   g_nfp = false;
EtatCompte g_c;
SignalOr g_dernier;
string g_dernierTxt = "aucun signal depuis le démarrage", g_rejeuTxt = "";
ulong  g_suivie = 0;
string PFX = "RO_";

// prototypes
void Msg(string s);
void Notifier(string texte, bool fort);
void Panneau();
string Fr(double v, int dg);
long HeureFermeture(long t);

//+------------------------------------------------------------------+
//| Heures                                                           |
//+------------------------------------------------------------------+
datetime MkTime(int y, int mo, int d, int h, int mi)
  {
   MqlDateTime t; t.year = y; t.mon = mo; t.day = d; t.hour = h; t.min = mi; t.sec = 0;
   return StructToTime(t);
  }
long NthSundayUtc(int y, int mo, int n, int hh)
  {
   datetime d1 = MkTime(y, mo, 1, 0, 0);
   MqlDateTime t; TimeToStruct(d1, t);
   int first = (7 - t.day_of_week) % 7;
   return (long)d1 + (long)(first + 7 * (n - 1)) * 86400 + hh * 3600;
  }
bool UsSummer(long utc)
  {
   MqlDateTime t; TimeToStruct((datetime)utc, t);
   return utc >= NthSundayUtc(t.year, 3, 2, 7) && utc < NthSundayUtc(t.year, 11, 1, 6);
  }
long LastSundayUtc(int y, int mo)
  {
   int y2 = y, m2 = mo + 1; if(m2 > 12) { m2 = 1; y2++; }
   long last = (long)MkTime(y2, m2, 1, 0, 0) - 86400;
   MqlDateTime t; TimeToStruct((datetime)last, t);
   return last - t.day_of_week * 86400 + 3600;
  }
bool EuSummer(long utc)
  {
   MqlDateTime t; TimeToStruct((datetime)utc, t);
   return utc >= LastSundayUtc(t.year, 3) && utc < LastSundayUtc(t.year, 10);
  }
bool UsSummerC(long utc)   // en cache par jour UTC (appelé pour chaque bougie)
  {
   static long cDay = -1; static bool cVal = false;
   long day = utc / 86400;
   if(day != cDay) { cDay = day; cVal = UsSummer(day * 86400 + 12 * 3600); }
   return cVal;
  }
bool EuSummerC(long utc)
  {
   static long cDay = -1; static bool cVal = false;
   long day = utc / 86400;
   if(day != cDay) { cDay = day; cVal = EuSummer(day * 86400 + 12 * 3600); }
   return cVal;
  }
long ParisLocal(long utc) { return utc + (EuSummerC(utc) ? 2 * 3600 : 3600); }
long ParisJour(long utc)  { return ParisLocal(utc) / 86400; }                       // numéro du jour à Paris
int  ParisMin(long utc)   { return (int)((ParisLocal(utc) % 86400) / 60); }         // minutes depuis minuit à Paris
string Hm(long utc)       { return TimeToString((datetime)ParisLocal(utc), TIME_MINUTES); }
string JourTxt(long utc)  { return TimeToString((datetime)ParisLocal(utc), TIME_DATE); }

void UpdateServerOffset()
  {
   if(InpHeure == HEURE_NY7 || MQLInfoInteger(MQL_TESTER))
     {
      long s = (long)TimeCurrent();
      g_srvOff = (UsSummer(s - 3 * 3600) ? 3 : 2) * 3600;
      return;
     }
   datetime srv = TimeTradeServer(), gmt = TimeGMT();
   if(srv <= 0 || gmt <= 0) return;
   g_srvOff = (long)MathRound((double)(srv - gmt) / 900.0) * 900;
  }
long NowUtc() { return (long)TimeTradeServer() - g_srvOff; }
long SrvOff(long utc)
  {
   if(InpHeure == HEURE_NY7 || MQLInfoInteger(MQL_TESTER)) return (UsSummerC(utc) ? 3 : 2) * 3600;
   if(InpHeure == HEURE_FIXE) return g_srvOff;
   long now = (long)TimeTradeServer() - g_srvOff;
   return g_srvOff + ((UsSummerC(utc) ? 1 : 0) - (UsSummer(now) ? 1 : 0)) * 3600;
  }
datetime ToSrv(long utc)   { return (datetime)(utc + SrvOff(utc)); }
long     FromSrv(long srv) { return srv - SrvOff(srv - g_srvOff); }

//+------------------------------------------------------------------+
//| Outils                                                           |
//+------------------------------------------------------------------+
string I(long v) { return IntegerToString(v); }
string Px(double v) { return DoubleToString(v, _Digits); }
string Fr(double v, int dg)
  {
   string s = DoubleToString(v, dg);
   StringReplace(s, ".", ",");
   return s;
  }
string Argent(double v) { return Fr(v, 0) + " " + AccountInfoString(ACCOUNT_CURRENCY); }
double NormPx(double p)
  {
   double ts = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
   if(ts <= 0) ts = _Point;
   return NormalizeDouble(MathRound(p / ts) * ts, _Digits);
  }
double SpreadPx() { double a = SymbolInfoDouble(_Symbol, SYMBOL_ASK), b = SymbolInfoDouble(_Symbol, SYMBOL_BID); return a > b ? a - b : 0; }
void Msg(string s) { g_msg = Hm(NowUtc()) + " · " + s; Print("Robot or : ", s); }
void Notifier(string texte, bool fort)
  {
   string m = "Robot or · " + texte;
   if(MQLInfoInteger(MQL_TESTER)) { Print("[notif] ", m); return; }
   if(InpNotifPush)
     {
      string court = StringLen(m) > 250 ? StringSubstr(m, 0, 250) : m;
      if(!SendNotification(court)) Print("Robot or : notification téléphone impossible (Outils > Options > Notifications), erreur ", GetLastError());
     }
   if(InpAlertePC && fort) Alert(m);
  }

//+------------------------------------------------------------------+
//| Bougies                                                          |
//+------------------------------------------------------------------+
int Charger(ENUM_TIMEFRAMES tf, int nb, Barre &b[])
  {
   MqlRates r[];
   ArraySetAsSeries(r, false);
   int got = CopyRates(_Symbol, tf, 0, nb, r);
   if(got <= 0) return 0;
   ArrayResize(b, got);
   for(int i = 0; i < got; i++)
     {
      b[i].t = FromSrv((long)r[i].time);
      b[i].o = r[i].open; b[i].h = r[i].high; b[i].l = r[i].low; b[i].c = r[i].close;
     }
   return got;
  }
// nbM1 : bougies M1 à charger. La dernière bougie de chaque tableau est en formation.
bool ChargerTout(int nbM1)
  {
   int jours = nbM1 / 1380 + 1;
   g_nm = Charger(PERIOD_M1, nbM1, g_m);
   g_n1 = Charger(PERIOD_H1, 160 + jours * 24, g_h1);
   g_n4 = Charger(PERIOD_H4, 400 + jours * 6, g_h4);
   if(g_nm < 500 || g_n1 < 130 || g_n4 < 100) return false;
   ArrayResize(g_s, g_nm + 1);
   g_s[0] = 0;
   for(int i = 0; i < g_nm; i++) g_s[i + 1] = g_s[i] + g_m[i].c;
   return true;
  }

//=== SIGNAL ==========================================================
// Pour les ventes, tout est lu avec des prix retournés (signe moins) : une seule logique pour les deux sens.
double PO(int i, int d) { return d * g_m[i].o; }
double PH(int i, int d) { return d > 0 ? g_m[i].h : -g_m[i].l; }
double PL(int i, int d) { return d > 0 ? g_m[i].l : -g_m[i].h; }
double PC(int i, int d) { return d * g_m[i].c; }
double MA(int i, int d) { return d * (g_s[i + 1] - g_s[i - 99]) / 100.0; }

// plus bas des 60 bougies précédentes, ou à égalité
bool EstCreux(int i, int d)
  {
   if(i < 60) return false;
   double v = PL(i, d);
   for(int a = 1; a <= 60; a++) if(PL(i - a, d) < v) return false;
   return true;
  }
// sommet M1 : plus haut que les 3 bougies d'avant, au moins égal aux 3 d'après
bool EstSommet(int p, int d)
  {
   double v = PH(p, d);
   for(int a = 1; a <= 3; a++) if(PH(p - a, d) >= v || PH(p + a, d) > v) return false;
   return true;
  }
// Rejoue le motif depuis le dernier creux. Vrai si l'entrée tombe exactement à la clôture de la bougie i.
bool Motif(int i, int d, int &creux)
  {
   int k = -1;
   for(int j = i; j >= i - 240 && j >= 160; j--) if(EstCreux(j, d)) { k = j; break; }
   if(k < 0 || k > i - 5) return false;
   if(!(PC(k, d) < MA(k, d))) return false;                   // le creux doit être sous la MM100
   int s = -1;
   for(int p = k - 1; p >= 3 && p > k - 1000; p--) if(EstSommet(p, d)) { s = p; break; }
   if(s < 0) return false;
   double casse = PH(s, d), bas = PL(k, d), haut = PH(k, d), repli = DBL_MAX;
   int iHaut = k, pret = -1;
   bool choch = false, moyenne = false;
   for(int j = k + 1; j <= i; j++)
     {
      double c = PC(j, d), m = MA(j, d);
      if(!choch && s + 3 <= j && c > casse) choch = true;
      if(!moyenne && c > m) moyenne = true;
      if(pret < 0) { if(choch && moyenne) pret = j; }
      else if(iHaut >= pret && j - 1 - iHaut >= 3 && c > haut && c > PO(j, d) && c > m && haut - repli >= 0.25 * (haut - bas))
        {
         creux = k;
         return j == i;                                        // plus tôt : le signal de ce creux est déjà passé
        }
      if(PH(j, d) > haut) { haut = PH(j, d); iHaut = j; repli = DBL_MAX; }
      else if(PL(j, d) < repli) repli = PL(j, d);
     }
   return false;
  }
// dernière bougie H1 fermée à l'instant t (-1 si aucune)
int H1Ferme(long t)
  {
   int a = 0, z = g_n1;
   while(a < z) { int m = (a + z) >> 1; if(g_h1[m].t + 3600 <= t) a = m + 1; else z = m; }
   return a - 1;
  }
double MoyH1(int j) { double s = 0; for(int a = 0; a < 100; a++) s += g_h1[j - a].c; return s / 100.0; }
// 1 haussière, -1 baissière, 0 : la clôture et la pente ne sont pas d'accord
int TendanceH1(long t)
  {
   int j = H1Ferme(t);
   if(j < 110) return 0;
   double m = MoyH1(j), m10 = MoyH1(j - 10), c = g_h1[j].c;
   if(c > m && m > m10) return 1;
   if(c < m && m < m10) return -1;
   return 0;
  }
// le prix px touche-t-il un pivot H4 de moins de 60 jours ? (t : bougie du creux, tSuiv : bougie suivante)
bool NiveauH4(long t, long tSuiv, double px, double &niveau)
  {
   int k = H1Ferme(tSuiv);
   if(k < 14) return false;
   double atr = 0;
   for(int a = 0; a < 14; a++) atr += g_h1[k - a].h - g_h1[k - a].l;
   double tol = 0.25 * atr / 14.0, som = 0;
   int nb = 0;
   for(int p = 3; p + 3 < g_n4; p++)
     {
      if(g_h4[p + 3].t + 14400 > t) break;                     // pivot pas encore confirmé
      if(t - g_h4[p + 1].t > 60 * 86400) continue;             // trop vieux
      bool sommet = true, creux = true;
      for(int a = 1; a <= 3; a++)
        {
         if(g_h4[p - a].h >= g_h4[p].h || g_h4[p + a].h > g_h4[p].h) sommet = false;
         if(g_h4[p - a].l <= g_h4[p].l || g_h4[p + a].l < g_h4[p].l) creux = false;
        }
      if(sommet && MathAbs(g_h4[p].h - px) <= tol) { som += g_h4[p].h; nb++; }
      if(creux && MathAbs(g_h4[p].l - px) <= tol) { som += g_h4[p].l; nb++; }
     }
   if(nb == 0) return false;
   niveau = som / nb;
   return true;
  }
// signal à la clôture de la bougie i (la bougie i + 1 est déjà ouverte)
void ChercherSignal(int i, SignalOr &s)
  {
   s.ok = false; s.motif = false; s.d = 0; s.refus = "";
   int mn = ParisMin(g_m[i].t);
   if(mn < 480 || mn >= 1200) return;                          // entrées de 8:00 à 20:00 Paris
   for(int d = 1; d >= -1; d -= 2)
     {
      int k = 0;
      if(!Motif(i, d, k)) continue;
      double e = PC(i, d), sl = PL(k, d) - 0.5;
      if(e - sl < 1.5) continue;
      s.motif = true; s.d = d; s.t = g_m[i].t; s.tCreux = g_m[k].t; s.e = d * e; s.sl = d * sl; s.r = e - sl; s.niveau = 0;
      if(TendanceH1(g_m[i + 1].t) != d) s.refus = "contre la tendance H1";
      else if(!NiveauH4(g_m[k].t, g_m[k + 1].t, d * PL(k, d), s.niveau)) s.refus = "pas de niveau H4 au creux";
      else if(mn >= 780 && mn < 870) s.refus = "entre 13:00 et 14:30";
      else if(s.t - s.tCreux > 3600) s.refus = "plus d'une heure après le creux";
      else { s.refus = ""; s.ok = true; return; }
     }
  }
//=== FIN SIGNAL ======================================================

//=== REGLES DU COMPTE (bloc identique dans DeskUS_RobotOr et DeskUS_Key) ===
// Capital de départ, solde à minuit (Paris), plus haut solde de fin de journée et risque déjà ouvert sur tout le compte.
void LireCompte(EtatCompte &k, double saisi, long magA, long magB)
  {
   k.solde = AccountInfoDouble(ACCOUNT_BALANCE);
   k.capital = saisi; k.complet = true; k.sansStop = false; k.risque = 0;
   double run = 0, haut = 0, minuit = 0;
   long jour = -1, auj = ParisJour(NowUtc());
   if(HistorySelect(0, TimeTradeServer() + 86400))
      for(int i = 0; i < HistoryDealsTotal(); i++)
        {
         ulong tk = HistoryDealGetTicket(i);
         if(tk == 0) continue;
         double v = HistoryDealGetDouble(tk, DEAL_PROFIT) + HistoryDealGetDouble(tk, DEAL_COMMISSION) + HistoryDealGetDouble(tk, DEAL_SWAP) + HistoryDealGetDouble(tk, DEAL_FEE);
         bool depot = (ENUM_DEAL_TYPE)HistoryDealGetInteger(tk, DEAL_TYPE) == DEAL_TYPE_BALANCE;
         long j = ParisJour(FromSrv(HistoryDealGetInteger(tk, DEAL_TIME)));
         if(jour < 0)
           {
            if(!depot || v <= 0) continue;
            if(k.capital <= 0) k.capital = v;
            run = v; haut = v; minuit = v; jour = j;
            continue;
           }
         if(j != jour) { if(run > haut) haut = run; minuit = run; jour = j; }
         run += v;
         if(depot) { minuit += v; if(v < 0) haut = k.capital; }   // versement : le plus haut repart du capital de départ
        }
   if(jour >= 0 && jour != auj) { if(run > haut) haut = run; minuit = run; }
   double ecart = k.solde - run;
   if(jour < 0 || MathAbs(ecart) > MathMax(1.0, 0.0005 * k.solde)) k.complet = false;
   if(jour < 0) { haut = k.solde; minuit = k.solde; } else { haut += ecart; minuit += ecart; }
   if(k.capital <= 0) k.capital = k.solde;
   k.haut = MathMax(haut, k.capital); k.minuit = minuit;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0) continue;
      double sl = PositionGetDouble(POSITION_SL), p = 0;
      if(sl <= 0) { k.sansStop = true; continue; }
      bool achat = (ENUM_POSITION_TYPE)PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY;
      if(OrderCalcProfit(achat ? ORDER_TYPE_BUY : ORDER_TYPE_SELL, PositionGetString(POSITION_SYMBOL), PositionGetDouble(POSITION_VOLUME), PositionGetDouble(POSITION_PRICE_OPEN), sl, p) && p < 0) k.risque -= p;
     }
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0) continue;
      long mg = OrderGetInteger(ORDER_MAGIC);
      if(mg == magA || mg == magB) continue;                      // ses propres ordres en attente : remplacés par le nouveau
      double sl = OrderGetDouble(ORDER_SL), p = 0;
      if(sl <= 0) { k.sansStop = true; continue; }
      ENUM_ORDER_TYPE ty = (ENUM_ORDER_TYPE)OrderGetInteger(ORDER_TYPE);
      bool achat = ty == ORDER_TYPE_BUY || ty == ORDER_TYPE_BUY_LIMIT || ty == ORDER_TYPE_BUY_STOP || ty == ORDER_TYPE_BUY_STOP_LIMIT;
      if(OrderCalcProfit(achat ? ORDER_TYPE_BUY : ORDER_TYPE_SELL, OrderGetString(ORDER_SYMBOL), OrderGetDouble(ORDER_VOLUME_CURRENT), OrderGetDouble(ORDER_PRICE_OPEN), sl, p) && p < 0) k.risque -= p;
     }
  }
// une étape : la baisse se mesure sous le plus haut solde de fin de journée ; deux étapes : depuis le capital de départ
bool FreinActif(EtatCompte &k, bool uneEtape, double frein)
  {
   return frein > 0 && k.solde <= (uneEtape ? k.haut : k.capital) - k.capital * frein / 100.0 + 0.005;
  }
double GardePct(bool uneEtape, double saisi) { return saisi < 0 ? 0 : (saisi > 0 ? saisi : (uneEtape ? 2.8 : 4.6)); }
// place restante aujourd'hui pour un nouveau trade, en argent (10 % de marge pour les frais et le glissement)
double PlaceJour(EtatCompte &k, double garde)
  {
   if(garde <= 0) return DBL_MAX;
   return (k.capital * garde / 100.0 + k.solde - k.minuit - 1.1 * k.risque) / 1.1;
  }
// risque autorisé en argent : voulu, divisé par deux si le frein est actif, limité par le garde-fou. 0 = trade refusé.
double RisqueAutorise(EtatCompte &k, double voulu, bool uneEtape, double frein, double garde, string &note)
  {
   note = "";
   double r = voulu;
   if(FreinActif(k, uneEtape, frein)) { r *= 0.5; note = "risque divisé par deux (compte à -" + DoubleToString(frein, 1) + " %)"; }
   if(garde <= 0) return r;
   if(k.sansStop) { note = "garde-fou : une position du compte n'a pas de stop"; return 0; }
   double place = PlaceJour(k, garde);
   if(place < r)
     {
      if(place < 0.0025 * k.capital) { note = "garde-fou du jour : plus de place aujourd'hui"; return 0; }
      r = place; note = "garde-fou du jour : risque réduit";
     }
   return r;
  }
// Jours de NFP (date de New York). Liste officielle jusqu'en novembre 2026 ; ensuite, calendrier de MT5 et premier vendredi du mois.
string NfpListe()
  {
   return "2024.01.05,2024.02.02,2024.03.08,2024.04.05,2024.05.03,2024.06.07,2024.07.05,2024.08.02,2024.09.06,2024.10.04,2024.11.01,2024.12.06,"
          + "2025.01.10,2025.02.07,2025.03.07,2025.04.04,2025.05.02,2025.06.06,2025.07.03,2025.08.01,2025.09.05,2025.11.20,2025.12.16,"
          + "2026.01.09,2026.02.11,2026.03.06,2026.04.03,2026.05.08,2026.06.05,2026.07.02,2026.08.07,2026.09.04,2026.10.02,2026.11.06";
  }
bool JourNfp(int y, int mo, int d, string plus, string &origine)
  {
   string j = StringFormat("%04d.%02d.%02d", y, mo, d);
   origine = "";
   if(StringFind(plus, j) >= 0) { origine = "date ajoutée"; return true; }
   if(StringFind(NfpListe(), j) >= 0) { origine = "liste"; return true; }
   if(y < 2026 || (y == 2026 && mo <= 11)) return false;       // mois couverts par la liste
   MqlDateTime t; TimeToStruct(MkTime(y, mo, d, 0, 0), t);
   if(y == 2027 && mo == 1) { if(d == 8) { origine = "liste"; return true; } }   // le 1er janvier est férié
   else if(t.day_of_week == 5 && d <= 7) { origine = "premier vendredi du mois"; return true; }
   if(!MQLInfoInteger(MQL_TESTER))
     {
      MqlCalendarValue v[];
      datetime a = ToSrv((long)MkTime(y, mo, d, 0, 0));
      if(CalendarValueHistory(v, a, a + 86400, "US")) for(int i = 0; i < ArraySize(v); i++)
        {
         MqlCalendarEvent ev;
         if(CalendarEventById(v[i].event_id, ev) && StringFind(ev.event_code, "nonfarm-payrolls") == 0) { origine = "calendrier MT5"; return true; }
        }
     }
   return false;
  }
//=== FIN REGLES DU COMPTE ============================================

//+------------------------------------------------------------------+
//| Trades                                                           |
//+------------------------------------------------------------------+
ulong MaPosition()
  {
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk != 0 && PositionGetString(POSITION_SYMBOL) == _Symbol && PositionGetInteger(POSITION_MAGIC) == RO_MAGIC) return tk;
     }
   return 0;
  }
double Lot(int d, double entree, double sl, double risque)
  {
   double pas = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP), vmin = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN), vmax = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX), p = 0;
   if(pas <= 0) pas = 0.01;
   if(risque <= 0 || !OrderCalcProfit(d > 0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL, _Symbol, 1.0, entree, sl, p) || p >= 0) return 0;
   double lots = MathFloor(risque / (-p) / pas + 1e-9) * pas;
   if(lots < vmin) return 0;
   return NormalizeDouble(MathMin(vmax, lots), 2);
  }
// pourquoi le robot n'a pas le droit de trader sur ce compte ("" = autorisé)
string CompteRefuse()
  {
   if((ENUM_ACCOUNT_TRADE_MODE)AccountInfoInteger(ACCOUNT_TRADE_MODE) == ACCOUNT_TRADE_MODE_REAL && !InpCompteReel) return "compte réel : la version démo ne trade pas ici";
   if((ENUM_ACCOUNT_MARGIN_MODE)AccountInfoInteger(ACCOUNT_MARGIN_MODE) != ACCOUNT_MARGIN_MODE_RETAIL_HEDGING) return "compte sans couverture (netting) : incompatible avec Desk Key sur le même symbole";
   return "";
  }
double RisqueVoulu() { return g_c.capital * InpRisque / 100.0; }
bool UneEtape() { return InpType == UNE_ETAPE; }

bool Entrer(SignalOr &s)
  {
   string sens = s.d > 0 ? "ACHAT" : "VENTE", note = "";
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK), bid = SymbolInfoDouble(_Symbol, SYMBOL_BID), sp = SpreadPx();
   if(sp > InpSpreadMax) { Msg(sens + " refusé : spread " + Fr(sp, 2) + " $"); return false; }
   double ecart = s.d * (bid - s.e) / s.r;                       // graphique = Bid, comme le backtest
   if(ecart > InpEcartR) { Msg(sens + " refusé : prix parti de " + Fr(ecart, 2) + "R depuis le signal"); return false; }
   // stop et objectif du graphique ; pour une vente ils se déclenchent sur l'Ask : décalés du spread
   double sl = s.sl, tp = s.e + s.d * InpTP * s.r, px = s.d > 0 ? ask : bid;
   if(s.d < 0) { sl += sp; tp += sp; }
   sl = NormPx(sl); tp = NormPx(tp);
   if(s.d * (tp - px) <= 0 || s.d * (px - sl) <= 0) { Msg(sens + " refusé : prix déjà au-delà du stop ou de l'objectif"); return false; }
   if(NowUtc() > HeureFermeture(NowUtc()) - 3600) { Msg(sens + " refusé : moins d'une heure avant la fermeture"); return false; }
   LireCompte(g_c, InpCapital, RO_MAGIC, RO_MAGIC);
   double risque = RisqueAutorise(g_c, RisqueVoulu(), UneEtape(), InpFrein, GardePct(UneEtape(), InpGardeFou), note);
   if(risque <= 0) { Msg(sens + " refusé · " + note); Notifier(sens + " refusé · " + note, false); return false; }
   double lots = Lot(s.d, px, sl, risque);
   if(lots <= 0) { Msg(sens + " refusé : risque trop faible pour le lot minimum"); return false; }
   bool ok = s.d > 0 ? trade.Buy(lots, _Symbol, 0, sl, tp, "RobotOr") : trade.Sell(lots, _Symbol, 0, sl, tp, "RobotOr");
   if(ok && (trade.ResultRetcode() == TRADE_RETCODE_DONE || trade.ResultRetcode() == TRADE_RETCODE_DONE_PARTIAL))
     {
      string t = sens + " " + Fr(lots, 2) + " lot à " + Px(trade.ResultPrice()) + " · stop " + Px(sl) + " · objectif " + Px(tp) + " · risque " + Argent(risque) + (note != "" ? " · " + note : "");
      Msg(t); Notifier(t, true);
      return true;
     }
   Msg(sens + " refusé par le serveur : " + trade.ResultRetcodeDescription());
   Notifier(sens + " refusé par le serveur : " + trade.ResultRetcodeDescription(), true);
   return false;
  }
// jours fériés américains où l'or ferme entre 19:00 et 20:45 Paris (vérifié sur 2024 - 2026)
bool JourCourt(long t)
  {
   MqlDateTime m; TimeToStruct((datetime)ParisLocal(t), m);
   int d = m.day, w = m.day_of_week;
   if(m.mon == 1 || m.mon == 2)  return w == 1 && d >= 15 && d <= 21;                               // Martin Luther King, Presidents Day
   if(m.mon == 5)  return w == 1 && d >= 25;                                                        // Memorial Day
   if(m.mon == 6)  return d == 19 || (d == 18 && w == 5) || (d == 20 && w == 1);                    // Juneteenth
   if(m.mon == 7)  return d == 4 || (d == 3 && w == 5) || (d == 5 && w == 1);                       // fête nationale
   if(m.mon == 9)  return w == 1 && d <= 7;                                                         // Labor Day
   if(m.mon == 11) return (w == 4 && d >= 22 && d <= 28) || (w == 5 && d >= 23 && d <= 29);         // Thanksgiving et le lendemain
   if(m.mon == 12) return d == 24 || (d == 31 && w == 5);                                           // veille de Noël
   return false;
  }
// heure de fermeture (UTC) du jour de l'instant t : 22:00 Paris, 18:45 les jours fériés américains,
// ou 10 minutes avant la fin de séance si elle vient plus tôt (21:50 Paris quand l'Europe et les États-Unis n'ont pas la même heure d'été)
long HeureFermeture(long t)
  {
   long f = t - ParisLocal(t) % 86400 + (JourCourt(t) ? 18 * 3600 + 45 * 60 : 22 * 3600);
   datetime srv = ToSrv(t), a, b;
   MqlDateTime m; TimeToStruct(srv, m);
   long fin = 0, minuit = (long)srv - (long)srv % 86400;
   for(uint i = 0; i < 6; i++)
     {
      if(!SymbolInfoSessionTrade(_Symbol, (ENUM_DAY_OF_WEEK)m.day_of_week, i, a, b)) break;
      if((long)b > fin) fin = (long)b;
     }
   if(fin > 0) { long u = FromSrv(minuit + fin) - 600; if(u > t && u < f) f = u; }
   return f;
  }
void GererPosition()
  {
   ulong tk = MaPosition();
   if(tk != 0)
     {
      g_suivie = tk;
      if(!PositionSelectByTicket(tk)) return;
      static datetime essai = 0;
      long now = NowUtc(), ouv = FromSrv(PositionGetInteger(POSITION_TIME));
      if(now >= HeureFermeture(ouv) && TimeLocal() - essai >= 5)
        {
         essai = TimeLocal();
         if(trade.PositionClose(tk)) Msg("position fermée à " + Hm(now) + " (fin de journée)");
         else Msg("fermeture refusée : " + trade.ResultRetcodeDescription());
        }
      return;
     }
   if(g_suivie == 0) return;
   double net = 0;
   if(HistorySelectByPosition(g_suivie))
      for(int i = 0; i < HistoryDealsTotal(); i++)
        {
         ulong dl = HistoryDealGetTicket(i);
         if(dl != 0) net += HistoryDealGetDouble(dl, DEAL_PROFIT) + HistoryDealGetDouble(dl, DEAL_COMMISSION) + HistoryDealGetDouble(dl, DEAL_SWAP) + HistoryDealGetDouble(dl, DEAL_FEE);
        }
   string t = "SORTIE · résultat " + (net >= 0 ? "+" : "") + Argent(net) + " · solde " + Argent(AccountInfoDouble(ACCOUNT_BALANCE));
   Msg(t); Notifier(t, true);
   g_suivie = 0;
  }

//+------------------------------------------------------------------+
//| Rejeu des signaux passés (contrôle visuel, aucun ordre)          |
//+------------------------------------------------------------------+
void Trait(string n, long t1, double p1, long t2, double p2, color c, int style)
  {
   string o = PFX + "S" + n;
   if(ObjectFind(0, o) < 0) ObjectCreate(0, o, OBJ_TREND, 0, ToSrv(t1), p1, ToSrv(t2), p2);
   ObjectSetInteger(0, o, OBJPROP_COLOR, c); ObjectSetInteger(0, o, OBJPROP_STYLE, style); ObjectSetInteger(0, o, OBJPROP_RAY_RIGHT, false);
   ObjectSetInteger(0, o, OBJPROP_SELECTABLE, false); ObjectSetInteger(0, o, OBJPROP_WIDTH, 2);
  }
void DessinerSignal(SignalOr &s, long fin, string txt)
  {
   string n = I(s.t);
   Trait(n + "e", s.t, s.e, fin, s.e, clrDodgerBlue, STYLE_SOLID);
   Trait(n + "s", s.t, s.sl, fin, s.sl, clrTomato, STYLE_DOT);
   Trait(n + "t", s.t, s.e + s.d * InpTP * s.r, fin, s.e + s.d * InpTP * s.r, clrMediumSeaGreen, STYLE_DOT);
   string o = PFX + "S" + n + "x";
   if(ObjectFind(0, o) < 0) ObjectCreate(0, o, OBJ_TEXT, 0, ToSrv(s.t), s.sl);
   ObjectSetString(0, o, OBJPROP_TEXT, (s.d > 0 ? "Achat " : "Vente ") + Hm(s.t + 60) + (txt != "" ? " · " + txt : ""));
   ObjectSetString(0, o, OBJPROP_FONT, "Arial"); ObjectSetInteger(0, o, OBJPROP_FONTSIZE, 9);
   ObjectSetInteger(0, o, OBJPROP_COLOR, clrDodgerBlue); ObjectSetInteger(0, o, OBJPROP_ANCHOR, s.d > 0 ? ANCHOR_LEFT_UPPER : ANCHOR_LEFT_LOWER);
   ObjectSetInteger(0, o, OBJPROP_SELECTABLE, false);
  }
bool NfpUtc(long utc)
  {
   if(!InpSansNfp) return false;
   MqlDateTime t; TimeToStruct((datetime)ParisLocal(utc), t);
   string o;
   return JourNfp(t.year, t.mon, t.day, InpNfpPlus, o);
  }
// sortie du trade de la règle à partir de la bougie i ; renvoie le résultat en R (hors frais) et l'indice de sortie
double SortieRegle(int i, SignalOr &s, int &fin)
  {
   long f = s.t - ParisLocal(s.t) % 86400 + 22 * 3600;
   int d = s.d, j = i + 1;
   double e = d * s.e, sl = d * s.sl;
   while(j < g_nm && g_m[j].t < f)
     {
      if(PL(j, d) <= sl) { fin = j; return -1; }
      if(PH(j, d) >= e + InpTP * s.r) { fin = j; return InpTP; }
      j++;
     }
   fin = j - 1;
   return (PC(j - 1, d) - e) / s.r;
  }
void Rejeu()
  {
   int jours = MathMax(0, MathMin(30, InpRejeuJours));
   if(jours == 0 || !ChargerTout(jours * 1440 + 2000)) return;
   int n = 0, occupe = -1; double tot = 0;
   long debut = NowUtc() - (long)jours * 86400;
   for(int i = 1200; i < g_nm - 1; i++)
     {
      if(g_m[i].t < debut || i <= occupe) continue;
      SignalOr s;
      ChercherSignal(i, s);
      if(!s.ok || NfpUtc(s.t)) continue;
      int fin = i; double r = SortieRegle(i, s, fin);
      occupe = fin; n++; tot += r;
      bool ouvert = fin >= g_nm - 2;
      Print("Robot or · rejeu : ", JourTxt(s.t), " ", Hm(s.t + 60), " ", s.d > 0 ? "achat" : "vente", " à ", Px(s.e), " · stop ", Px(s.sl), " · niveau H4 ", Px(s.niveau), " · ", ouvert ? "en cours" : (r >= 0 ? "+" : "") + Fr(r, 2) + "R");
      DessinerSignal(s, g_m[fin].t, ouvert ? "en cours" : (r >= 0 ? "+" : "") + Fr(r, 1) + "R");
     }
   g_rejeuTxt = "Rejeu " + I(jours) + " jours : " + I(n) + " trade" + (n > 1 ? "s" : "") + ", " + (tot >= 0 ? "+" : "") + Fr(tot, 1) + "R";
   Print("Robot or · ", g_rejeuTxt, " (hors frais)");
  }

//+------------------------------------------------------------------+
//| Panneau                                                          |
//+------------------------------------------------------------------+
double g_k = 1.0;
int Ech(int v) { return (int)MathRound(v * g_k); }
void Lbl(int row, string text, color c, int size = 9, string font = "Arial")
  {
   string n = PFX + "L" + I(row);
   if(ObjectFind(0, n) < 0) ObjectCreate(0, n, OBJ_LABEL, 0, 0, 0);
   ObjectSetInteger(0, n, OBJPROP_CORNER, InpCoin == 1 ? CORNER_RIGHT_UPPER : CORNER_LEFT_UPPER);
   ObjectSetInteger(0, n, OBJPROP_ANCHOR, InpCoin == 1 ? ANCHOR_RIGHT_UPPER : ANCHOR_LEFT_UPPER);
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, Ech(20)); ObjectSetInteger(0, n, OBJPROP_YDISTANCE, Ech(row == 0 ? 28 : 38 + row * 17));
   ObjectSetString(0, n, OBJPROP_TEXT, text == "" ? " " : text); ObjectSetString(0, n, OBJPROP_FONT, font);
   ObjectSetInteger(0, n, OBJPROP_FONTSIZE, size); ObjectSetInteger(0, n, OBJPROP_COLOR, c); ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
  }
void Btn(string id, int x, int w, string text, color bg)
  {
   string n = PFX + "B" + id;
   if(ObjectFind(0, n) < 0) ObjectCreate(0, n, OBJ_BUTTON, 0, 0, 0);
   ObjectSetInteger(0, n, OBJPROP_CORNER, InpCoin == 1 ? CORNER_RIGHT_UPPER : CORNER_LEFT_UPPER);
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, Ech(InpCoin == 1 ? 460 - x : 20 + x)); ObjectSetInteger(0, n, OBJPROP_YDISTANCE, Ech(212));
   ObjectSetInteger(0, n, OBJPROP_XSIZE, Ech(w)); ObjectSetInteger(0, n, OBJPROP_YSIZE, Ech(24));
   ObjectSetString(0, n, OBJPROP_TEXT, text); ObjectSetString(0, n, OBJPROP_FONT, "Arial Bold"); ObjectSetInteger(0, n, OBJPROP_FONTSIZE, 9);
   ObjectSetInteger(0, n, OBJPROP_BGCOLOR, bg); ObjectSetInteger(0, n, OBJPROP_COLOR, clrWhite); ObjectSetInteger(0, n, OBJPROP_BORDER_COLOR, clrDimGray);
   ObjectSetInteger(0, n, OBJPROP_STATE, false); ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
  }
void Fond()
  {
   string n = PFX + "FOND";
   if(ObjectFind(0, n) < 0) ObjectCreate(0, n, OBJ_RECTANGLE_LABEL, 0, 0, 0);
   ObjectSetInteger(0, n, OBJPROP_CORNER, InpCoin == 1 ? CORNER_RIGHT_UPPER : CORNER_LEFT_UPPER);
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, Ech(InpCoin == 1 ? 470 : 10)); ObjectSetInteger(0, n, OBJPROP_YDISTANCE, Ech(20));
   ObjectSetInteger(0, n, OBJPROP_XSIZE, Ech(460)); ObjectSetInteger(0, n, OBJPROP_YSIZE, Ech(226));
   ObjectSetInteger(0, n, OBJPROP_BGCOLOR, C'16,24,38'); ObjectSetInteger(0, n, OBJPROP_BORDER_TYPE, BORDER_FLAT); ObjectSetInteger(0, n, OBJPROP_COLOR, clrDimGray);
   ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
  }
void Panneau()
  {
   if(MQLInfoInteger(MQL_TESTER) && !MQLInfoInteger(MQL_VISUAL_MODE)) return;
   Fond();
   long now = NowUtc();
   int mn = ParisMin(now), td = g_n1 > 0 ? TendanceH1(now) : 0;
   string bloc = CompteRefuse(), note = "";
   double garde = GardePct(UneEtape(), InpGardeFou), r = RisqueAutorise(g_c, RisqueVoulu(), UneEtape(), InpFrein, garde, note), place = PlaceJour(g_c, garde);
   Lbl(0, "Robot or " + RO_VERSION + " · " + (g_auto ? "AUTO" : "alertes seulement"), g_auto ? clrMediumSeaGreen : clrWhite, 11, "Arial Bold");
   string etat; color ce = clrSilver;
   if(bloc != "") { etat = bloc; ce = clrTomato; }
   else if(MaPosition() != 0) { etat = "trade en cours, fermeture au plus tard à " + Hm(HeureFermeture(now)); ce = clrDodgerBlue; }
   else if(g_nfp) { etat = "jour de NFP : aucun trade (" + g_nfpNom + ")"; ce = clrOrange; }
   else if(mn < 480 || mn >= 1200) etat = "hors horaires (entrées de 8:00 à 20:00 Paris)";
   else if(mn >= 780 && mn < 870) etat = "pause de 13:00 à 14:30";
   else { etat = "cherche un pullback" + (td == 0 ? ", mais pas de tendance H1" : ""); ce = td == 0 ? clrSilver : clrMediumSeaGreen; }
   Lbl(1, "État : " + etat, ce);
   Lbl(2, "Tendance H1 : " + (td > 0 ? "haussière, achats seulement" : (td < 0 ? "baissière, ventes seulement" : "aucune (prix et pente pas d'accord)")), td > 0 ? clrMediumSeaGreen : (td < 0 ? clrTomato : clrSilver));
   Lbl(3, "Dernier signal : " + g_dernierTxt, clrSilver);
   Lbl(4, "Risque du prochain trade : " + Argent(r) + " (" + Fr(g_c.capital > 0 ? 100.0 * r / g_c.capital : 0, 2) + " %)" + (note != "" ? " · " + note : ""), note != "" ? clrOrange : clrSilver);
   Lbl(5, "Jour : " + (g_c.solde >= g_c.minuit ? "+" : "") + Argent(g_c.solde - g_c.minuit) + (garde > 0 ? " · stops ouverts " + Argent(g_c.risque) + " · place restante " + Argent(MathMax(0.0, place)) : ""), clrSilver);
   Lbl(6, "Compte : capital " + Argent(g_c.capital) + " · " + (UneEtape() ? "plus haut " + Argent(g_c.haut) + " · une étape" : "deux étapes") + (g_c.complet ? "" : " · historique incomplet, saisis le capital"), g_c.complet ? clrSilver : clrOrange);
   Lbl(7, g_rejeuTxt, clrSilver);
   Lbl(8, g_msg, clrWhite);
   Btn("AUTO", 0, 150, g_auto ? "AUTO : activé" : "AUTO : coupé", g_auto ? clrSeaGreen : clrDimGray);
   Btn("FERME", 160, 130, "Fermer le trade", MaPosition() != 0 ? clrFireBrick : clrDimGray);
   Btn("TEST", 300, 130, "Tester l'alerte", clrDimGray);
   ChartRedraw();
  }

//+------------------------------------------------------------------+
//| Boucle                                                           |
//+------------------------------------------------------------------+
void NouveauJour()
  {
   MqlDateTime t; TimeToStruct((datetime)ParisLocal(NowUtc()), t);
   string j = StringFormat("%04d.%02d.%02d", t.year, t.mon, t.day);
   if(j == g_jour) return;
   g_jour = j;
   g_nfpNom = "";
   g_nfp = InpSansNfp && JourNfp(t.year, t.mon, t.day, InpNfpPlus, g_nfpNom);
   if(g_nfp) Msg("jour de NFP (" + g_nfpNom + ") : aucun trade aujourd'hui");
  }
void NouvelleBougie()
  {
   if(!ChargerTout(1500)) { Msg("historique insuffisant, le graphique se charge"); return; }
   SignalOr s;
   ChercherSignal(g_nm - 2, s);
   if(!s.motif) return;
   string quoi = (s.d > 0 ? "achat " : "vente ") + Hm(s.t + 60) + " à " + Px(s.e);
   if(!s.ok) { g_dernierTxt = quoi + " refusé, " + s.refus; Print("Robot or : ", g_dernierTxt); return; }
   if(g_nfp) { g_dernierTxt = quoi + " refusé, jour de NFP"; Print("Robot or : ", g_dernierTxt); return; }
   if(MaPosition() != 0) { g_dernierTxt = quoi + " ignoré, trade déjà en cours"; Print("Robot or : ", g_dernierTxt); return; }
   g_dernier = s;
   g_dernierTxt = quoi + " · stop " + Px(s.sl) + " · objectif " + Px(s.e + s.d * InpTP * s.r);
   DessinerSignal(s, s.t + 7200, "");
   if(!g_auto) { Msg("signal (AUTO coupé) : " + g_dernierTxt); Notifier("SIGNAL " + g_dernierTxt + " · AUTO coupé, aucun ordre", true); return; }
   string bloc = CompteRefuse();
   if(bloc != "") { Msg(bloc); Notifier("signal non pris · " + bloc, true); return; }
   Entrer(s);
  }
void Boucle()
  {
   UpdateServerOffset();
   NouveauJour();
   GererPosition();
   datetime cur = iTime(_Symbol, PERIOD_M1, 0);
   if(cur > 0 && cur != g_lastBar)
     {
      bool premiere = g_lastBar == 0;
      g_lastBar = cur;
      if(premiere) ChargerTout(1500);        // démarrage au milieu d'une bougie : on attend la prochaine clôture
      else NouvelleBougie();
      if(!MQLInfoInteger(MQL_TESTER) || MQLInfoInteger(MQL_VISUAL_MODE)) LireCompte(g_c, InpCapital, RO_MAGIC, RO_MAGIC);
     }
  }

int OnInit()
  {
   string s = _Symbol; StringToUpper(s);
   if(StringFind(s, "XAU") < 0 && StringFind(s, "GOLD") < 0) { Alert("Robot or : à placer sur un graphique XAUUSD, pas sur ", _Symbol); return INIT_PARAMETERS_INCORRECT; }
   if(InpRisque <= 0 || InpRisque > 5 || InpTP <= 0) { Alert("Robot or : risque entre 0 et 5 %, objectif supérieur à 0"); return INIT_PARAMETERS_INCORRECT; }
   int dpi = (int)TerminalInfoInteger(TERMINAL_SCREEN_DPI);
   g_k = MathMax(1.0, MathMin(3.0, dpi / 96.0));
   trade.SetExpertMagicNumber(RO_MAGIC);
   trade.SetTypeFillingBySymbol(_Symbol);
   trade.SetDeviationInPoints(50);
   bool garder = g_deinit == REASON_CHARTCHANGE;     // changement d'unité de temps : AUTO reste comme il est
   g_deinit = -1;
   if(!garder) g_auto = InpAuto && CompteRefuse() == "";
   g_lastBar = 0; g_jour = "";
   UpdateServerOffset();
   g_suivie = MaPosition();
   LireCompte(g_c, InpCapital, RO_MAGIC, RO_MAGIC);
   if(!MQLInfoInteger(MQL_TESTER)) { Rejeu(); EventSetTimer(1); }
   Boucle();
   Panneau();
   Print("Robot or ", RO_VERSION, " · ", g_auto ? "AUTO activé" : "AUTO coupé (alertes seulement)", " · capital ", Argent(g_c.capital), " · risque ", Fr(InpRisque, 2), " %");
   return INIT_SUCCEEDED;
  }
void OnDeinit(const int reason)
  {
   g_deinit = reason;
   EventKillTimer();
   ObjectsDeleteAll(0, PFX);
   ChartRedraw();
  }
void OnTick() { Boucle(); }
void OnTimer()
  {
   Boucle();
   static datetime vu = 0;
   if(TimeLocal() - vu >= 5) { vu = TimeLocal(); LireCompte(g_c, InpCapital, RO_MAGIC, RO_MAGIC); }
   Panneau();
  }
void OnChartEvent(const int id, const long &lparam, const double &dparam, const string &sparam)
  {
   if(id != CHARTEVENT_OBJECT_CLICK || StringFind(sparam, PFX + "B") != 0) return;
   string b = StringSubstr(sparam, StringLen(PFX) + 1);
   ObjectSetInteger(0, sparam, OBJPROP_STATE, false);
   if(b == "AUTO")
     {
      string bloc = CompteRefuse();
      if(g_auto) { g_auto = false; Msg("AUTO coupé : alertes seulement"); }
      else if(bloc != "") Msg("AUTO impossible · " + bloc);
      else
        {
         LireCompte(g_c, InpCapital, RO_MAGIC, RO_MAGIC);
         string q = "Activer AUTO sur ce compte ?\n\nCompte " + I(AccountInfoInteger(ACCOUNT_LOGIN)) + " · " + AccountInfoString(ACCOUNT_SERVER)
                    + "\nCapital de départ : " + Argent(g_c.capital) + "\nRisque par trade : " + Fr(InpRisque, 2) + " % = " + Argent(RisqueVoulu())
                    + "\n\nLe robot ouvrira et fermera les trades sans vous.";
         if(MessageBox(q, "Robot or · AUTO", MB_YESNO | MB_ICONWARNING) == IDYES) { g_auto = true; Msg("AUTO activé"); }
        }
     }
   if(b == "FERME")
     {
      ulong tk = MaPosition();
      if(tk == 0) Msg("aucun trade du robot à fermer");
      else if(trade.PositionClose(tk)) Msg("trade fermé à votre demande");
      else Msg("fermeture refusée : " + trade.ResultRetcodeDescription());
     }
   if(b == "TEST") { Notifier("TEST · les alertes fonctionnent", true); Msg("alerte de test envoyée"); }
   Panneau();
  }
//+------------------------------------------------------------------+
