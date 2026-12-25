import pandas as pd,numpy as np,glob
X=pd.concat([pd.read_pickle(f) for f in glob.glob('f_*.pkl')]); X=X[~X.news&X.r1.notna()].reset_index(drop=True); X['y']=X.day.str[:4]; X['ctx']=X.cas!='0'; X['wk']=(X.t//86400+3)//7; rg=np.random.default_rng(1)
X['al']=X.fsw>.5; X['sc']=(X.H4>0).astype(int)+(X.zone!='')*1+(X.ligne!='')*1+(X.sw>0)*1+X.al*1
def un(q,k='1'):
    q=q.sort_values(['act','m','t']); keep=[]; b=-1; pv=None
    for i,(g,t,x) in enumerate(zip(zip(q.act,q.m),q.t,q['x'+k])):
        if g!=pv: b=-1; pv=g
        if t<=b: continue
        keep.append(i); b=x
    return q.iloc[keep]
def ln(n,q,k='1'):
    q=un(q,k); v=q['r'+k].values; N=len(v)
    if N<15: return f'{n:40s} n={N}'
    w=v>0; u,ix=np.unique(q.wk,return_inverse=True); W=rg.multinomial(len(u),np.ones(len(u))/len(u),2000); C=W@np.bincount(ix); a=np.percentile(100*(W@np.bincount(ix,w))/C,[2.5,97.5]); return f'{n:40s} n={N:5d} WR {100*w.mean():4.1f}% [{a[0]:.0f};{a[1]:.0f}] seuil {50+50*q.cR.mean():.0f}% R/trade {v.mean():+.3f} tot {v.sum():+7.1f}'
if __name__=='__main__':
    G=X[X.act=='XAUUSD']; O=X[X.act!='XAUUSD']
    for nm,Z in (('OR M1',G[G.m==1]),('OR M5',G[G.m==5]),('AUTRES M1',O[O.m==1]),('AUTRES M5',O[O.m==5])):
        print('\n=====',nm)
        for c,q in (('zone/ligne',Z[Z.ctx]),('zone/ligne sans couteau',Z[Z.ctx&~Z.knife]),('tous motifs',Z)):
            for k in ('fsw','f120'): print(ln(f'{c} bon côté {k}',q[q[k]>.5])); print(ln(f'{c} mauvais côté {k}',q[q[k]<=.5]))
        q=Z[Z.ctx]
        for y in ('2024','2025','2026'): print(ln(f'  {y} bon côté',q[q.al&(q.y==y)]),'\n'+ln(f'  {y} mauvais côté',q[~q.al&(q.y==y)]))
        print('- par tranche de fsw, tous motifs')
        for l,h in ((0,.2),(.2,.4),(.4,.6),(.6,.8),(.8,1.01)): print(ln(f'  {l}-{h}',Z[(Z.fsw>=l)&(Z.fsw<h)]))
        print('- par nombre de confluences')
        for s in range(6): print(ln(f'  {s}',Z[Z.sc==s]))
        q=Z[Z.al]; print(ln('achats discount',q[q.d>0])); print(ln('ventes premium',q[q.d<0]))
    print('\n== par actif, M1+M5 séparés, zone/ligne bon côté')
    for a in sorted(X.act.unique()):
        for m in (1,5): print(ln(f'{a} M{m}',X[(X.act==a)&(X.m==m)&X.ctx&X.al]))
