import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from us import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
g=X.act=='XAUUSD'
print('Décalage : WR 1R / total 1R / total 3R (n)\ndébut\\fin NY  '+'            '.join(f'{r}h' for r in(12,13,14,15)))
for l in(8,8.25,8.5,8.75,9,9.25,9.5,9.75):
    t=[]
    for r in(12,13,14,15):
        q=X[pr((h>=l)&(h<r))&X.ok&g]; a,b=s(q,1).r1,s(q,3).r3; t.append(f'{100*(a>0).mean():.0f}% {a.sum():+.0f} {b.sum():+.0f} ({len(a)})')
    print(f'{l:5.2f}',' | '.join(t))
m=pr((h>=8.5)&(h<14))&X.ok&g; q=X[m]; al=X[(h>=8.5)&(h<14)&g]
for k in('1','3','EX'):
    z=s(q,k); v=z[f'r{k}']; b=s(al,k)[f'r{k}'].values; D=np.array([rg.choice(b,len(v),False).mean() for _ in range(5000)]); u,ix=np.unique(z.wk,return_inverse=True); Wt=rg.multinomial(len(u),np.ones(len(u))/len(u),4000); n=np.maximum(Wt@np.bincount(ix),1); e=(Wt@np.bincount(ix,v))/n; w=100*(Wt@np.bincount(ix,v>0))/n
    print(k,'moitiés %+.2f %+.2f'%(v[z.jour<'2025-07'].mean(),v[z.jour>='2025-07'].mean()),'IC R [%+.2f;%+.2f] IC WR [%.0f;%.0f]'%(*np.percentile(e,[2.5,97.5]),*np.percentile(w,[2.5,97.5])),'hasard fait mieux %.1f%%'%(100*(D>=v.mean()).mean()),'compte 1,25%% %+.1f%%'%(100*(np.prod(1+.0125*v)-1)),'frais doublés %+.1f'%(v-z.c).sum(),'hors nov 2026 %+.1f'%v[z.jour.str[:7]!='2026-11'].sum())
print('part entrées avant 15h30 :',(q.hny<9.5).mean().round(2))
V=lambda x:f'{x:+.1f}'.replace('.',',').replace('-','−'); cm=matplotlib.colors.LinearSegmentedColormap.from_list('x',['#d6404a','#f2f2f0','#1f9d63'])
C=[('14 h 30 - 15 h 30',8.5,9.5),('15 h 30 - 16 h 30',9.5,10.5),('16 h 30 - 18 h',10.5,12),('18 h - 20 h',12,14),('15 h 30 - 20 h',9.5,14),('14 h 30 - 20 h',8.5,14),('14 h - 22 h',8,16)]
fig,axs=plt.subplots(2,1,figsize=(11,11.6),dpi=130)
for ax,k,t in zip(axs,('1','3'),('Objectif 1R','Objectif 3R')):
    ax.axis('off'); ax.set_title(t,loc='left',fontsize=15,weight='bold')
    for j,c in enumerate(('2024','2025','2026','3 ans')): ax.text(3.9+j*1.75,-.12,c,ha='center',fontsize=11.5,color='#555')
    ax.text(2.45,-.12,'Trades',ha='center',fontsize=11.5,color='#555'); ax.text(10.7,-.12,'Baisse max',ha='center',fontsize=11.5,color='#555')
    for i,(n,l,r) in enumerate(C):
        y=i*.8+(.15 if i>3 else 0); z=s(X[pr((h>=l)&(h<r))&X.ok&g],k); v=z[f'r{k}']; best=n=='14 h 30 - 20 h'; ax.text(0,y+.36,n,va='center',fontsize=13,weight='bold' if best else 'normal'); ax.text(2.45,y+.36,len(v),ha='center',va='center',fontsize=12)
        for j,yr in enumerate(('2024','2025','2026','20')):
            w=v[z.jour.str.startswith(yr)]; ax.add_patch(plt.Rectangle((3.05+j*1.75,y),1.7,.74,color=cm(.5+.5*np.clip(w.mean()/.5,-1,1)),ec='none')); ax.text(3.9+j*1.75,y+.26,f'{100*(w>0).mean():.0f} %',ha='center',va='center',fontsize=14,weight='bold' if j==3 or best else 'normal'); ax.text(3.9+j*1.75,y+.55,V(w.sum())+' R',ha='center',va='center',fontsize=10.5,color='#222')
        d=dd(v.values); ax.text(10.7,y+.36,f'{d:.1f} R'.replace('.',','),ha='center',va='center',fontsize=12,color='#8d1f27' if d>8 else '#333')
    ax.set_xlim(-.05,11.4); ax.set_ylim(6,-.45)
fig.suptitle('Or : premier signal + imbalance + retour non direct, par horaire',x=.02,ha='left',fontsize=17,weight='bold'); fig.text(.02,.008,'En gros : % de trades gagnants. En petit : gain en R, frais déduits. Heures de Paris, hors CPI / NFP / Fed. 2026 arrêté au 27 novembre.\n« Premier signal » compté dans chaque horaire. Baisse max en rouge au-delà de 8 R (limite FTMO de 10 % à 1,25 % de risque).',fontsize=10,color='#555'); fig.tight_layout(rect=(0,.035,1,.975)); fig.savefig('horaires_us.png')
