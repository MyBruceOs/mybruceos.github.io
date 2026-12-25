# Méthode v3 : règles tirées des réponses de l'utilisateur (reponses.csv). Tout est calculé avec les données d'avant la minute d'entrée.
import numpy as np, pandas as pd, glob, sys, calend
M=np.fromfile('m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); COST=.35
U=pd.to_datetime(T,unit='s',utc=True); PA=U.tz_convert('Europe/Paris'); NY7=(U.tz_convert('America/New_York')+pd.Timedelta(hours=7)).tz_localize(None)
sec=lambda x:int(pd.Timestamp(x).timestamp())
def loc_(i): x=i.tz_localize(None); return np.asarray(x.values.astype('datetime64[s]').astype(np.int64))
LOC=loc_(PA)
def grp(k):
    k=np.asarray(k); s=np.r_[0,np.flatnonzero(k[1:]!=k[:-1])+1]; e=np.r_[s[1:],len(T)]
    return s,e,np.c_[M[s,1],np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]]
S7=np.asarray(NY7.values.astype('datetime64[s]').astype(np.int64)); TF=dict(D=grp(S7//86400),H4=grp(S7//14400),H1=grp(T//3600),M15=grp(T//900))
def piv(h,n): return [p for p in range(n,len(h)-n) if h[p]>h[p-n:p].max() and h[p]>=h[p+1:p+n+1].max()]
# état de structure sur les CLÔTURES (pas les mèches) : haussier dès qu'une clôture casse le dernier sommet confirmé, baissier dès qu'elle casse le dernier creux
def etat(k,n):
    s,e,b=TF[k]; c=b[:,3]; up,dn=set(piv(c,n)),set(piv(-c,n)); st=0; H=L=None; o=np.zeros(len(c),int)
    for i in range(len(c)):
        if i-n in up: H=c[i-n]
        if i-n in dn: L=c[i-n]
        if H is not None and c[i]>H: st=1; H=None
        elif L is not None and c[i]<L: st=-1; L=None
        o[i]=st
    return o
ST={k:etat(k,n) for k,n in (('D',2),('H4',3),('H1',3),('M15',3))}
def at(k,a): return int(np.searchsorted(TF[k][1],a,'right')-1) # dernière bougie terminée avant la minute a
PV={}
for k,n in (('H4',3),('H1',3),('H1',6),('M15',3)):
    s,e,b=TF[k]
    for sg in (1,-1):
        h=sg*(b[:,1] if sg>0 else b[:,2]); p=np.array(piv(h,n)); PV[k,n,sg]=(p,h[p]*sg,e[p+n],s[p])
def ext(i,j): return (M[i:j,2].max(),M[i:j,3].min()) if j-i>60 else None
def sess(a):
    base=LOC[a]//86400*86400; wd=(base//86400+3)%7; w=48 if wd==0 else 0; r=[]
    for nm,x,y in (('Asie',0,8),('Londres',8,14),('NY veille',-10-w,-2-w),('veille',-24-w,-w)):
        i,j=np.searchsorted(LOC,[base+x*3600,base+y*3600])
        if j<=a and (q:=ext(i,j)): r.append((nm,q[0],q[1],j))
    return r
def liq(a,d): # liquidités encore intactes à la minute a, dans le sens d : [(prix, nom)]
    o=[(q[1] if d>0 else q[2],q[0],q[3]) for q in sess(a)]
    for k,n,age in (('H4',3,60),('H1',3,20)):
        p,v,cf,s=PV[k,n,d]; m=(cf<=a)&(T[s]>T[a]-age*86400); o+=[(x,k,c) for x,c in zip(v[m],cf[m])]
    r=[]
    for x,n,c in o:
        z=M[c:a,2].max() if d>0 and c<a else M[c:a,3].min() if c<a else None
        if z is None or (z<x if d>0 else z>x): r.append((x,n))
    return r
def sweep(a,s,j,d,L): # le creux L (minutes s..j) a-t-il pris un creux intact avant s ?
    r=[]; 
    for x,n in liq(s,-d):
        if d*(L-x)<0: r.append((x,n))
    return r
def build(m):
    X=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob(f'dt{m}_*.pkl'))]).sort_values('m').drop_duplicates(['m','d']).reset_index(drop=True); R=[]
    for r in X.itertuples():
        d=int(r.d); m0=sec(r.m); i0,i1=np.searchsorted(T,[m0,m0+m*60]); w=np.flatnonzero((M[i0:i1,3]<=r.e+1e-9) if d>0 else (M[i0:i1,2]>=r.e-1e-9))
        if not len(w): continue
        a=i0+w[0]; e=d*min(d*r.e,d*M[a,1]); sl=r.L-d*.5; rk=d*(e-sl); H=d*(r.Hi-r.L)
        if rk<1.5: continue
        s,j=np.searchsorted(T,[sec(r.s),sec(r.j)]); hh=at('H4',a); b=TF['H4'][2][max(0,hh-119):hh+1]; hi,lo=max(b[:,1].max(),e),min(b[:,2].min(),e); pos=(e-lo)/(hi-lo); pos=pos if d>0 else 1-pos
        dd=at('D',a); mm=TF['D'][2][max(0,dd-19):dd+1]; ad=(mm[:,1]-mm[:,2]).mean(); etir=d*(e-mm[:,3].mean())/ad
        sw=sweep(a,s,j+m,d,r.L); lq=sorted([(d*(x-e)/rk,n) for x,n in liq(a,d) if d*(x-e)>0]); day=str(PA[a].date()); ev=[n for _,n in calend.EV.get(day,[])]
        R.append(dict(id=r.Index,cas=r.cas,d=d,m=r.m,a=a,e=e,sl=sl,R=rk,H=H,atr=r.atr,day=day,h=(LOC[a]%86400)/3600,D=d*ST['D'][at('D',a)],H4=d*ST['H4'][hh],H1=d*ST['H1'][at('H1',a)],M15=d*ST['M15'][at('M15',a)],trH1=int(r.tr)*d,pos=pos,etir=etir,sw=len(sw),swn=','.join(sorted({n for _,n in sw})),ligne=r.lsrc,zone=r.ztf,news=any(n in('CPI','Emploi (NFP)','Fed') for n in ev),lq=lq,L=r.L,Hi=r.Hi))
    return pd.DataFrame(R)
def tps(r): # objectifs en R
    f=lambda k:r.d*(r.L+k*(r.Hi-r.L)-r.e)/r.R; q=[x for x,_ in r.lq if x>=3]; l=q[0] if q else None
    return dict(f1618=f(1.618),r3=3.,r4=4.,f2618=f(2.618),liq34=l if l and l<=4.5 else 3. if l is None else 4.,liq=l if l else 4.)
def sim(r,tp):
    a=r.a; base=LOC[a]//86400*86400; b=np.searchsorted(LOC,base+22*3600)
    if b<=a: return np.nan,T[a]
    d=r.d; h=d*(M[a:b,2] if d>0 else M[a:b,3])-d*r.e; l=d*(M[a:b,3] if d>0 else M[a:b,2])-d*r.e; o=d*(M[a:b,1]-r.e); st=np.flatnonzero(l<=-r.R+1e-9); st=st[0] if len(st) else 10**9; g=h>=tp*r.R-1e-9; g[0]=False; g=np.flatnonzero(g); g=g[0] if len(g) else 10**9
    if st==g==10**9: return d*(M[b-1,4]-r.e)/r.R-COST/r.R,T[b-1]
    if st<=g: return (min(-r.R,o[st]) if st else -r.R)/r.R-COST/r.R,T[a+st]
    return tp-COST/r.R,T[a+g]
if __name__=='__main__':
    for m in (5,1): build(m).to_pickle(f'v3_{m}.pkl')
