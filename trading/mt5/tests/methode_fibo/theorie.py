# Schéma théorique de la méthode multi-unités de temps (prix inventés)
import sys,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
plt.rcParams.update({'font.family':['Inter','DejaVu Sans'],'font.size':12})
G,B,V,O='#b8860b','#184f95','#7b3fb5','#d9480f'
def candles(ax,P,seed,amp):
    r=np.random.default_rng(seed); xs=np.arange(P[0][0],P[-1][0]+1); y=np.interp(xs,*zip(*P)); K={p[0]:p[1] for p in P}; c=y+r.normal(0,amp,len(xs))
    for i,x in enumerate(xs):
        if x in K: c[i]=K[x]
    for i in range(1,len(xs)):
        o,k=c[i-1],c[i]; h,l=max(o,k)+abs(r.normal(0,amp*.6)),min(o,k)-abs(r.normal(0,amp*.6))
        for q in (xs[i],xs[i]-1):   # aucune mèche au-delà des sommets / creux dessinés
            if q in K:
                a=[p[1] for p in P]; j=[p[0] for p in P].index(q)
                if 0<j<len(P)-1:
                    if a[j]>a[j-1]: h=min(h,a[j])
                    else: l=max(l,a[j])
        col='#26a69a' if k>=o else '#ef5350'; ax.plot([xs[i]]*2,[l,h],color=col,lw=1); ax.add_patch(Rectangle((xs[i]-.36,min(o,k)),.72,max(abs(k-o),.15),color=col))
def zone(ax,x0,x1,a,b,c,al=.2): ax.add_patch(Rectangle((x0,a),x1-x0,b-a,color=c,alpha=al,lw=0))
def note(ax,s,xy,xt,c='#222'): ax.annotate(s,xy,xt,color=c,weight='bold',fontsize=12,ha='center',va='center',arrowprops=dict(arrowstyle='->',color=c,lw=1.5),bbox=dict(fc='white',ec='none',pad=2,alpha=.9),zorder=9)
def num(ax,n,x,y): ax.text(x,y,str(n),color='white',weight='bold',fontsize=13,ha='center',va='center',bbox=dict(boxstyle='circle,pad=.3',fc=B,ec='white'),zorder=10)
fig,A=plt.subplots(2,2,figsize=(16,13),gridspec_kw=dict(height_ratios=[1,1.25])); fig.subplots_adjust(left=.02,right=.98,top=.87,bottom=.075,hspace=.2,wspace=.05)
fig.text(.5,.962,'Ta méthode telle que je la comprends : exemple d’un achat',ha='center',fontsize=22,weight='bold'); fig.text(.5,.93,'Schéma, pas de vrais prix. Pour une vente, tout est inversé.',ha='center',color='#555',fontsize=13)
a=A[0,0]; candles(a,[(0,62),(12,82),(20,71),(34,97),(43,83.3),(58,112),(70,97.5),(80,124)],3,.9); zone(a,30,84,94.5,99,G); a.plot([17,82],[69.5,69.5+65*.527],color=V,lw=2.4)
a.set_title('Cas A. H4 / H1 : rejet sur la zone, puis rebond sur la trendline',loc='left',weight='bold',fontsize=15); note(a,'ligne de tendance H4 / H1',(31,76.7),(47,68),V); note(a,'zone',(31,97),(14,107),G); a.add_patch(Rectangle((58.5,93),14,21,fill=False,ec=O,lw=2,ls='--')); a.text(65.5,116.5,'on zoome ici',color=O,weight='bold',ha='center'); num(a,1,8,88); num(a,2,77,97)
b=A[0,1]; candles(b,[(0,84),(10,100),(20,83),(32,100),(42,87),(56,115),(68,100.5),(80,127)],5,.9); zone(b,5,84,98,102,G)
b.set_title('Cas B. H4 / H1 : deux rejets, cassure, puis retour dessus',loc='left',weight='bold',fontsize=15); b.text(14,76,'zone de résistance',color=G,weight='bold'); note(b,'cassure',(48.5,101),(42,121)); b.add_patch(Rectangle((56.5,95),14,22,fill=False,ec=O,lw=2,ls='--')); b.text(63.5,119.5,'on zoome ici',color=O,weight='bold',ha='center'); num(b,1,4,82); num(b,2,76,99.5)
R='#c62828'; GR='#2e7d32'
for x,p,xt in ((a,(34,97.5),(34,122)),(b,(10,101),(6,119)),(b,(32,101),(26,122))): note(x,'vente\nde rejet',p,xt,R)
note(a,'achat',(70,97),(70,86),GR); note(b,'achat',(68,100),(68,88),GR)
for x in (a,b): x.set_xlim(-2,86); x.set_ylim(58,131)
gs=A[1,0].get_gridspec(); [q.remove() for q in A[1]]; c=fig.add_subplot(gs[1,:])
P=[(0,106),(8,92),(16,99),(26,81),(36,90),(46,71),(60,109),(71,90),(84,122),(89,116),(100,147)]; candles(c,P,8,.9)
zone(c,-1,104,68,74,G); c.text(1,71,'zone H4 / H1',color=G,weight='bold',va='center',fontsize=13); c.plot([0,54],[106,106-54*.4444],color=O,lw=2.4)
zone(c,33,78,87.5,92,V,.22); c.plot([36,53],[90,90],'--',color='#222',lw=1.6)
for u,n in ((0,'0 %'),(.5,'50 %'),(1,'100 %'),(1.618,'161,8 %')):
    y=71+38*u; c.plot([60,104],[y,y],color=B,lw=1.2,alpha=.8); c.text(104.6,y,n,color=B,weight='bold',va='center')
c.add_patch(Rectangle((71,69.5),33,20.5,color='#c62828',alpha=.09)); c.add_patch(Rectangle((71,90),33,42.5,color='#2e7d32',alpha=.07)); c.plot(71,90,'o',ms=12,color='blue',mec='white',zorder=8)
note(c,'micro-tendance baissière\net sa ligne',(24,95.5),(30,113),O); note(c,'cassure de la ligne',(50.6,83.5),(42,99.5),O); note(c,'CHoCH : le dernier\nsommet est cassé',(53,90.3),(54,120)); note(c,'breaker block',(76.5,89),(87,82),V); note(c,'entrée à 50 %',(71,90.6),(72,101),'blue'); note(c,'stop derrière le 0 %',(80,69.5),(86,65.5),'#c62828')
num(c,3,8,109); num(c,4,49,111); num(c,5,66,84.5); c.text(97,128.5,'TP1',color='#2e7d32',weight='bold',fontsize=14,ha='center')
c.set_title('Zoom en M5 / M1 : la prise de position est toujours la même (inversée pour une vente)',loc='left',weight='bold',fontsize=15); c.set_xlim(-2,111); c.set_ylim(61,150)
for x in (a,b,c): x.set_xticks([]); x.set_yticks([]); [s.set_color('#ccc') for s in x.spines.values()]
fig.text(.5,.038,'1  tendance H4 / H1      2  le prix revient sur une zone      3  micro-tendance contraire en M5 / M1',ha='center',fontsize=13.5,weight='bold',color=B); fig.text(.5,.014,'4  cassure de la micro-ligne + CHoCH      5  retour à 50 %, souvent sur le breaker : entrée',ha='center',fontsize=13.5,weight='bold',color=B)
fig.savefig(sys.argv[1],dpi=100,facecolor='white')
