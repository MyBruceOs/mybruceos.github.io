import sys; from det import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.patches import Rectangle
plt.rcParams.update({'font.family':['Inter','DejaVu Sans'],'font.size':12}); G,B,V,O='#b8860b','#184f95','#7b3fb5','#d9480f'
par=lambda t:t.tz_convert('Europe/Paris'); X=pd.read_pickle('det.pkl'); NM=dict(A='Cas A : rebond sur la grande trendline',B='Cas B : retour sur un niveau cassé',C='Cas C : rejet d’une zone, sans ou contre la tendance H1')
def candles(ax,Q):
    for i,(o,h,l,c) in enumerate(Q[list('ohlc')].values): k='#26a69a' if c>=o else '#ef5350'; ax.plot([i,i],[l,h],color=k,lw=.9); ax.add_patch(Rectangle((i-.36,min(o,c)),.72,max(abs(c-o),.03),color=k))
    n=len(Q); st=max(1,n//4); fm='%d/%m' if (Q.index[-1]-Q.index[0]).days>2 else '%Hh%M'; ax.set_xticks(range(0,n,st),[par(x).strftime(fm) for x in Q.index[::st]]); ax.grid(color='#f3f3f3'); ax.set_axisbelow(True)
def tag(ax,x,y,s,c,ha='left',va='center'): ax.text(x,y,s,color=c,weight='bold',fontsize=11,ha=ha,va=va,zorder=9,bbox=dict(fc='white',ec='none',pad=1,alpha=.85))
def ses(m):
    d0=par(m).normalize(); r=[]
    for n,a,b in (('Asie',0,8),('Londres',8,14),('New York (veille)',-10,-2)):
        x=d0+pd.Timedelta(hours=a); y=d0+pd.Timedelta(hours=b)
        if n.startswith('New') and d0.weekday()==0: x-=pd.Timedelta(days=2); y-=pd.Timedelta(days=2)
        if y>par(m): continue
        q=D[x:y-pd.Timedelta(seconds=1)]
        if len(q)>60: r+= [(q.h.max(),'haut '+n),(q.l.min(),'bas '+n)]
    return r
def main(S,seed=11):
    num=0; pk=[]
    for cas in 'ABC':
        x=X[(X.cas==cas)&((cas!='A')|X.l1.notna())]; a=x[x.d>0].sample(2 if cas!='C' else 1,random_state=seed); b=x[x.d<0].sample(3-len(a),random_state=seed); R=pd.concat([a,b]).sort_values('m')
        fig,A=plt.subplots(3,2,figsize=(16,17),gridspec_kw=dict(width_ratios=[1,1.15])); fig.subplots_adjust(left=.045,right=.975,top=.905,bottom=.045,hspace=.27,wspace=.1)
        fig.text(.5,.967,NM[cas],ha='center',fontsize=22,weight='bold'); fig.text(.5,.944,'Vrais prix de l’or. Chaque graphique s’arrête au moment de l’entrée : le résultat est caché.',ha='center',color='#555',fontsize=13)
        for (ax,bx),r in zip(A,R.itertuples()):
            num+=1; pk.append((num,r.m)); d=r.d; w=W*r.atr
            i=H1.index.searchsorted(r.m.floor('1h')); Q=H1.iloc[max(0,i-150):i].copy(); cur=D[r.m.floor('1h'):r.m]
            Q.loc[r.m.floor('1h')]=[cur.o.iloc[0],cur.h.iloc[:-1].max() if len(cur)>1 else cur.o.iloc[0],cur.l.iloc[:-1].min() if len(cur)>1 else cur.o.iloc[0],r.e]; candles(ax,Q); n=len(Q); P=lambda t:Q.index.searchsorted(t,'right')-1
            lo,hi=Q.l.min(),Q.h.max(); 
            if not np.isnan(r.zp):
                x0=max(-1,P(r.zt)); ax.add_patch(Rectangle((x0,r.zp-w),n+2-x0,2*w,color=G,alpha=.3,lw=0)); tag(ax,max(1,x0),r.zp+(1 if d<0 else -1)*(w+.035*(hi-lo)),f'zone {r.ztf} {r.zp:.0f}',G)
            if r.l1 is not pd.NaT and not pd.isna(r.l1):
                p,q=H1.index.searchsorted(r.l1),H1.index.searchsorted(r.l2); g=(r.lp2-r.lp1)/(q-p); o0=H1.index.searchsorted(Q.index[0]); xs=np.array([max(p,o0),o0+n+1]); ax.plot(xs-o0,r.lp1+g*(xs-p),color=V,lw=2.3)
            if r.cas=='B' and P(r.tb)>=0: tag(ax,P(r.tb),(r.zp+d*(w+.12*(hi-lo))),'cassure','#222','right')
            ax.plot(P(r.j),r.L,'*',color='blue',ms=15,zorder=8); ax.set_xlim(-2,n+4); ax.set_ylim(lo-.06*(hi-lo),hi+.06*(hi-lo))
            ax.set_title(f'{num}. H1 : '+{1:'tendance haussière',-1:'tendance baissière',0:'pas de tendance nette'}[int(r.tr)]+f', on cherche {"un achat" if d>0 else "une vente"}',loc='left',weight='bold',fontsize=13.5)
            Q=M5[(M5.index>=r.s-pd.Timedelta(minutes=60))&(M5.index<r.m)].copy(); cur=D[r.m:r.m+pd.Timedelta(minutes=4)]; ohl=cur[(cur.l<=r.e) if d>0 else (cur.h>=r.e)]; cc=cur[:ohl.index[0]] if len(ohl) else cur
            Q.loc[r.m]=[cc.o.iloc[0],cc.h.max() if d>0 else r.e,r.e if d>0 else cc.l.min(),r.e]; candles(bx,Q); n=len(Q); P=lambda t:Q.index.searchsorted(t,'right')-1
            lo,hi=Q.l.min(),Q.h.max(); H=hi-lo; bx.set_ylim(lo-.1*H,hi+.1*H); bx.set_xlim(-1,n*1.13)
            if not np.isnan(r.zp): bx.add_patch(Rectangle((-1,r.zp-w),n*1.2,2*w,color=G,alpha=.2,lw=0))
            x1,x2=P(r.s),P(r.p2); g=(r.P2-r.HS)/(x2-x1); xe=P(r.K)+2; bx.plot([x1,xe],[r.HS,r.HS+g*(xe-x1)],color=O,lw=2.3)
            bx.plot([P(r.LH),P(r.K)],[r.hLH]*2,'--',color='#222',lw=1.6); tag(bx,P(r.K),r.hLH+d*.05*H,'CHoCH','#222','right')
            for u,nm in ((0,'0 %'),(.5,'50 %'),(1,'100 %')): y=r.L+u*(r.Hi-r.L); bx.plot([P(r.j),n],[y,y],color=B,lw=1.2); tag(bx,n+.6,y,nm,B)
            bx.plot(P(r.m),r.e,'o',color='blue',ms=11,mec='white',zorder=8)
            last=-1e9
            for y,nm in sorted(ses(r.m)):
                if lo-.1*H<y<hi+.1*H:
                    bx.axhline(y,color='#888',ls=':',lw=1.4); near=y-last<.05*H or y>hi+.04*H; last=y
                    if not near: bx.text(-.5,y,nm,color='#555',fontsize=10,va='bottom',zorder=9,bbox=dict(fc='white',ec='none',pad=.5,alpha=.75))
            bx.set_title(f'M5 : {"ACHAT" if d>0 else "VENTE"} le {par(r.m):%d/%m/%Y} à {par(r.m):%Hh%M}, stop à {abs(r.e-r.L)+.5:.0f} $'.replace('.',','),loc='left',weight='bold',fontsize=13.5)
        fig.text(.5,.013,'Doré : zone   |   Violet : trendline H1 ou H4   |   Orange : micro-trendline   |   Bleu : Fibonacci   |   Pointillés gris : niveaux de session   |   Point bleu : entrée à 50 %',ha='center',color='#444'); fig.savefig(f'{S}/exemples-{cas}.png',dpi=85,facecolor='white'); plt.close()
    pd.DataFrame(pk,columns=['n','m']).to_csv('exemples_choisis.csv',index=False)
main(sys.argv[1])
