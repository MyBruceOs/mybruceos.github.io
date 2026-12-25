import pandas as pd,subprocess,sys
X=pd.read_pickle('cz_XAUUSD_0.pkl'); K=['typ','ent','m','d','a','R']; ok=n=0; ex=0
C=sorted(X.a.sample(8,random_state=3)+1)
ps=[subprocess.Popen(['python3','cz.py','XAUUSD','0',str(c)]) for c in C[:4]]; [p.wait() for p in ps]; ps=[subprocess.Popen(['python3','cz.py','XAUUSD','0',str(c)]) for c in C[4:]]; [p.wait() for p in ps]
for c in C:
    Y=pd.read_pickle(f'cut_XAUUSD_{c}.pkl'); f=lambda Z:set(zip(Z.typ,Z.ent,Z.m,Z.d,Z.a,Z.R.round(6))); A=f(X[X.a<c]); B=f(Y[Y.a<c]); print(c,len(A),len(B),'manquants',len(A-B),'en trop',len(B-A), 'dernier présent',(A and max(x[4] for x in A)==max(x[4] for x in B)))
