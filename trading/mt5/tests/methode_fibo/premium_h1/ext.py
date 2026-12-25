from an import *
G=X[X.act=='XAUUSD']
for m in(1,5):
    q=G[(G.m==m)&(G.fsw<.2)]
    for n,w in (('tout',q.d!=0),('achats',q.d>0),('ventes',q.d<0),('2024',q.y=='2024'),('2025',q.y=='2025'),('2026',q.y=='2026')): print(m,ln('très étendu '+n,q[w]))
    for k in ('1.5','2','3'): print(m,ln('très étendu RR'+k,q,k))
    for k in ('1','1.5','2','3'): z=G[(G.m==m)&G.ctx&G.al]; print(m,ln('bon côté zone/ligne RR'+k,z,k))
