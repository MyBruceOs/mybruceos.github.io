from res import *
X=pd.concat([pd.read_pickle(f'ext_{a}.pkl') for a in A],ignore_index=True); X=X[X['T5']>=.4].reset_index(drop=True)
for c in('fv','rEX','xEX'): X[c]=X[c].astype(float)
X['ok']=(X.fv>=.05)&X.ind.astype(bool); h=X.hny
def s(q,k): q=q[q[f'r{k}'].notna()]; return un(q,k) if len(q) else q
def pr(m): q=X[m].sort_values('a').drop_duplicates(['act','jour']); return X.index.isin(q.index)
def dd(v): c=np.r_[0,np.cumsum(v)]; return (np.maximum.accumulate(c)-c).max()
ny=(h>=9.5)&(h<14); PJ=pr(ny)
W=[('8h30-9h30 (14h30-15h30)',8.5,9.5),('9h30-10h30 (15h30-16h30)',9.5,10.5),('9h30-11h (15h30-17h)',9.5,11),('9h30-12h (15h30-18h)',9.5,12),('10h30-12h (16h30-18h)',10.5,12),('12h-14h (18h-20h)',12,14),('9h30-14h (15h30-20h)',9.5,14),('8h30-14h (14h30-20h)',8.5,14),('8h-16h (14h-22h)',8,16)]
base=s(X[(X.act=='XAUUSD')&PJ&X.ok],1)
for lab in('a','b'):
    print('\n=== premier signal',"de la fenêtre" if lab=='a' else 'de la journée NY')
    for n,l,r in W:
        m=(h>=l)&(h<r)
        if lab=='b' and (l<9.5 or r>14): continue
        m=(pr(m) if lab=='a' else PJ&m)&X.ok; q=X[(X.act=='XAUUSD')&m]; o=X[(X.act!='XAUUSD')&m]
        for k in('1','3','EX'):
            z=s(q,k); v=z[f'r{k}']; w=s(o,k)[f'r{k}']
            print(f'{n:26s}{k:>3s} n {len(v):3d} WR {100*(v>0).mean():4.1f}%',' '.join(f"{y}: {100*(v[z.jour.str[:4]==y]>0).mean():.0f}% {v[z.jour.str[:4]==y].sum():+.1f} ({(z.jour.str[:4]==y).sum()})" for y in('2024','2025','2026')),f'| total {v.sum():+.1f} ({v.mean():+.2f}) baisse {dd(v.values):.1f} | autres WR {100*(w>0).mean():.0f}% {w.mean():+.2f} ({len(w)})')
# à quel point 1 fenêtre sur 6 peut sembler bonne par chance (1R)
b=base.r1.values; n=len(s(X[(X.act=='XAUUSD')&PJ&X.ok&(h<10.5)],1)); w0=(s(X[(X.act=='XAUUSD')&PJ&X.ok&(h<10.5)],1).r1>0).mean(); D=np.array([(rg.choice(b,n,False)>0).mean() for _ in range(5000)]); print('\n15h30-16h30 :',n,'trades WR %.3f'%w0,'| tirage au hasard dans la règle fait aussi bien : %.2f'%(D>=w0).mean())
