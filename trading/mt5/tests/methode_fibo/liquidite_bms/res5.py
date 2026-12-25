from res import *
X=pd.concat([pd.read_pickle(f'ext_{a}.pkl') for a in A],ignore_index=True)
for c in('fv','rL1','rL2','rEX','qL1','qL2','qEX','xL1','xL2','xEX'): X[c]=X[c].astype(float)
X=X[(X.T5>=.4)&(X.hny>=9.5)&(X.hny<14)].reset_index(drop=True); X['imb']=X.fv>=.05; X['nd']=X.ind.astype(bool); X['it']=X.inte.astype(bool)
o=X.sort_values('a'); X['pr']=False; X.loc[o.drop_duplicates(['act','jour']).index,'pr']=True; K=['1','2','3','L1','L2','EX']
def s(q,k): 
    q=q[q[f'r{k}'].notna()]; return un(q,k) if len(q) else q
R3=X.imb&X.nd&X.it; H1=X.hny<10.5
F=[('New York 15h30-20h',X.pr|~X.pr),('imbalance',X.imb),('sans imbalance',~X.imb),('retour non direct',X.nd),('retour direct',~X.nd),('liquidité interne',X.it),('liquidité externe prise',~X.it),('imbalance + non direct',X.imb&X.nd),('LES 3 RÈGLES',R3),('15h30-16h30',H1),('1er signal',X.pr),('1er signal 15h30-16h30',X.pr&H1),('1er + imbalance + non direct',X.pr&X.imb&X.nd),('3 règles 15h30-16h30',R3&H1)]
if __name__=='__main__':
    for nm,ac in(('OR',['XAUUSD']),('6 AUTRES',A[:2]+A[3:])):
        print('\n==',nm,' (n | gagnants % | R/trade [moitié 1 ; moitié 2])')
        for n,m in F:
            q=X[m&X.act.isin(ac)]; l=f'{n:30s}'
            for k in K:
                z=s(q,k); v=z[f'r{k}']; c='2025-07'; l+=f' | {k}: {len(z)} {100*(v>0).mean():.0f}% {v.mean():+.2f} [{v[z.jour<c].mean():+.2f};{v[z.jour>=c].mean():+.2f}]'
            print(l)
    g=X[X.act=='XAUUSD']; print('\nRR médian or L1 %.1f L2 %.1f EXT %.1f'%(g.qL1.median(),g.qL2.median(),g.qEX.median()),'moyenne',g.qL1.mean().round(1),g.qL2.mean().round(1),g.qEX.mean().round(1),'dispo',g.qL1.notna().mean().round(2),g.qL2.notna().mean().round(2),g.qEX.notna().mean().round(2))
