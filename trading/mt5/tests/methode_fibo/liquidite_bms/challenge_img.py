from challenge import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap,TwoSlopeNorm
O=json.load(open('challenge.json')); cm=LinearSegmentedColormap.from_list('x',['#d6404a','#f2f2f0','#1f9d63']); NS=TwoSlopeNorm(70,30,97); Yl=('2024','2025','2026'); MO='Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc'.split(); fr=lambda x,n=1:f'{x:.{n}f}'.replace('.',',').replace('-','−')
def case(ax,x,y,w,t,c,sub=None,b=False,fs=13):
    ax.add_patch(plt.Rectangle((x+.02,y+.03),w-.04,.94,color=c,ec='none')); ax.text(x+w/2,y+(.5 if not sub else .38),t,ha='center',va='center',fontsize=fs,weight='bold' if b else 'normal',color='#111')
    if sub: ax.text(x+w/2,y+.75,sub,ha='center',va='center',fontsize=fs*.68,color='#333')
def pied(f,t): f.text(.02,.008,t,fontsize=10.5,color='#555',va='bottom')
# 1. or seul
C=['2024','2025','2026','3 ans','Règle 2× moins\nbonne']; f,ax=plt.subplots(figsize=(11.5,17),dpi=130); ax.axis('off'); y=0
for k,n in(('1','Objectif 1R'),('2','Objectif 2R'),('3','Objectif 3R'),('EX','Objectif liquidité externe')):
    ax.text(0,y-.15,n,fontsize=15,weight='bold',va='bottom')
    for j,c in enumerate(C+['Durée\nmédiane','Compte\nperdu']): ax.text(2.45+j*1.25,y+.3,c,ha='center',va='center',fontsize=10.5,color='#555')
    y+=.75
    for r in(1,1.25,1.5,2,2.5,3):
        o=O[f'or|{k}|{r}']; ax.text(0,y+.5,f'Risque {fr(r,2).rstrip("0").rstrip(",")} %',va='center',fontsize=12.5)
        for j,c in enumerate(('2024','2025','2026','0','moitie')): v=o[c]['both']; case(ax,1.82+j*1.25,y,1.25,f'{v:.0f} %',cm(NS(np.clip(v,30,97))),b=c=='0')
        ax.text(2.45+5*1.25,y+.5,f"{fr(o['0']['med'])} mois",ha='center',va='center',fontsize=12); ax.text(2.45+6*1.25,y+.5,f"{o['0']['ko']:.0f} %",ha='center',va='center',fontsize=12,color='#8d1f27' if o['0']['ko']>=10 else '#333'); y+=1
    y+=1
ax.set_xlim(-.05,10.7); ax.set_ylim(y-.7,-.8); f.suptitle('Or seul : réussite des deux phases du challenge, année par année',x=.02,ha='left',fontsize=17.5,weight='bold',y=.992)
pied(f,'Monte Carlo, 10 000 challenges par case, semaines tirées dans l\'année indiquée. +10 % puis +5 %, perte max 10 %, perte du jour 5 %, frais déduits.\nLe reste : compte perdu, ou pas fini après 24 mois. Durée et compte perdu : colonne 3 ans.'); f.tight_layout(rect=(0,.03,1,.985)); f.savefig('ch_or.png'); plt.close()
# 2. comparatif des plans
P=[('Or seul',None),('1R à 1,5 %','or|1|1.5'),('1R à 2 %','or|1|2'),('1R : 2,5 % puis 1,5 %','or|1|2.5>1.5'),('2R à 1,25 %','or|2|1.25'),('3R à 1,25 %','or|3|1.25'),('Desk Key actuel (4 graphiques)',None),('1 %','dk|1'),('1,25 % puis 1 %','dk|1.25>1'),('1,25 %','dk|1.25'),('1,5 %','dk|1.5'),('Les deux ensemble (or 1R + Desk Key)',None),('Or 1 % + Desk Key 1 %','2|1|1+1'),('Or 1,5 % + Desk Key 1 %','2|1|1.5+1'),('Or 2 % + Desk Key 1 %','2|1|2+1'),('Or 1,25 % + Desk Key 1,25 %','2|1|1.25+1.25'),('Or 1,5 % + Desk Key 1,25 %','2|1|1.5+1.25')]
f,ax=plt.subplots(figsize=(14,13),dpi=130); ax.axis('off'); y=.9; H=[('Phase 1','0','p1'),('Phase 2','0','p2'),('2 phases','0','both'),('2024','2024','both'),('2025','2025','both'),('2026','2026','both'),('Avantage\n÷ 2','moitie','both'),('Fini en\n3 mois','0','i3'),('Fini en\n6 mois','0','i6')]
for j,c in enumerate(H): ax.text(3.9+j*1.05,.35,c[0],ha='center',va='center',fontsize=11,color='#555')
ax.text(3.9+9*1.05,.35,'Durée\nmédiane',ha='center',va='center',fontsize=11,color='#555')
for n,k in P:
    if k is None: ax.text(0,y+.72,n,fontsize=13.5,weight='bold',va='center'); y+=1.1; continue
    ax.text(.1,y+.5,n,fontsize=12.5,va='center')
    for j,(c,a,b) in enumerate(H): v=O[k][a][b]; case(ax,3.375+j*1.05,y,1.05,f'{v:.0f} %',cm(NS(np.clip(v,30,97))),b=j==2)
    ax.text(3.9+9*1.05,y+.5,f"{fr(O[k]['0']['med'])} mois",ha='center',va='center',fontsize=12.5); y+=1
ax.set_xlim(-.05,13.95); ax.set_ylim(y+.1,-.1); f.suptitle('Réussir le challenge : or seul, Desk Key, ou les deux',x=.02,ha='left',fontsize=18,weight='bold',y=.988); pied(f,'2024, 2025, 2026 : réussite des deux phases si toutes les semaines ressemblaient à cette année-là. « Puis » : risque en phase 1, puis en phase 2.\nDesk Key : US100, SP500, or, FTSE après-midi, FTSE matin (risque × 0,8). Avantage ÷ 2 : les mêmes trades rapportent deux fois moins.'); f.tight_layout(rect=(0,.04,1,.975)); f.savefig('ch_plans.png'); plt.close()
# 3. départs réels et 4. gain mois par mois
M=[('Or seul, 1R à 1,5 %','or|1|1.5','1',1.5,0),('Or seul, 2R à 1,25 %','or|2|1.25','2',1.25,0),('Or seul, 3R à 1,25 %','or|3|1.25','3',1.25,0),('Desk Key actuel à 1 %','dk|1','1',0,1),('Les deux : or 1R à 1,5 % + Desk Key à 1 %','2|1|1.5+1','1',1.5,1)]
mm=np.array([f'{d}'[:7] for d in DAY]); f,ax=plt.subplots(figsize=(14.5,15.5),dpi=130); f2,bx=plt.subplots(figsize=(15.5,19),dpi=130); y=z=0; T={}
for a in(ax,bx): a.axis('off')
for n,k,o,rg_,rd2 in M:
    for a,q in((ax,y),(bx,z)):
        a.text(0,q-.1,n,fontsize=14.5,weight='bold',va='bottom')
        for j,c in enumerate(MO): a.text(1.4+j,q+.25,c,ha='center',va='center',fontsize=11,color='#555')
    bx.text(13.75,z+.25,'Année',ha='center',va='center',fontsize=11,color='#555'); y+=.5; z+=.5; g=serie(o)[0]*rg_+serie('DK')[0]*rd2; T[n]=np.full((3,12),np.nan)
    for i,yr in enumerate(Yl):
        ax.text(0,y+.5,yr,fontsize=12.5,weight='bold',va='center'); bx.text(0,z+.5,yr,fontsize=12.5,weight='bold',va='center')
        for j in range(12):
            if yr=='2026' and j==11: continue
            s_,d_=O[k]['dep'][i*12+j]; t,c=((fr(d_)+' m',cm(1.-.42*min(d_,12)/12)) if s_==1 else ('perdu',cm(.02)) if s_==-1 else ('…','#e6e6e4')); case(ax,.9+j,y,1,t,c,fs=12.5)
            v=g[mm==f'{yr}-{j+1:02d}'].sum(); T[n][i,j]=v; case(bx,.9+j,z,1,('+' if v>0 else '')+fr(v),cm(.5+.5*np.clip(v/9,-1,1)),fs=12.5)
        v=np.nansum(T[n][i]); case(bx,13.1,z,1.3,('+' if v>0 else '')+fr(v,0)+' %',cm(.5+.5*np.clip(v/60,-1,1)),b=True); y+=1; z+=1
    bx.text(0,z+.5,'Moyenne',fontsize=11.5,color='#555',va='center'); a=np.nanmean(T[n],0)
    for j in range(12): case(bx,.9+j,z,1,('+' if a[j]>0 else '')+fr(a[j]),cm(.5+.5*np.clip(a[j]/9,-1,1)),fs=11.5)
    v=np.nansum(T[n],1).mean(); case(bx,13.1,z,1.3,('+' if v>0 else '')+fr(v,0)+' %',cm(.5+.5*np.clip(v/60,-1,1)),fs=12); y+=.95; z+=1.95
    t=T[n]; print(n,'| années',np.nansum(t,1).round(1),'| mois négatifs',[(int((t[i]<-.01).sum())) for i in range(3)],'| moyenne par mois',np.nanmean(t,0).round(1),'| pire',np.nanmin(t).round(1))
    d=O[k]['dep']; print('   départs',[' '.join(('%.1f'%q[1] if q[0]==1 else 'PERDU' if q[0]==-1 else '..') for q in d[i*12:i*12+12]) for i in range(3)])
ax.set_xlim(-.05,13); ax.set_ylim(y-.7,-.7); bx.set_xlim(-.05,14.5); bx.set_ylim(z-.8,-.7)
f.suptitle('Si tu avais lancé un challenge le 1er de chaque mois',x=.02,ha='left',fontsize=18,weight='bold',y=.99); pied(f,'Vrais trades dans le vrai ordre. Vert : les deux phases réussies, avec la durée en mois (plus foncé = plus rapide). Rouge : compte perdu.\nGris « … » : pas fini au 27 novembre 2026, fin des données.'); f.tight_layout(rect=(0,.04,1,.975)); f.savefig('ch_departs.png')
f2.suptitle('Gain de chaque mois, en % du compte',x=.02,ha='left',fontsize=18,weight='bold',y=.99); pied(f2,'Frais déduits, risque fixe sur le capital de départ. Novembre 2026 arrêté au 27. Moyenne : 3 ans (décembre : 2 ans).'); f2.tight_layout(rect=(0,.025,1,.98)); f2.savefig('ch_mois.png')
# contrôles
for n,k,p1,p2 in(('or 1R 1,5','1',(1.5,0),(1.5,0)),('or 3R 1,25','3',(1.25,0),(1.25,0)),('DK 1,25>1','1',(0,1.25),(0,1)),('DK 1','1',(0,1),(0,1)),('deux 1,5+1','1',(1.5,1),(1.5,1))):
    r=[mes(jour(tirage(0,6000,104,b,s_),serie(k),serie('DK'),p1,p2))['both'] for b in(1,2,4) for s_ in(5,6)]; print('contrôle blocs 1/2/4 semaines',n,np.round(r,1))
for k in('or|1|1.5','or|1|2','or|2|1.25','or|3|1.25','dk|1','2|1|1.5+1'): print(k,'2025 perdu %.0f en cours %.0f médiane %s'%tuple(O[k]['2025'][x] for x in('ko','cours','med')),'| 2024 méd',O[k]['2024']['med'],'2026 méd',O[k]['2026']['med'])
