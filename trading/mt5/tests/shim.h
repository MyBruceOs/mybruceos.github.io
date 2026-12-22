// Faux MT5 pour compiler et exécuter le robot en C++ (essai seulement)
#include <string>
#include <vector>
#include <cmath>
#include <cfloat>
#include <cstdio>
#include <cstdint>
#include <algorithm>
#include <map>
#include <set>
#include <iostream>
#include <sstream>
#include <type_traits>
using std::string; typedef int64_t LL; 
#define S(x) string(x)
#define ulong unsigned long
#define uint unsigned int
#define uchar unsigned char
typedef long datetime; typedef int color;
#include <deque>
template<class T> struct Arr{typename std::conditional<std::is_same<T,bool>::value,std::deque<bool>,std::vector<T>>::type v; T&operator[](long i){ if(i<0||(size_t)i>=v.size()){fprintf(stderr,"HORS LIMITES %ld / %zu\n",i,v.size());abort();} return v[i];} };
template<class T> int ArrayResize(Arr<T>&a,int n,int=0){a.v.resize(n);return n;} template<class T> int ArraySize(Arr<T>&a){return (int)a.v.size();} template<class T> void ArraySetAsSeries(Arr<T>&,bool){}
struct MqlDateTime{int year,mon,day,hour,min,sec,day_of_week,day_of_year;};
inline long civ(int y,int m,int d){y-=m<=2;long era=(y>=0?y:y-399)/400;unsigned yoe=y-era*400,doy=(153*(m+(m>2?-3:9))+2)/5+d-1,doe=yoe*365+yoe/4-yoe/100+doy;return era*146097+(long)doe-719468;}
inline datetime StructToTime(MqlDateTime&t){return civ(t.year,t.mon,t.day)*86400+t.hour*3600+t.min*60+t.sec;}
inline void TimeToStruct(datetime x,MqlDateTime&t){long z=x/86400,s=x%86400;t.hour=s/3600;t.min=s%3600/60;t.sec=s%60;t.day_of_week=(z+4)%7;z+=719468;long era=z/146097;unsigned doe=z-era*146097,yoe=(doe-doe/1460+doe/36524-doe/146096)/365;long y=yoe+era*400;unsigned doy=doe-(365*yoe+yoe/4-yoe/100),mp=(5*doy+2)/153;t.day=doy-(153*mp+2)/5+1;t.mon=mp<10?mp+3:mp-9;t.year=y+(t.mon<=2);t.day_of_year=0;}
enum{TIME_DATE=1,TIME_MINUTES=2};
inline string TimeToString(datetime x,int f){MqlDateTime t;TimeToStruct(x,t);char b[40];if(f==TIME_MINUTES)snprintf(b,40,"%02d:%02d",t.hour,t.min);else snprintf(b,40,"%04d.%02d.%02d",t.year,t.mon,t.day);return b;}
inline string IntegerToString(long v){return std::to_string(v);} inline string DoubleToString(double v,int d){char b[60];snprintf(b,60,"%.*f",d,v);return b;}
inline int StringReplace(string&s,const string&a,const string&b){int n=0;size_t p=0;while((p=s.find(a,p))!=string::npos){s.replace(p,a.size(),b);p+=b.size();n++;}return n;}
inline int StringFind(const string&s,const string&a,int p=0){size_t r=s.find(a,p);return r==string::npos?-1:(int)r;} inline int StringLen(const string&s){return s.size();} inline string StringSubstr(const string&s,int p,int n=-1){return p>=(int)s.size()?string():s.substr(p,n<0?string::npos:n);} inline bool StringToUpper(string&s){for(auto&c:s)c=toupper(c);return true;}
inline const char*cv(const string&s){return s.c_str();} template<class T> typename std::enable_if<std::is_arithmetic<T>::value,T>::type cv(T v){return v;}
template<class...A> string StringFormat(const string&f,A...a){char b[2000];snprintf(b,2000,f.c_str(),cv(a)...);return b;}
extern bool g_log; template<class...A> void Print(A...a){if(!g_log)return;std::ostringstream o;(void)std::initializer_list<int>{(o<<a,0)...};std::cerr<<o.str()<<"\n";} template<class...A> void Alert(A...a){Print(S("[ALERTE] "),a...);}
#define MathRound round
#define MathFloor floor
#define MathAbs fabs
inline double MathMax(double a,double b){return a>b?a:b;} inline double MathMin(double a,double b){return a<b?a:b;} inline double NormalizeDouble(double v,int d){double p=pow(10,d);return round(v*p)/p;}
enum ENUM_TIMEFRAMES{PERIOD_M1=1,PERIOD_H1=60,PERIOD_H4=240};
struct MqlRates{datetime time;double open,high,low,close;long tick_volume;int spread;long real_volume;};
// état du marché simulé
struct Bar5{double t,o,h,l,c;}; extern std::vector<Bar5> M; struct Ag{datetime t;double o,h,l,c;}; extern std::vector<Ag> HA,HB; extern std::vector<int> iA,iB; extern std::vector<datetime> TS; extern long cur; extern double SPR;
extern double BID,ASK; const string _Symbol="XAUUSD"; const int _Digits=2; const double _Point=0.01;
extern int SEC,CONN; inline datetime TimeTradeServer(){return TS[cur]+SEC;} inline datetime TimeCurrent(){return TS[cur];} inline datetime TimeGMT(){return (datetime)M[cur].t;} inline datetime TimeLocal(){return TS[cur]+SEC;}
int CopyRates(const string&,ENUM_TIMEFRAMES,int,int,Arr<MqlRates>&); inline datetime iTime(const string&,ENUM_TIMEFRAMES,int){return TS[cur];}
enum{SYMBOL_ASK,SYMBOL_BID,SYMBOL_TRADE_TICK_SIZE,SYMBOL_VOLUME_STEP,SYMBOL_VOLUME_MIN,SYMBOL_VOLUME_MAX};
inline double SymbolInfoDouble(const string&,int p){return p==SYMBOL_ASK?ASK:p==SYMBOL_BID?BID:p==SYMBOL_TRADE_TICK_SIZE?0.01:p==SYMBOL_VOLUME_MAX?100:0.01;}
enum ENUM_DAY_OF_WEEK{SUNDAY,MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY,SATURDAY}; inline bool SymbolInfoSessionTrade(const string&,ENUM_DAY_OF_WEEK,uint i,datetime&a,datetime&b){if(i>0)return false;a=3600+300;b=23*3600+50*60;return true;}
enum{MQL_TESTER,MQL_VISUAL_MODE}; extern int TEST; inline int MQLInfoInteger(int p){return p==MQL_TESTER?TEST:0;} enum{TERMINAL_SCREEN_DPI,TERMINAL_CONNECTED}; inline int TerminalInfoInteger(int p){return p==TERMINAL_CONNECTED?CONN:96;}
enum{ACCOUNT_LOGIN,ACCOUNT_TRADE_MODE,ACCOUNT_MARGIN_MODE}; enum ENUM_ACCOUNT_TRADE_MODE{ACCOUNT_TRADE_MODE_DEMO,ACCOUNT_TRADE_MODE_CONTEST,ACCOUNT_TRADE_MODE_REAL}; enum ENUM_ACCOUNT_MARGIN_MODE{ACCOUNT_MARGIN_MODE_RETAIL_NETTING,ACCOUNT_MARGIN_MODE_EXCHANGE,ACCOUNT_MARGIN_MODE_RETAIL_HEDGING};
extern int TMODE; inline long AccountInfoInteger(int p){return p==ACCOUNT_LOGIN?123456:p==ACCOUNT_TRADE_MODE?TMODE:ACCOUNT_MARGIN_MODE_RETAIL_HEDGING;} enum{ACCOUNT_BALANCE,ACCOUNT_EQUITY}; extern double BAL; inline double AccountInfoDouble(int){return BAL;} enum{ACCOUNT_CURRENCY,ACCOUNT_SERVER}; inline string AccountInfoString(int p){return p==ACCOUNT_CURRENCY?"USD":"Demo";}
enum ENUM_ORDER_TYPE{ORDER_TYPE_BUY,ORDER_TYPE_SELL,ORDER_TYPE_BUY_LIMIT,ORDER_TYPE_SELL_LIMIT,ORDER_TYPE_BUY_STOP,ORDER_TYPE_SELL_STOP,ORDER_TYPE_BUY_STOP_LIMIT,ORDER_TYPE_SELL_STOP_LIMIT};
enum ENUM_POSITION_TYPE{POSITION_TYPE_BUY,POSITION_TYPE_SELL}; enum ENUM_DEAL_TYPE{DEAL_TYPE_BUY,DEAL_TYPE_SELL,DEAL_TYPE_BALANCE};
inline bool OrderCalcProfit(ENUM_ORDER_TYPE t,const string&,double v,double a,double b,double&p){p=(t==ORDER_TYPE_BUY?1:-1)*(b-a)*100*v;return true;}
struct Pos{ulong tk;long magic;int type;double vol,open,sl,tp;datetime t;string sym;long sig;}; struct Ord{ulong tk;long magic;int type;double vol,open,sl;string sym;}; struct Deal{ulong tk;datetime t;double profit;int type;long magic;ulong pos;double px=0,vol=0;int ent=1;}; extern std::vector<Pos> POS;extern std::vector<Ord> ORD;extern std::vector<Deal> DEALS;extern int SELP,SELO;extern std::vector<int> HSEL;
enum{POSITION_SYMBOL,POSITION_MAGIC,POSITION_TYPE,POSITION_VOLUME,POSITION_PRICE_OPEN,POSITION_SL,POSITION_TP,POSITION_TIME,ORDER_SYMBOL,ORDER_MAGIC,ORDER_TYPE,ORDER_VOLUME_CURRENT,ORDER_PRICE_OPEN,ORDER_SL,DEAL_PROFIT,DEAL_COMMISSION,DEAL_SWAP,DEAL_FEE,DEAL_TYPE,DEAL_TIME,DEAL_MAGIC,DEAL_ENTRY,DEAL_POSITION_ID,DEAL_PRICE,DEAL_VOLUME,DEAL_ENTRY_IN=0,DEAL_ENTRY_OUT=1,FILE_READ=1,FILE_TXT=2,FILE_COMMON=4,FILE_ANSI=8,WHOLE_ARRAY=-1,CP_UTF8=65001};
inline int PositionsTotal(){return POS.size();} inline ulong PositionGetTicket(int i){SELP=i;return POS[i].tk;} inline bool PositionSelectByTicket(ulong t){for(size_t i=0;i<POS.size();i++)if(POS[i].tk==t){SELP=i;return true;}return false;}
inline string PositionGetString(int){return POS[SELP].sym;} inline long PositionGetInteger(int p){return p==POSITION_MAGIC?POS[SELP].magic:p==POSITION_TYPE?POS[SELP].type:POS[SELP].t;} inline double PositionGetDouble(int p){auto&x=POS[SELP];return p==POSITION_VOLUME?x.vol:p==POSITION_PRICE_OPEN?x.open:p==POSITION_SL?x.sl:x.tp;}
inline int OrdersTotal(){return ORD.size();} inline ulong OrderGetTicket(int i){SELO=i;return ORD[i].tk;} inline string OrderGetString(int){return ORD[SELO].sym;} inline long OrderGetInteger(int p){return p==ORDER_MAGIC?ORD[SELO].magic:ORD[SELO].type;} inline double OrderGetDouble(int p){auto&x=ORD[SELO];return p==ORDER_VOLUME_CURRENT?x.vol:p==ORDER_PRICE_OPEN?x.open:x.sl;}
inline bool HistorySelect(datetime,datetime){HSEL.clear();for(size_t i=0;i<DEALS.size();i++)HSEL.push_back(i);return true;} inline bool HistorySelectByPosition(ulong p){HSEL.clear();for(size_t i=0;i<DEALS.size();i++)if(DEALS[i].pos==p)HSEL.push_back(i);return true;} inline int HistoryDealsTotal(){return HSEL.size();} inline ulong HistoryDealGetTicket(int i){return HSEL[i]+1;}
inline double HistoryDealGetDouble(ulong t,int p){return p==DEAL_PROFIT?DEALS[t-1].profit:p==DEAL_PRICE?DEALS[t-1].px:p==DEAL_VOLUME?DEALS[t-1].vol:0;} inline long HistoryDealGetInteger(ulong t,int p){return p==DEAL_TYPE?DEALS[t-1].type:p==DEAL_MAGIC?DEALS[t-1].magic:p==DEAL_ENTRY?DEALS[t-1].ent:p==DEAL_POSITION_ID?(long)DEALS[t-1].pos:DEALS[t-1].t;}
struct MqlCalendarValue{ulong event_id;datetime time;}; struct MqlCalendarEvent{string event_code;}; inline int CalendarValueHistory(Arr<MqlCalendarValue>&,datetime,datetime,const string&){return 0;} inline bool CalendarEventById(ulong,MqlCalendarEvent&){return false;}
enum{TRADE_RETCODE_DONE=10009,TRADE_RETCODE_DONE_PARTIAL=10010}; void Ferme(size_t,double,const char*);
struct CTrade{long mg=0;double px=0;void SetExpertMagicNumber(long m){mg=m;}void SetTypeFillingBySymbol(const string&){}void SetDeviationInPoints(int){}uint ResultRetcode(){return TRADE_RETCODE_DONE;}double ResultPrice(){return px;}string ResultRetcodeDescription(){return "ok";}
 bool Buy(double v,const string&s,double,double sl,double tp,const string&){static ulong n=1;px=ASK;POS.push_back({n++,mg,0,v,px,sl,tp,TS[cur],s,(long)M[cur-1].t});DEALS.push_back({DEALS.size()+1,TS[cur],0,0,mg,POS.back().tk,px,v,0});return true;} bool Sell(double v,const string&s,double,double sl,double tp,const string&){static ulong n=1000000;px=BID;POS.push_back({n++,mg,1,v,px,sl,tp,TS[cur],s,(long)M[cur-1].t});DEALS.push_back({DEALS.size()+1,TS[cur],0,1,mg,POS.back().tk,px,v,0});return true;}
 bool PositionClose(ulong t){for(size_t i=0;i<POS.size();i++)if(POS[i].tk==t){Ferme(i,POS[i].type?ASK:BID,"heure");return true;}return false;}};
// interface graphique : rien
enum{OBJ_VLINE,OBJ_RECTANGLE,OBJPROP_TIME,OBJPROP_PRICE,OBJPROP_FILL,OBJPROP_BACK,OBJPROP_HIDDEN,STYLE_DASH,clrGoldenrod,clrGold,clrGray,clrBlack,clrSteelBlue,CHART_COLOR_BACKGROUND,CHART_AUTOSCROLL,CHART_VISIBLE_BARS,CHART_END,CHART_SHIFT,MODE_SMA,PRICE_CLOSE,INVALID_HANDLE=-1,OBJ_TREND=100,OBJ_TEXT,OBJ_LABEL,OBJ_BUTTON,OBJ_RECTANGLE_LABEL,OBJPROP_COLOR,OBJPROP_STYLE,OBJPROP_RAY_RIGHT,OBJPROP_SELECTABLE,OBJPROP_WIDTH,OBJPROP_TEXT,OBJPROP_FONT,OBJPROP_FONTSIZE,OBJPROP_ANCHOR,OBJPROP_CORNER,OBJPROP_XDISTANCE,OBJPROP_YDISTANCE,OBJPROP_XSIZE,OBJPROP_YSIZE,OBJPROP_BGCOLOR,OBJPROP_BORDER_COLOR,OBJPROP_STATE,OBJPROP_BORDER_TYPE,BORDER_FLAT,STYLE_SOLID,STYLE_DOT,ANCHOR_LEFT_UPPER,ANCHOR_LEFT_LOWER,ANCHOR_RIGHT_UPPER,CORNER_RIGHT_UPPER,CORNER_LEFT_UPPER,clrDodgerBlue,clrTomato,clrMediumSeaGreen,clrWhite,clrSilver,clrOrange,clrDimGray,clrSeaGreen,clrFireBrick,REASON_CHARTCHANGE,CHARTEVENT_OBJECT_CLICK,MB_YESNO=4,MB_ICONWARNING=48,IDYES=6,INIT_PARAMETERS_INCORRECT=1,INIT_SUCCEEDED=0};
struct GO{int typ=0;long t[2]={0,0};double p[2]={0,0};std::map<int,long> i;std::map<int,string> s;}; extern std::map<string,GO> OBJ;
inline int ObjectFind(long,const string&n){return OBJ.count(n)?0:-1;} inline bool ObjectCreate(long,const string&n,int ty,int,long t1,double p1,long t2=0,double p2=0){auto&o=OBJ[n];o.typ=ty;o.t[0]=t1;o.t[1]=t2;o.p[0]=p1;o.p[1]=p2;return true;}
inline bool ObjectSetInteger(long,const string&n,int k,long v){OBJ[n].i[k]=v;return true;} inline bool ObjectSetString(long,const string&n,int k,const string&v){OBJ[n].s[k]=v;return true;}
inline int ObjectsDeleteAll(long,const string&p){for(auto it=OBJ.begin();it!=OBJ.end();)if(it->first.rfind(p,0)==0)it=OBJ.erase(it);else ++it;return 0;} inline void ChartRedraw(){} inline bool EventSetTimer(int){return true;} inline void EventKillTimer(){} inline bool SendNotification(const string&){return true;} inline int GetLastError(){return 0;} inline int MessageBox(const string&,const string&,int){return IDYES;}
typedef int ENUM_OBJECT; const ENUM_TIMEFRAMES _Period=PERIOD_M1; extern long g_obj,g_long; inline bool ObjectSetInteger(long,const string&n,int,int i,long v){OBJ[n].t[i]=v;return true;} inline bool ObjectSetDouble(long,const string&n,int,int i,double v){OBJ[n].p[i]=v;return true;} inline bool ObjectDelete(long,const string&n){OBJ.erase(n);return true;} inline long ChartGetInteger(long,int){return 0;} inline bool ChartSetInteger(long,int,long){return true;} inline bool ChartNavigate(long,int,int){return true;} inline int iBarShift(const string&,ENUM_TIMEFRAMES,datetime,bool){return 100;} inline int iMA(const string&,ENUM_TIMEFRAMES,int,int,int,int){return 1;} inline int ChartIndicatorGet(long,int,const string&){return -1;} inline bool ChartIndicatorAdd(long,int,int){return true;} inline bool ChartIndicatorDelete(long,int,const string&){return true;}
inline int FileOpen(const string&,int){return 1;} inline string FileReadString(int){return string(40,'k');} inline void FileClose(int){} inline int StringTrimLeft(string&){return 0;} inline int StringTrimRight(string&){return 0;} inline void ResetLastError(){}
inline int StringToCharArray(const string&s,Arr<char>&a,int,int,int){a.v.assign(s.begin(),s.end());a.v.push_back(0);return a.v.size();} extern FILE*WEB; inline int WebRequest(const string&,const string&,const string&,int,Arr<char>&d,Arr<char>&,string&){if(WEB){fwrite(d.v.data(),1,d.v.size(),WEB);fputc('\n',WEB);}return 200;}
