import numpy as np,csv,sys,datetime as D
from zoneinfo import ZoneInfo
a=np.fromfile('../m1.bin').reshape(-1,5);T=a[:,0].astype(np.int64);O,H,L,C=a[:,1:].T
hr=np.unique(T//3600);P=ZoneInfo('Europe/Paris');off=np.array([int(D.datetime.fromtimestamp(h*3600,P).utcoffset().total_seconds()) for h in hr]);lt=T+off[np.searchsorted(hr,T//3600)]
day=lt//86400;mod=lt%86400//60;news={(D.date(int(x[:4]),int(x[4:6]),int(x[6:8]))-D.date(1970,1,1)).days for x in open('news.txt').read().split()}
# first bar index at/after 22:00 or next day
key=day*1440+mod
def sim(j,s,e,stop,tg):
    k=np.searchsorted(key,day[j]*1440+1320);lo=L[j:k];hi=H[j:k];R=abs(e-stop)
    st=(lo<=stop) if s>0 else (hi>=stop);tt=(hi>=tg) if s>0 else (lo<=tg);tt=tt.copy();tt[0]=False
    a1=st.argmax() if st.any() else 10**9;a2=tt.argmax() if tt.any() else 10**9
    if a1<=a2 and a1<10**9:
        op=O[j+a1];x=stop
        if (a1>0 or s*(op-e)<0) and s*(op-stop)<0:x=op
        q=j+a1;w='stop'
    elif a2<10**9:x=tg;q=j+a2;w='target'
    else:
        q=k if k<len(T) and day[k]==day[j] else k-1;x=O[q] if q==k else C[q];w='time'
    return (s*(x-e)-.35)/R,q,w
S=[{k:(v if k=='tag' else float(v)) for k,v in x.items()} for x in csv.DictReader(open('setups.csv'))]
def tgt(x,m):
    e,s=x['lim'],x['s'];R=abs(e-x['stop']);d=s*(x['tliq']-e)/R
    r={'primary':d if x['ttype'] and d<=4 else 4,'3R':3,'4R':4,'liq>=3R':d,'161.8':s*(x['t161']-e)/R,'261.8':s*(x['t261']-e)/R}[m]
    return e+s*R*r
kept=[];end=-1
for x in S:
    j=int(x['j'])
    if j<=end:continue
    x['r'],end,x['w']=sim(j,x['s'],x['lim'],x['stop'],tgt(x,'primary'));x['q']=end;kept.append(x)
def yr(x):return int(x['day'])//10000
wk=np.array([(day[int(x['j'])]+3)//7 for x in kept]);uw=np.unique(wk);rng=np.random.default_rng(1)
allw=np.arange(uw.min(),uw.max()+1)
def boot(r):
    s=np.array([r[wk==w].sum() for w in allw]);n=np.array([(wk==w).sum() for w in allw]);I=rng.integers(0,len(allw),(10000,len(allw)));b=s[I].sum(1)/n[I].sum(1);return np.percentile(b,[2.5,97.5])
r=np.array([x['r'] for x in kept]);y=np.array([yr(x) for x in kept])
print('setups',len(S),'kept',len(kept),'per week',len(kept)/len(allw));print('PRIMARY n',len(r),'mean %.4f total %.2f win%% %.1f'%(r.mean(),r.sum(),100*(r>0).mean()),'CI',boot(r).round(3))
g=(r+[.35/abs(x['lim']-x['stop']) for x in kept]);print('gross mean %.3f cost %.3f'%(g.mean(),g.mean()-r.mean()))
for k in(2024,2025,2026):print(k,(y==k).sum(),'mean %.3f total %.2f win %.1f'%(r[y==k].mean(),r[y==k].sum(),100*(r[y==k]>0).mean()))
import collections;print(collections.Counter(x['w'] for x in kept));eq=r.cumsum();print('maxDD %.1f'%(np.maximum.accumulate(np.r_[0,eq])-np.r_[0,eq]).max())
for m in('161.8','3R','4R','261.8','liq>=3R'):
    z=[sim(int(x['j']),x['s'],x['lim'],x['stop'],tgt(x,m)) for x in kept];q=np.array([v[0] for v in z]);ov=sum(kept[i+1]['j']<=z[i][1] for i in range(len(z)-1))
    print(m,'n',len(q),'mean %.3f total %.2f win %.1f'%(q.mean(),q.sum(),100*(q>0).mean()),'CI',boot(q).round(3),'overlaps',ov,[round(q[y==k].mean(),2) for k in(2024,2025,2026)])
# baseline
days=np.array([k for k in np.unique(day) if k not in news and (k+3)%7<5]);nd=400;B=np.zeros((nd,len(kept)))
for i,x in enumerate(kept):
    j=int(x['j']);s=x['s'];h=mod[j]//60;R=abs(x['lim']-x['stop']);dt=s*(tgt(x,'primary')-x['lim']);c=days[abs(days-day[j])<=56];pool=np.concatenate([np.arange(np.searchsorted(key,k*1440+h*60),np.searchsorted(key,k*1440+h*60+60)) for k in c])
    for d,jj in enumerate(rng.choice(pool,nd)):e=O[jj];B[d,i]=sim(jj,s,e,e-s*R,e+s*dt)[0]
b=B.mean(1);print('BASE mean %.3f 2.5/97.5 %s share of draws >= primary %.3f win %.1f'%(b.mean(),np.percentile(b,[2.5,97.5]).round(3),(b>=r.mean()).mean(),100*(B>0).mean()))
with open('trades.csv','w') as f:
    w=csv.writer(f);w.writerow('day side setup liq entry stop target r why'.split())
    for x in kept:w.writerow([int(x['day']),int(x['s']),int(x['setup']),int(x['ltype']),round(x['lim'],2),round(x['stop'],2),round(tgt(x,'primary'),2),round(x['r'],3),x['w']])
