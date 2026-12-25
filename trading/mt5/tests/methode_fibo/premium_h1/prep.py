import sys,os; os.chdir('/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/multi2'); sys.path.insert(0,'.')
import numpy as np, eng, json
O='../fibo/pd/'; o={}
for a in 'XAUUSD US100.cash US500.cash GER40.cash UK100.cash EURUSD GBPUSD'.split():
    B=eng.raw(a).copy(); k=1. if a=='XAUUSD' else eng.atrm(B)/eng.atrm(eng.raw('XAUUSD')); B[:,1:5]/=k; n=a.split('.')[0]; os.makedirs(O+n,exist_ok=True); B[:,:5].astype(float).tofile(O+n+'/m1.bin'); o[n]=dict(k=float(k),cost=float((eng.ACT[a][0] if a!='XAUUSD' else .35)/k)); print(n,o[n],eng.ACT[a])
json.dump(o,open(O+'cost.json','w'))
