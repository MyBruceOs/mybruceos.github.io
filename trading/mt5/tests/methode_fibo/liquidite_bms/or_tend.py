import sys; sys.path.insert(0,'/home/user/mybruceos.github.io/trading/mt5/tests/methode_fibo/liquidite_bms')
from res import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
def ch(t,a='XAUUSD'):
    X=pd.read_pickle(f'lbv6{t}_{a}.pkl'); return X[~X.news&X.r1.notna()&(X.jour>='2024')&(X.c<=.15)&(X.hny>=9.5)&(X.hny<14)&(X.m==1)&(X.T5>=.4)]
q=ch(''); T=ch('T'); P={}
def dd(v): c=np.r_[0,np.cumsum(v)]; return (np.maximum.accumulate(c)-c).max()
def serie(v):
    m=k=0
    for x in v: k=k+1 if x<0 else 0; m=max(m,k)
    return m
print('dernier jour',q.jour.max(),'risque moyen $',q.R.mean().round(2),'frais moyens R',q.c.mean().round(3))
for tp in(1,2,3):
    z=un(q,tp).copy(); c=f'r{tp}'; P[tp]=z; u,ix=np.unique(z.wk,return_inverse=True); W=rg.multinomial(len(u),np.ones(len(u))/len(u),4000); m=(W@np.bincount(ix,z[c]))/np.maximum(W@np.bincount(ix),1)
    print(f'\n{tp}R')
    for y in('2024','2025','2026','20'):
        w=z[z.jour.str.startswith(y)]; v=w[c].values; e=np.cumprod(1+.0125*v)[-1]-1
        print(y,'n',len(v),'objectif touché %.1f%%'%(100*(w[c]+w.c>=tp-1e-6).mean()),'positifs %.1f%%'%(100*(v>0).mean()),'total %+.1fR'%v.sum(),'par trade %+.3f'%v.mean(),'baisse max %.1fR'%dd(v),'série perdante',serie(v),'capital à 1,25%% : %+.1f%%'%(100*e))
    print('intervalle R/trade [%.3f ; %.3f] part >0 : %.2f'%(*np.percentile(m,[2.5,97.5]),(m>0).mean()),'| témoin sans liquidité %.3f (%d)'%(un(T,tp)[c].mean(),len(un(T,tp))),'| mois négatifs',(z.groupby(z.jour.str[:7])[c].sum()<0).sum(),'/',z.jour.str[:7].nunique())
    print('sans les 5 meilleurs trades %+.1fR'%np.sort(z[c].values)[:-5].sum(),'| achats %+.1fR (%d) ventes %+.1fR (%d)'%(z[z.d>0][c].sum(),(z.d>0).sum(),z[z.d<0][c].sum(),(z.d<0).sum()))
mo='Jan Fév Mar Avr Mai Juin Juil Aoû Sep Oct Nov Déc'.split(); fig,ax=plt.subplots(3,1,figsize=(13,8.6),dpi=140); cm=matplotlib.colors.LinearSegmentedColormap.from_list('x',['#d6404a','#f2f2f0','#1f9d63'])
for x,tp in zip(ax,(1,2,3)):
    z=P[tp]; G=np.full((3,13),np.nan)
    for i,y in enumerate(('2024','2025','2026')):
        for j in range(12):
            v=z[z.jour.str[:7]==f'{y}-{j+1:02d}'][f'r{tp}']; G[i,j]=v.sum() if len(v) else np.nan
        G[i,12]=z[z.jour.str[:4]==y][f'r{tp}'].sum()
    for i in range(3):
        for j in range(13):
            v=G[i,j]; t=j==12; co='#fafafa' if np.isnan(v) else cm(.5+.5*np.clip(v/(30 if t else 9),-1,1)); px=j+(.25 if t else 0)
            x.add_patch(plt.Rectangle((px,2-i),.95,.92,color=co)); x.text(px+.475,2-i+.46,'–' if np.isnan(v) else f'{v:+.1f}'.replace('.',','),ha='center',va='center',fontsize=11.5,weight='bold' if t else 'normal',color='#1a1a1a')
        x.text(-.15,2-i+.46,('2024','2025','2026')[i],ha='right',va='center',fontsize=12,weight='bold')
    for j in range(13): x.text(j+.475+(.25 if j==12 else 0),3.1,(mo+['Total'])[j],ha='center',fontsize=11,color='#555')
    x.set_xlim(-.8,13.3); x.set_ylim(0,3.6); x.axis('off'); s=z[f'r{tp}'].sum(); x.set_title(f'Objectif {tp}R : {s:+.1f} R sur 3 ans'.replace('.',','),loc='left',fontsize=14,weight='bold')
fig.suptitle('Or, liquidité + CHoCH + 50 %, dans la tendance : gain ou perte par mois, en R',x=.01,ha='left',fontsize=16,weight='bold'); fig.text(.01,.012,'New York, frais déduits, hors CPI / NFP / Fed. 2026 : données jusqu\'au 27 novembre. « – » : aucun trade.',fontsize=10.5,color='#555'); fig.tight_layout(rect=(0,.03,1,.96)); fig.savefig('or_tendance_mois.png')
