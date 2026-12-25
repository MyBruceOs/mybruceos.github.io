import sys; sys.path.insert(0,'/home/user/mybruceos.github.io/trading/mt5/tests/methode_fibo/liquidite_bms')
from res import *
X=pd.concat([pd.read_pickle(f'lbv6_{a}.pkl') for a in A]).pipe(lambda x:x[x.r1.notna()&(x.jour>='2024')&(x.c<=.15)&(x.hny>=9.5)&(x.hny<14)&(x.m==1)]); N=X[~X.news]
f=lambda q:(q.tr==1)&(q.rt>=.382)&(q.rt<=1)
for nm,ac in(('OR',['XAUUSD']),('SP500',['US500']),('6 autres',[a for a in A if a!='XAUUSD'])):
    q=N[N.act.isin(ac)]; print(ln(nm+' structure H1 + retr. 38-100',q[f(q)])); print(ln(nm+' + tendance 5 j',q[f(q)&(q.T5>=.4)]))
g=N[N.act=='XAUUSD']
for y in('2024','2025','2026'): print(ln('OR tendance 5 j '+y,g[(g.T5>=.4)&(g.jour.str[:4]==y)])); print(ln('OR struct.+retr. '+y,g[f(g)&(g.jour.str[:4]==y)]))
s=un(X[X.act=='US500'],1); p=s[s.jour.between('2026-08-31','2026-09-17')]; print('SP500 31/08-17/09, annonces comprises :',len(p),'trades',round(100*(p.r1>0).mean(),1),'%')
s=un(N[N.act=='US500'],1); d=pd.to_datetime(s.jour); D=pd.date_range('2024-01-01','2026-11-06',freq='D'); w=[]
for a in D:
    v=s.r1[(d>=a)&(d<a+pd.Timedelta(days=18))]
    if len(v)>=10: w.append(100*(v>0).mean())
w=np.array(w); print('fenêtres de 18 jours :',len(w),'| >=60 % :',(w>=60).mean().round(3),'| <=40 % :',(w<=40).mean().round(3),'| mini-maxi',w.min().round(),w.max().round())
from math import comb
for n,k in((16,10),(17,13)): print(k,'sur',n,': proba si 50 % =',round(sum(comb(n,i) for i in range(k,n+1))/2**n,3))
