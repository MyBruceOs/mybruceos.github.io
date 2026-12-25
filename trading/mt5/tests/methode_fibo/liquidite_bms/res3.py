import sys; sys.path.insert(0,'/home/user/mybruceos.github.io/trading/mt5/tests/methode_fibo/liquidite_bms')
from res import *
def rd3(t): return pd.concat([pd.read_pickle(f'lbv6{t}_{a}.pkl') for a in A]).pipe(lambda x:x[~x.news&x.r1.notna()&(x.jour>='2024')&(x.c<=.15)&~x.jour.between('2026-08-31','2026-09-17')])
X=rd3(''); Y=rd3('T')
for Q in(X,Y): Q['z']=Q.zH4.astype(bool)|Q.zH1.astype(bool)
print('part près d\'une zone',X.z.mean().round(2),'| tendance 5 j',(X.T5>=.4).mean().round(2))
def bloc(nm,ac,ses,m,full=True):
    h=(lambda q:q[(q.hny>=9.5)&(q.hny<14)]) if ses=='NY' else (lambda q:q[(q.hp>=8)&(q.hny<9.5)])
    q=h(X[X.act.isin(ac)&(X.m==m)]); t=h(Y[Y.act.isin(ac)&(Y.m==m)]); print(f'\n== {nm} {ses} M{m}')
    C=[('tout',q.z|~q.z),('zone',q.z),('zone H4 seule',q.zH4==True),('hors zone',~q.z),('tendance 5 j',q.T5>=.4),('contre 5 j',q.T5<=-.4),('tendance 2 j',q.T2>=.4),('ZONE + TENDANCE 5 j',q.z&(q.T5>=.4)),('zone + tendance 2 j',q.z&(q.T2>=.4)),('zone + tend. 5 j + repli',q.z&(q.T5>=.4)&(q.rep>=.5))]
    for n,k in(C if full else [C[0],C[7],C[9]]): print(ln(n,q[k]))
    print(ln('   sans liquidité, zone + tend. 5 j',t[t.z&(t.T5>=.4)]))
    if full:
        w=q[q.z&(q.T5>=.4)]
        for y in('2024','2025','2026'): print(ln('   principal '+y,w[w.jour.str[:4]==y]))
for nm,ac in(('SP500',['US500']),('US100',['US100']),('OR',['XAUUSD'])):
    for m in(1,3): bloc(nm,ac,'NY',m,m==1)
    bloc(nm,ac,'LDN',1,False)
bloc('7 actifs',A,'NY',1); bloc('7 actifs',A,'NY',3,False); bloc('7 actifs',A,'LDN',1,False)
