from ab import *
import numpy as np, pandas as pd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
S=sys.argv[1]; plt.rcParams.update({'font.family':['Inter','DejaVu Sans'],'font.size':12}); f=lambda v,n=1:f'{v:+.{n}f}'.replace('.',',').replace('-','−')
sel=lambda K:(lambda x:one(x[LV(x)&(x.tr1==1)],'3'))(g(1,K,0))
o=load('v_p-t1-amd1.csv'); print('ancien test : mouvement médian',(o.H-o.L).abs().median(),'$, en ATR',((o.H-o.L).abs()/o.atr).median(),'durée min',((o.t-o.tL)/60).median())
# 1) taille du mouvement
fig=plt.figure(figsize=(11,9.6)); gs=fig.add_gridspec(2,1,height_ratios=[1.35,1],hspace=.42,left=.07,right=.97,top=.86,bottom=.07)
fig.text(.5,.955,'Entrée à 50 % : la taille du mouvement compte beaucoup',ha='center',fontsize=20,weight='bold')
fig.text(.5,.918,'Or, tes niveaux H4 et H1, sens de la tendance H1, objectif 3R, fermeture à 22 h, frais déduits',ha='center',color='#555')
a=fig.add_subplot(gs[0]); col={'2024':'#9ec5f4','2025':'#3987e5','2026':'#184f95'}
for i,K in enumerate((1,2,3,4)):
    y=sel(K)
    for j,yr in enumerate(col):
        q=y[y.day.str[:4]==yr].r3; v=q.sum(); a.bar(i+(j-1)*.27,v,.25,color=col[yr],label=yr if i==0 else None); a.text(i+(j-1)*.27,v+(1.5 if v>=0 else -1.5),f(v),ha='center',va='bottom' if v>=0 else 'top',fontsize=11.5,weight='bold')
a.axhline(0,color='#555',lw=1); a.set_ylim(-70,50); a.set_ylabel('R par année'); a.grid(axis='y',color='#eee'); a.set_axisbelow(True); a.legend(frameon=False,ncol=3,loc='lower right')
a.set_xticks(range(4),[f'au moins {k} bougie{"s" if k>1 else ""} H1\n({n} trades)' for k,n in ((k,len(sel(k))) for k in (1,2,3,4))]); [a.spines[s].set_visible(False) for s in ('top','right','bottom')]; a.tick_params(length=0)
a.set_title('Hauteur du mouvement qui part du niveau, comparée à une bougie H1 moyenne',loc='left',fontsize=13,weight='bold',pad=12)
b=fig.add_subplot(gs[1]); y=sel(3); b.set_xlim(0,14.6); b.set_ylim(3.2,-1.1); b.axis('off'); b.text(0,-1.0,'Au moins 3 bougies H1 : R par mois',fontsize=13,weight='bold')
for m,l in enumerate('JFMAMJJASOND'): b.text(1.5+m,-.25,l,ha='center',color='#777')
b.text(13.9,-.25,'Année',ha='center',color='#777')
def cell(x,yy,w,v,mx,fs):
    c='white' if v is None else (plt.cm.Greens if v>=0 else plt.cm.Reds)(.12+.6*min(1,abs(v)/mx)); b.add_patch(Rectangle((x-w/2,yy+.03),w,.92,fc=c,ec='#ddd' if v is None else 'white'))
    if v is not None: b.text(x,yy+.5,f(v),ha='center',va='center',fontsize=fs,color='white' if abs(v)/mx>.75 else '#222',weight='bold' if fs>12 else None)
for i,yr in enumerate(col):
    b.text(.1,i+.5,yr,va='center',weight='bold',fontsize=13); z=y[y.day.str[:4]==yr]
    for m in range(12): q=z[z.day.str[5:7]==f'{m+1:02d}'].r3; cell(1.5+m,i,.95,q.sum() if len(q) else None,10,11)
    cell(13.9,i,1.3,z.r3.sum(),25,14)
fig.savefig(S+'/entree50-taille.png',dpi=110,facecolor='white')
# 2) exemples
M=np.fromfile('m1.bin').reshape(-1,5); T=M[:,0]; D=pd.DataFrame(M[:,1:],columns=list('ohlc'),index=pd.to_datetime(T,unit='s',utc=True).tz_convert('Europe/Paris'))
ag=dict(o='first',h='max',l='min',c='last'); H1=D.resample('1h').agg(ag).dropna(); 
ny=D.copy(); ny.index=ny.index.tz_convert('America/New_York')+pd.Timedelta(hours=7); H4=ny.tz_localize(None).resample('4h').agg(ag).dropna()
def piv(Q,n,h):
    a=Q.values; o=[]
    for p in range(n,len(Q)-n):
        if a[p,1]>a[p-n:p,1].max() and a[p,1]>=a[p+1:p+n+1,1].max(): o.append((a[p,1],Q.index[p],Q.index[p+n]+pd.Timedelta(hours=h)))
        if a[p,2]<a[p-n:p,2].min() and a[p,2]<=a[p+1:p+n+1,2].min(): o.append((a[p,2],Q.index[p],Q.index[p+n]+pd.Timedelta(hours=h)))
    return pd.DataFrame(o,columns=['p','t','cf'])
P1=piv(H1.loc['2026'],6,1); y=sel(3); y=y[(y.day>='2026-03-01')]; rng=np.random.default_rng(3); W=y[y.r3>1]; Z=y[y.r3<-.9]
pick=pd.concat([W.sample(2,random_state=5),Z.sample(2,random_state=5)]).sort_values('t'); fig,A=plt.subplots(2,2,figsize=(15,11)); fig.subplots_adjust(left=.05,right=.97,top=.88,bottom=.07,hspace=.28,wspace=.14)
P4=piv(H4,6,4); P4['t']=[t.tz_localize('Europe/Paris',ambiguous='NaT',nonexistent='NaT') for t in P4.t-pd.Timedelta(hours=1)]; P4['cf']=[t.tz_localize('Europe/Paris',ambiguous='NaT',nonexistent='NaT') for t in P4.cf-pd.Timedelta(hours=1)]
for ax,(_,r) in zip(A.flat,pick.iterrows()):
    pt=lambda t:pd.to_datetime(t,unit='s',utc=True).tz_convert('Europe/Paris'); tl,th,te,tx=map(pt,(r.tL,r.tH,r.t,r.x3)); N='15min'; Q=D[tl-pd.Timedelta(hours=9):tx+pd.Timedelta(hours=2)].resample(N).agg(ag).dropna(); X=lambda t:max(0,Q.index.searchsorted(t,'right')-1)
    for i,(o_,h,l,c) in enumerate(Q.values): k='#26a69a' if c>=o_ else '#ef5350'; ax.plot([i,i],[l,h],color=k,lw=.9); ax.add_patch(Rectangle((i-.35,min(o_,c)),.7,max(abs(c-o_),.05),color=k))
    h4=r.d4<=.5; V=P4 if h4 else P1; q=V[(V.cf<=tl)&(V.t>=tl-pd.Timedelta(days=60 if h4 else 20))]; lv=q.p.iloc[(q.p-r.L).abs().argmin()]; print(r.day,'d attendu',r.d4 if h4 else r.d1,'d dessiné',abs(lv-r.L)/r.atr)
    n=len(Q); ax.axhline(lv,color='#b8860b',lw=2); ax.text(n*1.11,lv+(.018 if lv<(r.sl+r.H)/2 or r.d<0 else -.03)*(Q.h.max()-Q.l.min()),f'niveau {"H4" if h4 else "H1"}',color='#b8860b',weight='bold',ha='right',va='bottom',fontsize=11)
    ax.plot([X(tl),X(th)],[r.L,r.H],'--',color='#184f95',lw=1.6)
    for u,nm in ((0,'0 %'),(.5,'50 %'),(1,'100 %')): p=r.L+u*(r.H-r.L); ax.plot([X(tl),X(te)],[p,p],color='#184f95',lw=1,alpha=.8); ax.text(X(tl)-.6,p,nm,zorder=5,bbox=dict(fc='white',ec='none',pad=1,alpha=.85),ha='right',va='center',fontsize=11,color='#184f95',weight='bold')
    tp=r.e+3*(r.e-r.sl); x0,x1=X(te),max(X(tx),X(te)+2); ax.add_patch(Rectangle((x0,min(r.e,r.sl)),x1-x0,abs(r.e-r.sl),color='#c62828',alpha=.13)); lim=r.H+(r.H-r.L)*.35; ax.add_patch(Rectangle((x0,min(r.e,tp)),x1-x0,abs(tp-r.e),color='#2e7d32',alpha=.12))
    lo,hi=min(Q.l.min(),r.sl),max(Q.h.max(),r.sl); pad=.06*(hi-lo); ax.set_ylim(lo-pad,hi+pad); ax.set_xlim(-6,n*1.12); ax.plot(X(te),r.e,marker='o',color='blue',ms=8,mec='white')
    st=max(1,n//4); ax.set_xticks(range(0,n,st),[t.strftime('%d/%m %Hh%M') for t in Q.index[::st]]); ax.grid(color='#f2f2f2'); ax.set_axisbelow(True)
    ax.set_title(f'{"ACHAT" if r.d>0 else "VENTE"} le {te:%d/%m/%Y} à {te:%H:%M}, {f(r.r3)} R',weight='bold',color='#2e7d32' if r.r3>0 else '#c62828',fontsize=13)
fig.text(.5,.955,'Est-ce que tu aurais pris ces trades ? 2 gagnants et 2 perdants de 2026',ha='center',fontsize=20,weight='bold'); fig.text(.5,.92,'Bougies 15 minutes. Bleu : Fibonacci. Point bleu : entrée à 50 %. Rouge : stop derrière le 0 %. Vert : vers l’objectif 3R.',ha='center',color='#555')
fig.savefig(S+'/entree50-exemples.png',dpi=105,facecolor='white')
