import sys,glob,ctypes,numpy as np,pandas as pd
sys.path.insert(0,'.'); import bt
from bt import M,T,P,COST
Mc=np.ascontiguousarray(M); L_=ctypes.CDLL('hasard/s.so'); pt=lambda x:x.ctypes.data_as(ctypes.c_void_p)
def sim(a,b,d,e,R,tp,bar0,tf=0):
    a,b=[np.ascontiguousarray(x,np.int64) for x in(a,b)]; d,e,R=[np.ascontiguousarray(x,float) for x in(d,e,R)]; tp=np.ascontiguousarray(tp,float); o=np.empty(tp.shape)
    L_.sim(pt(Mc),len(a),pt(a),pt(b),pt(d),pt(e),pt(R),pt(tp),tp.shape[1],bar0,tf,pt(o)); return o
def build(X):
    r_=[]
    for r in X.itertuples():
        d=int(r.d); m0=int(r.m.timestamp()); L,Hi,e0=d*r.L,d*r.Hi,d*r.e; sl=L-.5; day=P(m0).normalize(); end=np.searchsorted(T,int((day+pd.Timedelta(hours=22)).timestamp()))
        i0,i1=np.searchsorted(T,[m0,m0+300]); lo=M[i0:i1,3] if d>0 else -M[i0:i1,2]; w=np.flatnonzero(lo<=e0+1e-9)
        if not len(w): continue
        a=i0+w[0]; e=min(e0,d*M[a,1]); R=e-sl; tp0=L+1.618*(Hi-L)
        if R<1.5 or tp0<=e or end<=a: continue
        c=[d*x for x in bt.ses(m0)]; c=[x for x in c if x>=e+R]
        r_.append((r.Index,r.cas,d,a,end,d*e,R,tp0-e,3*R,min(c)-e if c else 1e9,R,r.atr))
    z=pd.DataFrame(r_,columns='id cas d a b e R tp0 tp3 tps tp1 atr'.split()); t=P(T[z.a]); z['t']=T[z.a]; z['wk']=(T[z.a]//86400+3)//7; z['y']=t.year; z['wd']=t.weekday; z['hh']=t.hour; return z
TP=['tp0','tp3','tps','tp1']; NM=['161.8','3R','session','+-1R']
rng=np.random.default_rng(7)
def bs(v,wk,B=5000):
    "v (n,k) -> CI of the mean, week blocks"
    v=np.asarray(v,float); v=v[:,None] if v.ndim==1 else v; ok=~np.isnan(v); u,ix=np.unique(wk,return_inverse=True); S=np.zeros((len(u),v.shape[1])); C=S.copy(); np.add.at(S,ix,np.where(ok,v,0)); np.add.at(C,ix,ok)
    W=rng.multinomial(len(u),np.ones(len(u))/len(u),B); m=(W@S)/(W@C); return np.nanmean(v,0),np.percentile(m,2.5,0),np.percentile(m,97.5,0)
f=lambda x:f'{x[0]:+.3f} [{x[1]:+.3f};{x[2]:+.3f}]'
def F(v,wk): 
    m,l,h=bs(v,wk); return [f((m[i],l[i],h[i])) for i in range(len(m))]
# daily sessions index for random draws: minute lookup by date
tl=P(T); loc=np.asarray(tl.tz_localize(None).asi8)
loc=loc//{'ns':10**9,'us':10**6,'ms':1000,'s':1}[tl.unit]
dayn=loc//86400
def rand(z,n,W):
    "same weekday, same clock hour, +-W weeks (None = all 2024-11/2026), n draws -> a (len z,n), b"
    A=np.empty((len(z),n),np.int64); B=A.copy(); lo0,hi0=loc[z.a.min()],loc[z.a.max()]
    for i,r in enumerate(z.itertuples()):
        D=loc[r.a]//86400; w=np.arange(-200,201) if W is None else np.r_[-W:0,1:W+1]; ds=D+7*w; ds=ds[(ds*86400>=lo0//86400*86400)&(ds*86400<=hi0)]; ds=ds[ds!=D]
        l=np.searchsorted(loc,ds*86400+r.hh*3600); h=np.searchsorted(loc,ds*86400+(r.hh+1)*3600); en=np.searchsorted(loc,ds*86400+22*3600)
        ok=h-l>=50; l,h,en=l[ok],h[ok],en[ok]; q=rng.integers(0,len(l),n); A[i]=l[q]+(rng.random(n)*(h[q]-l[q])).astype(int); B[i]=en[q]
    return A,B
def rsim(z,A,B,n,mode,sd=1):
    k=lambda x:np.repeat(np.asarray(x,float),n); a=A.ravel(); d=sd*k(z.d)
    tp=np.repeat(z[TP].values.astype(float),n,0)
    if mode=='L': o=sim(a,B.ravel(),d,M[a,1],k(z.R),tp,1)
    else: o=sim(a+1,B.ravel(),d,M[a,4],k(z.R),tp,0)
    return o.reshape(len(z),n,4)
def act(z,mode,sd=1,tf=0):
    if mode=='L': return sim(z.a,z.b,sd*z.d,z.e,z.R,z[TP].values,1,tf)
    return sim(z.a+1,z.b,sd*z.d,M[z.a,4],z.R,z[TP].values,0,tf)
if __name__=='__main__':
    n=500
    X=pd.concat([pd.read_pickle(g) for g in sorted(glob.glob('dt5_*.pkl'))]).sort_values('m').drop_duplicates(['m','d']).reset_index(drop=True); z=build(X)
    ref=pd.read_pickle('bt5.pkl'); ref=ref[ref.ent=='50 % direct']; c=act(z,'L'); cr=.35/z.R.values
    print('check vs bt5: n',len(z),len(ref),'max abs diff',[np.nanmax(abs(c[:,i]-cr-ref[k].values)) for i,k in enumerate(['r1618','r3','rs'])])
    N=pd.concat([pd.read_pickle(g) for g in sorted(glob.glob('hasard/nc_*.pkl'))]).sort_values('m').drop_duplicates(['m','d']).reset_index(drop=True); y=build(N)
    print('pattern trades',len(y),y.cas.value_counts().to_dict(),'weeks',z.wk.nunique(),y.wk.nunique(),'cost R mean ctx',cr.mean().round(4),'0',(.35/y.R[y.cas=='0']).mean().round(4),'median R',z.R.median(),y.R[y.cas=='0'].median())
    G=(('all',z.cas!=''),('A+B',z.cas!='C'),('C',z.cas=='C'))
    amb=act(z,'L',1,1)-c; print('stop&tp same bar trades',(abs(amb)>1e-9).sum(0),'effect on mean',amb.mean(0).round(4))
    R8=rand(z,n,8); RA=rand(z,n,None)
    for mode in 'LN':
        print('\n#### entry convention',{'L':'limit at 50 % as bt.py','N':'close of touch minute, same distances (symmetrical)'}[mode])
        s=act(z,mode); o=act(z,mode,-1); r8=rsim(z,*R8,n,mode); ra=rsim(z,*RA,n,mode); o8=rsim(z,*R8,n,mode,-1)
        for g,w in G:
            w=w.values; k=z.wk.values[w]; print('==',g,w.sum())
            a=F(s[w],k); an=F(s[w]-cr[w,None],k); b=F(o[w],k); df=F(s[w]-o[w],k); d8=F(s[w]-r8[w].mean(1),k); da=F(s[w]-ra[w].mean(1),k); bn=(o[w]-cr[w,None]).mean(0)
            for i,q in enumerate(NM):
                m8=r8[w][:,:,i].mean(0); ma=ra[w][:,:,i].mean(0); v=s[w][:,i].mean()
                print(f'{q:8s} gross {a[i]} net {an[i]} | opp gross {b[i]} net {bn[i]:+.3f} diff {df[i]} | rnd8w {m8.mean():+.3f} sd{m8.std():.3f} pctile {100*(m8<v).mean():.0f} diff {d8[i]} | rndAll {ma.mean():+.3f} pct {100*(ma<v).mean():.0f} diff {da[i]} | win {100*(s[w][:,i]>0).mean():.1f}% opp {100*(o[w][:,i]>0).mean():.1f}% rnd {100*(r8[w][:,:,i]>0).mean():.1f}%')
        sy=act(y,mode); cy=.35/y.R.values; w=(y.cas=='0').values
        print('== no-context pattern'); 
        for lb,ww in (('cas0',w),('all pattern',w|True)):
            a=F(sy[ww],y.wk.values[ww]); an=F(sy[ww]-cy[ww,None],y.wk.values[ww]); oy=act(y,mode,-1); dd=F(sy[ww]-oy[ww],y.wk.values[ww])
            for i,q in enumerate(NM): print(f'{lb} {ww.sum()} {q:8s} gross {a[i]} net {an[i]} minus opp {dd[i]} win {100*(sy[ww][:,i]>0).mean():.1f}%')
        # joint bootstrap context - no context
        for g,wg in G:
            wg=wg.values; U=np.unique(np.r_[z.wk,y.wk]); 
            def ag(v,k): 
                S=np.zeros((len(U),4)); C=np.zeros(len(U)); ix=np.searchsorted(U,k); np.add.at(S,ix,v); np.add.at(C,ix,1); return S,C
            S1,C1=ag(s[wg],z.wk.values[wg]); S0,C0=ag(sy[w],y.wk.values[w]); Wt=rng.multinomial(len(U),np.ones(len(U))/len(U),5000)
            q=(Wt@S1)/(Wt@C1)[:,None]-(Wt@S0)/(Wt@C0)[:,None]; m=s[wg].mean(0)-sy[w].mean(0); lo,hi=np.percentile(q,[2.5,97.5],0)
            print('context',g,'minus cas0 gross',[NM[i]+' '+f((m[i],lo[i],hi[i])) for i in range(4)])
    print('\n#### signed forward move from close of touch minute, in R and in $')
    for g,zz in [(g,z[w]) for g,w in G]+[('no ctx',y[y.cas=='0'])]:
        a=zz.a.values; l=[]
        for hz in (15,30,60,120,240): 
            j=np.minimum(np.searchsorted(T,T[a]+hz*60),zz.b.values-1); l.append(zz.d.values*(M[j,4]-M[a,4]))
        l=np.array(l).T; print(g,'R:',dict(zip((15,30,60,120,240),F(l/zz.R.values[:,None],zz.wk.values)))); print('   % moves in the trade direction',(100*(l>0).mean(0)).round(1))
    print('\nby year / side, gross(net) 161.8,3R,session,+-1R; limit')
    for g,w in [(str(t),z.y==t) for t in (2024,2025,2026)]+[('buys',z.d==1),('sells',z.d==-1)]:
        w=w.values; print(g,w.sum(),F(c[w],z.wk.values[w]),'net',(c[w]-cr[w,None]).mean(0).round(3),'opp',act(z,'L',-1)[w].mean(0).round(3))
    from ba import one
    print('non-overlap (ba.py rule)')
    for g,w in (('all',ref.cas!=''),('A+B',ref.cas!='C'),('C',ref.cas=='C')):
        for i,kk in enumerate(('1618','3','s')):
            q=one(ref[w].sort_values(['t','id']),kk); ix=q.index.get_indexer(q.index); wk=(q.t.values//86400+3)//7
            print(g,kk,len(q),'net',F(q['r'+kk].values,wk),'gross',F((q['r'+kk]+.35/q.R).values,wk))
