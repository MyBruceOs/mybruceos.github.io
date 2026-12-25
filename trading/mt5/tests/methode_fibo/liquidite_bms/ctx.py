import sys,os; os.chdir('/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo/pd'); a_=sys.argv[1]
import numpy as np,pandas as pd
M=np.fromfile(a_+'/m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); N=len(T); U=pd.to_datetime(T,unit='s',utc=True)
lo=lambda z:np.asarray(U.tz_convert(z).tz_localize(None).values.astype('datetime64[s]').astype(np.int64)); PA=lo('Europe/Paris'); NY=lo('America/New_York')+7*3600
def grp(k):
    s=np.r_[0,np.flatnonzero(k[1:]!=k[:-1])+1]; e=np.r_[s[1:],N]; return s,e,np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]
def piv(h,n):
    r=pd.Series(h); return np.flatnonzero((h>r.rolling(n).max().shift(1).values)&(h>=r[::-1].rolling(n).max().shift(1).values[::-1]))
D=NY//86400; Wk=(D+3)//7; Mo=pd.to_datetime(D*86400,unit='s'); Mo=np.asarray(Mo.year*12+Mo.month); G=[grp(k) for k in(D,Wk,Mo)]; h=(PA%86400)/3600
as_=pd.DataFrame(dict(d=PA//86400,h=M[:,2],l=M[:,3]))[h<7].groupby('d').agg(h=('h','max'),l=('l','min'))
s5,e5,h5,l5,c5=grp(T//900); PV={-1:piv(h5,8),1:piv(-l5,8)}
for t in('','T'):
    X=pd.read_pickle(f'lb{t}_{a_}.pkl'); li=[]; nv=[]
    for r in X.itertuples():
        b=r.b-1; L=[]
        for s,e,hh,ll,_ in G:
            j=np.searchsorted(s,b,'right')-2
            if j>=0: L+=[hh[j],ll[j]]
        p=PA[b]//86400
        if p in as_.index and h[b]>=7: L+=[as_.h[p],as_.l[p]]
        nv.append(min((abs(x-r.ext) for x in L),default=9e9)<=.25*r.atr)
        sg=-r.d; z=h5*1. if r.d<0 else -l5; c=sg*c5; j=np.searchsorted(s5,r.t,'right')-1; P=PV[r.d]; P=P[(P>j-480)&(P+8<j-12)]; ok=False
        for y in range(len(P)-1,0,-1):
            for x in range(y-1,-1,-1):
                if P[y]-P[x]<24: continue
                g=(z[P[y]]-z[P[x]])/(P[y]-P[x]); 
                if abs(z[P[y]]+g*(j-P[y])-sg*r.ext)>.25*r.atr: continue
                q=np.arange(P[x]+1,j)
                if (c[q]<=z[P[x]]+g*(q-P[x])+.1*r.atr).all(): ok=True; break
            if ok: break
        li.append(ok)
    X['ligne']=li; X['lvl']=nv; X.to_pickle(f'lb{t}_{a_}.pkl')
