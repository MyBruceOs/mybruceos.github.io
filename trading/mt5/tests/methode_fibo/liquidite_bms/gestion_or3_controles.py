"""Contrôles de gestion_or3.py. usage : PD=dossier gestion_or3_controles.py remarque|hasard|double|verrou"""
import sys,re
from gestion_or3 import *
def remarque():
    X,TR,P,Z=charge(); rg=np.random.default_rng(1)
    def atteint(x,n):   # première bougie à +n R avant le stop (hors bougie d'entrée), sinon None
        if x.l[0]<=-1+1e-9: return None
        for j in range(1,len(x.h)):
            if x.l[j]<=-1+1e-9: return None
            if x.h[j]>=n-1e-9: return j
        return None
    sem=lambda Q:pd.to_datetime(Q.jour).dt.strftime('%G-%V').values
    def ic(v,w):
        u,ix=np.unique(w,return_inverse=True); W=rg.multinomial(len(u),np.ones(len(u))/len(u),4000); a=np.bincount(ix,v,len(u)); n=np.bincount(ix,minlength=len(u)); q=(W@a)/np.maximum(W@n,1); return np.percentile(q,[2.5,97.5])
    for nomq,Q in(('150 TRADES',P),('AUTRES SIGNAUX',Z),('  dont jours sans trade',Z[~Z.jour.isin(P.jour)])):
        print('\n==',nomq,len(Q)); y=Q.jour.str[:4]
        for n in(1,1.5,2,3,4,5):
            I=[i for i in Q.index if atteint(TR[i],n) is not None]; q=Q.loc[I]; t=''
            for cible in(3,4,5,INF):
                if cible<=n: continue
                r=np.array([simu(TR[i],('fixe',0,0,cible))[0] for i in I]); g=r-n; a,b=ic(g,sem(q))
                t+=f' | obj {f_(cible) if cible<INF else "aucun"}: touché {100*np.mean(r>=cible-1e-9):.0f}% (hasard {100*(n+1)/(cible+1) if cible<INF else 0:.0f}) stop {100*np.mean(r<=-1+1e-9):.0f}% 22h {100*np.mean((r<cible-1e-9)&(r>-1)):.0f}% suite {g.mean():+.2f}R [{a:+.2f};{b:+.2f}]'
            print(f'+{f_(n)}R atteint {len(I)} ({100*len(I)/len(Q):.0f}%) par an',[int((y.loc[I]==a).sum()) for a in AN],t)
    print('\npar année, trades arrivés à +1,5R, règle 3R :')
    for a in AN:
        q=P[P.jour.str[:4]==a]; I=[i for i in q.index if atteint(TR[i],1.5) is not None]; r=np.array([simu(TR[i],REF)[0] for i in I]); s=np.array([simu(TR[i],('fixe',0,0,5))[0] for i in I]); be=np.array([simu(TR[i],('stop',1.5,0,3))[0] for i in I])
        print(a,len(q),'trades,',len(I),'à +1,5R ->',(r>=3).sum(),'à 3R,',(r<=-1).sum(),'au stop,',((r<3)&(r>-1)).sum(),'à 22h (moyenne',round(r[(r<3)&(r>-1)].mean(),2),') | obj 5R:',(s>=5).sum(),'à 5R,',(s<=-1).sum(),'stop,',((s<5)&(s>-1)).sum(),'22h | revenus à l’entrée après 1,5R :',(be<=0).sum(),'dont gagnants finaux 3R',((be<=0)&(r>=3)).sum())
    sens=P.d; 
    for d in(-1,1): I=[i for i in P.index if P.d[i]==d and atteint(TR[i],1.5) is not None]; r=np.array([simu(TR[i],REF)[0] for i in I]); print('ventes' if d<0 else 'achats',(P.d==d).sum(),'à +1,5R',len(I),'3R',(r>=3).sum(),'stop',(r<=-1).sum())
def hasard():
    X,TR,P,Z=charge(); G=grille(); rg=np.random.default_rng(2); A=table(P,TR,G); B=table(Z,TR,G); y=P.jour.str[:4]
    wk=lambda Q:pd.to_datetime(Q.jour).dt.strftime('%G-%V').values
    def test(Q,A,lab):
        E=(A.values-A[REF].values[:,None]); k=[i for i,g in enumerate(G) if g!=REF]; E=E[:,k]; u,ix=np.unique(wk(Q),return_inverse=True); S=np.zeros((len(u),E.shape[1])); np.add.at(S,ix,E); n=len(u); m=S.sum(0); C=S-S.mean(0); sd=np.sqrt((C**2).sum(0)); t=m/sd
        W=rg.choice([-1.,1.],(20000,n)); st=np.maximum((W@S)/sd,-99); mx=st.max(1); tot=(W@S).max(1); print('\n',lab,'chance d’avoir au moins un réglage aussi bon par hasard (sur',len(k),') : %.3f (écart normé), %.3f (gain total)'%((mx>=t.max()).mean(),(tot>=m.max()).mean()))
        for i in np.argsort(-t)[:10]: 
            b=S[rg.integers(0,n,(4000,n)),i].sum(1); print(f'  {nom(G[k[i]]):48s} gain {m[i]:+.1f} t {t[i]:.2f} p seul {(st[:,i]>=t[i]).mean():.3f} intervalle 95% [{np.percentile(b,2.5):+.1f};{np.percentile(b,97.5):+.1f}]')
        return dict(zip([G[i] for i in k],t))
    test(P,A,'150 TRADES'); test(Z,B,'AUTRES SIGNAUX')
    # choisir sur la première moitié, contrôler sur la seconde
    h=len(P)//2; a,b=A.iloc[:h],A.iloc[h:]; r=a.sum().sort_values(ascending=False); print('\nmeilleurs 1re moitié -> 2e moitié (réf',round(a[REF].sum(),1),round(b[REF].sum(),1),')')
    for g in r.index[:6]: print('  ',nom(g),round(a[g].sum(),1),'->',round(b[g].sum(),1))
    r=b.sum().sort_values(ascending=False); print('meilleurs 2e moitié -> 1re')
    for g in r.index[:6]: print('  ',nom(g),round(b[g].sum(),1),'->',round(a[g].sum(),1))
    print('\nvoisins : objectif de 2 à 10R sans autre changement')
    for t in(2,2.5,3,3.5,4,4.5,5,5.5,6,7,8,10,INF):
        g=('fixe',0,0,t); R=np.array([simu(TR[i],g)[0] for i in P.index]); J=np.array([simu(TR[i],g)[1] for i in P.index]); v=pd.Series(R-P.c.values,index=P.index); z=np.array([simu(TR[i],g)[0]-TR[i].cout for i in Z.index]); w=v>0
        print(f'  {f_(t) if t<INF else "aucun":>5s} total {v.sum():.1f}',[round(v[y==a].sum(),1) for a in AN],f'gagnants {100*w.mean():.0f}% baisse {baisse(v.values):.1f} | objectif touché {np.sum(R>=t-1e-9)} stop {np.sum(R<=-1)} 22h {np.sum((R<t-1e-9)&(R>-1))} durée médiane {np.median(J):.0f} min | hors 3 meilleurs trades {v.sort_values()[:-3].sum():.1f} | autres {z.sum():.1f}')
def double():
    X,TR,P,Z=charge(); n=ec=0; pire=0
    def alt(r,g):
        k,dec,niv,obj=g; a,b=int(r.a),int(r.fin); sg=r.d; B=M[a:b]; fav=B[:,2] if sg>0 else B[:,3]; adv=B[:,3] if sg>0 else B[:,2]; e,R=r.e,r.R; eps=1e-7
        hf=sg*(fav-e)/R; ha=sg*(adv-e)/R; hf0=hf.copy(); hf0[0]=0; pic=np.maximum.accumulate(np.maximum(hf0,0)); arme=np.r_[False,(pic>=dec-1e-9)[:-1]]  # armé à partir de la bougie suivante
        if k=='fixe': st=np.full(len(B),-1.)
        elif k in('stop','moitie'): st=np.where(arme,max(-1.,niv if k=='stop' else 0.),-1.)
        elif k=='suiv': st=np.where(arme,np.maximum(-1,np.r_[0,pic[:-1]]-niv),-1.); st=np.maximum.accumulate(st)
        s=np.flatnonzero(ha<=st+1e-9); s=s[0] if len(s) else 10**9; q=hf0>=obj-1e-9; q[0]=False; q=np.flatnonzero(q); q=q[0] if len(q) else 10**9
        if s<=q and s<10**9: v=-1. if s==0 else min(st[s],sg*(B[s,1]-e)/R); f=s
        elif q<10**9: v=obj; f=q
        else: v=sg*(B[-1,4]-e)/R; f=len(B)-1
        if k=='moitie' and f>0:
            u=np.flatnonzero(hf0>=dec-1e-9); u=u[0] if len(u) else 10**9
            if u<f: v=(dec+v)/2     # la moitié sort dans une bougie avant la sortie du reste
            elif u==f and q==f: v=v  # même bougie : le premier calcul compte l'objectif entier
        return v
    for Q in(P,Z):
        for g in grille():
            if g[0]=='creux': continue
            for i,r in Q.iterrows():
                x=simu(TR[i],g)[0]; y=alt(r,g); n+=1
                if abs(x-y)>1e-6: ec+=1; pire=max(pire,abs(x-y)); (print(nom(g),r.jour,round(x,3),round(y,3)) if ec<6 else 0)
    print('second calcul :',n,'comparaisons,',ec,'écarts, pire',round(pire,3))
def verrou():
    X,TR,P,Z=charge(); y=P.jour.str[:4]; rg=np.random.default_rng(3); C={'3R':REF,'4R':('fixe',0,0,4),'5R':('fixe',0,0,5),'6R':('fixe',0,0,6),'5R + entrée dès 2R':('stop',2,0,5),'5R + entrée dès 1,5R':('stop',1.5,0,5),'3R + entrée dès 1,5R':('stop',1.5,0,3),'suiveur 1R dès 1,5R, 5R':('suiv',1.5,1,5)}
    wk=lambda Q:pd.to_datetime(Q.jour).dt.strftime('%G-%V').values
    def p(Q,g,h=REF):
        e=table(Q,TR,[g,h]); e=(e[g]-e[h]).values; u,ix=np.unique(wk(Q),return_inverse=True); s=np.bincount(ix,e); W=rg.choice([-1.,1.],(40000,len(u)))@s; b=s[rg.integers(0,len(u),(10000,len(u)))].sum(1); return e.sum(),(W>=s.sum()-1e-9).mean(),np.percentile(b,[2.5,97.5]).round(1)
    I=Z[~Z.jour.isin(P.jour)]; A=pd.concat([P,Z]).sort_values('a'); B=pd.concat([P,I]).sort_values('a')
    for lab,Q in(('150 trades',P),('397 autres',Z),('331 autres jours',I),('150+331',B)):
        print('\n'+lab)
        for n,g in C.items():
            if g!=REF: e,q,b=p(Q,g); t=table(Q,TR,[g,REF]); yy=Q.jour.str[:4]; print(f'  {n:26s} {e:+.1f}R contre 3R, hasard {q:.3f}, [{b[0]:+};{b[1]:+}] par an',[round((t[g]-t[REF])[yy==a].sum(),1) for a in AN])
    print('\n5R contre 3R par semestre'); t=table(P,TR,[C['5R'],REF]); d=t[C['5R']]-t[REF]; s=P.jour.str[:4]+np.where(P.jour.str[5:7].astype(int)<7,' S1',' S2'); print((d.groupby(s).sum()).round(1).to_dict(),'| trades qui changent',(d.abs()>1e-9).sum(),'mieux',(d>1e-9).sum(),'moins bien',(d<-1e-9).sum(),'| sans les 2 meilleurs écarts',round(d.sort_values()[:-2].sum(),1))
    be=np.array([simu(TR[i],C['3R + entrée dès 1,5R'])[0] for i in P.index]); r3=np.array([simu(TR[i],REF)[0] for i in P.index]); k=np.array([simu(TR[i],C['3R + entrée dès 1,5R'])!=simu(TR[i],REF) for i in P.index]); print('BE dès 1,5R : trades sortis à l’entrée',k.sum(),'-> avec 3R : stop',(r3[k]<=-1).sum(),'3R',(r3[k]>=3).sum(),'22h',((r3[k]>-1)&(r3[k]<3)).sum(),'somme des 22h',round(r3[k][(r3[k]>-1)&(r3[k]<3)].sum(),1))
    # verrou : une seule position sur l'or (jours communs relevés dans deux_or.py)
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'deux_or.py')).read(); src=src[src.index('COM={}'):]; txt=re.search(r'"""(.*?)"""',src,re.S)[1]; dst=lambda t,d:3600 if d<'2025-12-31' and D.datetime.fromtimestamp(t,NYZ).dst() else 0; COM={}
    for x in txt.split(): d_,a,b,px,s2=x.split(','); COM[d_]=(int(a)-dst(int(a),d_),int(b)-dst(int(a),d_))
    ok=[not(r.jour in COM and COM[r.jour][0]<=T[int(r.a)]<=COM[r.jour][1]) for r in P.itertuples()]; Q=P[ok]; print('\nverrou : jours communs',len(COM),'| trades gardés',len(Q))
    for n,g in C.items():
        t=table(Q,TR,[g])[g]; bl=[r.jour for i,r in zip(Q.index,Q.itertuples()) if r.jour in COM and T[int(r.a)]<COM[r.jour][0]<=T[int(r.a)+simu(TR[i],g)[1]]]; print(f'  {n:26s} {t.sum():.1f}R',[round(t[Q.jour.str[:4]==a].sum(),1) for a in AN],f'baisse {baisse(t.values):.1f} | trades de l’or existant bloqués',len(bl))
    # challenge FTMO deux phases (+10 % puis +5 %, -5 % jour, -10 % total, 4 jours mini), Or 3R seul à 1 %
    d0=D.date(2024,1,1); NW=152; DAY=[d0+D.timedelta(7*w+i) for w in range(NW) for i in range(5)]; IX={str(d):i for i,d in enumerate(DAY)}; YR=np.array([(d0+D.timedelta(7*w)).isocalendar()[0] for w in range(NW)])
    def chal(v,an,N=10000,W=104,risk=1.):
        s=np.zeros(NW*5); n=np.zeros(NW*5); g=np.random.default_rng(5)
        for j,x in zip(P.jour,v): s[IX[j]]+=x; n[IX[j]]=1
        ws=np.flatnonzero(YR==an); idx=(g.choice(ws,(N,W))[:,:,None]*5+np.arange(5)).reshape(N,-1); eq=np.zeros(N); ph=np.zeros(N,int); st=np.zeros(N,int); du=np.full(N,9999); nt=np.zeros(N); tg=np.array([10.,5.])
        for t in range(idx.shape[1]):
            i=idx[:,t]; on=st==0; w=eq<tg[ph]; x=risk*s[i]*w; ko=on&((x<=-5)|(eq+x<=-10)); st[ko]=-1; on&=~ko; eq=np.where(on,eq+x,eq); nt+=np.where(w,n[i],1); ok=on&(eq>=tg[ph]-1e-9)&(nt>=4); fin=ok&(ph==1); st[fin]=1; du[fin]=t+1; q=ok&(ph==0); ph[q]=1; eq[q]=0; nt[q]=0
        return round(100*(st==1).mean()),round(100*(st==-1).mean()),round(float(np.median(du[st==1]))/21.7,1),round(100*((st==1)&(du<=260)).mean())
    print('\nchallenge, Or 3R seul à 1 % : réussi en 24 mois, perdu, mois (médiane), réussi en 12 mois')
    for n in('3R','4R','5R','5R + entrée dès 2R'): t=table(P,TR,[C[n]])[C[n]]; print(f'  {n:22s}',{a:chal(t.values,int(a)) for a in AN})
    m=table(P,TR,[REF,C['5R']]); m.columns=['3R','5R']; m['mois']=P.jour.str[:7]; m.groupby('mois')[['3R','5R']].sum().to_csv(PD+'/mois.csv'); q=m.groupby('mois')[['3R','5R']].sum(); print('mois négatifs',(q<0).sum().to_dict(),'sur',len(q))
if __name__=='__main__': dict(remarque=remarque,hasard=hasard,double=double,verrou=verrou)[sys.argv[1]]()
