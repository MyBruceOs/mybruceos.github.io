import numpy as np,pandas as pd,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from an import load,one
B=np.fromfile('m1.bin').reshape(-1,5); x=one(load('v_k2-t1-ref.csv'),'pA'); print(x.rpA.describe())
w=x[x.rpA>.3]; l=x[x.rpA<-.5]; x=pd.concat([w.sample(2,random_state=5),l.sample(2,random_state=5)]).sort_values('t')
fig,ax=plt.subplots(2,2,figsize=(18,13)); fig.suptitle('Entrée au BOS, stop sous le repli, moitié à 161,8 (or, M1, heure de Paris)',fontsize=22,weight='bold')
for a,r in zip(ax.flat,x.itertuples()):
    t0=min(r.tA,r.box0)-900; t1=max(r.xpA,r.t+1800)+900; g=B[(B[:,0]>=t0)&(B[:,0]<=t1)]; ks=g[:,0]; X=lambda t:np.searchsorted(ks,t); W=max(1.1,min(4,480/len(g)))
    for n,(t,o,h,lo,c) in enumerate(g):
        co='#26a69a' if c>=o else '#ef5350'; a.plot([n,n],[lo,h],c=co,lw=.8); a.plot([n,n],[min(o,c),max(o,c)+.02],c=co,lw=W,solid_capstyle='butt')
    xa,xb,xs,xe,N=X(r.tA),X(r.tB),X(r.tBr),X(r.t),len(g); s=(r.pB-r.pA)/max(1,xb-xa); a.plot([xa,xs],[r.pA,r.pA+s*(xs-xa)],c='red',lw=2.2)
    a.axhline(r.niv,c='#e69500',lw=2); a.fill_between([X(r.box0),X(r.box1)],r.boxl,r.boxh,color='royalblue',alpha=.2)
    E=N*1.02
    for z in (0,.5,1): p=r.L+z*(r.H-r.L); a.plot([X(r.tL),xe],[p,p],c='gray',lw=1); a.text(X(r.tL)-3,p,f'{z*100:.0f}',ha='right',va='center',fontsize=11)
    for p,c,n in ((r.e,'blue','entrée (BOS)'),(r.sl,'#c62828','stop'),(r.L+1.618*(r.H-r.L),'#2e7d32','TP1 161,8'),(r.L+2.618*(r.H-r.L),'#2e7d32','261,8')): a.plot([xe,E],[p,p],c=c,lw=1.8,ls='--'); a.text(E,p,' '+n,c=c,va='center',fontsize=12,weight='bold')
    a.scatter([xe],[r.e],marker='^' if r.d>0 else 'v',s=200,c='blue',zorder=9); a.set_xlim(-4,N*1.24)
    T=lambda t:pd.to_datetime(t,unit='s',utc=True).tz_convert('Europe/Paris'); q=np.linspace(0,N-1,6).astype(int); a.set_xticks(q); a.set_xticklabels([f'{T(ks[k]):%H:%M}' for k in q],fontsize=11)
    a.set_title(f'{"ACHAT" if r.d>0 else "VENTE"} {T(r.t):%d/%m/%Y %H:%M} : {r.rpA:+.1f} R'.replace('.',','),fontsize=16,weight='bold',color='#2e7d32' if r.rpA>0 else '#c62828')
fig.text(.5,.006,'Rouge : oblique   |   Bleu clair : accumulation   |   Orange : niveau H4',ha='center',fontsize=14)
plt.tight_layout(rect=(0,.02,1,.98)); plt.savefig('../entree-bos.png',dpi=80)
