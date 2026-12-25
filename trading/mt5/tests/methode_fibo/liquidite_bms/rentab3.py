# fréquence, séries de pertes, garde-fou strict, déroulé réel des versements
import rentab
from deux_or import *
MO=[f'{y}-{m:02d}' for y in(2024,2025,2026) for m in range(1,13)][:35]
DKt=pd.DataFrame([dict(t=t,d=d,a=a,r=r) for t,d,a,r in dk['tr']]).sort_values('t'); NVt=B['3'].assign(a='NV')[['t','d','a','r']]; N1t=B['1'].assign(a='NV')[['t','d','a','r']]
ALL=pd.concat([DKt,NVt]).sort_values('t'); ses=[d for d in dk['sess'] if '2024-01-01'<=d<'2026-11-28']
def stats(f):
    n=f.groupby('d').size().reindex(ses,fill_value=0); w=np.array([v for v in f.groupby([IX[d]//5 for d in f.d]).size()]); mo=f.groupby(f.d.str[:7]); m=mo.size().reindex(MO,fill_value=0); mr=mo.r.sum().reindex(MO,fill_value=0)
    e=np.r_[0,f.r.values.cumsum()]; pk=np.maximum.accumulate(e); d_=pd.to_datetime(f.d.values); best=0; last=d_[0]
    for i in range(len(f)):
        if e[i+1]>=pk[i+1]: last=d_[i]
        best=max(best,(d_[i]-last).days)
    return dict(n=len(f),mois=m,mr=mr,parmois=m.mean(),mini=m.min(),maxi=m.max(),semaine=len(f)/152,j0=100*(n==0).mean(),j1=100*(n==1).mean(),j2=100*(n==2).mean(),j3=100*(n>=3).mean(),wr=100*(f.r>0).mean(),serie=serie_p(f.r),neg=int((mr<0).sum()),dd=dd(f.r.values),creux=best,tot=f.r.sum())
if __name__=='__main__':
    for n,f in(('Desk Key',DKt),('or DK',DKt[DKt.a=='OR']),('nouvelle 3R',NVt),('DK + 3R',ALL),('DK + 1R',pd.concat([DKt,N1t]).sort_values('t'))):
        z=stats(f); print(n,{k:(round(float(v),1) if not isinstance(v,pd.Series) else None) for k,v in z.items() if k not in('mois','mr')}); print('   par an',[int(z['mois'][[m for m in MO if m[:4]==y]].sum()) for y in('2024','2025','2026')],'moy/mois',[round(z['mois'][[m for m in MO if m[:4]==y]].mean(),1) for y in('2024','2025','2026')],'| mois',list(z['mois']))
    # signaux où un trade or de Desk Key est déjà ouvert ou pris dans la même minute
    b=B['3']; op=[x.d in COM and COM[x.d][0]<=x.t<=COM[x.d][1] for x in b.itertuples()]; idem=[x.d in COM and COM[x.d][0]==x.t for x in b.itertuples()]
    for k in('1','3'): r=B[k].r.values; print(f'{k}R : même minute',sum(idem),'R',round(r[idem].sum(),1),'WR',round(100*(r[idem]>0).mean()),'| or déjà ouvert',sum(op),'R',round(r[op].sum(),1),'| reste',(~np.array(op)).sum(),'R',round(r[~np.array(op)].sum(),1),'WR',round(100*(r[~np.array(op)]>0).mean()),[round(r[(~np.array(op))&(b.d.str[:4]==y)].sum(),1) for y in('2024','2025','2026')])
    # garde-fou strict : chaque trade du jour compte son risque, gagnant ou perdant
    def strict(k,g,d,e,plaf=4.8):
        n=np.zeros(NW*5); lo=np.zeros(NW*5); c=np.zeros(NW*5)
        for i,l in enumerate(trades(k,e)):
            p=q=0.
            for src,x in l:
                r=min(g if src=='G' else d,max(0.,(plaf-q)/1.08))
                if r<.2: continue
                n[i]+=r*x; q+=r; p+=r*max(-x,0); c[i]+=1
            lo[i]=-p
        return n,lo,c
    print('garde-fou normal / strict, €/mois 3 ans')
    for g,d in((0,1.25),(0,1.5),(1,1.25),(1,1.5),(1.5,1.5),(0,2),(2,2)):
        i_=tirage(0,8000,52,1,21); c1=jours('3',1 if g else 0,1,1,True); print(d,g,round(res(chaine(i_,jours('3',g,d,1,True),c1,c1))['moy']),round(res(chaine(i_,strict('3',g,d,1),c1,c1))['moy']))
