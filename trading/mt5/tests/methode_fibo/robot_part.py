import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from rob_rb import *
o=seq(f0); y=Y[o]
for n,m in (('sur un niveau à toi',f6[o]),('sur un petit niveau',~f6[o])):
    r=R[o][m]; print(n,m.sum(),f'{100*m.mean():.0f}% des trades, gagnants {100*(r>0).mean():.0f}%, moy {r.mean():+.2f}',[round(r[y[m]==k].sum(),1) for k in YS],[(y[m]==k).sum() for k in YS])
print('rouges',(f6&(nb>1))[o].sum(),'bleus',(f6&(nb==1))[o].sum())
print('niveaux actifs en moyenne 60 j : petits',np.mean([((P[:,0]<=i)&(T[i]-T[np.minimum(P[:,1].astype(int),len(T)-1)]<=60*86400)).sum() for i in I]).round(0),'tiens',np.mean([((Q[:,0]<=i)&(T[i]-T[np.minimum(Q[:,1].astype(int),len(T)-1)]<=60*86400)).sum() for i in I]).round(0))
