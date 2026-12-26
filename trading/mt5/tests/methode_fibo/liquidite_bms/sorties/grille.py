from base import *
import pickle
V={}
TPS=(1.5,2,2.5,3,3.5,4,5,6,8,None); nt=lambda t:'sans objectif' if t is None else f'{t:g}R'
for t in TPS: V['fixe',nt(t)]=dict(tp=t)
def be(a,b): return lambda m:b if m>=a-1e-9 else -1.
def tr(a,dist): return lambda m:m-dist if m>=a-1e-9 else -1.
def pal(*l): 
    def f(m):
        s=-1.
        for a,b in l:
            if m>=a-1e-9: s=b
        return s
    return f
TP2=(3,4,5,None)
for t in TP2:
    for a in(.5,1,1.5,2,2.5): V['zéro',f'stop à 0 à +{a:g}R, {nt(t)}']=dict(tp=t,stop=be(a,0.))
    for a,b in((1.5,-.5),(1.5,.5),(1.5,1),(2,.5),(2,1),(2,1.5),(2.5,1),(2.5,1.5),(2.5,2),(3,1),(3,1.5),(3,2)):
        if t is None or a<t: V['bloqué',f'stop à {b:+g}R à +{a:g}R, {nt(t)}']=dict(tp=t,stop=be(a,b))
    for a in(1,1.5,2,2.5,3):
        for dd in(.5,.75,1,1.5,2):
            if t is None or a<t: V['suiveur',f'suit à {dd:g}R dès +{a:g}R, {nt(t)}']=dict(tp=t,stop=tr(a,dd))
    V['paliers',f'paliers 1,5>0 2>1 3>2 4>3, {nt(t)}']=dict(tp=t,stop=pal((1.5,0),(2,1),(3,2),(4,3),(5,4),(6,5),(7,6),(8,7)))
    V['paliers',f'paliers 2>0 3>1 4>2 5>3, {nt(t)}']=dict(tp=t,stop=pal((2,0),(3,1),(4,2),(5,3),(6,4),(7,5),(8,6)))
    V['paliers',f'paliers 3>1.5 4>2.5 5>3.5, {nt(t)}']=dict(tp=t,stop=pal((3,1.5),(4,2.5),(5,3.5),(6,4.5),(7,5.5)))
for t in(4,5,6,None):
    for a,f in((1.5,.5),(2,.5),(3,.5),(3,.7),(2,.3)):
        V['partiel',f'{int(f*100)}% à {a:g}R, reste {nt(t)}']=dict(tp=t,part=(a,f)); V['partiel',f'{int(f*100)}% à {a:g}R puis stop à 0, reste {nt(t)}']=dict(tp=t,part=(a,f),stop=be(a,0.))
if __name__=='__main__':
    R={k:bilan(O,**v) for k,v in V.items()}; pickle.dump(R,open('grille.pkl','wb')); b=R['fixe','3R']; print(len(V),'variantes'); print(ligne('ACTUEL 3R',O,b))
    for fam in('fixe','zéro','bloqué','suiveur','paliers','partiel'):
        l=sorted([k for k in R if k[0]==fam],key=lambda k:-R[k].sum()); print(f'\n== {fam} ({len(l)}), meilleures que 3R : {sum(R[k].sum()>b.sum() for k in l)}')
        for k in (l if fam=='fixe' else l[:7]+l[-1:]): print(ligne(k[1],O,R[k]))
    print('\nsans objectif / stop à 0 / 3R, toutes :'); 
    for k in R:
        if k[0]=='zéro': print(ligne(k[1],O,R[k]))
    # hasard : tirage apparié par semaine
    rng=np.random.default_rng(1); w=np.array([p['t']//604800 for p in O]); uw=np.unique(w); ix=[np.flatnonzero(w==u) for u in uw]; K=[k for k in R]; A=np.array([R[k]-b for k in K]); W=np.array([A[:,i].sum(1) for i in ix]).T
    B=np.array([W[:,rng.integers(0,len(uw),len(uw))].sum(1) for _ in range(4000)]).T; mu=W.sum(1); C=B-mu[:,None]; mx=(C/ (B.std(1)[:,None]+1e-9)).max(0); z=mu/(B.std(1)+1e-9)
    o=np.argsort(-mu)[:12]; print('\nmeilleures : gain sur 3R, intervalle 90 %, chance que ce soit du hasard après avoir essayé toutes les variantes')
    for i in o: print(f'{K[i][1]:44s} {mu[i]:+5.1f} R [{np.quantile(B[i],.05):+.1f} ; {np.quantile(B[i],.95):+.1f}]  p corrigé {np.mean(mx>=z[i]):.2f}')
