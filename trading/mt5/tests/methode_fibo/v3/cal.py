import pandas as pd
O=pd.read_csv('oeil_resultats.csv',parse_dates=['m']); A=pd.read_csv('oeil/reponses.csv',sep=';'); X=pd.read_pickle('v3_5.pkl')
z=O[['n','m','d']].merge(A[['n','v']]).merge(X,on=['m','d'],how='left'); z['lq1']=z.lq.map(lambda q:[(round(a,1),b) for a,b in q[:4]])
pd.set_option('display.width',250,'display.max_columns',40,'display.max_colwidth',70); print(z.sort_values(['v','n'])[['n','v','d','cas','D','H4','H1','M15','trH1','pos','etir','sw','swn','ligne','zone','h','R']].round(2).to_string())
