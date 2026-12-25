from lib import *
import csv
O_,H,Lo,Cl=R[:,1:].T
u1,st=np.unique(t//3600,return_index=True);h=np.maximum.reduceat(H,st);l=np.minimum.reduceat(Lo,st);K=6
ph=np.zeros(len(h),bool);pl=ph.copy()
for p in range(K,len(h)-K):
    a=h[p-K:p+K+1];b=l[p-K:p+K+1];ph[p]=a.argmax()==K;pl[p]=b.argmin()==K
IH=np.flatnonzero(ph);IL=np.flatnonzero(pl);bar=np.searchsorted(st,np.arange(n),'right')-1
def rng_(j):
    b=bar[j] # running bar; pivot p usable when p+K<b
    p=IH[np.searchsorted(IH,b-K)-1];q=IL[np.searchsorted(IL,b-K)-1]
    assert p+K<b and q+K<b
    return Lo[st[q]:j].min(),H[st[p]:j].max()
def pos(j,s,e):
    lo,hi=rng_(j);x=(e-lo)/(hi-lo);return x if s>0 else 1-x
def sm(j,s,e,sp,rr=1,cost=.35):
    r=abs(e-sp);tg=e+s*r*rr;k=j
    while True:
        if k>j and (k>=n or pd[k]!=pd[j] or pm[k]>=1320):
            x=O_[k] if k<n and pd[k]==pd[j] else Cl[k-1];w=2;break
        if (Lo[k]<=sp if s>0 else H[k]>=sp):
            x=sp if k==j else (min(O_[k],sp) if s>0 else max(O_[k],sp));w=0;break
        if k>j and (H[k]>=tg if s>0 else Lo[k]<=tg):x=tg;w=1;break
        k+=1
    return (s*(x-e)-cost)/r,k,w
A=[(int(x['j']),int(x['s']),float(x['lim']),float(x['stop'])) for x in csv.DictReader(open('s1.csv')) if x['tag']=='F']
B=[(int(q[0]),int(q[1]),q[2],q[3]) for q in setups(3,1.0)]
def table(S,one=True):
    out=[];free=-1
    for j,s,e,sp in sorted(S):
        if one and j<=free:continue
        r,k,w=sm(j,s,e,sp);free=k
        out.append((j,s,pos(j,s,e),r,w,(ep+D.timedelta(int(pd[j]))).year,(pd[j]+3)//7,.35/abs(e-sp)))
    return np.array(out)
def bt(T,m,f=lambda r:(r>0)*100.,m2=None,N=10000):
    w=T[:,6].astype(int);w=w-w.min();L_=w.max()+1;g=np.random.default_rng(1).integers(0,L_,(N,L_));v=f(T[:,3])
    def mean(m):
        a=np.bincount(w[m],v[m],L_)[g].sum(1);c=np.bincount(w[m],minlength=L_)[g].sum(1)
        with np.errstate(all='ignore'):return a/c
    b=mean(m)-(mean(m2) if m2 is not None else 0);return np.nanpercentile(b,[2.5,97.5])
idn=lambda r:r
def line(nm,T,m):
    if m.sum()==0:print(nm,'n 0');return
    r=T[m,3];a=bt(T,m);b=bt(T,m,idn);print(f'{nm:24s} n {m.sum():4d} win {100*(r>0).mean():5.1f} [{a[0]:.1f};{a[1]:.1f}] R {r.mean():+.3f} [{b[0]:+.3f};{b[1]:+.3f}] BE {50*(1+T[m,7].mean()):.1f} time {(T[m,4]==2).sum()}')
def diff(nm,T,a,b):
    r=T[:,3];x=bt(T,a,m2=b);y=bt(T,a,idn,b);print(f'{nm:24s} dwin {100*((r[a]>0).mean()-(r[b]>0).mean()):+.1f} [{x[0]:.1f};{x[1]:.1f}] dR {r[a].mean()-r[b].mean():+.3f} [{y[0]:.3f};{y[1]:.3f}]')
def report(nm,S):
    T=table(S);p=T[:,2];g=p<.5;x=p>.8;al=p>-9
    print('\n==',nm,'setups',len(S),'kept',len(T),'pos range',p.min().round(2),p.max().round(2));line('all',T,al);line('good',T,g);line('bad',T,~g);diff('good-bad',T,g,~g)
    for y in(2024,2025,2026):line(f'{y} good',T,g&(T[:,5]==y));line(f'{y} bad',T,~g&(T[:,5]==y))
    for i in range(5):line(f'bin {i*.2:.1f}-{i*.2+.2:.1f}',T,np.clip(p//.2,0,4)==i)
    line('ext>80',T,x);line('rest',T,~x);diff('ext-rest',T,x,~x)
    for y in(2024,2025,2026):line(f'{y} ext',T,x&(T[:,5]==y));line(f'{y} rest',T,~x&(T[:,5]==y))
    for s,z in((1,'buy'),(-1,'sell')):
        for m,q in((g,'good'),(~g,'bad'),(x,'ext')):line(z+' '+q,T,m&(T[:,1]==s))
    print('filter first, then one at a time:')
    for q,f in(('good',lambda v:v<.5),('bad',lambda v:v>=.5),('ext',lambda v:v>.8)):
        T2=table([z for z in S if f(pos(z[0],z[1],z[2]))]);line(q,T2,T2[:,0]>=0)
    return T
report('team1',A);report('team2 relaxed',B)
a={(z[0]//60,z[1]) for z in A};print('team2 setups with a team1 fill same direction within ~1h',sum((z[0]//60,z[1]) in a for z in B))
# checks: simulator vs team2's own; lookahead by brute force recompute on data cut at j
mx=max(abs(sm(*z)[0]-sim(z[0],z[1],z[2],z[3],2*z[2]-z[3])[0]) for z in B);print('sim max diff vs C',mx)
bad=0
for z in B[::15]:
    j=z[0];hh=[];b=t[j]//3600;i0=max(0,j-60*24*40);uu,ss=np.unique(t[i0:j]//3600,return_index=True);HH=np.maximum.reduceat(H[i0:j],ss);LL=np.minimum.reduceat(Lo[i0:j],ss)
    c=len(uu)-(uu[-1]==b) # closed bars
    p=next(p for p in range(c-1-K,K,-1) if HH[p-K:p+K+1].argmax()==K);q=next(p for p in range(c-1-K,K,-1) if LL[p-K:p+K+1].argmin()==K)
    r=(LL[q:].min(),HH[p:].max());bad+=r!=rng_(j)
print('range mismatches on truncated data',bad,'of',len(B[::15]))
