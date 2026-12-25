import alloc; alloc.BL=8
from alloc6 import *
from alloc8 import dep
if __name__=='__main__':
    J=[]; RR=(1,1.1,1.2,1.25,1.35,1.4,1.5)
    V=[('Desk Key seule','DK',4.8,1.35),('+ or à la main, toujours','OM9',4.8,1.35),('+ or sauf si 2 trades déjà','OM2',4.8,1.35),('+ or sauf si 1 trade déjà','OM1',4.8,1.35),('+ or, garde-fou 4,2','OR',4.2,1.35),('Desk Key, garde-fou 4,2','DKg',4.2,1.35)]
    for n,m,p,rc in V:
        for x in(0,.05):
            for r in RR:
                for y,e in S2: J.append(((n,x,r),m,p,x,y,e,dict(taille=100,res=2,rc=rc,rf=r)))
    O=vas(J)
    for n,m,p,rc in V:
        t_=table(m,1,p); print(n,'pire jour à 1,35 %',round(t_[1][ni(1.35)].min(),2),'| jours sous −5 % à 1,35 :',int((t_[1][ni(1.35)]<=-5).sum()),'à 1,5 :',int((t_[1][ni(1.5)]<=-5).sum()))
        for x in(0,.05):
            for r in RR: print('   ',x,r,lg(O[n,x,r])[:178])
    with Pool(4) as po: D=po.map(dep,[(n,m,p,e,r,rc,1) for n,m,p,rc in V for e in(1,.5) for r in(1.2,1.35,1.5)])
    print('vrai ordre, tous les départs')
    for a,x,z in D: print(a[0],a[3],a[4],f"net12 {x['m12']:.0f} p10 {x['d12']:.0f} net24 {z['m24']:.0f} p10 {z['d24']:.0f} 6m {x['p6']:.0f} perdus {x['perdus']:.1f}")
