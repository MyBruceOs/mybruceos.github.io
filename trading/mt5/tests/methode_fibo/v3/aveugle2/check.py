from lib import *
T=np.loadtxt('trades.csv',delimiter=',');z=0
for r in T:
    i=int(np.searchsorted(t,r[0]));s,e,st,rk,tg=r[1:6];assert R[i,3]<=e+1e-3 if s>0 else R[i,2]>=e-1e-3
    d=pd[i];day=[j for j in range(i,min(i+1500,n)) if pd[j]==d];ex=None
    for j in day:
        _,o,h,l,c=R[j]
        if j>i and pm[j]>=1320: ex=o;break
        if (l<=st if s>0 else h>=st): ex=st if j==i else (min(o,st) if s>0 else max(o,st));break
        if j>i and (h>=tg if s>0 else l<=tg): ex=tg;break
    if ex is None:ex=R[day[-1],4]
    z=max(z,abs((s*(ex-e)-.35)/rk-r[7]))
x=np.sort(T[:,7]);print('max diff',z,'top5',x[-5:],'sum without top5',x[:-5].sum(),'fill hours',np.bincount(pm[np.searchsorted(t,T[:,0])]//60),'median hold')
