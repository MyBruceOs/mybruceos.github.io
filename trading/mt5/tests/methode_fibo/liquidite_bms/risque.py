import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from us import *
g=X.act=='XAUUSD'; J=(h>=8.5)&(h<14); P=pr(J); nd=X.ind.astype(bool)
C=[('A 1er signal + imb + non direct',P&X.ok&g),('B toutes les règles, tous les signaux',J&X.ok&g),('C non direct, tous les signaux',J&nd&g),('D 1er signal seul',P&g),('E tous les signaux',J&g)]
mois=34.9
def st(v):
    a=m=0
    for x in v: a=a+1 if x<0 else 0; m=max(m,a)
    return m
print('FRÉQUENCE')
for n,m in C:
    for k in('1','2','3'):
        z=s(X[m],k); v=z[f'r{k}']; print(f'{n:38s}{k}R n {len(v)} ({len(v)/mois:.1f}/mois) WR {100*(v>0).mean():.0f}% R/trade {v.mean():+.2f} total {v.sum():+.1f}',' '.join(f'{v[z.jour.str[:4]==y].sum():+.1f}' for y in('2024','2025','2026')),f'baisse {dd(v.values):.1f} série {st(v)}')
wk=np.arange(X.wk.min(),X.wk.max()+1); rg=np.random.default_rng(7); NS=10000; I=rg.integers(0,len(wk),(NS,52))
def mc(z,k,risk,half,pay):
    r=z[f'r{k}'].values.copy(); w=z.wk.values
    if half:  # gain moyen divisé par 2 : des gagnants tirés au hasard deviennent des pertes
        win=np.flatnonzero(r>0); n=int(round(r.sum()/2/(r[win].mean()+1))); RR=[]
        for _ in range(20): q=r.copy(); q[rg.choice(win,n,False)]=-1.03; RR.append(q)
    else: RR=[r]
    mx=max(np.bincount(w-wk[0]).max(),1); B=[]
    for q in RR:
        M=np.zeros((len(wk),mx)); c={}
        for a,x in zip(w-wk[0],q): M[a,c.get(a,0)]=x; c[a]=c.get(a,0)+1
        B.append(M)
    B=np.stack(B); pick=rg.integers(0,len(B),NS); eq=np.ones(NS); paid=np.zeros(NS); dead=np.zeros(NS,bool)
    for t in range(52):
        for j in range(mx):
            x=B[pick,I[:,t],j]; eq=np.where(dead,eq,eq+risk*x); dead|=eq<=.9
        if pay and t%4==3: p=np.where(~dead&(eq>1),eq-1,0); paid+=p; eq-=p
    tot=paid+np.where(dead,0,np.maximum(eq-1,0)) if pay else np.where(dead,-.1,eq-1)
    return dead.mean(),np.median(tot),tot.mean()
z={k:s(X[C[0][1]],k) for k in('1','2','3')}
print('\nHISTORIQUE règle A, risque fixe sur capital initial / composé')
for k,rs in(('1',(1.25,1.5,2,2.5,3)),('2',(1.25,1.5,2)),('3',(1.,1.25,1.5,2,2.5))):
    for r in rs:
        v=z[k][f'r{k}'].values; y=z[k].jour.str[:4].values; e=np.cumprod(1+r/100*v); c=np.r_[1,e]; print(f'{k}R {r}% :',' '.join(f"{100*(np.prod(1+r/100*v[y==Y])-1):+.0f}%" for Y in('2024','2025','2026')),f'total {100*(e[-1]-1):+.0f}% baisse {100*(1-c/np.maximum.accumulate(c)).max():.1f}%','|',end=' ')
        for half in(0,1):
            a=mc(z[k],k,r/100,half,True); print(('comme backtest' if not half else 'MOITIÉ'),f'perdu {100*a[0]:.1f}% gain brut médian 12 mois {100*a[1]:.0f}% moyen {100*a[2]:.0f}%',end=' | ')
        print()
print('\nDANGER ÉGAL : plus gros risque avec 10 % de comptes perdus au plus en 12 mois (versement toutes les 4 semaines)')
L=[(C[0],'1'),(C[0],'2'),(C[0],'3'),(C[2],'1'),(C[2],'3'),(C[3],'1'),(C[3],'3')]
for (n,m),k in L:
    q=s(X[m],k); o=[]
    for half in(0,1):
        best=None
        for r in np.arange(.25,4.01,.125):
            a=mc(q,k,r/100,half,True)
            if a[0]<=.10: best=(r,a)
        o.append('aucun' if best is None else f'risque {best[0]:.2f}% perdu {100*best[1][0]:.0f}% gain médian {100*best[1][1]:.0f}%')
    print(f'{n:36s}{k}R | comme backtest : {o[0]} | moitié : {o[1]}')
print('\nVARIANTES PLUS FRÉQUENTES')
for (n,m),k in((C[2],'1'),(C[3],'1')):
    q=s(X[m],k)
    for r in(1.25,1.5,2,2.5):
        a=mc(q,k,r/100,0,True); b=mc(q,k,r/100,1,True); print(f'{n:36s}{k}R {r}% perdu {100*a[0]:.0f}% gain médian {100*a[1]:.0f}% | moitié {100*b[0]:.0f}% / {100*b[1]:.0f}%')
# comptes démarrés à chaque trade de l'historique réel, sans versement, jusqu'à la fin
print('\nDÉPARTS RÉELS : part des dates de départ où le compte touche -10 %')
for k,rs in(('1',(1.25,1.5,2,2.5)),('3',(1.25,1.5,2,2.5))):
    v=z[k][f'r{k}'].values; print(k+'R',' '.join(f'{r}%: {100*np.mean([np.cumsum(v[i:])[:].min()*r<=-10 for i in range(len(v)-10)]):.0f}%' for r in rs))
