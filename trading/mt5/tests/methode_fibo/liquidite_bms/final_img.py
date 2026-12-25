from final import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
cm=LinearSegmentedColormap.from_list('x',['#d6404a','#f2f2f0','#1f9d63']); bl=LinearSegmentedColormap.from_list('b',['#f2f2f0','#6fa3d8']); MM='Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc'.split()
fr=lambda x,n=1:f'{x:,.{n}f}'.replace(',',' ').replace('.',',').replace('-','−'); sg=lambda v,n=1:('+' if v>0 else '')+fr(v,n); AN=('2024','2025','2026')
def case(ax,x,y,w,t,c,b=False,fs=12.5): ax.add_patch(plt.Rectangle((x+.02,y+.03),w-.04,.94,color=c,ec='none')); ax.text(x+w/2,y+.5,t,ha='center',va='center',fontsize=fs,weight='bold' if b else 'normal',color='#111')
def ent(ax,x,y,t,fs=11): ax.text(x,y,t,ha='center',va='center',fontsize=fs,color='#555')
def fin(f,ax,xm,y,t,n,p,bas=.045,ht=.12): ax.set_xlim(-.05,xm); ax.set_ylim(y,ht); f.suptitle(t,x=.02,ha='left',fontsize=18,weight='bold',y=.988); f.text(.02,.01,n,fontsize=10.5,color='#555'); f.tight_layout(rect=(0,bas,1,.97)); f.savefig(p); plt.close()
O,RL=pickle.load(open('final.pkl','rb')); NVs=NVt[~NVt.d.isin(OUV)]; N1s=N1t[~N1t.d.isin(OUV)]; TOUT=pd.concat([DKt,NVs]).sort_values('t'); OR_=DKt[DKt.a=='OR']
# 1. fréquence
f,ax=plt.subplots(figsize=(15,14.5),dpi=130); ax.axis('off'); y=.6; S={}
for n,g,mx in(('Desk Key, 5 graphiques',DKt,34),('Nouvelle règle or (sans doubler l’or de Desk Key)',NVs,34),('Les deux ensemble',TOUT,34)):
    z=S[n]=stats(g); ax.text(0,y-.1,n,fontsize=14.5,weight='bold',va='bottom')
    for j,c in enumerate(MM): ent(ax,1.4+j,y+.25,c)
    ent(ax,13.75,y+.25,'Par mois'); y+=.5
    for yr in AN:
        ax.text(0,y+.5,yr,fontsize=12.5,weight='bold',va='center'); l=[z['mois'][m] for m in MO if m[:4]==yr]
        for j,v in enumerate(l): case(ax,.9+j,y,1,str(v),bl(min(v/mx,1)))
        case(ax,13.1,y,1.3,fr(np.mean(l)),bl(min(np.mean(l)/mx,1)),b=True); y+=1
    y+=1
ax.text(0,y-.35,'Ce que ça fait dans la tête',fontsize=14.5,weight='bold'); y+=.1
for j,n in enumerate(('Desk Key','Nouvelle règle or','Les deux')): ent(ax,7.6+j*2.6,y+.2,n,12)
y+=.45
R_=[('Trades par mois (moyenne, du plus calme au plus chargé)',lambda z:f"{fr(z['parmois'])}  ({z['mini']} à {z['maxi']})"),('Trades par semaine',lambda z:fr(z['semaine'])),('Jours sans aucun trade',lambda z:fr(z['j0'],0)+' %'),('Jours avec 1 trade',lambda z:fr(z['j1'],0)+' %'),('Jours avec 2 trades',lambda z:fr(z['j2'],0)+' %'),('Jours avec 3 trades ou plus',lambda z:fr(z['j3'],0)+' %'),('Trades gagnants',lambda z:fr(z['wr'],0)+' %'),('Plus longue série de pertes de suite',lambda z:f"{z['serie']} trades"),('Mois perdants sur 35',lambda z:str(z['neg'])),('Plus longue attente pour regagner une baisse',lambda z:f"{z['creux']} jours")]
for i,(n,fn) in enumerate(R_):
    if i%2==0: ax.add_patch(plt.Rectangle((0,y+.02),14.4,.78,color='#f5f5f3',ec='none'))
    ax.text(.1,y+.41,n,fontsize=12.5,va='center')
    for j,k in enumerate(S): ax.text(7.6+j*2.6,y+.41,fn(S[k]),ha='center',va='center',fontsize=12.5,weight='bold' if j==2 else 'normal')
    y+=.8
fin(f,ax,14.5,y+.1,'Combien de trades par mois, tout compris','Janvier 2024 à novembre 2026 (novembre 2026 arrêté au 27). Trades du backtest.','frequence.png',.03)
for k,z in S.items(): print(k,{a:(round(float(b),1)) for a,b in z.items() if a not in('mois','mr')},[round(z['mois'][[m for m in MO if m[:4]==y_]].mean(),1) for y_ in AN])
# 2. les deux stratégies or
def fi(k,g,d): return [res(chaine(tirage(y_,8000,52,1,21),*([jours(k,g,d,e,True)]*3)))['moy'] for y_,e in((2024,1),(2025,1),(2026,1),(0,1))]
LI=[('Or de Desk Key (3R)',OR_,fi('3',0,1.5)),('Nouvelle règle à 1R',N1t,None),('Nouvelle règle à 3R',NVt,None),('Les deux, nouvelle à 1R',pd.concat([OR_,N1s]).sort_values('t'),None),('Les deux, nouvelle à 3R',pd.concat([OR_,NVs]).sort_values('t'),None)]
full=dk['tr']; dk['tr']=[x for x in full if x[2]=='OR']; CB.clear(); FI=[fi('3',0,1.5),fi('1',1.5,0),fi('3',1.5,0),fi('1s',1.5,1.5),fi('3s',1.5,1.5)]; dk['tr']=full; CB.clear()
f,ax=plt.subplots(figsize=(15,15.2),dpi=130); ax.axis('off'); y=.7
def bloc(t,sous,val,txt,col,tot):
    global y
    ax.text(0,y-.12,t,fontsize=14.5,weight='bold',va='bottom'); ax.text(5.2,y-.12,sous,fontsize=11,color='#555',va='bottom')
    for j,c in enumerate(AN+(tot,)): ent(ax,6.2+j*2.05,y+.25,c,12)
    y+=.5
    for i,(n,g,_) in enumerate(LI):
        ax.text(.1,y+.5,n,fontsize=13,va='center',weight='bold' if i==4 else 'normal')
        for j in range(4): v=val(i,g,j); case(ax,5.2+j*2.05,y,2.05,txt(v),col(v,j),b=j==3,fs=13)
        y+=1
    y+=.95
an=lambda g,j:g if j==3 else g[g.d.str[:4]==AN[j]]
bloc('Trades par mois','',lambda i,g,j:len(an(g,j))/(35 if j==3 else 11 if j==2 else 12),fr,lambda v,j:bl(min(v/14,1)),'3 ans')
bloc('Trades gagnants','',lambda i,g,j:100*(an(g,j).r>0).mean(),lambda v:fr(v,0)+' %',lambda v,j:cm(np.clip((v-30)/45,0,1)),'3 ans')
bloc('Gain en R','(1R = ce que tu risques par trade)',lambda i,g,j:an(g,j).r.sum(),lambda v:sg(v,0)+' R',lambda v,j:cm(.5+.5*np.clip(v/(180 if j==3 else 70),-1,1)),'Total')
bloc('Argent touché par mois en financé','(or seul, 1,5 % par trade, compte 50 000 $)',lambda i,g,j:FI[i][j],lambda v:fr(v,0)+' €',lambda v,j:cm(.5+.5*np.clip(v/2600,-1,1)),'3 ans')
for n,g,_ in LI: print(n,len(g),'baisse',round(dd(g.r.values),1),'série',serie_p(g.r),'R/trade',round(g.r.mean(),2),[round(an(g,j).r.sum(),1) for j in range(4)],[round(100*(an(g,j).r>0).mean()) for j in range(4)])
print('FI',np.round(FI))
fin(f,ax,13.5,y-.5,'Tes deux stratégies sur l’or, côte à côte','« Les deux » : la nouvelle règle est ignorée si l’or de Desk Key est déjà ouvert ou part à la même minute (19 trades sur 150).\nArgent touché : part de 80 %, challenges rachetés déduits, retrait 14 jours après le premier trade puis chaque mois.','deux_ors.png')
# 3. rentabilité en financé
H=[('3 ans',(0,1),'moy'),('2024',(2024,1),'moy'),('2025',(2025,1),'moy'),('2026',(2026,1),'moy'),('Avantage\n÷ 2',(0,.5),'moy'),('Pire cas\nsur 10',(0,1),'p10')]
f,ax=plt.subplots(figsize=(15.5,13.2),dpi=130); ax.axis('off'); y=.9
for j,c in enumerate(H): ent(ax,4.9+j*1.35,.35,c[0])
for j,c in enumerate(('Comptes perdus\npar an','Challenges\nachetés par an','Mois sans\nversement par an')): ent(ax,13.2+j*1.6,.35,c)
G=[('Desk Key seule',[0,1,2,3]),('Desk Key + nouvelle règle or',[4,5,6,7,8,9]),('Plus risqué que ta limite de 1,5 %',[10,11])]
for t,L_ in G:
    ax.text(0,y+.62,t,fontsize=14,weight='bold',va='center'); y+=1.05
    for i in L_:
        n=PL[i][0]; o=O[n,'stop',None,True]; bo=n=='Desk Key 1,5 % + or 3R 1 %'; ax.text(.1,y+.5,n,fontsize=12.5,va='center',weight='bold' if bo else 'normal')
        for j,(c,a,b) in enumerate(H): v=o[a][b]; case(ax,4.225+j*1.35,y,1.35,fr(v,0)+' €',cm(np.clip((v-900)/4200,0,1)),b=j==0)
        for j,k in enumerate(('per','ach','sans')): ax.text(13.2+j*1.6,y+.5,fr(o[0,1][k]),ha='center',va='center',fontsize=12.5)
        y+=1
fin(f,ax,17.3,y+.1,'Compte 50 000 $ déjà financé : argent touché par mois, tout déduit','Un seul compte à la fois, racheté dès qu’il saute, challenge à 1,5 % (345 €, remboursé au premier retrait), sur 12 mois. Part de 80 %, 1 € = 1,15 $.\nRetrait 14 jours après le premier trade puis chaque mois. Garde-fou du jour à 4,8 % actif partout. Avantage ÷ 2 : les mêmes trades rapportent deux fois moins.\nCouleur : du rouge (le moins rentable du tableau) au vert (le plus rentable). Toutes les cases sont des gains.','finance_mois.png',.06,-.05)
# 4. arrêt à +10 %
AR=[None,5,8,10,15,20]; f,ax=plt.subplots(figsize=(15.5,18.6),dpi=130); ax.axis('off'); y=.6
for t,me in(('Tu t’arrêtes et tu demandes le retrait tout de suite (dès le 14e jour)',False),('Tu t’arrêtes et tu attends la date de retrait du mois',True)):
    ax.text(0,y-.12,t,fontsize=14.5,weight='bold',va='bottom')
    for j,a in enumerate(AR): ent(ax,5.4+j*1.5,y+.25,'Jamais d’arrêt' if a is None else f'Arrêt à +{a} %')
    y+=.5
    for n in('Desk Key seule 1,5 %','Desk Key 1,25 % + or 3R 1 %','Desk Key 1,5 % + or 3R 1 %'):
        ax.text(.1,y+.5,n,fontsize=12.5,va='center'); b_0=O[n,'stop',None,True][0,1]['moy']
        for j,a in enumerate(AR): v=O[n,'stop',a,True if a is None else me][0,1]['moy']; case(ax,4.65+j*1.5,y,1.5,fr(v,0)+' €',cm(.5+.5*np.clip((v/b_0-1)/.35,-1,1)) if a is not None else '#e9e9e6',b=a==10)
        y+=1
    y+=1
for k,t in(('Desk Key 1,5 % + or 3R 1 %','Backtest 2024 – 2026, sans arrêt'),('la même, arrêt à +10 % puis retrait tout de suite','Backtest 2024 – 2026, arrêt à +10 % et retrait tout de suite'),('la même, arrêt à +10 % jusqu’au retrait du mois','Backtest 2024 – 2026, arrêt à +10 % et attente du retrait du mois')):
    o_,pe,ac=RL[k]; ax.text(0,y-.12,t,fontsize=14.5,weight='bold',va='bottom'); ax.text(13.78,y-.12,f'{pe:.0f} comptes perdus en 35 mois',fontsize=11,color='#555',va='bottom',ha='right')
    for j,c in enumerate(MM): ent(ax,1.32+j*.95,y+.25,c)
    ent(ax,13.1,y+.25,'Année'); y+=.5
    for yr in AN:
        ax.text(0,y+.5,yr,fontsize=12.5,weight='bold',va='center'); l=[o_[m] for m in MO if m[:4]==yr]
        for j,v in enumerate(l): case(ax,.85+j*.95,y,.95,fr(v,0) if abs(v)>1 else '0',cm(.5+.5*np.clip(v/7000,-1,1)) if v>1 else cm(.33) if abs(v)<=1 else cm(.12),fs=11.5)
        case(ax,12.4,y,1.4,fr(sum(l),0)+' €',cm(.5+.5*np.clip(sum(l)/60000,-1,1)),b=True); y+=1
    y+=.95
fin(f,ax,13.9,y-.5,'S’arrêter à +10 % et attendre le retrait : ce que ça change','Haut : argent touché par mois en moyenne (Monte Carlo sur 12 mois). La couleur compare à « jamais d’arrêt ».\nBacktest 2024 – 2026 : Desk Key 1,5 % + or 3R à 1 %, compte déjà financé au 1er janvier 2024, trades dans leur ordre d’origine. En rouge : aucun versement ou challenge racheté.','arret10.png',.035)
