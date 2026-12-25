import sys
from an import load,one
D={}
def g(t,k,h):
    q=(t,k,h)
    if q not in D: D[q]=load(f's_{t}_{k}_{h}.csv')
    return D[q]
def ln(n,x,k):
    y=one(x,k); r=y['r'+k]; c=len(r)
    if c<8: return f'{n:52s} {c}'
    a=r.groupby(y.day.str[:4]).agg(['sum','count']); return f'{n:52s} {c:4d} {100*(r>0).mean():3.0f}% {r.mean():+.2f} t={r.mean()/r.std()*c**.5:+.1f} |'+' '.join(f'{v["sum"]:+6.1f}({int(v["count"])})' for _,v in a.iterrows())
LV=lambda x:(x.d4<=.5)|(x.d1<=.5)
if __name__=='__main__':
    for h in (0,5):
        for k in ('1','3','f1','f2'):
            print(f'=== sortie {k} | {"fermé 22h" if h==0 else "gardé 5 jours max"} : niveau H4/H1, tendance H1')
            for t in (1,5,15):
                for K in (1,2,3,4):
                    x=g(t,K,h); print(ln(f'M{t} impulsion >= {K} ATR',x[LV(x)&(x.tr1==1)],k))
    print('=== effet de chaque filtre, 3R et 161,8')
    for h in (0,5):
      for t,K in ((5,2),(5,3),(15,3)):
        x=g(t,K,h)
        for k in ('3','f1'):
            for n,m in (('tout',x.d>-9),('niveau',LV(x)),('H4',x.d4<=.5),('H1',x.d1<=.5),('rouge H4/H1',((x.d4<=.5)&(x.n4>1))|((x.d1<=.5)&(x.n1>1))),('tendance H1',x.tr1==1),('contre H1',x.tr1==-1),('niveau+tend H1',LV(x)&(x.tr1==1)),('niveau+tend H4',LV(x)&(x.tr4==1)),('niveau+tend H1+H4',LV(x)&(x.tr1==1)&(x.tr4==1)),('niveau contre H1',LV(x)&(x.tr1==-1)),('niveau+tend H1+BOS',LV(x)&(x.tr1==1)&(x.bos==1)),('sans niveau+tend H1',~LV(x)&(x.tr1==1))): print(ln(f'h{h} M{t} K{K} {k} {n}',x[m],k))
