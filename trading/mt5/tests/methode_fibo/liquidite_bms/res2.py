import sys; sys.path.insert(0,'/home/user/mybruceos.github.io/trading/mt5/tests/methode_fibo/liquidite_bms')
from res import *
X=rd(''); Y=rd('T'); O=A[3:]
P=lambda q:q.sort_values('a').drop_duplicates(['act','m','jour'])
for nm,ac in (('SP500',['US500']),('US100',['US100']),('OR',['XAUUSD']),('4 autres',O),('7 actifs',A)):
    for m in(1,3):
        print(f'\n== {nm} NY M{m}')
        for w,Z in(('liquidité',X),('témoin',Y)):
            q=Z[Z.act.isin(ac)&(Z.m==m)&(Z.hny>=9.5)&(Z.hny<14)]; r=(q.rt>=.382)&(q.rt<=1)
            for n,k in(('ligne',q.ligne),('niveau',q.lvl),('ligne ou niveau',q.ligne|q.lvl),('ni ligne ni niveau',~(q.ligne|q.lvl)),('ligne + niveau',q.ligne&q.lvl),('(l ou n)+retr.38+avec H1',(q.ligne|q.lvl)&r&(q.tr==1))): print(ln(f'{w} {n}',q[k]))
            q0=P(q); print(ln(f'{w} 1er du jour',q0))
