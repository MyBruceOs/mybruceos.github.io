"""Stop suiveur derrière les pivots M5 / M15 (creux pour un achat, sommet pour une vente), pivots connus seulement après confirmation."""
from base import *
def piv(p,mn,n):
    k=int(np.searchsorted(T,p['t'])); q=(T[k:k+p['n']]//(60*mn)).astype(int); lo=p['lo']; o=[]; s=np.r_[0,np.flatnonzero(np.diff(q))+1]; e=np.r_[s[1:],p['n']]; l=np.minimum.reduceat(lo,s)
    for i in range(n,len(s)-n):
        if l[i]<l[i-n:i].min() and l[i]<=l[i+1:i+n+1].min(): o.append((e[i+n]-1,l[i]))
    return o
def sst(p,tp,a,mn,n,buf=.05):
    P_=piv(p,mn,n); s=-1.; m=0.; j=0; o,hi,lo=p['o'],p['hi'],p['lo']; dern=-1.
    for i in range(p['n']):
        if lo[i]<=s+1e-9: return min(s,o[i] if i else s)
        if tp and hi[i]>=tp-1e-9: return tp
        m=max(m,hi[i])
        while j<len(P_) and P_[j][0]<=i: dern=max(dern,P_[j][1]); j+=1
        if m>=a: s=max(s,dern-buf)
    return p['c'][-1]
for mn,n in((5,2),(5,3),(15,1),(15,2)):
    for a in(1.5,2,3):
        for tp in(5,None): r=np.array([sst(p,tp,a,mn,n)-p['c_'] for p in O]); print(ligne(f'derrière pivots M{mn} ({n}) dès +{a:g}R, '+(f'{tp}R' if tp else 'sans objectif'),O,r))
