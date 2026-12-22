import csv,datetime as D,sys
f=lambda t:D.datetime.fromtimestamp(t,D.UTC).strftime('%Y-%m-%d %H:%M')
R={(int(r[0]),int(r[1])):r for r in csv.reader(open('../pullback/ref_trades.csv'))}; S={(int(r[0]),int(r[1])):r for r in csv.reader(open(sys.argv[1]))}
print('trades backtest',len(R),'robot',len(S),'communs',len(R.keys()&S.keys())); print('manquants',[(f(k[0]),k[1]) for k in sorted(R.keys()-S.keys())]); print('en trop',[(f(k[0]),k[1]) for k in sorted(S.keys()-R.keys())])
Y={}; big=[]
for k,s in S.items():
    risk=abs(float(R[k][2])-float(R[k][3])) if k in R else None
    if risk is None: continue
    d=k[1]; r=d*(float(s[5])-float(s[2]))/risk; q=float(R[k][5]); y=f(k[0])[:4]; a=Y.setdefault(y,[0,0,0]); a[0]+=r; a[1]+=q; a[2]+=1
    if abs(r-q)>.25: big.append((f(k[0]),d,s[7],round(r,2),round(q,2)))
for y,a in Y.items(): print(y,'robot %+.1f R, backtest %+.1f R, %d trades'%(a[0],a[1],a[2]))
print('écarts > 0,25 R :',big)
