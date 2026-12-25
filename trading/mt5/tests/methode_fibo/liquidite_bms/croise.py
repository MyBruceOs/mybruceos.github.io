from res5 import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
G=X[X.act=='XAUUSD']; f=dict(F); nomR=['1R','2R','3R','1re liquidité','2e liquidité','Liq. externe']
B=[('Toute la session New York (15 h 30 - 20 h)','New York 15h30-20h'),('Tes 3 règles : interne + imbalance + retour non direct','LES 3 RÈGLES'),('Premier signal du jour','1er signal'),('Premier signal du jour, 15 h 30 - 16 h 30','1er signal 15h30-16h30'),('Premier signal + imbalance + retour non direct','1er + imbalance + non direct')]
def dd(v): c=np.r_[0,np.cumsum(v)]; return (np.maximum.accumulate(c)-c).max()
V=lambda x,n=1:f'{x:+.{n}f}'.replace('.',',').replace('-','−')
cm=matplotlib.colors.LinearSegmentedColormap.from_list('x',['#d6404a','#f2f2f0','#1f9d63'])
fig,ax=plt.subplots(figsize=(11.5,17.2),dpi=130); y=0; ax.axis('off')
for t,n in B:
    print('\n'+t); ax.text(0,y-.25,t,fontsize=14.5,weight='bold',va='bottom')
    for j,c in enumerate(['Trades']+nomR): ax.text(1.35+j*1.3+(0 if j else -.1),y+.22,c,ha='center',va='center',fontsize=11,color='#555')
    q=G[f[n][G.index]]; P={k:s(q,k) for k in K}
    for i,yr in enumerate(('2024','2025','2026','20')):
        yy=y+.45+i*.72; tot=yr=='20'; ax.text(0,yy+.33,'3 ans' if tot else yr,va='center',fontsize=12.5,weight='bold'); l=[]
        for j,k in enumerate(K):
            z=P[k]; v=z[z.jour.str.startswith(yr)][f'r{k}']; m=v.mean()
            if j==0: ax.text(1.25,yy+.33,str(len(v)),ha='center',va='center',fontsize=12,color='#333')
            ax.add_patch(plt.Rectangle((2.02+j*1.3,yy),1.26,.67,color=cm(.5+.5*np.clip(m/.5,-1,1)),ec='none'))
            ax.text(2.65+j*1.3,yy+.23,V(v.sum())+' R',ha='center',va='center',fontsize=12.5,weight='bold' if tot else 'normal',color='#111'); ax.text(2.65+j*1.3,yy+.5,f'{100*(v>0).mean():.0f} % gagnants',ha='center',va='center',fontsize=9.2,color='#333')
            l.append(f'{k}: {v.sum():+.1f} ({100*(v>0).mean():.1f}%, {len(v)})')
        print('3 ans' if tot else yr,' | '.join(l))
    yy=y+.45+4*.72; ax.text(0,yy+.15,'Baisse max',va='center',fontsize=11,color='#555'); l=[]
    for j,k in enumerate(K): d=dd(P[k][f'r{k}'].values); l.append(f'{k} {d:.1f}'); ax.text(2.65+j*1.3,yy+.15,f'{d:.0f} R',ha='center',va='center',fontsize=11,color='#8d1f27' if d>8 else '#333')
    print('baisse max',' '.join(l)); y+=4.35
ax.set_xlim(-.05,9.9); ax.set_ylim(y-.3,-.75); fig.suptitle('Or, dans la tendance : gain par année et par objectif',x=.02,ha='left',fontsize=18,weight='bold',y=.992)
fig.text(.02,.006,'Frais déduits, sortie au plus tard à 22 h, hors CPI / NFP / Fed. 2026 arrêté au 27 novembre. Trades : nombre à 1R.\nBaisse max en rouge : au-delà de 8 R, soit la limite FTMO de 10 % avec 1,25 % de risque.',fontsize=10.5,color='#555'); fig.tight_layout(rect=(0,.025,1,.985)); fig.savefig('tableau_croise.png')
# hasard : règle « retour non direct » et sélection finale contre tirages de même taille
for n in('retour non direct','1er + imbalance + non direct','LES 3 RÈGLES'):
    q=G[f[n][G.index]]
    for k in('1','3','EX'):
        b=s(G,k)[f'r{k}'].values; v=s(q,k)[f'r{k}']; D=np.array([rg.choice(b,len(v),False).mean() for _ in range(5000)]); u,ix=np.unique(s(q,k).wk,return_inverse=True); W=rg.multinomial(len(u),np.ones(len(u))/len(u),4000); e=(W@np.bincount(ix,v))/np.maximum(W@np.bincount(ix),1)
        print(n,k,'%+.2f'%v.mean(),'IC [%+.2f ; %+.2f]'%tuple(np.percentile(e,[2.5,97.5])),'| tirage au hasard fait mieux : %.1f%%'%(100*(D>=v.mean()).mean()),'| hors nov 2026 %+.1f'%v[s(q,k).jour.str[:7]!='2026-11'].sum(),'| sans 5 meilleurs %+.1f'%np.sort(v)[:-5].sum())
