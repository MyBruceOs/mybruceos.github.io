# Le prix réagit-il sur les niveaux H4 ? Touche au niveau -> +1 ATR H1 (rebond) avant -1 ATR (cassure) ? Témoin : mêmes niveaux décalés.
import numpy as np,pandas as pd,sys
from multiprocessing import Pool
B=np.fromfile('m1.bin').reshape(-1,5); t,o,h,l,c=B.T
NY=pd.to_datetime(t,unit='s',utc=True).tz_convert('America/New_York'); srv=(NY.tz_localize(None).values.astype('datetime64[s]').astype(np.int64)+7*3600)
def agg(s):
    k=srv//s; i=np.flatnonzero(np.r_[True,k[1:]!=k[:-1]]); e=np.r_[i[1:],len(k)]
    return i,e,np.maximum.reduceat(h,i),np.minimum.reduceat(l,i),c[e-1]
hi,he,hh,hl,hc=agg(3600); a1=pd.Series(hh-hl).rolling(14).mean().values; ih=np.searchsorted(hi,np.arange(len(t)),'right')-2; ATR=np.where(ih>=14,a1[np.maximum(ih,0)],np.nan)
def piv(s,n=3):
    i,e,H,L,C=agg(s); out=[]
    for p in range(n,len(H)-n):
        if H[p]>H[p-n:p].max() and H[p]>=H[p+1:p+n+1].max(): out.append((H[p],1,i[p],e[p+n]-1,(H[p]-L[p+1:p+n+1].min())))
        if L[p]<L[p-n:p].min() and L[p]<=L[p+1:p+n+1].min(): out.append((L[p],-1,i[p],e[p+n]-1,(H[p+1:p+n+1].max()-L[p])))
    return pd.DataFrame(out,columns=['p','typ','i','conf','reac'])
P4=piv(14400); PD=piv(86400,2)
def scan(a):
    p,i0,i1=a; ev=[]; arm=False; i=i0
    hs,ls,at=h[i0:i1],l[i0:i1],ATR[i0:i1]; far=np.where(ls>p+at,1,np.where(hs<p-at,-1,0)); inside=(ls<=p)&(hs>=p)
    k=0;n=len(hs)
    fi=np.flatnonzero(far); ti=np.flatnonzero(inside)
    while True:
        q=np.searchsorted(fi,k)
        if q>=len(fi): break
        f=fi[q]; w=np.searchsorted(ti,f)
        if w>=len(ti): break
        j=ti[w]; g=np.searchsorted(fi,j)-1; side=far[fi[g]]; A=at[j]
        # suite
        r=[]
        hz=h[i0+j:i0+j+4320]; lz=l[i0+j:i0+j+4320]
        for m in (1,2):
            up=hz>=p+(m if side>0 else 1)*A; dn=lz<=p-(1 if side>0 else m)*A; good,bad=(up,dn) if side>0 else (dn,up); good=good.copy(); good[0]=False
            x=good.argmax() if good.any() else 10**9; y=bad.argmax() if bad.any() else 10**9
            r.append(np.nan if x==y==10**9 else float(x<y))
        ev.append((i0+j,side,len(ev),r[0],r[1])); k=j+1
    return ev
def run(L,off=None):
    T=[(r.p+(off[z] if off is not None else 0),int(r.conf)+1,int(np.searchsorted(t,t[int(r.conf)]+60*86400))) for z,r in enumerate(L.itertuples())]
    with Pool(4) as po: E=po.map(scan,T,chunksize=20)
    out=[]
    for z,e in enumerate(E):
        for x in e: out.append((z,T[z][0])+x)
    return pd.DataFrame(out,columns=['z','p','j','side','nt','r1','r2'])
if __name__=='__main__':
    P4=P4[t[P4.conf]>=t[0]+20*86400].reset_index(drop=True); rng=np.random.default_rng(1)
    E=run(P4); E['reac']=(P4.reac.values/ATR[P4.conf.values])[E.z]; E['typ']=P4.typ.values[E.z]; E['age']=(t[E.j]-t[P4.i.values[E.z]])/86400
    # confluence : autres pivots H4 confirmés avant la touche à moins de 0,5 ATR, dans les 60 jours
    pp,pc,pi=P4.p.values,P4.conf.values,P4.i.values; dp,dc=PD.p.values,PD.conf.values
    A=ATR[E.j]; nb=[];nd=[]
    for z,j,p,a in zip(E.z,E.j,E.p,A):
        m=(np.abs(pp-p)<=.5*a)&(pc<j)&(t[pi]>t[j]-60*86400); nb.append(m.sum()); nd.append(((np.abs(dp-p)<=.5*a)&(dc<j)).any())
    E['nb']=nb;E['nd']=nd
    Pl=[]
    for s in range(6): off=rng.uniform(1,4,len(P4))*rng.choice([-1,1],len(P4))*ATR[P4.conf.values]; Pl.append(run(P4,off))
    Pl=pd.concat(Pl); E.to_pickle('ev.pkl'); Pl.to_pickle('pl.pkl')
    yr=lambda x:pd.to_datetime(t[x.j],unit='s').year
    def s(n,x): 
        y=yr(x); print(f'{n:42s} {len(x):6d}  rebond {100*x.r1.mean():.1f}%  2 ATR avant -1 : {100*x.r2.mean():.1f}% |',' '.join(f'{100*x.r1[y==k].mean():.0f}%' for k in (2024,2025,2026)))
    s('TÉMOIN niveaux au hasard',Pl); s('tous les niveaux H4',E); s('1re touche',E[E.nt==0]); s('2e',E[E.nt==1]); s('3e et +',E[E.nt>=2])
    for a in (1,2,3,4,6): s(f'{a} pivots ou plus au même prix',E[E.nb>=a])
    s('niveau aussi Daily',E[E.nd]); s('grosse réaction (>4 ATR)',E[E.reac>4]); s('grosse réaction, 1re touche',E[(E.reac>4)&(E.nt==0)]); s('moins de 5 jours',E[E.age<5]); s('plus de 20 jours',E[E.age>20])
    s('même rôle (support reste support)',E[E.typ==-E.side]); s('rôle inversé',E[E.typ==E.side])
    m=pd.to_datetime(t[E.j],unit='s',utc=True).tz_convert('Europe/Paris').hour; s('8h-20h',E[(m>=8)&(m<20)])
    # combien de niveaux autour du prix ?
    J=np.arange(len(t)//10,len(t),1500); print('part du temps où un niveau H4 est à moins de 0,5 ATR :',np.mean([((np.abs(pp-c[j])<=.5*ATR[j])&(pc<j)&(t[pi]>t[j]-60*86400)).any() for j in J]).round(2),' nb moyen de niveaux actifs',np.mean([((pc<j)&(t[pi]>t[j]-60*86400)).sum() for j in J]).round(0))
