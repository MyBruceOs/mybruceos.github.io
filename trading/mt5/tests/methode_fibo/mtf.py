# 4 trades de l'image précédente, de H4 à M1. H4 et H1 : coupés à l'heure d'entrée.
from ab import *
import numpy as np, pandas as pd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
S=sys.argv[1]; plt.rcParams.update({'font.family':['Inter','DejaVu Sans'],'font.size':12}); f=lambda v,n=1:f'{v:+.{n}f}'.replace('.',',').replace('-','−')
M=np.fromfile('m1.bin').reshape(-1,5); U=pd.to_datetime(M[:,0],unit='s',utc=True); D=pd.DataFrame(M[:,1:],columns=list('ohlc'),index=U); ag=dict(o='first',h='max',l='min',c='last')
def agg(m):
    if m<240: return D.resample(f'{m}min').agg(ag).dropna()
    ny=D.copy(); ny.index=(U.tz_convert('America/New_York')+pd.Timedelta(hours=7)).tz_localize(None); st=pd.Series(U,index=range(len(U))).groupby(ny.index.floor('4h')).min(); q=ny.resample('4h').agg(ag).dropna(); q.index=pd.DatetimeIndex(st.values).tz_localize('UTC') if st.index.tz is None and pd.DatetimeIndex(st.values).tz is None else pd.DatetimeIndex(st); return q
F={m:agg(m) for m in (1,15,60,240)}
def piv(Q,n,h):
    a=Q.values; o=[]
    for p in range(n,len(Q)-n):
        for s in (1,-1):
            v=a[:,1] if s>0 else -a[:,2]
            if v[p]>v[p-n:p].max() and v[p]>=v[p+1:p+n+1].max(): o.append((a[p,1] if s>0 else a[p,2],Q.index[p],Q.index[p+n]+pd.Timedelta(hours=h)))
    return pd.DataFrame(o,columns=['p','t','cf'])
P4=piv(F[240],6,4); P1=piv(F[60][F[60].index>='2026-01-01'],6,1); ma=F[60].c.rolling(100).mean()
y=one((lambda x:x[LV(x)&(x.tr1==1)])(g(1,3,0)),'3'); y=y[y.day>='2026-03-01']; W=y[y.r3>1]; Z=y[y.r3<-.9]
pick=pd.concat([W.sample(2,random_state=5),Z.sample(2,random_state=5)]).sort_values('t')
par=lambda t:t.tz_convert('Europe/Paris')
def candles(ax,Q,w=.7):
    for i,(o,h,l,c) in enumerate(Q[list('ohlc')].values): k='#26a69a' if c>=o else '#ef5350'; ax.plot([i,i],[l,h],color=k,lw=.9); ax.add_patch(Rectangle((i-w/2,min(o,c)),w,max(abs(c-o),.02),color=k))
    n=len(Q); st=max(1,n//4); fm='%d/%m' if (Q.index[-1]-Q.index[0]).days>2 else '%Hh%M'; ax.set_xticks(range(0,n,st),[par(t).strftime(fm) for t in Q.index[::st]]); ax.grid(color='#f2f2f2'); ax.set_axisbelow(True)
def tag(ax,x,v,s,c,ha='left',va='center'): ax.text(x,v,s,color=c,weight='bold',fontsize=11,ha=ha,va=va,zorder=6,bbox=dict(fc='white',ec='none',pad=1,alpha=.85))
for num,(_,r) in enumerate(pick.iterrows(),1):
    pt=lambda t:pd.to_datetime(t,unit='s',utc=True); tl,th,te,tx=map(pt,(r.tL,r.tH,r.t,r.x3)); d=int(r.d); H=r.H-r.L; tp=r.e+3*(r.e-r.sl); fin=min(tx,te.normalize()+pd.Timedelta(hours=23))
    A4=P4[(P4.cf<=tl)&(P4.t>=tl-pd.Timedelta(days=60))]; A1=P1[(P1.cf<=tl)&(P1.t>=tl-pd.Timedelta(days=20))]; h4=r.d4<=.5; V=A4 if h4 else A1; lv=V.loc[(V.p-r.L).abs().idxmin()]
    print(r.day,'vente' if d<0 else 'achat','niv',lv.p,par(lv.t),'dist',round(abs(lv.p-r.L)/r.atr,2),'attendu',r.d4 if h4 else r.d1,'tr4',r.tr4,'risque',abs(r.e-r.sl))
    fig,A=plt.subplots(2,2,figsize=(15,11.6)); fig.subplots_adjust(left=.05,right=.975,top=.865,bottom=.05,hspace=.3,wspace=.13)
    fig.text(.5,.958,f'Trade {num} : {"ACHAT" if d>0 else "VENTE"} le {par(te):%d/%m/%Y} à {par(te):%H:%M}, {f(r.r3)} R',ha='center',fontsize=21,weight='bold',color='#2e7d32' if r.r3>0 else '#c62828'); fig.text(.5,.925,'De la grande à la petite unité de temps. H4 et H1 s’arrêtent au moment de l’entrée : c’est ce qu’on voyait à cet instant.',ha='center',color='#555')
    # H4
    ax=A[0,0]; Q=F[240]; Q=Q[(Q.index<=te)&(Q.index>=te-pd.Timedelta(days=62))]; Q=Q.copy(); cur=D[Q.index[-1]:te]; Q.iloc[-1]=[cur.o.iloc[0],cur.h.iloc[:-1].max() if len(cur)>1 else cur.h.max(),cur.l.iloc[:-1].min() if len(cur)>1 else cur.l.min(),r.e]; candles(ax,Q); n=len(Q)
    for _,q in A4.iterrows():
        x=max(0,Q.index.searchsorted(q.t,'right')-1); ax.plot([x,n],[q.p,q.p],color='#9aa0a6',lw=1,alpha=.7)
    if h4: x=max(0,Q.index.searchsorted(lv.t,'right')-1); ax.plot([x,n+4],[lv.p]*2,color='#b8860b',lw=2.6); ax.plot(x,lv.p,'o',ms=15,mfc='none',mec='#b8860b',mew=2.4)
    ax.plot(n-1,r.L,'*',color='blue',ms=15); ax.set_xlim(-2,n*1.04); lo,hi=Q.l.min(),Q.h.max(); ax.set_ylim(lo-.05*(hi-lo),hi+.05*(hi-lo))
    ax.set_title('1. H4 : '+(f'le prix touche le niveau {lv.p:.0f}' if h4 else 'aucun niveau H4 touché ici, on descend en H1'),loc='left',weight='bold',fontsize=13.5)
    # H1
    ax=A[0,1]; Q=F[60]; Q=Q[(Q.index<=te-pd.Timedelta(hours=1))].iloc[-190:]; candles(ax,Q); n=len(Q); m=ma.reindex(Q.index).values; ax.plot(range(n),m,color='#7b3fb5',lw=2)
    if not h4: x=max(0,Q.index.searchsorted(lv.t,'right')-1); ax.plot([x,n+3],[lv.p]*2,color='#b8860b',lw=2.6); ax.plot(x,lv.p,'o',ms=15,mfc='none',mec='#b8860b',mew=2.4)
    elif Q.l.min()<lv.p<Q.h.max(): ax.axhline(lv.p,color='#b8860b',lw=2.2)
    ax.plot(Q.index.searchsorted(tl,'right')-1,r.L,'*',color='blue',ms=15); ax.set_xlim(-2,n*1.04)
    ax.set_title(f'2. H1 : tendance {"haussière" if d>0 else "baissière"}, on cherche {"un achat" if d>0 else "une vente"}'+('' if h4 else f', niveau {lv.p:.0f} proche'),loc='left',weight='bold',fontsize=13.5)
    # M15
    ax=A[1,0]; Q=F[15]; Q=Q[(Q.index>=tl-pd.Timedelta(hours=7))&(Q.index<=te+pd.Timedelta(minutes=15))]; candles(ax,Q); n=len(Q); X=lambda t:max(0,Q.index.searchsorted(t,'right')-1)
    ax.axhline(lv.p,color='#b8860b',lw=2.2); ax.plot([X(tl),X(th)],[r.L,r.H],'--',color='#184f95',lw=1.8)
    for u,nm in ((0,'0 %'),(.5,'50 %'),(1,'100 %')): p=r.L+u*H; ax.plot([X(tl),n],[p,p],color='#184f95',lw=1.1); tag(ax,n+.4,p,nm,'#184f95')
    ax.plot(X(te),r.e,'o',color='blue',ms=10,mec='white',zorder=7); ax.set_xlim(-1,n*1.1); ax.set_title(f'3. M15 : mouvement de {abs(H):.0f} $ depuis le niveau, puis retour à 50 %',loc='left',weight='bold',fontsize=13.5)
    # M1
    ax=A[1,1]; Q=F[1]; e1=min(tx,te+pd.Timedelta(minutes=150)); Q=Q[(Q.index>=te-pd.Timedelta(minutes=45))&(Q.index<=max(e1,te+pd.Timedelta(minutes=60)))]; candles(ax,Q); n=len(Q); x0=Q.index.searchsorted(te); lo,hi=min(Q.l.min(),r.sl),max(Q.h.max(),r.sl); pad=.05*(hi-lo); lo-=pad; hi+=pad
    a,b=sorted((r.e,r.sl)); ax.add_patch(Rectangle((x0,a),n-x0,b-a,color='#c62828',alpha=.12)); a,b=sorted((r.e,tp)); ax.add_patch(Rectangle((x0,a),n-x0,b-a,color='#2e7d32',alpha=.11)); ax.set_ylim(lo,hi)
    ax.plot(x0,r.e,'o',color='blue',ms=10,mec='white',zorder=7); tag(ax,n+1,r.e,'entrée','blue'); tag(ax,n+1,r.sl,'stop','#c62828')
    if lo<tp<hi: tag(ax,n+1,tp,'3R','#2e7d32')
    else: tag(ax,n-1,hi-1.2*pad if d>0 else lo+1.2*pad,f'objectif 3R : {tp:.0f} (hors image)','#2e7d32','right')
    ax.set_xlim(-2,n*1.1); ax.set_title('4. M1 : entrée au contact du 50 %, sans confirmation',loc='left',weight='bold',fontsize=13.5)
    fig.text(.5,.006,'Doré : niveau touché   |   Gris : tes autres niveaux H4   |   Violet : moyenne mobile 100 en H1   |   Étoile : contact avec le niveau   |   Point bleu : entrée',ha='center',color='#555'); fig.savefig(f'{S}/mtf-trade{num}.png',dpi=100,facecolor='white'); plt.close()
