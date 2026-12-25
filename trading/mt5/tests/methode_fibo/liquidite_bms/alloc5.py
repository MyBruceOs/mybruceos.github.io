from alloc3 import *
S2=((0,1),(0,.5)); DD={n:d for n,_,d in DY}
def go5(a):
    k,m,pl,x,y,e,kw=a; tb=table(m,e,pl); tb=gliss(tb,x) if x else tb; return k,y,e,multi(tir(y),tb,**kw)
if __name__=='__main__':
    V=(('DK',4.8,'Desk Key sans garde-fou'),('DKg',4.8,'Desk Key garde-fou 4,8'),('DKg',4.4,'Desk Key garde-fou 4,4'),('OR',4.8,'+ or, garde-fou 4,8'),('OR',4.4,'+ or, garde-fou 4,4'),('OR=',4.4,'+ or même risque, garde-fou 4,4'),('OR',4.,'+ or, garde-fou 4,0'))
    for m,p,_ in V:
        for e in(1,.5): table(m,e,p)
    tir(0); J=[]
    for m,p,n in V:
        for x in(0,.05,.1):
            for rf in(1.2,1.25,1.3,1.35,1.4,1.45,1.5,1.6,1.75,2,2.5,3):
                for y,e in S2: J.append(((n,x,rf),m,p,x,y,e,dict(taille=100,res=1,rc=1.25,rf=rf)))
    with Pool(4) as po: R=po.map(go5,J,chunksize=4)
    O={}
    for k,y,e,r in R: O.setdefault(k,{})[y,e]=r
    pickle.dump(O,open('alloc5.pkl','wb'))
    RF=(1.2,1.25,1.3,1.35,1.4,1.45,1.5,1.6,1.75,2,2.5,3)
    for q,nm in(('m24','net 24 mois k€'),('m12','net 12 mois k€'),('p6','400k en 6 mois %'),('perdus','comptes perdus/an'),('mort','à sec %')):
        print('\n'+nm+'   risque : '+' '.join(f'{r:5}' for r in RF)+'   | avantage ÷2')
        for m,p,n in V:
            for x in(0,.05,.1): print(f"{n:34s} pertes +{int(100*x):2d}%",' '.join(f"{O[n,x,r][0,1][q]:5.0f}" if q!='perdus' else f"{O[n,x,r][0,1][q]:5.1f}" for r in RF),' |',' '.join(f"{O[n,x,r][0,.5][q]:5.0f}" if q!='perdus' else f"{O[n,x,r][0,.5][q]:5.1f}" for r in RF))
