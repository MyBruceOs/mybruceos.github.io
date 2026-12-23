from om_lib import *
C=[x for x in A if T1(x) and not mid(x) and Wt(x)<=60]; res=[lo3.sim(x) for x in C]; I=np.array([x['i'] for x in C]); R=np.array([float(r[0]) for r in res]); J=np.array([r[1] for r in res]); Y=np.array([x['day'][:4] for x in C])
PX=np.array([x['d']*(x['sl']+.5) for x in C]); PL_=np.array([x['PLi'] for x in C]); TOL=np.array([x['tol'] for x in C]); T=B[:,0]
H4,_,e4=M._C['H4'] if 'H4' in M._C else (M.base(),M._C['H4'])[1]; at=M._C['atr']; en1=M._C['H1'][2]
def piv(n): 
    P=np.array(M.pivots(H4,e4,n,4),dtype=float); k=np.clip(np.searchsorted(en1,P[:,0],'right')-1,14,None); return P,at[k]
def flag(P,sh=0,days=60):
    p=P[:,2]+sh; f=np.zeros(len(C),bool); tb=T[np.minimum(P[:,1].astype(int),len(T)-1)]
    for q in range(len(C)): f[q]=((np.abs(p-PX[q])<=TOL[q])&(P[:,0]<=PL_[q])&(T[PL_[q]]-tb<=days*86400)).any()
    return f
def seq(f):
    o=[];b=-1
    for q in np.flatnonzero(f):
        if I[q]<=b: continue
        o.append(q); b=J[q]
    return np.array(o,int)
def show(n,f):
    o=seq(f); r=R[o]; print(f'{n:44s} {len(o):4d} trades {100*(r>0).mean():3.0f}% moy {r.mean():+.3f} |',' '.join(f'{r[Y[o]==k].sum():+6.1f} ({(Y[o]==k).sum()})' for k in YS)); return r
P,a=piv(3); f0=flag(P); assert (f0==np.array([x['z']>=2 for x in C])).mean()>.99,(f0==np.array([x['z']>=2 for x in C])).mean()
show('ROBOT (niveau H4 touché)',f0); show('même règle, sans filtre de niveau',np.ones(len(C),bool)); show('seulement ceux HORS niveau H4',~f0)
for n in (6,12,20):
    Q,_=piv(n); show(f'gros niveaux H4 ({n} bougies)',flag(Q)); show(f'   idem, 180 jours',flag(Q,days=180))
print('part des candidats au niveau',f0.mean().round(2),len(C))
rng=np.random.default_rng(3); pm=[];ps=[];pn=[];py=[]
for s in range(400):
    f=flag(P,rng.uniform(1,4,len(P))*rng.choice([-1,1],len(P))*a); o=seq(f); r=R[o]; pm.append(r.mean()); ps.append(r.sum()/3); pn.append(len(o)); py.append(min(r[Y[o]==k].sum() for k in YS))
r=R[seq(f0)]; pm=np.array(pm);ps=np.array(ps); print('niveaux tirés au hasard, 400 tirages : trades',np.mean(pn).round(0),'moy/trade',pm.mean().round(3),'[5%',np.quantile(pm,.05).round(3),'95%',np.quantile(pm,.95).round(3),'] R/an',ps.mean().round(1),np.quantile(ps,[.05,.95]).round(1),'| robot',r.mean().round(3),(r.sum()/3).round(1),'| hasard >= robot : par trade',(pm>=r.mean()).mean(),' par an',(ps>=r.sum()/3).mean())
a1,b1=R[seq(f0)],R[seq(~f0)]; print('diff au niveau / hors niveau',a1.mean()-b1.mean(),'t',(a1.mean()-b1.mean())/np.sqrt(a1.var()/len(a1)+b1.var()/len(b1)))
