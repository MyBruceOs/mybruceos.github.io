from niv import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
i,e,H,L,C=agg(14400); O=o[i]; k0=np.searchsorted(t[i],t[-1]-62*86400); P=piv(14400,6); P=P[t[P.i]>=t[i][k0]].copy(); A=ATR[-1]
P=P.sort_values('p'); g=[]
for r in P.itertuples():
    if g and r.p-g[-1][-1].p<=.6*A: g[-1].append(r)
    else: g.append([r])
print(len(P),len(g))
fig,a=plt.subplots(figsize=(20,12)); n=len(H)-k0
for q in range(n):
    z=k0+q; co='#26a69a' if C[z]>=O[z] else '#ef5350'; a.plot([q,q],[L[z],H[z]],c=co,lw=1); a.plot([q,q],[O[z],C[z]],c=co,lw=3.6,solid_capstyle='butt')
last=-1e9
for m,x in enumerate(reversed(g),1):
    p=np.mean([r.p for r in x]); s=min(np.searchsorted(i,r.i) for r in x)-k0; a.plot([s,n+2],[p,p],c='#1565c0' if len(x)<2 else '#c62828',lw=1.4 if len(x)<2 else 2.4)
    a.text(n+3+(m%2)*17,p,f'N° {m} : {p:.0f}',va='center',fontsize=13,weight='bold',color='#1565c0' if len(x)<2 else '#c62828'); print(m,round(p,1),len(x))
q=np.arange(0,n,30); a.set_xticks(q); a.set_xticklabels([pd.to_datetime(t[i[k0+z]],unit='s').strftime('%d/%m') for z in q],fontsize=13); a.tick_params(axis='y',labelsize=13); a.set_xlim(-2,n+38); a.grid(alpha=.15)
a.set_title('Or H4, du 26/09 au 27/11/2026 : lesquels sont de vrais niveaux clés pour toi ?',fontsize=21,weight='bold'); fig.text(.5,.012,'Bleu : un seul sommet ou creux   |   Rouge : plusieurs sommets ou creux au même prix',ha='center',fontsize=15)
plt.tight_layout(rect=(0,.03,1,1)); plt.savefig('../niveaux-h4.png',dpi=75)
