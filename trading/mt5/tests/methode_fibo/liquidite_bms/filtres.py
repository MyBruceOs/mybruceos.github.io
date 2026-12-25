import sys; sys.path.insert(0,'/home/user/mybruceos.github.io/trading/mt5/tests/methode_fibo/liquidite_bms')
from res import *
L=[]
for a in A:
    x=pd.read_pickle(f'lbv6_{a}.pkl'); T=np.fromfile(a+'/m1.bin').reshape(-1,5)[:,0].astype('int64'); lo=pd.to_datetime(T[x.p],unit='s',utc=True).tz_convert('Europe/Paris'); e=pd.to_datetime(T[x.a],unit='s',utc=True).tz_convert('Europe/Paris')
    x['hl']=lo.hour+lo.minute/60; x['jl']=lo.strftime('%Y-%m-%d')==np.asarray(x.jour); x['wd']=e.dayofweek; x['sp']=x.b-x.t; L.append(x)
X=pd.concat(L); X=X[~X.news&X.r1.notna()&(X.jour>='2024')&(X.c<=.15)&(X.m==1)&(X.T5>=.4)].copy(); X['ny']=(X.hny>=9.5)&(X.hny<14); X['dep']=abs(X.ext-X.niv)/X.atr; X['st']=X.R/X.atr
o=X.sort_values('a'); X['pr']=False; f=o[o.ny].drop_duplicates(['act','jour']).index; X=X.reset_index(drop=True); g=X[X.ny].sort_values('a').drop_duplicates(['act','jour']).index; X.loc[g,'pr']=True
N=X.ny; h=X.hp
F=[('SESSIONS',None),('Asie 0h-8h',h<8),('Londres 8h-12h',(h>=8)&(h<12)),('Midi 12h-15h30',(h>=12)&(X.hny<9.5)),('New York 15h30-20h',N),('  NY 15h30-16h30',N&(X.hny<10.5)),('  NY 16h30-18h',N&(X.hny>=10.5)&(X.hny<12)),('  NY 18h-20h',N&(X.hny>=12)),('Londres + New York',(h>=8)&(X.hny<14)),
('NIVEAU PRIS (NY)',None),('niveau Asie',N&X.jl&(X.hl<8)),('niveau Londres 8h-15h30',N&X.jl&(X.hl>=8)&(X.hl<15.5)),('niveau NY du jour',N&X.jl&(X.hl>=15.5)),
('AUTRES (NY)',None),('ventes',N&(X.d<0)),('achats',N&(X.d>0)),('lundi',N&(X.wd==0)),('mardi',N&(X.wd==1)),('mercredi',N&(X.wd==2)),('jeudi',N&(X.wd==3)),('vendredi',N&(X.wd==4)),('stop serré <0,6 ATR',N&(X.st<.6)),('stop large >=0,6 ATR',N&(X.st>=.6)),('mèche courte <0,2 ATR',N&(X.dep<.2)),('mèche longue >=0,2 ATR',N&(X.dep>=.2)),('cassure rapide <30 min',N&(X.sp<30)),('cassure lente >=30 min',N&(X.sp>=30)),('1er signal du jour',N&X.pr),('tendance forte R2>=0,7',N&(X.T5>=.7)),('2 j et 5 j alignés',N&(X.T2>=.4)),('hors zone',N&~(X.zH4.astype(bool)|X.zH1.astype(bool)))]
G=X[X.act=='XAUUSD']; O=X[X.act!='XAUUSD']; c='2025-07'
def s(q,k): z=un(q,k); return (len(z),z[f'r{k}'].mean() if len(z) else np.nan,100*(z[f'r{k}']>0).mean() if len(z) else np.nan)
print(f"{'':26s}{'n':>5s} {'WR1':>5s} | 1R: moitié1 moitié2 autres | 3R: moitié1 moitié2 autres | total 1R / 3R")
for n,m in F:
    if m is None: print('--',n); continue
    a=G[m[G.index]]; b=O[m[O.index]]; r=[]
    for k in(1,3): r+= [s(a[a.jour<c],k)[1],s(a[a.jour>=c],k)[1],s(b,k)[1]]
    t=s(a,1); u=s(a,3); print(f'{n:26s}{t[0]:5d} {t[2]:5.1f} | {r[0]:+.3f} {r[1]:+.3f} {r[2]:+.3f} | {r[3]:+.3f} {r[4]:+.3f} {r[5]:+.3f} | {t[0]*t[1]:+6.1f} {u[0]*u[1]:+6.1f}')
