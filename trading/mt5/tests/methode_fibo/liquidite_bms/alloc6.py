from alloc3 import *
S2=((0,1),(0,.5))
def go6(a):
    k,m,pl,x,y,e,kw=a; tb=table(m,e,pl); tb=gliss(tb,x) if x else tb; return k,y,e,multi(tir(y),tb,**kw)
def vas(J):
    for m,p,e in {(j[1],j[2],j[5]) for j in J}: table(m,e,p)
    for y in {j[4] for j in J}: tir(y)
    with Pool(4) as po: R=po.map(go6,J,chunksize=4)
    O={}
    for k,y,e,r in R: O.setdefault(k,{})[y,e]=r
    return O
def lg(o): a,b=o[0,1],o[0,.5]; return f"6m {a['p6']:.0f}/{b['p6']:.0f} 12m {a['p12']:.0f}/{b['p12']:.0f} méd {a['t400'] or 99:.1f}/{b['t400'] or 99:.1f} | net12 {a['m12']:.0f}/{b['m12']:.0f} p10 {a['d12']:.0f}/{b['d12']:.0f} | net24 {a['m24']:.0f}/{b['m24']:.0f} p10 {a['d24']:.0f}/{b['d24']:.0f} | mort {a['mort']:.1f}/{b['mort']:.1f} perdus {a['perdus']:.1f}/{b['perdus']:.1f} sans {a['sans']:.1f}/{b['sans']:.1f} creux {a['creux']:.0f}/{b['creux']:.0f} 99% {a['creux99']:.0f}/{b['creux99']:.0f}"
if __name__=='__main__':
    J=[]
    for x in(0,.05):
        for av in(1,1.25,1.5,1.75,2,2.5):
            for ap in(1,1.25,1.5,1.75,2,2.5):
                for y,e in S2: J.append((('2 temps',x,av,ap),'OR',4.2,x,y,e,dict(taille=100,res=2,rc=1.5,rf=av,rfa=ap)))
        for av in(1,1.2,1.35):
            for ap in(1,1.2,1.35):
                for y,e in S2: J.append((('DK sans garde',x,av,ap),'DK',4.8,x,y,e,dict(taille=100,res=2,rc=1.35,rf=av,rfa=ap)))
        for se in(.5,.75,1,1.25,1.5,1.75,2,2.5):
            for y,e in S2: J.append((('seul',x,se,1.75),'OR',4.2,x,y,e,dict(taille=100,res=2,rc=1.5,rf=1.75,rfs=se)))
        for bu in(690,1080,1620):
            for ta in(50,100,200):
                for re in(0,1,2):
                    if bu>=PX[ta]:
                        for y,e in S2: J.append((('budget',x,bu,ta,re),'OR',4.2,x,y,e,dict(taille=ta,res=2 if re==2 else 0,rc=1.5,rf=1.75,budget=bu) if re!=1 else dict(taille=ta,res=0,caisse=min(PX[ta],bu-PX[ta]),rc=1.5,rf=1.75,budget=bu)))
        for rc in(1,1.25,1.35,1.5,1.75,2,2.5):
            for y,e in S2: J.append((('challenge',x,rc),'OR',4.2,x,y,e,dict(taille=100,res=2,rc=rc,rf=1.75)))
    O=vas(J); pickle.dump(O,open('alloc6.pkl','wb'))
    for k,o in O.items(): print(f"{str(k):36s}",lg(o))
