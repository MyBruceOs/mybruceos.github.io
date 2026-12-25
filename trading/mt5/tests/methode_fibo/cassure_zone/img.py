import pandas as pd,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
M=np.fromfile('XAUUSD/m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); X=pd.read_pickle('ex_ok.pkl'); X=X[X.ok&(X.a-X.sm<=60)]; X=X[(X.typ=='retour')&(X.ent=='ligne')&(X.m==1)&(X.day>='2026-09')]
C=[X[X.r1>.9].iloc[-1],X[X.r1<-.9].iloc[-1]]; U=pd.to_datetime(T,unit='s',utc=True).tz_convert('Europe/Paris')
fig,ax=plt.subplots(2,1,figsize=(11,12),dpi=200)
for a,r in zip(ax,C):
    d=r.d; i=int(r.a); h=d*(M[:,2] if d>0 else M[:,3]); l=d*(M[:,3] if d>0 else M[:,2])
    # sommet du repli : plus haut signé des 8 h avant, dont la ligne descend jusqu'à l'entrée
    sm=int(r.sm); g=r.g
    s=sm-40; e=int(np.searchsorted(T,r.x1))+15; x=np.arange(s,e); c=np.where(M[s:e,4]>=M[s:e,1],'#2a9d6f','#d1495b')
    a.vlines(x,M[s:e,3],M[s:e,2],color=c,lw=.9); a.bar(x,np.abs(M[s:e,4]-M[s:e,1])+.01,bottom=np.minimum(M[s:e,1],M[s:e,4]),color=c,width=.75)
    a.plot([sm,i],[d*h[sm],d*(h[sm]+g*(i-sm))],color='#1f5fbf',lw=2,label='trendline courte'); st=r.e-d*r.R; tp=r.e+d*r.R
    a.hlines([r.e,st,tp],i,e,colors=['#222','#d1495b','#2a9d6f'],lw=1.8); 
    for v,t,k in((r.e,'entrée','#222'),(st,'stop','#d1495b'),(tp,'objectif 1 R','#2a9d6f')): a.text(e+1,v,t,va='center',color=k,fontsize=11)
    a.set_title(f"{'Achat' if d>0 else 'Vente'} du {U[i]:%d/%m/%Y à %H:%M}, zone {r.tf} cassée : {'gagné' if r.r1>0 else 'perdu'}",loc='left',fontsize=13); a.set_xlim(s,e+22); k=np.arange(s,e,max(15,(e-s)//8)); a.set_xticks(k); a.set_xticklabels([f'{U[q]:%H:%M}' for q in k]); a.grid(alpha=.2); a.spines[['top','right']].set_visible(False)
    print(r[['day','d','e','R','tf','r1','zp'] if 'zp' in r else ['day','d','e','R','tf','r1']].to_dict(),sm,i)
    a.axhspan(r.zp-.3*r.atr,r.zp+.3*r.atr,color='#e9b44c',alpha=.3,zorder=0); a.text(s+1,r.zp,'zone cassée',fontsize=11,color='#7a5200',va='center')
plt.tight_layout(); plt.savefig('exemples.png')
