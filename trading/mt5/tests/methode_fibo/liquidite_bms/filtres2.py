import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from filtres import *
def dd(v): c=np.r_[0,np.cumsum(v)]; return (np.maximum.accumulate(c)-c).max()
H=X.hny<10.5; C=[('NY entier',N),('15h30-16h30',N&H),('1er signal du jour',N&X.pr),('1er signal + 15h30-16h30',N&X.pr&H)]
for n,m in C:
    a=G[m[G.index]]; print('\n',n)
    for k in(1,2,3):
        z=un(a,k); v=z[f'r{k}']; u,ix=np.unique(z.wk,return_inverse=True); W=rg.multinomial(len(u),np.ones(len(u))/len(u),4000); b=(W@np.bincount(ix,v))/np.maximum(W@np.bincount(ix),1)
        print(f'{k}R n {len(v)} gagnants {100*(v>0).mean():.1f}%',' '.join(f"{y} {v[z.jour.str[:4]==y].sum():+.1f}" for y in('2024','2025','2026')),f'total {v.sum():+.1f} R/trade {v.mean():+.3f} [{np.percentile(b,2.5):+.2f};{np.percentile(b,97.5):+.2f}] baisse max {dd(v.values):.1f} hors nov 2026 {v[z.jour.str[:7]!="2026-11"].sum():+.1f}')
    print('  1R autres :',' '.join(f'{x} {s(X[(X.act==x)&m],1)[1]:+.2f}({s(X[(X.act==x)&m],1)[0]})' for x in A if x!='XAUUSD'))
# hasard : jours mélangés, 24 filtres de tailles réelles, meilleur minimum des deux moitiés à 1R
a=G[N[G.index]]; z=un(a,1); h1=(z.jour<c).values; v=z.r1.values; sz=[s(G[m[G.index]],1)[0] for n,m in F[4:] if m is not None and s(G[m[G.index]],1)[0]<480]; B=[]
for _ in range(3000):
    best=-9
    for n in sz:
        i=rg.permutation(len(v))[:n]; q=h1[i]; w=v[i]
        if q.sum()>5 and (~q).sum()>5: best=max(best,min(w[q].mean(),w[~q].mean()))
    B.append(best)
B=np.array(B)
for n,m in C[1:3]:
    q=G[m[G.index]]; r=min(s(q[q.jour<c],1)[1],s(q[q.jour>=c],1)[1]); print(n,'pire moitié %+.3f'%r,'| un des',len(sz),'filtres au hasard fait mieux :',(B>=r).mean().round(2))
