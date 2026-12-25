import numpy as np,pandas as pd,sys
from strat import *
def filt(X):
    x1=np.where(X.d>0,X.pos<=.87,X.pos<=.70); x2=~((X.H4<0)&(X.H1<0)&(X.M15<0)&(X.sw==0)); return x1&x2
EX=['f1618','r3','r4','f2618','liq34','liq']
def play(X):
    r=[]
    for q in X.itertuples():
        t=tps(q); v={}
        for k in EX: v[k],v['x_'+k]=sim(q,t[k]); v['tp_'+k]=t[k]
        r.append(v)
    return pd.concat([X.reset_index(drop=True),pd.DataFrame(r)],axis=1)
def un(X,k): # un trade à la fois
    X=X.sort_values(['a','id']); o=[]; b=-1
    for i,(a,x,v) in enumerate(zip(T[X.a],X['x_'+k],X[k])):
        if np.isnan(v) or a<=b: continue
        o.append(i); b=x
    return X.iloc[o]
rng=np.random.default_rng(3)
def ci(v,a):
    wk=(T[a]//86400+3)//7; u,ix=np.unique(wk,return_inverse=True); S=np.bincount(ix,v); C=np.bincount(ix); W=rng.multinomial(len(u),np.ones(len(u))/len(u),4000); return np.percentile((W@S)/np.maximum(W@C,1),[2.5,97.5])
def ln(n,X,k):
    y=un(X,k); v=y[k].values
    if len(v)<8: return f'{n:34s}{len(v)}'
    l,h=ci(v,y.a.values); yr=y.day.str[:4].values; return f'{n:34s}{k:6s}{len(v):4d} gagn {100*(v>0).mean():3.0f}% moy {v.mean():+.3f} [{l:+.2f};{h:+.2f}] tot {v.sum():+6.1f} |'+' '.join(f'{v[yr==q].sum():+6.1f}({(yr==q).sum()})' for q in ('2024','2025','2026'))
if __name__=='__main__':
    O=pd.read_csv('oeil_resultats.csv',parse_dates=['m'])
    for m in (1,5):
        X=play(pd.read_pickle(f'v3_{m}.pkl')); X['ok']=filt(X); X.to_pickle(f'v3p_{m}.pkl'); jours=set(O.m.dt.tz_convert('Europe/Paris').dt.date.astype(str))
        if m==5:
            A=pd.read_csv('oeil/reponses.csv',sep=';'); z=O[['n','m','d']].merge(A[['n','v']]).merge(X,on=['m','d']); print(pd.crosstab(z.v,z.ok))
            for k in EX: print(k,'oui',round(z[z.v=='oui'][k].mean(),2),round(z[z.v=='oui'][k].sum(),1),'non',round(z[z.v=='non'][k].mean(),2),round(z[z.v=='non'][k].sum(),1))
        B=X[~X.day.isin(jours)]; N=B[~B.news]; print(f'\n===== M{m} hors jours du test :',len(B),'sans annonce',len(N),'gardés',N.ok.sum())
        for k in EX: print(ln('GARDÉS',N[N.ok],k)); 
        for k in EX: print(ln('refusés',N[~N.ok],k))
        for k in ('f1618','liq34','r4'): print(ln('tout, sans filtre',B,k)); 
        G=N[N.ok]
        for nm,w in (('achats',G.d>0),('ventes',G.d<0),('A',G.cas=='A'),('B',G.cas=='B'),('C',G.cas=='C'),('avec prise de liquidité',G.sw>0),('sans prise',G.sw==0)): print(ln(nm,G[w],'liq34'))
        print('cible médiane',G.tp_liq34.median(),'risque médian',G.R.median(),'part 3-4,5 liquidité',((G.tp_liq34!=3)&(G.tp_liq34!=4)).mean().round(2))
