from niv import *
import niv
def s(n,x):
    y=pd.to_datetime(t[x.j],unit='s').year; r=x.r1.dropna(); print(f'{n:40s} touches {len(x):5d} rebond {100*r.mean():.1f}% (±{196*(.25/max(1,len(r)))**.5:.1f}) 2ATR {100*x.r2.mean():.1f}% |',' '.join(f'{100*x.r1[y==k].mean():.0f}%' for k in (2024,2025,2026)))
print('Lignes de l utilisateur : pivots proches avant le 27/11/2026 (60 / 180 jours)')
P={n:piv(14400,n) for n in (3,6,12,20)}; D={n:piv(86400,n) for n in (2,3,5)}
for u in (3777.52,3704.63,3685.12,3642.36,3569.06):
    A=ATR[-1]; r=[]
    for n,x in list(P.items()): 
        m=(abs(x.p-u)<=.5*A); r.append(f'H4±{n}: {(m&(t[x.i]>t[-1]-60*86400)).sum()}/{(m&(t[x.i]>t[-1]-180*86400)).sum()}')
    for n,x in D.items(): r.append(f'D±{n}: {(abs(x.p-u)<=.5*A).sum()}')
    d=(l<=u)&(h>=u); w=np.flatnonzero(d); print(u,'ATR',round(A,1),' | '.join(r),'| dernier passage',pd.to_datetime(t[w[-1]],unit='s') if len(w) else None)
print('max/min des 60 derniers jours',h[t>t[-1]-60*86400].max(),l[t>t[-1]-60*86400].min(),'dernier',c[-1])
for n in (3,6,12,20):
    x=P[n]; x=x[t[x.conf]>=t[0]+20*86400].reset_index(drop=True); E=run(x); s(f'H4, {n} bougies de chaque côté ({len(x)} niveaux)',E); s('   1re et 2e touche',E[E.nt<2])
for n in (2,3,5):
    x=D[n]; x=x[t[x.conf]>=t[0]+20*86400].reset_index(drop=True); E=run(x); s(f'Daily, {n} de chaque côté ({len(x)})',E); s('   1re et 2e touche',E[E.nt<2])
# plus haut / plus bas de la veille et de la semaine passée
for nm,sec,off,val in (('veille',86400,0,1),('semaine',604800,3*86400,7)):
    k=(srv+off)//sec; i=np.flatnonzero(np.r_[True,k[1:]!=k[:-1]]); e=np.r_[i[1:],len(k)]; T=[]
    for q in range(1,len(i)):
        for p in (h[i[q-1]:e[q-1]].max(),l[i[q-1]:e[q-1]].min()): T.append((p,i[q]+1,e[q]))
    out=[x for z in T for x in scan(z)]; E=pd.DataFrame(out,columns=['j','side','nt','r1','r2']); s(f'plus haut/bas de la {nm}',E); s('   1re touche',E[E.nt==0])
