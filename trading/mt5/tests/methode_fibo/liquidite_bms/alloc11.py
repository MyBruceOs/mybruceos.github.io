from alloc7 import *
if __name__=='__main__':
    O=vas([((m,r,c,x),m,4.8,x,y,e,dict(BASE,rf=r,cus=c)) for m in('OM1','DK') for r in(1.35,1.5) for c in(0,1,2,3,5) for x in(0,.05) for y,e in S2])
    for k,o in O.items(): print(k,lg(o)[:190])
