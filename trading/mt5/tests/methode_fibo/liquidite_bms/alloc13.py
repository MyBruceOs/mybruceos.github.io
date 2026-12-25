"""Report de gains FTMO (Reward Rollover) dans l'ordre réel des séances : toutes les dates de départ, puis mois par mois depuis janvier 2024"""
from alloc7 import *
def dep(a):
    e,r,rep=a; DD=[str(x) for x in DAY]; T=sum(x<'2026-11-28' for x in DD); tb=table('OM1',e,4.8); kw=dict(BASE,rf=r,rep=rep)
    o=[]
    for H,h in((252,(6,12)),(504,(6,12,24))):
        idx=np.stack([np.arange(s,s+H) for s in np.arange(0,T-H)]); o.append(multi(idx,tb,horizons=h,**kw))
    return a,o
if __name__=='__main__':
    for e in(1,.5): table('OM1',e,4.8)
    with Pool(4) as po: D=po.map(dep,[(e,r,c) for e in(1,.5) for r in(1,1.25,1.35,1.5,1.75) for c in(0,3,5,8,10)])
    for (e,r,c),(a,b) in D: print(f"avantage {e} risque {r} report {c:2d} % | 400k 6m {a['p6']:.0f} | net12 {a['m12']:.0f} (pire 1/10 {a['d12']:.0f}) | net24 {b['m24']:.0f} ({b['d24']:.0f}) | perdus/an {b['perdus']:.1f} | à sec {b['mort']:.1f}")
    for e in(1,.5):
        for c in(0,5):
            R,mois,cum=replay('OM1',4.8,e,rf=1.35,rep=c); z=np.array([x[0] for x in cum]); y={a:i for i,a in enumerate(mois)}; f=[z[y['2024-12']],z[y['2025-12']],z[-1]]
            print('depuis janvier 2024, avantage',e,'report',c,[round(v/1000) for v in (f[0],f[1]-f[0],f[2]-f[1],f[2])],'perdus',cum[-1][1],'challenges',cum[-1][2])
