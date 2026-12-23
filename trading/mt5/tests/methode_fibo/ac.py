from ab import *
import numpy as np
for h,k in ((0,'3'),(5,'3'),(0,'f1')):
  for t in (1,5,15):
    x=g(t,3,h); b=LV(x)&(x.tr1==1); red=((x.d4<=.5)&(x.n4>1))|((x.d1<=.5)&(x.n1>1))
    R=(x.e-x.sl).abs()
    print(f'--- h{h} M{t} sortie {k} | risque médian {R[b].median():.1f}$ | impulsion médiane {((x.H-x.L).abs())[b].median():.0f}$ | durée médiane {x.dur[b].median():.0f} min')
    for n,m in (('base',b),('achats',b&(x.d==1)),('ventes',b&(x.d==-1)),('rouge',b&red),('bleu',b&~red),('niveau H4',b&(x.d4<=.5)),('niveau H1 seul',b&(x.d1<=.5)&(x.d4>.5)),('marge .25',((x.d4<=.25)|(x.d1<=.25))&(x.tr1==1))): print(ln(n,x[m],k))
    y=x.copy(); y['r'+k]-=.35/R; print(ln('frais doublés',y[b],k))
# tranches exclusives de taille (M5)
print('=== tranches de taille M1 (K1), niveau+tend')
for h,k in ((0,'3'),(5,'3')):
  x=g(1,1,h); z=(x.H-x.L).abs()/x.atr; b=LV(x)&(x.tr1==1)
  for a,c in ((1,1.5),(1.5,2),(2,3),(3,4),(4,99)): print(ln(f'h{h} {a}-{c} ATR',x[b&(z>=a)&(z<c)],k))
x=load('v_p-t1-amd1.csv'); print(x.columns.tolist())
x=g(1,1,0); print(x[x.day>='2026-10-15'].atr.describe())
