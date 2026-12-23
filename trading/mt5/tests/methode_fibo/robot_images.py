import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from rob_rb import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.dates as md, pandas as pd
o=seq(f0); sm=o[~f6[o]]; bg=o[f6[o]]; BL,OR='#2a78d6','#eb6834'; INK='#222'; GR='#666'
print(len(sm),len(bg),[(k,R[sm][Y[sm]==k].sum().round(1),R[bg][Y[bg]==k].sum().round(1)) for k in YS])
dt=lambda q:pd.to_datetime([C[z]['day'] for z in q]); dd=lambda r:(np.maximum.accumulate(np.r_[0,r.cumsum()])-np.r_[0,r.cumsum()]).max()
# ---------- image 1
fig=plt.figure(figsize=(18,15)); gs=fig.add_gridspec(2,2,height_ratios=(1.25,1),hspace=.22,wspace=.08)
fig.suptitle('Robot or : ce que rapportent les petits niveaux H4',fontsize=27,weight='bold',y=.975,color=INK)
fig.text(.5,.928,'Chaque année repart de zéro. Mêmes règles, objectif 3R, frais déduits, backtest jusqu\'au 26/11/2026.',ha='center',fontsize=15,color=GR)
sub=gs[0,:].subgridspec(1,3,wspace=.05); mx=34; axs=[fig.add_subplot(sub[0,k]) for k in range(3)]
for a,k in zip(axs,YS):
    for q,c,n in ((sm,BL,'Petits niveaux'),(bg,OR,'Niveaux comme les tiens')):
        z=q[Y[q]==k]; v=np.r_[0,R[z].cumsum()]; x=np.r_[np.datetime64(k+'-01-01'),dt(z).values]; a.step(x,v,where='post',c=c,lw=2.6,label=n); a.scatter(x[-1:],v[-1:],s=70,c=c,zorder=5); a.annotate(f'{v[-1]:+.1f} R'.replace('.',','),(x[-1],v[-1]),xytext=(10,0),textcoords='offset points',ha='left',va='center',fontsize=16,weight='bold',color=INK)
    a.axhline(0,c='#999',lw=1); a.set_ylim(-9,mx); a.set_xlim(np.datetime64(k+'-01-01'),np.datetime64(str(int(k)+1)+'-03-20')); a.set_title(k,fontsize=19,weight='bold',color=INK); a.grid(axis='y',alpha=.2); a.xaxis.set_major_locator(md.MonthLocator((1,4,7,10))); a.set_xticks([np.datetime64(f'{k}-{m:02d}-01') for m in (1,4,7,10)]); a.set_xticklabels(['janv.','avril','juil.','oct.'],fontsize=13); a.tick_params(axis='y',labelsize=13)
    for s in ('top','right','left'): a.spines[s].set_visible(False)
    if a is not axs[0]: a.set_yticklabels([])
axs[0].set_ylabel('R cumulés',fontsize=14,color=GR); axs[0].legend(loc='upper left',fontsize=14,frameon=False)
MO=['J','F','M','A','M','J','J','A','S','O','N','D']
for g,(q,n) in enumerate(((sm,'Petits niveaux'),(bg,'Niveaux comme les tiens'))):
    a=fig.add_subplot(gs[1,g]); a.axis('off'); a.set_xlim(-1.6,14); a.set_ylim(-1.9,4.1); r=R[q]
    a.text(-1.5,3.75,f'{n} : R par mois',fontsize=18,weight='bold',color=INK)
    for m in range(12): a.text(m+.5,3.1,MO[m],ha='center',fontsize=14,color=GR)
    a.text(13,3.1,'Année',ha='center',fontsize=14,color=GR)
    mm=np.array([int(C[z]['day'][5:7]) for z in q])
    for j,k in enumerate(YS):
        a.text(-1.5,2.35-j,k,va='center',fontsize=15,weight='bold',color=INK)
        for m in range(13):
            w=(Y[q]==k)&((mm==m+1) if m<12 else True); v=r[w].sum(); e=w.sum()==0; al=min(1,.18+abs(v)/ (9 if m<12 else 30)*.75); c=(1,1,1) if e else (np.array([.18,.55,.25])*al+1-al if v>0 else np.array([.8,.15,.15])*al+1-al)
            X=m+(0 if m<12 else .15); W=.94 if m<12 else 1.7; a.add_patch(plt.Rectangle((X+.03,1.93-j),W,.84,fc=c,ec='#ddd' if e else 'none')); dark=al>.62
            a.text(X+.03+W/2,2.35-j,'' if e else f'{v:+.1f}'.replace('.',','),ha='center',va='center',fontsize=11.5 if m<12 else 15,weight='bold' if m==12 else 'normal',color='white' if dark and not e else INK)
    a.text(-1.5,-.75,f'{len(q)} trades   |   {100*(r>0).mean():.0f} % gagnants   |   {r.mean():+.2f} R par trade   |   pire baisse −{dd(r):.1f} R'.replace('.',','),fontsize=12.5,color=INK); print(n,len(q),(r>0).mean(),r.mean(),dd(r))
plt.savefig(S_ if (S_:=__import__('os').environ.get('OUT1')) else 'x.png',dpi=75,bbox_inches='tight',facecolor='white'); plt.close()
# ---------- image 2 : trades réels sur petits niveaux
rng=np.random.default_rng(11); z=sm[Y[sm]=='2026']; dz=np.array([C[p]['d'] for p in z]); w=np.array([rng.choice(z[(R[z]>2.5)&(dz==g)]) for g in (1,-1)]); l=rng.choice(z[R[z]<-.9],1,False); pick=sorted(np.r_[w,l]); print([C[p]['day'] for p in pick])
h4s=np.r_[0,e4[:-1]]; TZ=lambda s:pd.to_datetime(s,unit='s',utc=True).tz_convert('Europe/Paris')
fig,ax=plt.subplots(3,2,figsize=(21,24),gridspec_kw=dict(width_ratios=(1,1.45),wspace=.1,hspace=.2)); fig.suptitle('Le robot sur un petit niveau H4 : 2 gagnants et 1 perdant de 2026',fontsize=28,weight='bold',y=.93,color=INK)
def cand(a,o_,h_,l_,c_,W):
    for n,(p,q,r_,s) in enumerate(zip(o_,h_,l_,c_)):
        co='#26a69a' if s>=p else '#ef5350'; a.plot([n,n],[r_,q],c=co,lw=1); a.plot([n,n],[min(p,s),max(p,s)+.02],c=co,lw=W,solid_capstyle='butt')
for row,q in zip(ax,pick):
    x=C[q]; d=x['d']; a=row[0]; j4=np.searchsorted(e4,x['PLi'],'right'); m=(np.abs(P[:,2]-PX[q])<=TOL[q])&(P[:,0]<=PL_[q])&(T[PL_[q]]-T[np.minimum(P[:,1].astype(int),len(T)-1)]<=60*86400); pv=P[m]; pv=pv[np.argmax(pv[:,1])]; b4=np.searchsorted(e4,pv[1]); 
    a0=max(0,min(b4,j4-30)-12); K=H4[a0:j4+1]; cand(a,K[:,1],K[:,2],K[:,3],K[:,4],max(1.5,min(6,330/len(K)))); lv=pv[2]
    a.plot([b4-a0,len(K)+1],[lv,lv],c='#b8860b',lw=2.4); a.scatter([b4-a0],[lv],s=420,facecolors='none',edgecolors='#b8860b',lw=3,zorder=6); a.scatter([len(K)-1],[PX[q]],marker='*',s=300,c='blue',zorder=7)
    a.set_title(f'H4 : le petit niveau à {lv:.0f}',fontsize=18,weight='bold',color=INK); tk=np.linspace(0,len(K)-1,5).astype(int); a.set_xticks(tk); a.set_xticklabels([TZ(T[min(e4[a0+k]-1,len(T)-1)]).strftime('%d/%m') for k in tk],fontsize=13)
    a=row[1]; end=x['i']+75; s0=min(x['lh'],x['PLi'])-40; G=B[s0:end+1]; cand(a,G[:,1],G[:,2],G[:,3],G[:,4],max(1.1,min(5,560/len(G)))); ma=M.sma(B[:,4],100)[s0:end+1]; a.plot(ma,c='#7b3fb5',lw=2)
    e=d*x['e']; sl=d*x['sl']; tp=e+d*3*x['risk']; ie=x['i']-s0; a.axhline(lv,c='#b8860b',lw=2); N=len(G)
    a.fill_between([ie,N],e,tp,color='#2e7d32',alpha=.12); a.fill_between([ie,N],e,sl,color='#c62828',alpha=.14)
    for p,t_,c in ((e,'entrée','blue'),(sl,'stop','#c62828')): a.text(N+1,p,t_,va='center',fontsize=14,weight='bold',color=c)
    rg=G[:,2].max()-G[:,3].min(); hi=B[x['lh'],2] if d>0 else B[x['lh'],3]; a.plot([x['lh']-s0,x['ch']-s0],[hi,hi],c='#444',lw=1.8,ls='--')
    ext=lambda k:B[k,3] if d>0 else B[k,2]; top=lambda k:B[k,2] if d>0 else B[k,3]
    pb=x['hp']+1+int(np.argmin(d*(B[x['hp']+1:x['i']+1,3] if d>0 else B[x['hp']+1:x['i']+1,2]))) if x['i']>x['hp'] else x['i']
    for num,k,y,sg in ((2,x['PLi'],ext(x['PLi']),-1),(3,x['ch'],top(x['ch']),1),(4,pb,ext(pb),-1),(5,x['i'],top(x['i']),1)):
        a.annotate(str(num),(k-s0,y),xytext=(0,sg*d*52),textcoords='offset points',ha='center',va='center',fontsize=17,weight='bold',color='white',bbox=dict(boxstyle='circle,pad=.32',fc='#1a3f8f',ec='none'),arrowprops=dict(arrowstyle='-',color='#1a3f8f',lw=1.8),zorder=9)
    y0,y1=min(G[:,3].min(),sl,e),max(G[:,2].max(),sl,e); h_=y1-y0; a.set_ylim(y0-.27*h_,y1+.27*h_); a.set_xlim(-2,N*1.13); inn=y0-.27*h_<tp<y1+.27*h_; a.text(N+1 if inn else N-1,tp if inn else (y1+.22*h_ if d>0 else y0-.22*h_),'objectif 3R' if inn else f'objectif 3R : {tp:.0f} (hors image)',ha='left' if inn else 'right',va='center',fontsize=14,weight='bold',color='#2e7d32'); tk=np.linspace(0,N-1,6).astype(int); a.set_xticks(tk); a.set_xticklabels([TZ(G[k,0]).strftime('%H:%M') for k in tk],fontsize=13)
    a.set_title(f'M1 : {"ACHAT" if d>0 else "VENTE"} le {TZ(B[x["i"],0]+60):%d/%m/%Y à %H:%M}, {R[q]:+.1f} R'.replace('.',','),fontsize=18,weight='bold',color='#2e7d32' if R[q]>0 else '#c62828')
    for a in row: a.tick_params(axis='y',labelsize=12); a.grid(alpha=.15)
fig.text(.5,.055,'2  le repli touche le niveau H4     3  CHoCH : le dernier petit sommet (ou creux) est cassé     4  petit repli     5  entrée à la clôture qui dépasse',ha='center',fontsize=17,color=INK)
fig.text(.5,.037,'La règle 1, la tendance H1, est vérifiée avant.   Doré : niveau H4   |   Violet : moyenne mobile 100 en M1   |   Étoile : moment où le prix touche le niveau',ha='center',fontsize=15,color=GR)
plt.savefig(__import__('os').environ['OUT2'],dpi=68,bbox_inches='tight',facecolor='white')
