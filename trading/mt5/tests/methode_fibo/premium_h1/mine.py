from an import *; from itertools import combinations; import sys
C={}
def cond(q):
    d={}
    d['achat']=q.d>0; d['vente']=q.d<0
    for k in('D','H4','H1','M15'): d[k+' pour']=q[k]>0; d[k+' contre']=q[k]<0
    d['zone']=q.zone!=''; d['sans zone']=q.zone==''; d['trendline']=q.ligne!=''; d['liquidité prise']=q.sw>0; d['pas de liquidité prise']=q.sw==0
    d['bon côté H1']=q.fsw>.5; d['très bon côté H1']=q.fsw>.75; d['mauvais côté H1']=q.fsw<=.5; d['très mauvais côté H1']=q.fsw<.25
    d['bon côté H4']=q.pos<=.5; d['mauvais côté H4']=q.pos>.5; d['5 jours bon côté']=q.f120>.5; d['niveau cassé']=q.cas=='B'
    d['8-12h']=q.h<12; d['12-15h']=(q.h>=12)&(q.h<15); d['15-20h']=q.h>=15
    d['petit stop']=q.R<.6*q.atr; d['grand stop']=q.R>=1*q.atr; d['grand mouvement']=q.H>2*q.atr
    return {k:v.values for k,v in d.items()}
def best(D,win,mn,top=8):
    K=list(D); r=[]
    for n in(1,2,3):
        for c in combinations(K,n):
            m=D[c[0]]
            for x in c[1:]: m=m&D[x]
            s=m.sum()
            if s>=mn: r.append((win[m].mean(),s,c))
    r.sort(key=lambda z:-z[0]); return r[:top],len(r)
def go(nm,m,A,Vs,mn):
    D=cond(A); win=(A.r1>0).values; b,N=best(D,win,mn); g=np.random.default_rng(5); wk=A.wk.values
    ch=[best(D,g.permutation(win),mn,1)[0][0][0] for _ in range(30)]
    print(f'\n#### {nm} M{m} : {len(A)} setups, base {100*win.mean():.1f}%, {N} combinaisons ; meilleur attendu par pur hasard {100*np.mean(ch):.0f}% (max {100*max(ch):.0f}%)')
    for w,s,c in b:
        o=[]
        for vn,V in Vs:
            DV=cond(V); q=np.logical_and.reduce([DV[x] for x in c]); o.append(f'{vn} {100*(V.r1.values[q]>0).mean() if q.sum() else 0:.0f}% (n={q.sum()}, {V.r1.values[q].mean() if q.sum() else 0:+.2f}R)')
        print(f'{100*w:.0f}% n={s:4d}',' + '.join(c),'=>',' | '.join(o))
m=int(sys.argv[1]); Z=X[X.m==m]; G=Z[Z.act=='XAUUSD']; O=Z[Z.act!='XAUUSD']; dev=lambda q:q[q.y<'2026']; va=lambda q:q[q.y=='2026']
go('OR 2024-2025',m,dev(G),[('or 2026',va(G)),('6 autres',O)],60)
go('OR 2024-2025 avec zone/ligne',m,dev(G[G.ctx]),[('or 2026',va(G[G.ctx])),('6 autres',O[O.ctx])],30)
go('7 ACTIFS 2024-2025',m,dev(Z),[('7 actifs 2026',va(Z))],300)
