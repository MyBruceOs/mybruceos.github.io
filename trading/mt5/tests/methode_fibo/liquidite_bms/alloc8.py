from alloc7 import *
def dep(a):
    nm,m,p,e,r,rc,pas=a; DD=[str(x) for x in DAY]; T=sum(x<'2026-11-28' for x in DD); tb=table(m,e,p); H=252
    st=np.arange(0,T-H,pas); idx=np.stack([np.arange(s,s+H) for s in st]); r12=multi(idx,tb,horizons=(6,12),**dict(BASE,rf=r,rc=rc)); n12=multi(idx,tb,brut=True,**dict(BASE,rf=r,rc=rc))
    st2=np.arange(0,T-504,pas); idx2=np.stack([np.arange(s,s+504) for s in st2]); r24=multi(idx2,tb,horizons=(6,12,24),**dict(BASE,rf=r,rc=rc))
    return a,r12,r24
def boot(a):
    nm,m,p,e,r,rc,bl=a; return a,multi(tir(0,4000,104,bl,33),table(m,e,p),**dict(BASE,rf=r,rc=rc))
if __name__=='__main__':
    RR=(1,1.25,1.35,1.5,1.75,2,2.5)
    V=(('sans','DK',4.8,1.35),('garde DK','DKg',4.2,1.5),('garde + or','OR',4.2,1.5))
    for _,m,p,_ in V:
        for e in(1,.5): table(m,e,p)
    for bl in(1,4,8,13): tir(0,4000,104,bl,33)
    with Pool(4) as po:
        D=po.map(dep,[(n,m,p,e,r,rc,1) for n,m,p,rc in V for e in(1,.5) for r in RR]); B=po.map(boot,[(n,m,p,e,r,rc,bl) for n,m,p,rc in V for e in(1,.5) for r in RR for bl in(1,4,8,13)])
    print('VRAI ORDRE, départ à chaque séance : net 12 mois (toutes dates), net 24 mois, 400k en 6 mois, perdus/an, à sec')
    for n,*_ in V:
        for e in(1,.5):
            print(n,'avantage',e)
            for a,x,z in D:
                if a[0]==n and a[3]==e: print(f"   {a[4]:5} net12 {x['m12']:.0f} (p10 {x['d12']:.0f}) net24 {z['m24']:.0f} (p10 {z['d24']:.0f}) 6m {x['p6']:.0f}% 12m {x['p12']:.0f}% perdus {x['perdus']:.1f} mort {x['mort']:.1f}")
    print('\nMONTE CARLO par blocs de 1, 4, 8, 13 semaines : net 24 mois')
    for n,*_ in V:
        for e in(1,.5):
            for r in RR: print(f"{n:11s} ½={e==.5!s:5} {r:5}",' '.join(f"{[z for a,z in B if a[0]==n and a[3]==e and a[4]==r and a[6]==bl][0]['m24']:6.0f} (perdus {[z for a,z in B if a[0]==n and a[3]==e and a[4]==r and a[6]==bl][0]['perdus']:.1f}, 6m {[z for a,z in B if a[0]==n and a[3]==e and a[4]==r and a[6]==bl][0]['p6']:.0f}%)" for bl in(1,4,8,13)))
