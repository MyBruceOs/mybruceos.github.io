from base import *
ref=np.array([x[2] for x in json.load(open(S+'dk120/o3.json'))]); r=bilan(O); print('contrôle base :',round(r.sum(),2),'attendu',round(ref.sum(),2),'écart max',np.abs(r-ref).max().round(3))
def apres(P_,x):
    n=tp=sl=be=fin=0; F=[]; att={k:0 for k in(3,4,5,6,8)}
    for p in P_:
        # atteint +x avant le stop ?
        st=np.flatnonzero(p['lo']<=-1+1e-9); st=st[0] if len(st) else 1<<30; a=np.flatnonzero(p['hi']>=x-1e-9); a=a[0] if len(a) else 1<<30
        if not a<st: continue
        n+=1; b0=np.flatnonzero(p['lo'][a+1:]<=0); b0=a+1+b0[0] if len(b0) else 1<<30; t3=np.flatnonzero(p['hi']>=3-1e-9); t3=t3[0] if len(t3) else 1<<30
        if t3<st: tp+=1
        elif st<1<<30: sl+=1
        else: fin+=1; F.append(p['c'][-1])
        be+=(b0<t3)
        for k in att: q=np.flatnonzero(p['hi']>=k-1e-9); att[k]+=bool(len(q) and q[0]<st)
    return n,tp,sl,fin,np.mean(F) if F else 0,be,att
print('\nsur 150 trades : ayant atteint x | puis 3R | puis stop -1R | 22h (moyenne R) | repassés à 0 avant 3R | atteignent 3,4,5,6,8R')
for x in(.5,1,1.5,2,2.5):
    n,tp,sl,fin,f,be,a=apres(O,x); print(f'+{x}R : {n} | 3R {tp} ({100*tp/n:.0f}%) | stop {sl} ({100*sl/n:.0f}%) | 22h {fin} ({100*fin/n:.0f}%, moy {f:+.1f}R) | retour à 0 : {be} ({100*be/n:.0f}%) |',a)
for y in(2024,2025,2026):
    n,tp,sl,fin,f,be,a=apres([p for p in O if p['y']==y],1.5); print(y,f'+1.5R : {n} | 3R {tp} ({100*tp/n:.0f}%) | stop {sl} ({100*sl/n:.0f}%) | 22h {fin} | retour à 0 : {be}',a)
