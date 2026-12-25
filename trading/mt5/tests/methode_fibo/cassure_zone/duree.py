import pandas as pd,glob
from an import ln
Y=pd.concat([pd.read_pickle(f) for f in glob.glob('ex_[A-Z]*.pkl')]).reset_index(drop=True); Y=Y[(Y.typ=='retour')&(Y.ent=='ligne')&(Y.m==1)].copy()
Y['wk']=(Y.t//86400+3)//7; Y['y']=Y.day.str[:4]; Y['len']=Y.a-Y.sm; G=Y.act=='XAUUSD'; print(Y[G].len.describe().round().to_dict())
for n,g in(('or',G),('6 autres',~G)):
    for t,a,b in(('≤ 30 min',0,30),('≤ 1 h',0,60),('≤ 2 h',0,120),('> 2 h',120,9999)):
        for k in('1','2','3'): print(ln(f'{n} {t} RR{k}',Y[g&(Y.len>a)&(Y.len<=b)],k))
    for y in('2024','2025','2026'): print(ln(f'{n} ≤ 1 h {y}',Y[g&(Y.len<=60)&(Y.y==y)]))
