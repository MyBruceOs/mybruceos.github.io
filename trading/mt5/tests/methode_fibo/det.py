# Détecteur v2 de la méthode multi-unités de temps. Aucun résultat de trade n'est calculé ici.
# A = rebond dans la tendance H1 (zone ou trendline) ; B = retour sur un niveau cassé ; C = rejet d'une zone sans ou contre la tendance
import os, sys, numpy as np, pandas as pd
M=np.fromfile('m1.bin').reshape(-1,5); D0=os.environ.get('D0','2026-03-01'); D1=os.environ.get('D1','2027-01-01'); TF=int(os.environ.get('TF','5')); q_=5//TF
U=pd.to_datetime(M[:,0],unit='s',utc=True); D=pd.DataFrame(M[:,1:],columns=list('ohlc'),index=U); D=D[(D.index>=pd.Timestamp(D0,tz='UTC')-pd.Timedelta(days=76))&(D.index<pd.Timestamp(D1,tz='UTC')+pd.Timedelta(days=2))]; CUT=os.environ.get('CUT'); D=D[D.index<=CUT] if CUT else D; ag=dict(o='first',h='max',l='min',c='last')
M5=D.resample(f'{TF}min').agg(ag).dropna(); H1=D.resample('1h').agg(ag).dropna()
ny=D.copy(); k=(D.index.tz_convert('America/New_York')+pd.Timedelta(hours=7)).tz_localize(None).floor('4h'); H4=D.groupby(k).agg(ag); H4.index=pd.DatetimeIndex(pd.Series(D.index,index=k).groupby(level=0).min())
atr=(H1.h-H1.l).rolling(14).mean().values; hE=H1.index+pd.Timedelta(hours=1)
W=.3 # demi-largeur d'une zone, en ATR H1
def pivh(h,n):
    return [p for p in range(n,len(h)-n) if h[p]>h[p-n:p].max() and h[p]>=h[p+1:p+n+1].max()]
def run(d):
    f=lambda Q:(d*Q.o.values,(d*Q.h.values if d>0 else -Q.l.values),(d*Q.l.values if d>0 else -Q.h.values),d*Q.c.values)
    o,h,l,c=f(M5); O1,h1,l1,c1=f(H1); _,h4,l4,_=f(H4); t=M5.index; T1=H1.index; T4=H4.index
    Z=[]
    for hh,ll,TT,n,dur,age in ((h4,l4,T4,6,4,60),(h1,l1,T1,6,1,20)):
        for p in pivh(hh,n): Z.append((hh[p],1,TT[p],TT[p+n]+pd.Timedelta(hours=dur),age,'H4' if dur==4 else 'H1'))
        for p in pivh(-ll,n): Z.append((ll[p],-1,TT[p],TT[p+n]+pd.Timedelta(hours=dur),age,'H4' if dur==4 else 'H1'))
    Z=pd.DataFrame(Z,columns=['p','s','t','cf','age','tf']); PH,PL,PL4=pivh(h1,6),pivh(-l1,6),pivh(-l4,3); m5p=pivh(h,2); m5a=np.array(m5p); out=[]
    for j in range(110*q_,len(l)-3):
        if t[j]<pd.Timestamp(D0,tz='UTC') or t[j]>=pd.Timestamp(D1,tz='UTC') or l[j]>l[j-12*q_:j].min() or l[j]>min(l[j+1],l[j+2]): continue
        k1=hE.searchsorted(t[j],'right')-1; A=atr[k1]; s=j-96*q_+int(np.argmax(h[j-96*q_:j])); Hgt=h[s]-l[j]
        if Hgt<1.2*A or j-s<8*q_ or t[j]-t[s]>pd.Timedelta(hours=8): continue
        q=m5a[(m5a>s+2)&(m5a<=j-2)]; q=q[(h[q]-l[j])>=.2*Hgt]
        if not len(q): continue
        sl=(h[q]-h[s])/(q-s); p2=int(q[np.argmax(sl)]); b=sl.max(); LH=int(q[-1]); K=None
        for i in range(j+1,min(j+48*q_,len(l))):
            if l[i]<l[j]: break
            if i>=j+2 and c[i]>h[s]+b*(i-s) and c[i]>h[LH]: K=i; break
        if K is None or (c[p2+1:j]>h[s]+b*(np.arange(p2+1,j)-s)).any(): continue
        Hi=h[j+1:K+1].max(); iH=j+1+int(np.argmax(h[j+1:K+1])); m=None
        for i in range(K+1,min(K+48*q_,len(l))):
            e=l[j]+.5*(Hi-l[j])
            if l[i]<=e: m=i; break
            if h[i]>Hi: Hi=h[i]; iH=i
        if m is None or Hi-l[j]<.8*A: continue
        te=t[m].tz_convert('Europe/Paris'); hr=te.hour+te.minute/60
        if not 8<=hr<20: continue
        # contexte H4 / H1 connu au moment du creux
        tj=t[j]; z=Z[(Z.cf<=tj)&(tj-Z.t<=pd.to_timedelta(Z.age,unit='D'))&((Z.p-l[j]).abs()<=W*A)]
        ok=[]
        for y in z.itertuples():
            i0=T1.searchsorted(y.cf); q1=c1[i0:k1+1]
            if y.s>0:
                w=np.flatnonzero(q1>y.p+W*A); q1=q1[w[0]:] if len(w) else None
            ok.append(q1 is not None and not (q1<y.p-W*A).any())
        z=z[np.array(ok,bool)] if len(z) else z; z=z.assign(dist=(z.p-l[j]).abs())
        ph=[p for p in PH if T1[p+6]+pd.Timedelta(hours=1)<=tj][-2:]; pl=[p for p in PL if T1[p+6]+pd.Timedelta(hours=1)<=tj]
        up=h1[ph[1]]>h1[ph[0]] and l1[pl[-1]]>l1[pl[-2]]; dn=h1[ph[1]]<h1[ph[0]] and l1[pl[-1]]<l1[pl[-2]]; tr=1 if up else -1 if dn else 0
        ln=None; R4=[(T1.searchsorted(T4[p]),p) for p in PL4 if T4[p+3]+pd.Timedelta(hours=4)<=tj and tj-T4[p]<pd.Timedelta(days=60)][-8:]; LP={}
        for i4,p in R4:
            w=l1[i4:i4+4]; LP[i4+int(np.argmin(w))]=1
        for R,src in ((pl[-7:],'H1'),(sorted(LP),'H4')):
          for x in range(len(R)):
              for y in range(x+1,len(R)):
                a_,b_=R[x],R[y]
                if l1[b_]<=l1[a_] or b_-a_<12 or T1[b_]>=t[s]: continue
                g=(l1[b_]-l1[a_])/(b_-a_); xs=np.arange(a_,k1+1); yy=l1[a_]+g*(xs-a_)
                if (c1[a_:k1+1]<yy-.05*A).any() or (l1[a_:k1+1]<yy-.3*A).any() or abs(l1[a_]+g*(k1+1-a_)-l[j])>W*A: continue
                if ln is None or b_-a_>ln[1]-ln[0]: ln=(a_,b_,g,src)
        # niveau cassé : ancien sommet, clôture H1 au-dessus, éloignement d'au moins 1 ATR, premier retour
        br=None
        for r in z[z.s>0].itertuples():
            i0=T1.searchsorted(r.cf); w=np.flatnonzero(c1[i0:k1+1]>r.p+W*A)
            if not len(w): continue
            u=i0+w[0]; far=np.flatnonzero(h1[u:k1+1]>r.p+A)
            if not len(far): continue
            v=t.searchsorted(T1[u+far[0]]+pd.Timedelta(hours=1))
            if k1-u<=120 and t[s]>=T1[u] and (v>=s or l[v:s].min()>r.p+W*A): br=(r,u)
        if br is not None and tr>=0: cas='B'; zz=br[0]
        elif (tr>0 and len(z)) or (tr>=0 and ln): cas='A'; zz=next(z.sort_values('dist').itertuples(),None)
        elif tr<=0 and len(z): cas='C'; zz=next(z.sort_values('dist').itertuples(),None)
        else: continue
        out.append(dict(cas=cas,d=d,j=t[j],s=t[s],p2=t[p2],LH=t[LH],K=t[K],iH=t[iH],m=t[m],L=d*l[j],HS=d*h[s],P2=d*h[p2],hLH=d*h[LH],Hi=d*Hi,e=d*e,atr=A,tr=tr*d,zp=d*zz.p if zz is not None else np.nan,zt=zz.t if zz is not None else pd.NaT,ztf=zz.tf if zz is not None else '',tb=T1[br[1]] if cas=='B' else pd.NaT,l1=T1[ln[0]] if ln else pd.NaT,l2=T1[ln[1]] if ln else pd.NaT,lsrc=ln[3] if ln else '',lp1=d*l1[ln[0]] if ln else np.nan,lp2=d*l1[ln[1]] if ln else np.nan))
    x=pd.DataFrame(out).sort_values(['m','j']); return x.drop_duplicates('m').drop_duplicates('iH').drop_duplicates('s')
if __name__=='__main__':
    X=pd.concat([run(1),run(-1)]).sort_values('m').reset_index(drop=True); X.to_pickle(os.environ.get('OUT','det.pkl'))
    dy=X.m.dt.tz_convert('Europe/Paris').dt.date; nd=len(np.unique(M5[M5.index>=D0].index.tz_convert('Europe/Paris').date[pd.DatetimeIndex(M5[M5.index>=D0].index.tz_convert('Europe/Paris')).weekday<5]))
    print(len(X),'setups',nd,'jours',round(len(X)/nd,2),'par jour'); print(pd.crosstab(X.cas,X.d)); print('avec trendline H1',X.l1.notna().sum(),'zone+ligne',(X.l1.notna()&X.zp.notna()).sum()); print('jours avec au moins un',dy.nunique()); print(((X.e-X.L).abs()).describe().round(1).to_dict())
