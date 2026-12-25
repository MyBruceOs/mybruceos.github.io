from alloc7 import *
O=vas([((n,),'OM1',4.8,0,y,e,dict(BASE,rf=1.35,**k)) for n,k in(('avec évolution',{}),('sans évolution',dict(evo=False)),('retrait 14 j',dict(cyc=10)),('retrait tous les 2 mois',dict(cyc=42))) for y,e in S2])
for k,o in O.items(): print(k,lg(o))
