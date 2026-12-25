import pandas as pd,numpy as np,glob,re
import an; from an import un,ln
X=pd.concat([pd.read_pickle(f) for f in glob.glob('cz_*.pkl')]).reset_index(drop=True); X['wk']=(X.t//86400+3)//7; X['y']=X.day.str[:4]
G=X.act=='XAUUSD'; R=X.sh==0; V=[('retour','ligne',1),('retour','ligne',5),('retour','ligne+CHoCH',1),('retour','ligne+CHoCH',5),('retour','CHoCH puis 50 %',1),('retour','CHoCH puis 50 %',5),('cassure','ligne',5),('cassure','sans ligne',5)]
sel=lambda t,e,m:(X.typ==t)&(X.ent==e)&(X.m==m)

rg=np.random.default_rng(2)
def ci(q,k):
    v=q['r'+k].values; u,ix=np.unique(q.wk,return_inverse=True); W=rg.multinomial(len(u),np.ones(len(u))/len(u),4000); return np.percentile((W@np.bincount(ix,v))/(W@np.bincount(ix)),[2.5,97.5])
def f(q,k):
    q=un(q,k); v=q['r'+k]; a,b=ci(q,k); g=v.groupby(q.y).sum(); return f'n={len(v):4d} WR {100*(v>0).mean():4.1f}% moy {v.mean():+.3f} [{a:+.2f};{b:+.2f}] max {v.max():.2f} | '+' '.join(f'{g.get(y,0):+6.1f}' for y in('2024','2025','2026'))
for t,e,m in V:
    print(f'\n### {t}, {e}, M{m}')
    for n,g in(('OR',G),('6 autres',~G)):
        for k in('1','1.5','2','3'): print(f'{n:9s}RR{k:4s}',f(X[sel(t,e,m)&g&R],k),'  || TÉMOIN',f(X[sel(t,e,m)&g&~R],k)[:44])
print()
for t,e,m in (V[0],V[6],V[7]):
    for a in sorted(X.act.unique()):
        for k in('1','3'): print(t,e,m,a,'RR'+k,f(X[sel(t,e,m)&R&(X.act==a)],k))
