"""Imbalance, retour non direct, liquidité interne, objectifs de liquidité. usage : ext.py ACTIF"""
import sys,os,json; os.chdir('/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo/pd'); a_=sys.argv[1]
import numpy as np,pandas as pd
M=np.fromfile(a_+'/m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); N=len(T); U=pd.to_datetime(T,unit='s',utc=True); C=json.load(open('cost.json'))[a_]['cost']
lo=lambda z:np.asarray(U.tz_convert(z).tz_localize(None).values.astype('datetime64[s]').astype(np.int64)); PA=lo('Europe/Paris'); NY=lo('America/New_York')+7*3600; h=(PA%86400)/3600; dp=PA//86400
def grp(k):
    s=np.r_[0,np.flatnonzero(k[1:]!=k[:-1])+1]; e=np.r_[s[1:],N]; return s,e
def piv(h,n):
    r=pd.Series(h); return np.flatnonzero((h>r.rolling(n).max().shift(1).values)&(h>=r[::-1].rolling(n).max().shift(1).values[::-1]))
s5,e5=grp(T//300); D=grp(NY//86400); W=grp((NY//86400+3)//7); ds,de=grp(dp)
X=pd.read_pickle(f'lbv6_{a_}.pkl'); X=X[(X.m==1)&(X.jour>='2024')&~X.news&(X.c<=.15)&X.r1.notna()].reset_index(drop=True); out=[]
S={}
for d in(-1,1):
    H=M[:,2] if d<0 else -M[:,3]; L=M[:,3] if d<0 else -M[:,2]; S[d]=(H,L,piv(-np.minimum.reduceat(L,s5),6),np.minimum.reduceat(L,s5))
for r in X.itertuples():
    H,L,P5,l5=S[r.d]; w,b=r.a,r.b; sg=-r.d; E=sg*r.ext; x=sg*r.e; ex=r.t-5+int(np.argmax(H[max(r.t-5,0):b])) if r.t>=5 else r.t
    ex=max(r.t-5,0)+int(np.argmax(H[max(r.t-5,0):b])); q=np.arange(ex+1,min(b,w-1)); fv=(L[q-1]-H[q+1]).max() if len(q) else 0
    lw=ex+int(np.argmin(L[ex:w])) if w>ex else ex; ind=False
    for i in range(lw+1,w-2):
        if H[i]<x and H[i]>=H[i-1] and H[i]>=H[max(lw,i-2):i].max() and H[i]>H[i+1] and H[i]>H[i+2]: ind=True; break
    g=max(0,np.searchsorted(T,T[r.p]-86400)); inte=H[g:r.p].max()>E if r.p>g else False
    fin=L[ex:w].min(); k5=np.searchsorted(e5,w,'right')-1; c=P5[(P5>=k5-576)&(P5+6<=k5)][::-1]; lv=[]; mn=1e18
    j=k5; run=L[s5[k5]:w].min() if w>s5[k5] else 1e18; run=min(run,fin)
    for p in c:
        run=min(run,l5[p+1:j+1].min()) if j>p else run; j=p
        if l5[p]<run: lv.append(l5[p]); run=l5[p]
        if len(lv)>=2: break
    ey=[]; z=np.searchsorted(ds,w,'right')-1; dd=slice(ds[z],w); hh=h[dd]
    ld=L[dd]
    for m,ap in((hh<8,hh>=8),((hh>=8)&(hh<15.5),hh>=15.5)):   # niveau de session non encore repris
        if m.any() and (not ap.any() or ld[ap].min()>=ld[m].min()): ey.append(ld[m].min())
    for(s,e) in(D,W):
        i=np.searchsorted(s,w,'right')-2
        if i>=0 and (w<=e[i] or L[e[i]:w].min()>=L[s[i]:e[i]].min()): ey.append(L[s[i]:e[i]].min())
    ey=[v for v in ey if v<fin-1e-9]
    n=np.searchsorted(PA,PA[w]//86400*86400+22*3600); y=[]; hi=x-L[w:n]; sl=np.flatnonzero(H[w:n]>=E+.5-1e-9); sl=sl[0] if len(sl) else 1<<30
    for tg in(lv[0] if lv else None,lv[1] if len(lv)>1 else None,max(ey) if ey else None):
        if tg is None: y+=[np.nan,w,np.nan]; continue
        rr=(x-tg)/r.R; o=hi>=x-tg-1e-9
        if len(o): o[0]=False
        o=np.flatnonzero(o); o=o[0] if len(o) else 1<<30
        y+=[-1-r.c,w+sl,rr] if sl<=o and sl<1<<30 else [rr-r.c,w+o,rr] if o<1<<30 else [(x-sg*M[n-1,4])/r.R-r.c,n-1,rr]
    out.append((fv/r.atr,ind,inte,*y))
X[['fv','ind','inte','rL1','xL1','qL1','rL2','xL2','qL2','rEX','xEX','qEX']]=out; X.to_pickle(f'ext_{a_}.pkl'); print(a_,len(X),'imbalance',(X.fv>=.05).mean().round(2),'non direct',X.ind.astype(bool).mean().round(2),'interne',X.inte.astype(bool).mean().round(2),'RR L1/L2/EXT',X.qL1.astype(float).median().round(1),X.qL2.astype(float).median().round(1),X.qEX.astype(float).median().round(1))
