"""Contexte sans trendline : tendance (régression), repli, zones H4 / H1. usage : tend.py TAG ACTIF"""
import sys,os; os.chdir('/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo/pd'); tag,a_=sys.argv[1:3]
import numpy as np,pandas as pd
M=np.fromfile(a_+'/m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); N=len(T)
def grp(k):
    s=np.r_[0,np.flatnonzero(k[1:]!=k[:-1])+1]; e=np.r_[s[1:],N]; return s,e,np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]
def piv(h,n):
    r=pd.Series(h); return np.flatnonzero((h>r.rolling(n).max().shift(1).values)&(h>=r[::-1].rolling(n).max().shift(1).values[::-1]))
def reg(c,n):
    x=np.arange(n)-(n-1)/2; sx=(x*x).sum(); W=np.lib.stride_tricks.sliding_window_view(c,n); b=(W@x)/sx; v=W.var(1)*n; r=np.where(v>0,b*b*sx/np.maximum(v,1e-12),0); p=np.full(n-1,0.); return np.r_[p,np.sign(b)*r]
B1=grp(T//3600); B4=grp((T+7200)//14400); B5=grp(T//300); r120=reg(B1[4],120); r48=reg(B1[4],48); r5=reg(B5[4],48)
Z=[]
for (s,e,h,l,c),mx in((B4,360),(B1,480)):
    at=pd.Series(h-l).rolling(14).mean().values; i=np.r_[piv(h,6),piv(-l,6)]; v=np.r_[h[piv(h,6)],l[piv(-l,6)]]; o=np.argsort(i); Z.append((e,at,i[o],v[o],mx))
for t in('','T'):
    f=f'lb{tag}{t}_{a_}.pkl'; X=pd.read_pickle(f); o=[]
    for r in X.itertuples():
        b=r.b; k=np.searchsorted(B1[1],b,'right')-1; k5=np.searchsorted(B5[1],r.t,'right')-1; z=[]
        for e,at,i,v,mx in Z:
            j=np.searchsorted(e,b,'right')-1; g=slice(np.searchsorted(i,j-mx),np.searchsorted(i,j-6,'right')); q=v[g]; z.append(bool(len(q) and np.abs(q-r.ext).min()<=.25*at[j]))
        o.append((r.d*r120[k],r.d*r48[k],-r.d*r5[k5],*z))
    X[['T5','T2','rep','zH4','zH1']]=o; X.to_pickle(f)
