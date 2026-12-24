# Backtest de la méthode v2. Entrées : pile à 50 %, ou bougie de confirmation après le contact. Stop 0,50 $ derrière le 0 %. Fermeture 22:00.
import numpy as np, pandas as pd, sys, glob, calend, re
M=np.fromfile('m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); COST=.35
P=lambda t:pd.to_datetime(t,unit='s',utc=True).tz_convert('Europe/Paris')
def tfb(m):
    k=T//(m*60); s=np.r_[0,np.flatnonzero(np.diff(k))+1]; e=np.r_[s[1:],len(T)]; return k[s]*m*60,np.c_[M[s,1],np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]]
def ses(m):
    d0=P(m).normalize(); r=[]
    for a,b in ((0,8),(8,14),(-10,-2)):
        x,y=d0+pd.Timedelta(hours=a),d0+pd.Timedelta(hours=b)
        if a<0 and d0.weekday()==0: x-=pd.Timedelta(days=2); y-=pd.Timedelta(days=2)
        if y.timestamp()>m: continue
        i,j=np.searchsorted(T,[int(x.timestamp()),int(y.timestamp())])
        if j-i>60: r+=[M[i:j,2].max(),M[i:j,3].min()]
    return r
def sim(a,d,e,sl,tps,end,touch):
    b=np.searchsorted(T,end); 
    if b<=a: return None
    h=d*(M[a:b,2] if d>0 else M[a:b,3]); l=d*(M[a:b,3] if d>0 else M[a:b,2]); o=d*M[a:b,1]; R=e-sl; st=np.flatnonzero(l<=sl); st=st[0] if len(st) else 10**9; out=[]
    for tp in tps:
        g=h>=tp; g=g.copy()
        if touch: g[0]=False
        g=np.flatnonzero(g); g=g[0] if len(g) else 10**9
        if st==g==10**9: r=(d*M[b-1,4]-e)/R; x=T[b-1]
        elif st<=g: r=(min(sl,o[st] if st else sl)-e)/R; x=T[a+st]
        else: r=(tp-e)/R; x=T[a+g]
        out+=[r-COST/R,x]
    return out
def go(X,m):
    tb,B=tfb(m); rows=[]
    for r in X.itertuples():
        d=int(r.d); m0=int(r.m.timestamp()); L,Hi,e0=d*r.L,d*r.Hi,d*r.e; sl=L-.5; day=P(m0).normalize(); end=int((day+pd.Timedelta(hours=22)).timestamp()); lim=int((day+pd.Timedelta(hours=20)).timestamp())
        i0=np.searchsorted(T,m0); i1=np.searchsorted(T,m0+m*60); lo=M[i0:i1,3] if d>0 else -M[i0:i1,2]; w=np.flatnonzero(lo<=e0+1e-9)
        if not len(w): continue
        a=i0+w[0]; e=min(e0,d*M[a,1]); lv=[d*x for x in ses(m0)]; ent={'50 % direct':(a,e,True)}
        j=np.searchsorted(tb,m0,'right')-1; o,h,l,c=(d*B[:,0],d*(B[:,1] if d>0 else B[:,2]),d*(B[:,2] if d>0 else B[:,1]),d*B[:,3])
        for i in range(j,min(j+120//m,len(tb))):
            if l[i]<=L or tb[i]+m*60>lim: break
            rg=max(h[i]-l[i],1e-9); bd=abs(c[i]-o[i]); sig=[]
            if c[i]>o[i] and c[i-1]<o[i-1] and c[i]>=o[i-1] and o[i]<=c[i-1]+.02 and bd>abs(c[i-1]-o[i-1]): sig.append('englobante')
            if min(o[i],c[i])-l[i]>=.6*rg and c[i]>=l[i]+.6*rg and rg>=.7*np.mean(h[i-10:i]-l[i-10:i]): sig.append('mèche de rejet')
            if i-2>=j-2 and c[i-2]<o[i-2] and abs(c[i-1]-o[i-1])<=.35*abs(c[i-2]-o[i-2]) and c[i]>o[i] and c[i]>=(o[i-2]+c[i-2])/2: sig.append('étoile')
            if sig:
                k=(np.searchsorted(T,tb[i]+m*60),c[i],False)
                for s_ in sig: ent.setdefault(s_,k)
                ent.setdefault('une des trois',k)
            if len(ent)==5: break
        # annonces
        sj=int(r.s.timestamp()); L0=int(r.j.timestamp())
        ev=[(int((day+pd.Timedelta(minutes=0)).timestamp())+0,0)] and [(int(pd.Timestamp(f'{day.date()} {x//60:02d}:{x%60:02d}',tz='Europe/Paris').timestamp()),n) for x,n in calend.EV.get(str(day.date()),[])]
        for nm,(a_,e_,tch) in ent.items():
            R=e_-sl
            if R<1.5: continue
            te=int(T[a_]) if a_<len(T) else 0; c1=[x for x in lv if x>=e_+R]; tps=(L+1.618*(Hi-L),e_+3*R,min(c1) if c1 else 1e9)
            if tps[0]<=e_: continue
            q=sim(a_,d,e_,sl,tps,end,tch)
            if q is None: continue
            rows.append((r.Index,r.cas,d,int(r.tr)*d,r.lsrc,r.ztf,nm,te,P(te).strftime('%Y-%m-%d'),P(te).hour+P(te).minute/60,R,any(L0-300<=x<=te for x,_ in ev),any(te<x<=te+7200 for x,_ in ev),bool([1 for _,n in ev if n!='BCE']),any(n in('CPI','Emploi (NFP)','Fed') for _,n in ev),*q))
    return pd.DataFrame(rows,columns='id cas d tr ligne ztf ent t day h R nav nap nday ntop r1618 x1618 r3 x3 rs xs'.split())
if __name__=='__main__':
    m=int(sys.argv[1]); X=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob(f'dt{m}_*.pkl'))]).sort_values('m').drop_duplicates(['m','d']).reset_index(drop=True); Y=go(X,m); Y.to_pickle(f'bt{m}.pkl'); print(m,len(X),X.cas.value_counts().to_dict(),X.groupby(X.m.dt.year).size().to_dict())
