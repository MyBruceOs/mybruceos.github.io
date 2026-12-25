import pandas as pd,numpy as np,glob
from an import un,ln
Z=[]
for f in sorted(glob.glob('ex_*.pkl')):
    X=pd.read_pickle(f); a=f[3:-4]; M=np.fromfile(a+'/m1.bin').reshape(-1,5); Y=X[(X.typ=='retour')&(X.ent=='ligne')&(X.m==1)].copy(); k=[]
    for q in Y.itertuples():
        s,i,d=int(q.sm),int(q.a),q.d; H=d*(M[s,2] if d>0 else M[s,3]); x=np.arange(s+3,i-1); k.append(not (d*M[x,4]>H+q.g*(x-s)).any())
    Y['ok']=k; Z.append(Y)
Y=pd.concat(Z).reset_index(drop=True); Y['wk']=(Y.t//86400+3)//7; Y['y']=Y.day.str[:4]; G=Y.act=='XAUUSD'
print('déjà cassées :',(~Y.ok).sum(),'/',len(Y))
for n,g in(('or',G),('6 autres',~G)):
    for k in('1','3'): print(ln(n+' tout RR'+k,Y[g],k)); print(ln(n+' première cassure RR'+k,Y[g&Y.ok],k))
Y[G].to_pickle('ex_ok.pkl')
