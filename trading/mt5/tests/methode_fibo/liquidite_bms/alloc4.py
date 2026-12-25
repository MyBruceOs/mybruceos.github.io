from alloc3 import *
S5=((0,1),(2024,1),(2025,1),(2026,1),(0,.5)); DD={n:d for n,_,d in DY}
PL=[('1 %',1,None),('1,25 %',1.25,None),('1,5 %',1.5,None),('1,5 % (1 % sous −5 %)',1.5,'1,5 %, 1 % sous −5 %'),('1,75 %',1.75,None),('2 %',2,None),('2 % (1 % sous −5 %)',2,'2 %, moitié sous −5 %'),('1,5 %, 2 % sur +3 %',1.5,'1,5 %, 2 % au-dessus de +3 %'),('2,5 %',2.5,None),('3 %',3,None)]
def go4(a):
    k,m,y,e,kw=a; kw=dict(kw); d=kw.pop('dn',None); x=kw.pop('gl',0); tb=table(m,e); tb=gliss(tb,x) if x else tb; return k,y,e,multi(tir(y),tb,dyn=DD[d] if d else None,**kw)
if __name__=='__main__':
    B=dict(taille=200,res=2,rc=1.5); J=[]
    for m in('OR','DK'):
        for e in(1,.5): table(m,e)
        for y,e in S5:
            for n,rf,d in PL: J.append((('risque',m,n),m,y,e,dict(B,rf=rf,dn=d)))
            for rc,r2 in((1,1),(1.25,1),(1.25,1.25),(1.5,1),(1.5,1.25),(1.5,1.5),(2,1.5),(2,2),(2.5,2.5),(3,3)): J.append((('chal',m,rc,r2),m,y,e,dict(B,rf=1.5,rc=rc,rp2=r2,dn='1,5 %, 1 % sous −5 %')))
            for ta in(50,100,200):
                for re in(0,1,2): J.append((('achat',m,ta,re),m,y,e,dict(rf=1.5,rc=1.5,taille=ta,res=re,dn='1,5 %, 1 % sous −5 %')))
    for m in('OR','DK'):
        for x in(0,.03,.05,.1):
            for rf in(1.25,1.4,1.5,2):
                for e in(1,.5): J.append((('gliss',m,x,rf),m,0,e,dict(B,rf=rf,gl=x)))
        for nm,c,v in(('mensuel',21,None),('14 j',10,None),('14 j jusqu’à 400k puis mensuel',21,10),('tous les 2 mois',42,None),('14 j jusqu’à 400k puis 2 mois',42,10)):
            for y,e in S5: J.append((('rythme',m,nm),m,y,e,dict(B,rf=1.5,cyc=c,vite=v,dn='1,5 %, 1 % sous −5 %')))
    for y in(0,2024,2025,2026): tir(y)
    with Pool(4) as po: R=po.map(go4,J,chunksize=4)
    O={}
    for k,y,e,r in R: O.setdefault(k,{})[y,e]=r
    pickle.dump(O,open('alloc4.pkl','wb'))
    g=lambda o,q,f='.0f':' '.join(format(o[s][q],f).rjust(5) if s in o else '' for s in S5)
    print('colonnes : 3 ans, 2024, 2025, 2026, moitié')
    for k,o in O.items(): print(f"{str(k):52s}",'6m',g(o,'p6'),'| 12m',g(o,'p12'),'| net12',g(o,'m12'),'| p10',g(o,'d12'),'| net24',g(o,'m24'),'| mort',g(o,'mort','.1f'),'| perdus',g(o,'perdus','.1f'))
