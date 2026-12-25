from alloc7 import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
cm=LinearSegmentedColormap.from_list('x',['#d6404a','#f2f2f0','#1f9d63']); MM='Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc'.split(); AN=('2024','2025','2026')
fr=lambda x,n=1:f'{x:,.{n}f}'.replace(',',' ').replace('.',',').replace('-','−')
def case(ax,x,y,w,t,c,b=False,fs=12.5): ax.add_patch(plt.Rectangle((x+.02,y+.03),w-.04,.94,color=c,ec='none')); ax.text(x+w/2,y+.5,t,ha='center',va='center',fontsize=fs,weight='bold' if b else 'normal',color='#111')
def ent(ax,x,y,t,fs=11): ax.text(x,y,t,ha='center',va='center',fontsize=fs,color='#555')
def fin(f,ax,xm,y,t,n,p,bas=.05,ht=.1): ax.set_xlim(-.05,xm); ax.set_ylim(y,ht); f.suptitle(t,x=.02,ha='left',fontsize=18,weight='bold',y=.988); f.text(.02,.012,n,fontsize=10.5,color='#555'); f.tight_layout(rect=(0,bas,1,.97)); f.savefig(p); plt.close()
O=pickle.load(open('alloc7.pkl','rb'))
# 1. quel risque
C=[('400k en 6 mois',lambda k:O[k[0],0,k[1]][0,1]['p6'],'%'),('2024',lambda k:O[k[0],0,k[1]][2024,1]['m12'],'k'),('2025',lambda k:O[k[0],0,k[1]][2025,1]['m12'],'k'),('2026',lambda k:O[k[0],0,k[1]][2026,1]['m12'],'k'),('3 ans',lambda k:O[k[0],0,k[1]][0,1]['m12'],'k'),('Pertes 5 %\nplus grosses',lambda k:O[k[0],.05,k[1]][0,1]['m12'],'k'),('Avantage\n÷ 2',lambda k:O[k[0],0,k[1]][0,.5]['m12'],'k2'),('Comptes perdus\npar an',lambda k:O[k[0],0,k[1]][0,1]['perdus'],'p'),('À sec\n(avantage ÷ 2)',lambda k:O[k[0],0,k[1]][0,.5]['mort'],'s')]
X=[3.1,4.9,6.2,7.5,8.8,10.1,11.6,13.,14.6]; W=[1.6,1.3,1.3,1.3,1.3,1.5,1.3,1.6,1.5]
f,ax=plt.subplots(figsize=(16,13.6),dpi=130); ax.axis('off'); y=.75
for t,nm,best in(('Aujourd’hui : Desk Key seule, sans garde-fou du jour','sans',1.35),('Avec le garde-fou du jour à 4,2 % et l’or 3R à 1 %','garde',1.35)):
    ax.text(0,y-.2,t,fontsize=15,weight='bold',va='bottom'); y+=.15; ent(ax,8.25,y,'Argent touché en 12 mois, tout déduit',11.5); y+=.5
    for (c,_,_),x,w in zip(C,X,W): ent(ax,x+w/2,y,c)
    y+=.4
    for r in RS:
        b=r==best; ax.text(.1,y+.5,f'Risque {fr(r,2).rstrip("0").rstrip(",")} %'+('  ← conseillé' if b else ''),fontsize=13,va='center',weight='bold' if b else 'normal')
        for (c,fn,u),x,w in zip(C,X,W):
            v=fn((nm,r)); tx={'%':fr(v,0)+' %','k':fr(v,0)+' k€','k2':fr(v,0)+' k€','p':fr(v,1),'s':fr(v,0)+' %'}[u]; col={'%':cm(np.clip((v-40)/55,0,1)),'k':cm(np.clip(v/420,0,1)),'k2':cm(np.clip(v/145,0,1)),'p':cm(1-np.clip(v/12,0,1)),'s':cm(1-np.clip((v-4)/22,0,1))}[u]; case(ax,x,y,w,tx,col,b=b,fs=13)
        y+=1
    y+=1.35
fin(f,ax,16.2,y-1.1,'Quel risque par trade pour aller à 400 000 $ financés ?','Départ : ton 50k financé et 2 × 540 € en réserve. Les versements rachètent des challenges de 100k jusqu’à 400 000 $. Mêmes trades sur tous les comptes.\n4 000 parcours au hasard par case, par blocs de 8 semaines pour garder les vraies séries de pertes. « À sec » : plus de compte ni de quoi en racheter.\n« Avantage ÷ 2 » : tes trades rapportent deux fois moins que dans le backtest. « Pertes 5 % plus grosses » : stops mal exécutés.','alloc_risque.png')
# 2. les deux rachats
f,ax=plt.subplots(figsize=(15,9.6),dpi=130); ax.axis('off'); y=.75
D=[('400k en\n6 mois',lambda o:o[0,1]['p6'],'%'),('400k en\n12 mois',lambda o:o[0,1]['p12'],'%'),('Une fois sur\ndeux, avant',lambda o:o[0,1]['t400'],'t'),('À sec',lambda o:o[0,1]['mort'],'s'),('400k en\n12 mois',lambda o:o[0,.5]['p12'],'%'),('À sec',lambda o:o[0,.5]['mort'],'s'),('Argent touché\nen 24 mois',lambda o:o[0,.5]['m24'],'k')]
XD=[4.6,5.9,7.2,8.5,10.1,11.4,12.7]
ent(ax,7.2,-.05,'Backtest',12.5); ent(ax,12.1,-.05,'Avantage ÷ 2',12.5)
for (c,_,_),x in zip(D,XD): ent(ax,x+(.9 if x>12 else .65),.6,c)
y=1
for ta,px in((50,690),(100,1080),(200,2160)):
    ax.text(0,y+.6,f'Comptes de {ta} 000 $  (les 2 : {fr(px,0)} €)',fontsize=14,weight='bold',va='center'); y+=1
    for q in('les 2 tout de suite','1 tout de suite, 1 en réserve','les 2 en réserve'):
        o=O['achat',q,ta]; b=q=='les 2 en réserve' and ta==100; ax.text(.1,y+.5,(q[0].upper()+q[1:]),fontsize=13,va='center',weight='bold' if b else 'normal')
        for (c,fn,u),x in zip(D,XD): v=fn(o); w=1.8 if x>12 else 1.3; case(ax,x,y,w,{'%':fr(v,0)+' %','t':fr(v,1)+' mois','s':fr(v,0)+' %','k':fr(v,0)+' k€'}[u],{'%':cm(np.clip((v-65)/35,0,1)),'t':cm(1-np.clip((v-1)/5,0,1)),'s':cm(1-np.clip(v/25,0,1)),'k':cm(np.clip((v-215)/120,0,1))}[u],b=b,fs=13)
        y+=1
    y+=.25
fin(f,ax,14.7,y+.1,'Tes 2 rachats : tout de suite ou en réserve ?','Desk Key 1,35 %, or 3R à 1 % si Desk Key n’a encore rien ouvert dans la journée, challenge à 1,35 %. « En réserve » : tu attends le premier retrait, qui paie les challenges suivants,\net tes 2 rachats ne servent que si le compte saute. Le budget de départ dépend de la taille choisie.','alloc_achat.png',.07,-.3)
# 3 et 4. vrai déroulé
PLN=[('Plan conseillé : Desk Key 1,35 % + or 1 %','OM1',4.8,1,dict(rf=1.35)),('Le même plan, avantage divisé par deux','OM1',4.8,.5,dict(rf=1.35)),('À titre de comparaison : la même chose à 2 % de risque','OM1',4.8,1,dict(rf=2,rc=2))]
RP=[(n,replay(m,p,e,**kw)) for n,m,p,e,kw in PLN]
f,ax=plt.subplots(figsize=(15,13.2),dpi=130); ax.axis('off'); y=.6
for n,(R,mo,cu) in RP:
    ok=[a[0]/21 for a in R.values() if a[0]<9999]; ko=[k for k,a in R.items() if a[0]>=9999 and a[1]>=126]
    print(n,'| 400k atteint',len(ok),'sur',len(R),'médiane',round(np.median(ok),1),'max',round(max(ok),1),'échecs avec 6 mois de recul',ko)
    ax.text(0,y-.12,n,fontsize=14.5,weight='bold',va='bottom')
    for j,c in enumerate(MM): ent(ax,1.4+j,y+.25,c)
    y+=.5
    for yr in AN:
        ax.text(0,y+.5,yr,fontsize=12.5,weight='bold',va='center')
        for j in range(12):
            a=R.get(f'{yr}-{j+1:02d}')
            if a: t=a[0]/21; case(ax,.9+j,y,1,fr(t) if a[0]<9999 else ('jamais' if a[1]>=252 else 'en cours'),cm(1-np.clip((t-1)/7,0,1)) if a[0]<9999 else (cm(0.) if a[1]>=252 else '#e6e6e3'),fs=13 if a[0]<9999 else 10.5)
        y+=1
    y+=1
fin(f,ax,13,y-.6,'Si tu avais démarré ce mois-là : combien de mois pour avoir 400 000 $ financés ?','Trades du backtest dans leur ordre réel. Départ le premier jour du mois avec un 50k financé et 2 rachats de 100k en réserve.\n« En cours » : 400 000 $ pas encore atteints au 27 novembre 2026, avec moins d’un an de recul. « Jamais » : pas atteints malgré un an ou plus.','alloc_depart.png',.05)
f,ax=plt.subplots(figsize=(16,9.4),dpi=130); ax.axis('off'); y=.6
for n,(R,mo,cu) in RP[:2]:
    v=np.diff(np.r_[0,[c[0] for c in cu]])/1000; ms=dict(zip(mo,v)); ax.text(0,y-.12,n,fontsize=14.5,weight='bold',va='bottom'); ax.text(13.98,y-.12,f'{fr(cu[-1][1],0)} comptes perdus, {fr(cu[-1][2],0)} challenges achetés en 35 mois',fontsize=11,color='#555',va='bottom',ha='right')
    print(n,'total',round(cu[-1][0]),[round(sum(x for m,x in ms.items() if m[:4]==a),1) for a in AN],'perdus',cu[-1][1],'achetés',cu[-1][2],'mois<=0',sum(x<=0 for x in v))
    for j,c in enumerate(MM): ent(ax,1.32+j*.95,y+.25,c)
    ent(ax,13.2,y+.25,'Année'); y+=.5
    for a in AN:
        ax.text(0,y+.5,a,fontsize=12.5,weight='bold',va='center'); l=[ms.get(f'{a}-{j+1:02d}') for j in range(12)]
        for j,x in enumerate(l):
            if x is not None: case(ax,.85+j*.95,y,.95,fr(x,1) if abs(x)<10 else fr(x,0),cm(.5+.5*np.clip(x/45,-1,1)) if x>.05 else cm(.12) if x<-.05 else cm(.35),fs=12.5)
        s=sum(x for x in l if x is not None); case(ax,12.4,y,1.6,fr(s,0)+' k€',cm(.5+.5*np.clip(s/400,-1,1)),b=True); y+=1
    y+=1
fin(f,ax,14.1,y-.6,'Argent touché mois par mois, en milliers d’euros (départ janvier 2024)','Départ avec un seul 50k financé, trades du backtest dans leur ordre réel, challenges déduits, tout l’argent reste dans la caisse. Part de 80 % puis 90 % avec le plan d’évolution.\nRouge : plus dépensé en challenges que reçu. Rose : rien reçu. Ces montants supposent que le backtest se répète : à lire surtout pour l’ordre de grandeur et la régularité.','alloc_mois.png',.075)
