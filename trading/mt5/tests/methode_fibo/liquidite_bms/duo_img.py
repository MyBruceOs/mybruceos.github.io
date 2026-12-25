import io,contextlib
from challenge import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap,TwoSlopeNorm
O=json.load(open('duo.json')); cm=LinearSegmentedColormap.from_list('x',['#d6404a','#f2f2f0','#1f9d63']); NS=TwoSlopeNorm(75,55,97); MO='Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc'.split(); fr=lambda x,n=1:f'{x:.{n}f}'.replace('.',',').replace('-','−'); sg=lambda v,n=1:('+' if v>0 else '')+fr(v,n)
def case(ax,x,y,w,t,c,b=False,fs=13): ax.add_patch(plt.Rectangle((x+.02,y+.03),w-.04,.94,color=c,ec='none')); ax.text(x+w/2,y+.5,t,ha='center',va='center',fontsize=fs,weight='bold' if b else 'normal',color='#111')
H=[('2024','2024','both'),('2025','2025','both'),('2026','2026','both'),('3 ans','0','both'),('Avantage\n÷ 2','moitie','both'),('Fini en\n3 mois','0','i3')]
f,ax=plt.subplots(figsize=(13,13.5),dpi=130); ax.axis('off'); y=.9
for j,c in enumerate(H): ax.text(3.6+j*1.15,.35,c[0],ha='center',va='center',fontsize=11,color='#555')
for j,c in enumerate(('Durée\nmédiane','Perdu par la\nlimite du jour')): ax.text(3.6+(6+j)*1.15+.1*j,.35,c,ha='center',va='center',fontsize=11,color='#555')
for t,d in(('Desk Key à 1 %','1>1'),('Desk Key à 1,25 % puis 1 % en phase 2','1.25>1'),('Desk Key à 1,25 %','1.25>1.25')):
    ax.text(0,y+.7,t,fontsize=14,weight='bold',va='center'); y+=1.1
    for n,k in(('seul',f'DK {d}'),('+ or 1R à 1,5 %',f'1R 1.5 + DK {d}'),('+ or 3R à 1 %',f'3R 1 + DK {d}'),('+ or 3R à 1,25 %',f'3R 1.25 + DK {d}'),('+ or 3R à 1,5 %',f'3R 1.5 + DK {d}')):
        ax.text(.1,y+.5,n,fontsize=12.5,va='center'); o=O[k]
        for j,(c,a,b) in enumerate(H): v=o[a][b]; case(ax,3.025+j*1.15,y,1.15,f'{v:.0f} %',cm(NS(np.clip(v,55,97))),b=j==3)
        ax.text(3.6+6*1.15,y+.5,f"{fr(o['0']['med'])} mois",ha='center',va='center',fontsize=12.5); q=o['0']['jour']; ax.text(3.7+7*1.15,y+.5,f'{q:.0f} %',ha='center',va='center',fontsize=12.5,color='#8d1f27' if q>=1 else '#333'); y+=1
ax.set_xlim(-.05,12.6); ax.set_ylim(y+.1,-.1); f.suptitle('Desk Key + or 3R : réussite des deux phases du challenge',x=.02,ha='left',fontsize=18,weight='bold',y=.988)
f.text(.02,.008,'Monte Carlo, 30 000 challenges par case. 2024, 2025, 2026 : semaines tirées dans cette année-là seulement.\nDesk Key : US100, SP500, or, FTSE après-midi, FTSE matin (risque × 0,8). Avantage ÷ 2 : les mêmes trades rapportent deux fois moins.',fontsize=10.5,color='#555'); f.tight_layout(rect=(0,.04,1,.975)); f.savefig('duo_plans.png'); plt.close()
mm=np.array([str(d)[:7] for d in DAY]); f,ax=plt.subplots(figsize=(15.5,19.5),dpi=130); ax.axis('off'); y=0
def tete(t,an=True):
    global y; ax.text(0,y-.1,t,fontsize=14.5,weight='bold',va='bottom')
    for j,c in enumerate(MO): ax.text(1.4+j,y+.25,c,ha='center',va='center',fontsize=11,color='#555')
    if an: ax.text(13.75,y+.25,'Année',ha='center',va='center',fontsize=11,color='#555')
    y+=.5
for n,k,g,k2 in(('Gain mensuel : or 3R à 1 % + Desk Key à 1 %','3',1,None),('Gain mensuel : or 3R à 1,25 % + Desk Key à 1 %','3',1.25,None),('Gain mensuel : or 1R à 1,5 % + Desk Key à 1 %','1',1.5,None)):
    tete(n); z=serie(k)[0]*g+serie('DK')[0]; T=np.full((3,12),np.nan)
    for i,yr in enumerate(('2024','2025','2026')):
        ax.text(0,y+.5,yr,fontsize=12.5,weight='bold',va='center')
        for j in range(12):
            if yr=='2026' and j==11: continue
            v=T[i,j]=z[mm==f'{yr}-{j+1:02d}'].sum(); case(ax,.9+j,y,1,sg(v),cm(.5+.5*np.clip(v/15,-1,1)),fs=12.5)
        v=np.nansum(T[i]); case(ax,13.1,y,1.3,sg(v,0)+' %',cm(.5+.5*np.clip(v/150,-1,1)),b=True); y+=1
    print(n,np.nansum(T,1).round(0),'négatifs',[(T[i]<-.01).sum() for i in range(3)],'pire',np.nanmin(T).round(1)); y+=.95
for n,k in(('Challenge lancé le 1er du mois : or 3R à 1 % + Desk Key à 1 % (durée en mois)','3R 1 + DK 1>1'),('Challenge lancé le 1er du mois : or 3R à 1,25 % + Desk Key à 1 % (durée en mois)','3R 1.25 + DK 1>1')):
    tete(n,False); print(n,[MO[i%12]+' '+str(2024+i//12) for i,q in enumerate(O[k]['dep']) if q[0]!=1])
    for i,yr in enumerate(('2024','2025','2026')):
        ax.text(0,y+.5,yr,fontsize=12.5,weight='bold',va='center')
        for j in range(12):
            if yr=='2026' and j==11: continue
            s_,d_=O[k]['dep'][i*12+j]; t,c=((fr(d_),cm(1.-.4*min(d_,6)/6)) if s_==1 else ('perdu',cm(.02)) if s_==-1 else ('…','#e6e6e4')); case(ax,.9+j,y,1,t,c,fs=12.5)
        y+=1
    y+=.95
ax.set_xlim(-.05,14.5); ax.set_ylim(y-.8,-.7); f.suptitle('Mois par mois : Desk Key + or 3R',x=.02,ha='left',fontsize=18,weight='bold',y=.99); f.text(.02,.008,'Gains en % du capital de départ, frais déduits, vrais trades dans le vrai ordre. Novembre 2026 arrêté au 27.',fontsize=10.5,color='#555'); f.tight_layout(rect=(0,.02,1,.98)); f.savefig('duo_mois.png')
