from alloc7 import *
if __name__=='__main__':
    print(lg(vas([(('ref',),'OM1',4.8,0,y,e,dict(BASE,rf=1.35)) for y,e in S2])[('ref',)]))
    O=vas([((m,r,'début' if d else 'à 400k',c,x),m,4.8,x,y,e,dict(BASE,rf=r,rep=c,repdeb=d)) for m in('OM1',) for r in(1.35,1.5) for d in(False,True) for c in(2,3,5,8,10,15) for x in(0,.05) for y,e in S2]+[(('moitié à 400k',c),'OM1',4.8,0,y,e,dict(BASE,rf=1.35,rep=c,frac=.5)) for c in(5,8,10) for y,e in S2])
    for k,o in O.items(): print(k,lg(o)[:195])
