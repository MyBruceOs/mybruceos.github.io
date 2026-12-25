import pandas as pd,numpy as np,sys
def one(x,k):
    o=[];b=-1
    for i,(t,e) in enumerate(zip(x.t,x['x'+k])):
        if t<=b: continue
        o.append(i); b=e
    return x.iloc[o]
def ln(n,x,k):
    y=one(x.sort_values(['t','id']),k); r=y['r'+k]; c=len(r)
    if c<6: return f'{n:46s} {c}'
    return f'{n:46s} {c:4d} {100*(r>0).mean():3.0f}% {r.mean():+.2f} t={r.mean()/r.std()*c**.5:+.1f} |'+' '.join(f'{r[y.day.str[:4]==a].sum():+6.1f}({(y.day.str[:4]==a).sum()})' for a in ('2024','2025','2026'))
E=['50 % direct','englobante','mèche de rejet','étoile','une des trois']; K=(('1618','161,8'),('3','3R'),('s','session'))
if __name__=='__main__':
    B={m:pd.read_pickle(f'bt{m}.pkl') for m in (5,1)}
    print('== toutes entrées x sorties, tous cas')
    for m in B:
        for e in E:
            for k,n in K: print(ln(f'M{m} {e} -> {n}',B[m][B[m].ent==e],k))
    print('== par cas')
    for m in B:
        for e in (E[0],E[4]):
            x=B[m][B[m].ent==e]
            for cn,w in (('A',x.cas=='A'),('A trendline',(x.cas=='A')&(x.ligne!='')),('A zone seule',(x.cas=='A')&(x.ligne=='')),('B',x.cas=='B'),('C',x.cas=='C'),('A+B',x.cas!='C')):
                for k,n in K: print(ln(f'M{m} {e} {cn} -> {n}',x[w],k))
    print('== annonces, A+B puis C')
    for m in B:
        x=B[m][B[m].ent==E[0]]
        for g,y in (('A+B',x[x.cas!='C']),('tous',x)):
            for nm,w in (('jour sans annonce US',~y.nday),('jour avec annonce US',y.nday),('jour CPI/NFP/Fed',y.ntop),('annonce pendant le setup',y.nav),('annonce dans les 2 h après',y.nap),('ni l un ni l autre',~y.nav&~y.nap)):
                for k,n in K[:2]: print(ln(f'M{m} {g} {nm} -> {n}',y[w],k))
    print('== sens et heure, A+B')
    for m in B:
        x=B[m][(B[m].ent==E[0])&(B[m].cas!='C')]
        for nm,w in (('achats',x.d==1),('ventes',x.d==-1),('Londres <14h30',x.h<14.5),('New York',x.h>=14.5)):
            for k,n in K[:2]: print(ln(f'M{m} {nm} -> {n}',x[w],k))
        print('risque médian',x.R.median())
