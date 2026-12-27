"""Or 3R (Desk Key 1.20) : que faire quand le trade est à +1,5R ? Objectifs, stop à l'entrée, stops suiveurs, moitié sortie.
Demande XAUUSD/m1.bin (UTC, o, h, l, c) et ext_XAUUSD.pkl dans PD, produits par lb.py, tend.py et ext.py avec
NL=8 AG=15 NS=3 BR=180 AT=150 OV=1 TAG=v6 (réglages de Desk Key 1.20).   usage : PD=dossier gestion_or3.py"""
import os,sys,datetime as D,numpy as np,pandas as pd
from zoneinfo import ZoneInfo
PD=os.environ['PD']; NYZ=ZoneInfo('America/New_York'); PAZ=ZoneInfo('Europe/Paris'); FIN='2026-11-25'; REF=('fixe',0,0,3); INF=1e9
M=np.fromfile(PD+'/XAUUSD/m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64)
ts=lambda z,y,m,d,h,mi:int(D.datetime(y,m,d,h,mi,tzinfo=z).timestamp())
def ferie(y,m,d):   # FerieUS de Desk Key : l'or ferme plus tôt
    j=D.date(y,m,d).isoweekday(); n=(d-1)//7+1
    return (j==1 and ((m==1 and n==3) or (m==2 and n==3) or (m==5 and d>24) or (m==9 and n==1))) or (m==11 and ((j==4 and n==4) or (j==5 and 23<=d<=29))) or (m==6 and (d==19 or (d==18 and j==5) or (d==20 and j==1))) or (m==7 and (d==4 or (d==3 and j==5) or (d==5 and j==1))) or (m==12 and d==24)
def signaux():
    X=pd.read_pickle(PD+'/ext_XAUUSD.pkl'); X=X[(X.T5>=.4)&(X.hny>=8.5)&(X.hny<14)&(X.jour<=FIN)].copy(); fin=[]; gar=[]
    for j,h in zip(X.jour,X.hny):
        y,m,d=map(int,j.split('-')); f=ferie(y,m,d); gar.append(not f or h<12)
        fin.append(ts(NYZ,y,m,d,12,45) if f else min(ts(PAZ,y,m,d,22,0),ts(NYZ,y,m,d,16,55)))
    X['fin']=np.searchsorted(T,fin); X=X[np.array(gar)].sort_values(['a','R']); X['ok']=(X.fv.astype(float)>=.05)&X.ind.astype(bool)
    X['prem']=~X.duplicated('jour'); return X.reset_index(drop=True)
# une gestion = (famille, déclenchement, niveau ou distance, objectif) ; INF = pas d'objectif, sortie à l'heure
def grille():
    G=[('fixe',0,0,t) for t in(2,2.5,3,3.5,4,5,6,INF)]; O=(3,4,5,INF)
    G+=[('stop',d,0,t) for d in(1,1.5,2) for t in O]                             # stop à l'entrée
    G+=[('stop',d,n,t) for n in(.5,1) for d in(1.5,2) for t in O]                # stop à +0,5R ou +1R
    G+=[('suiv',d,x,t) for x in(1,1.5,2) for d in(1,1.5,2) for t in O]           # suiveur à x R du plus haut
    G+=[('creux',1.5,m,t) for m in(1,5) for t in(4,5,INF)]                       # suiveur sous le dernier creux M1 / M5
    G+=[('moitie',d,0,t) for d in(1.5,2,3) for t in(4,5)]; return G              # moitié sortie, reste à l'entrée
f_=lambda x:('%g'%x).replace('.',',')
def nom(g):
    k,d,n,t=g; o='sans objectif' if t==INF else f'objectif {f_(t)}R'
    return {'fixe':f'stop fixe, {o}','stop':f"stop à {'l’entrée' if n==0 else '+'+f_(n)+'R'} dès +{f_(d)}R, {o}",'suiv':f'suiveur à {f_(n)}R dès +{f_(d)}R, {o}','creux':f'suiveur sous creux M{n:g} dès +{f_(d)}R, {o}','moitie':f'moitié à +{f_(d)}R, reste à l’entrée, {o}'}[k]
class Tr:   # bougies d'un trade, vues comme un achat et en R depuis l'entrée
    def __init__(s,r):
        a,b=int(r.a),int(r.fin); d=r.d; q=(M[a:b,1:5]-r.e)*d/r.R; s.o=q[:,0].tolist(); s.c=q[:,3].tolist()
        s.h=(q[:,1] if d>0 else q[:,2]).tolist(); s.l=(q[:,2] if d>0 else q[:,1]).tolist(); s.t=T[a:b]; s.buf=.5/r.R; s.cout=r.c; s.cr={}
    def creux(s,m):   # bougie -> creux confirmé à la fin de cette bougie (3 bougies M1 ou 2 bougies M5 de chaque côté, après l'entrée)
        if m in s.cr: return s.cr[m]
        out={}; k=s.t//(60*m); i0=np.r_[0,np.flatnonzero(np.diff(k))+1]; i1=np.r_[i0[1:],len(k)]; lo=[min(s.l[x:y]) for x,y in zip(i0,i1)]; n=3 if m==1 else 2
        for i in range(n,len(lo)-n):
            if all(lo[i]<lo[i-j] and lo[i]<=lo[i+j] for j in range(1,n+1)): out[int(i1[i+n])-1]=lo[i]
        s.cr[m]=out; return out
def simu(x,g,saut=True):
    """résultat brut en R et bougie de sortie. Stop d'abord ; un nouveau stop agit à la bougie suivante ; rien ne se déclenche sur la bougie d'entrée."""
    k,d,n,t=g; S=-1.; pic=0.; o,h,l=x.o,x.h,x.l; pris=None; cr=x.creux(n) if k=='creux' else None; bas=None
    if l[0]<=S+1e-9: return -1.,0
    for j in range(1,len(h)):
        if l[j]<=S+1e-9:
            v=min(S,o[j]) if saut else S; return (v if pris is None else (pris+v)/2),j
        if h[j]>=t-1e-9: return (t if pris is None else (pris+t)/2),j
        if h[j]>pic: pic=h[j]
        if cr is not None and j in cr: bas=cr[j]
        if k=='fixe' or pic<d-1e-9: continue
        if k=='stop': S=max(S,n)
        elif k=='suiv': S=max(S,pic-n)
        elif k=='creux':
            if bas is not None: S=max(S,bas-x.buf)
        elif pris is None: pris=float(d); S=max(S,0.)
    v=x.c[-1]; return (v if pris is None else (pris+v)/2),len(h)-1
def baisse(v): c=np.r_[0,np.cumsum(v)]; return (np.maximum.accumulate(c)-c).max()
def serie(v):
    a=m=0
    for r in v: a=a+1 if r<0 else 0; m=max(m,a)
    return m
def sansdoublon(Q,TR):   # signaux qui ne se chevauchent pas (sortie du réglage de référence)
    g=[]; b=-1
    for i,r in Q.iterrows():
        if r.a>b: g.append(i); b=r.a+simu(TR[i],REF)[1]
    return Q.loc[g]
def charge():
    X=signaux(); TR={i:Tr(r) for i,r in X.iterrows() if r.fin>r.a+1}; X=X.loc[list(TR)]; P=X[X.prem&X.ok]
    occ=np.zeros(len(T),bool)
    for i,r in P.iterrows(): occ[int(r.a):int(r.a)+simu(TR[i],REF)[1]+1]=True
    return X,TR,P,sansdoublon(X[~X.index.isin(P.index)&~occ[X.a.astype(int)]],TR)
AN=('2024','2025','2026')
def table(Q,TR,G,saut=True): return pd.DataFrame({g:[simu(TR[i],g,saut)[0]-TR[i].cout for i in Q.index] for g in G},index=Q.index)
if __name__=='__main__':
    X,TR,P,Z=charge(); G=grille(); y=P.jour.str[:4]; v=table(P,TR,[REF],False)[REF]
    print('REFERENCE',len(P),'trades, gagnants %.1f%%'%(100*(v>0).mean()),'total %.1f'%v.sum(),[round(v[y==a].sum(),1) for a in AN],'baisse %.1f'%baisse(v.values),'serie',serie(v),'| autres signaux',len(Z),'dont jours sans trade',(~Z.jour.isin(P.jour)).sum())
    A=table(P,TR,G); B=table(Z,TR,G); yz=Z.jour.str[:4]; R=A[REF]; L=[]
    for g in G: L.append((nom(g),A[g].sum(),*[A[g][y==a].sum() for a in AN],100*(A[g]>0).mean(),baisse(A[g].values),serie(A[g]),*[(A[g]-R)[y==a].sum() for a in AN],B[g].sum(),(B[g]-B[REF]).sum()))
    W=pd.DataFrame(L,columns='gestion total 2024 2025 2026 gagnants baisse serie d24 d25 d26 autres d_autres'.split()); W['les3']=(W[['d24','d25','d26']]>0).all(axis=1)
    pd.set_option('display.width',250,'display.max_rows',200,'display.max_colwidth',60); print(W.round(1).to_string()); W.to_csv(PD+'/gestion_or3.csv',index=False)
