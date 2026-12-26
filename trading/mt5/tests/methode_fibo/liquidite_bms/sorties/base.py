"""Sortie des trades de l'Or 3R : chemin bougie par bougie, en R. Stop vérifié avant l'objectif, stop déplacé à partir de la bougie suivante."""
import json,numpy as np,pandas as pd,datetime as D
from zoneinfo import ZoneInfo
S='/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/'
P=ZoneInfo('Europe/Paris'); M=np.fromfile(S+'fibo/pd/XAUUSD/m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); COUT=.35
FER={'2024-01-15','2024-02-19','2024-05-27','2024-06-19','2024-07-04','2024-09-02','2024-11-28','2024-11-29','2024-12-24','2025-01-20','2025-02-17','2025-05-26','2025-06-19','2025-07-04','2025-09-01','2025-11-27','2025-11-28','2025-12-24','2026-01-19','2026-02-16','2026-05-25','2026-06-19','2026-07-03','2026-09-07','2026-11-26','2026-11-27','2026-12-24'}
def chemin(t,e,sl,d):
    k=int(np.searchsorted(T,t)); j=D.datetime.fromtimestamp(t,P); h=(18,45) if j.strftime('%Y-%m-%d') in FER else (22,0)
    f=int(np.searchsorted(T,int(j.replace(hour=h[0],minute=h[1],second=0).timestamp()))); R=abs(e-sl); b=M[k:f]
    o=d*(b[:,1]-e)/R; hi=d*((b[:,2] if d>0 else b[:,3])-e)/R; lo=d*((b[:,3] if d>0 else b[:,2])-e)/R; c=d*(b[:,4]-e)/R; o[0]=0; hi[0]=min(hi[0],0) if len(hi) else 0
    return dict(t=t,j=j.strftime('%Y-%m-%d'),y=j.year,R=R,c_=COUT/R,o=o,hi=hi,lo=lo,c=c,n=len(b),d=d)
def sortie(p,tp=3.,stop=None,part=None):
    """stop(m) -> niveau du stop en R selon le plus haut atteint m (bougies finies) ; part=(niveau, fraction)"""
    s=-1.; m=0.; g=0.; q=1.; o,hi,lo=p['o'],p['hi'],p['lo']
    for i in range(p['n']):
        if lo[i]<=s+1e-9: return g+q*min(s,o[i] if i else s),i
        if part and q==1. and hi[i]>=part[0]-1e-9: g=part[1]*part[0]; q=1-part[1]
        if tp and hi[i]>=tp-1e-9: return g+q*max(tp,o[i] if o[i]>tp else tp),i
        if hi[i]>m:
            m=hi[i]
            if stop: s=max(s,stop(m))
    return g+q*p['c'][-1],p['n']-1
O=[chemin(t,e,sl,d) for t,j,r,x,e,sl,d in json.load(open(S+'dk120/o3.json'))]
def bilan(P_,**k):
    r=np.array([sortie(p,**k)[0]-p['c_'] for p in P_]); return r
def stats(P_,r):
    y=np.array([p['y'] for p in P_]); e=np.r_[0,np.cumsum(r)]; dd=(e-np.maximum.accumulate(e)).min(); l=m=0
    for v in r: l=l+1 if v<-.3 else 0; m=max(m,l)
    return dict(tot=r.sum(),y=[r[y==a].sum() for a in(2024,2025,2026)],win=100*(r>.1).mean(),dd=dd,ls=m)
def ligne(n,P_,r):
    s=stats(P_,r); return f"{n:44s} {s['tot']:+6.1f} | "+' '.join(f'{v:+6.1f}' for v in s['y'])+f" | gagn {s['win']:3.0f}% dd {s['dd']:6.1f} série {s['ls']}"
