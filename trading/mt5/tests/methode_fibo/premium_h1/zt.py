from an import *
Z=(X.zone!='')&(X.ligne!=''); print('setups bruts',X[Z].groupby(['act','m']).size().unstack().to_string())
G=X.act=='XAUUSD'
for nm,g in (('OR',G),('6 AUTRES',~G),('7 ACTIFS',X.d!=0)):
    for m in (1,5):
        q=X[Z&g&(X.m==m)]; print(f'\n== {nm} M{m}')
        print(ln('zone ET trendline',q)); print(ln('  + bon côté H1',q[q.al])); print(ln('  + mauvais côté H1',q[~q.al])); print(ln('  + tendance H4 pour',q[q.H4>0])); print(ln('  + bon côté + tendance H4 pour',q[q.al&(q.H4>0)])); print(ln('  + bon côté + liquidité prise',q[q.al&(q.sw>0)]))
        for y in('2024','2025','2026'): print(ln('  '+y,q[q.y==y]))
        for k in('1.5','2','3'): print(ln('  RR '+k,q,k))
        b=X[g&(X.m==m)]; print(ln('  zone seule',b[(b.zone!='')&(b.ligne=='')])); print(ln('  trendline seule',b[(b.zone=='')&(b.ligne!='')])); print(ln('  ni zone ni trendline',b[(b.zone=='')&(b.ligne=='')]))
print()
for a in sorted(X.act.unique()):
    for m in(1,5): print(ln(f'{a} M{m} zone ET trendline',X[Z&(X.act==a)&(X.m==m)]))
q=un(X[Z&G&(X.m==1)]); print(q[['day','h','d','r1','fsw']].round(2).to_string())
