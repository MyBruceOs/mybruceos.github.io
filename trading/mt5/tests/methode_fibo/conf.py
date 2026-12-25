# Setups >= 3 ATR (niveau + tendance H1) : après le contact du 50 %, attendre un BOS en M1 / M5 / M15 (clôture au-delà du dernier sommet confirmé, 2 bougies de chaque côté)
from ab import *
import numpy as np
M=np.fromfile('m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64)
import pandas as pd
def tf(m):
    if m==1: return T,M[:,1:],T+60
    k=T//(m*60); s=np.r_[0,np.flatnonzero(np.diff(k))+1]; e=np.r_[s[1:],len(T)]; return k[s]*m*60,np.c_[M[s,1],np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]],(k[s]+1)*m*60
par=lambda t:pd.to_datetime(t,unit='s',utc=True).tz_convert('Europe/Paris')
TF={m:tf(m) for m in (1,5,15)}
def run(x,m,stop):
    tb,B,cl=TF[m]; o=[]
    for r in x.itertuples():
        d=r.d; hi=B[:,1] if d>0 else -B[:,2]; lo=B[:,2] if d>0 else -B[:,1]; c=d*B[:,3]; L=d*r.L
        i=np.searchsorted(tb,r.t,'right')-1; dayp=par(r.t).normalize(); lim=(dayp+pd.Timedelta(hours=20)).timestamp(); end=(dayp+pd.Timedelta(hours=22)).timestamp(); j0=np.searchsorted(T,r.t); ref=None; mn=1e18
        # dernier sommet déjà confirmé à la clôture de la bougie j : pivot p<=j-2
        fill=None
        for j in range(i,min(i+2000,len(c))):
            if cl[j]>lim: break
            mn=min(mn,lo[j]) if j>i else min(mn,lo[j])
            if lo[j]<=L: break
            p=j-2 if j>=2 else 0
            while p>max(3,j-120) and not (hi[p]>hi[p-1] and hi[p]>hi[p-2] and hi[p]>=hi[p+1] and hi[p]>=hi[p+2]): p-=1
            if j>=i and c[j]>hi[p] and c[j-1]<=hi[p]: fill=j; break
        if fill is None: continue
        e=c[fill]; sl=L-.5 if stop=='0%' else mn-.5; R=e-sl
        if R<1.5: continue
        a=np.searchsorted(T,cl[fill]); b=np.searchsorted(T,end); 
        if b<=a: continue
        h_=(M[a:b,2] if d>0 else -M[a:b,3]); l_=(M[a:b,3] if d>0 else -M[a:b,2]); op=d*M[a:b,1]; tp=e+3*R; s=np.flatnonzero(l_<=sl); g_=np.flatnonzero(h_>=tp); s=s[0] if len(s) else 10**9; q=g_[0] if len(g_) else 10**9
        if s==q==10**9: rr=(d*M[b-1,4]-e)/R; xt=T[b-1]
        elif s<=q: rr=(min(sl,op[s])-e)/R; xt=T[a+s]
        else: rr=3.; xt=T[a+q]
        o.append((cl[fill],xt,rr-.35/R,r.day,R))
    return pd.DataFrame(o,columns=['t','x3','r3','day','R']).sort_values('t')
if __name__=='__main__':
    TF={m:tf(m) for m in (1,5,15)}
    for K in (2,3):
        x=g(1,K,0); x=x[LV(x)&(x.tr1==1)]; print(ln(f'K{K} pile à 50 %, sans confirmation',x,'3')); print(ln(f'K{K} idem + tendance H4 alignée',x[x.tr4==1],'3')); print(ln(f'K{K} idem, H4 pas alignée',x[x.tr4!=1],'3'))
        for m in (1,5,15):
            for st in ('0%','repli'): q=run(x,m,st); print(ln(f'K{K} BOS M{m}, stop derrière {st}',q,'3'),f'risque {q.R.median():.1f}$')
