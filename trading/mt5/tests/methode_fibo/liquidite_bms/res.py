import os; os.chdir('/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo/pd')
import pandas as pd,numpy as np
A='US500 US100 XAUUSD GER40 UK100 EURUSD GBPUSD'.split(); rg=np.random.default_rng(1)
rd=lambda t:pd.concat([pd.read_pickle(f'lb{t}_{a}.pkl') for a in A]).pipe(lambda x:x[~x.news&x.r1.notna()&(x.jour>='2024')&(x.c<=.15)])
def un(q,k):
    q=q.sort_values(['act','a']); keep=[]; b=-1; pv=None
    for i,(g,t,x) in enumerate(zip(q.act,q.a,q[f'x{k}'])):
        if g!=pv: b=-1; pv=g
        if t>b: keep.append(i); b=x
    return q.iloc[keep]
def ln(n,q):
    z=un(q,1); v=z.r1.values
    if len(v)<15: return f'{n:36s} n={len(v)}'
    w=v>0; u,ix=np.unique(z.wk,return_inverse=True); W=rg.multinomial(len(u),np.ones(len(u))/len(u),2000); c=np.maximum(W@np.bincount(ix),1); a=np.percentile(100*(W@np.bincount(ix,w))/c,[2.5,97.5])
    return f'{n:36s} n={len(v):5d} WR {100*w.mean():4.1f}% [{a[0]:.0f};{a[1]:.0f}] seuil {50+50*z.c.mean():.0f} | R1 {v.mean():+.3f} R2 {un(q,2).r2.mean():+.3f} R3 {un(q,3).r3.mean():+.3f}'
if __name__=='__main__':
    X=rd(''); Y=rd('T')
    for a in A+['3 indices EU+FX']:
        f=(lambda Z:Z[Z.act==a]) if a in A else (lambda Z:Z[Z.act.isin(A[3:])])
        print('\n==',a)
        for nm,h in (('NY 9h30-14h',lambda q:q[(q.hny>=9.5)&(q.hny<14)]),('Londres 8h-15h30',lambda q:q[(q.hp>=8)&(q.hny<9.5)])):
            for m in(1,3):
                q=h(f(X)); q=q[q.m==m]; t=h(f(Y)); t=t[t.m==m]; print(ln(f'{nm} M{m}',q)); print(ln('   témoin sans liquidité',t))
                if a in A[:3]:
                    print(ln('   avec structure H1',q[q.tr==1])); print(ln('   contre structure H1',q[q.tr==-1])); print(ln('   retracement 38-100 %',q[(q.rt>=.382)&(q.rt<=1)])); print(ln('   retr. 38-100 + avec H1',q[(q.rt>=.382)&(q.rt<=1)&(q.tr==1)]))
                    if nm[0]=='N':
                        for y in('2024','2025','2026'): print(ln('   '+y,q[q.jour.str[:4]==y]))
