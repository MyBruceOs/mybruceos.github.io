import numpy as np,pandas as pd,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from an import load
B=np.fromfile('m1.bin').reshape(-1,5); x=load('v_a1.csv').reset_index(drop=True); x=x[x.day>='2026']; x=pd.concat([x[x.r3>0].sample(4,random_state=7),x[x.r3<0].sample(4,random_state=7)]).sample(frac=1,random_state=3).reset_index(drop=True)
fig,ax=plt.subplots(4,2,figsize=(18,24)); fig.suptitle('Est-ce que tu prendrais ce trade ? (or, M1, heure de Paris)',fontsize=24,weight='bold',y=.995)
for i,(a,r) in enumerate(zip(ax.flat,x.itertuples())):
    t0=min(r.tA,r.box0)-1200; g=B[(B[:,0]>=t0)&(B[:,0]<=r.t+300)]; ks=g[:,0]; X=lambda t:np.searchsorted(ks,t); w=max(1.3,min(5,560/len(g)))
    for n,(t,o,h,l,c) in enumerate(g):
        co='#26a69a' if c>=o else '#ef5350'; a.plot([n,n],[l,h],c=co,lw=.9); a.plot([n,n],[min(o,c),max(o,c)+.02],c=co,lw=w,solid_capstyle='butt')
    xa,xb,xe=X(r.tA),X(r.tB),X(r.t); s=(r.pB-r.pA)/max(1,xb-xa); xs=X(r.tBr); a.plot([xa,xs],[r.pA,r.pA+s*(xs-xa)],c='red',lw=2.2)
    E=len(g)*1.09; a.axhline(r.niv,c='#e69500',lw=2.5); a.text(1,r.niv,' niveau H4',color='#a86b00',va='bottom',fontsize=13,weight='bold')
    for z in (0,.5,1): p=r.L+z*(r.H-r.L); a.plot([X(r.tL),E],[p,p],c='k',lw=1.3); a.text(E,p,f'{z*100:.0f} %',va='center',fontsize=12)
    a.fill_between([X(r.box0),X(r.box1)],r.boxl,r.boxh,color='royalblue',alpha=.2)
    a.scatter([xe],[r.e],marker='^' if r.d>0 else 'v',s=260,c='blue',zorder=9)
    T=lambda t:pd.to_datetime(t,unit='s',utc=True).tz_convert('Europe/Paris'); a.set_title(f'N° {i+1} — {"ACHAT" if r.d>0 else "VENTE"} le {T(r.t):%d/%m/%Y à %H:%M}',fontsize=17,weight='bold')
    q=np.linspace(0,len(g)-1,6).astype(int); a.set_xticks(q); a.set_xticklabels([f'{T(ks[k]):%H:%M}' for k in q],fontsize=12); a.tick_params(axis='y',labelsize=12); a.grid(alpha=.15); a.set_xlim(-2,len(g)*1.16)
    print(i+1,T(r.t),r.d,r.r3)
fig.text(.5,.005,'Rouge : oblique   |   Bleu clair : accumulation   |   Orange : niveau H4   |   Triangle : entrée   |   Stop derrière le 0 %',ha='center',fontsize=16)
plt.tight_layout(rect=(0,.018,1,.985)); plt.savefig('../setups-a-juger.png',dpi=75)
