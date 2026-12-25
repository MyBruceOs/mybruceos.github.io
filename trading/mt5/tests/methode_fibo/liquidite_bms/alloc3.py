from alloc import *
def L(r): return ni(r)
# risques qui dépendent du solde du compte financé (en % du capital, remis à zéro à chaque retrait)
def frein(x,bas): return lambda eq,l: np.where(eq<=x,L(bas),l)
def accel(y,haut): return lambda eq,l: np.where(eq>=y,L(haut),l)
def deux(x,bas,y,haut): return lambda eq,l: np.where(eq<=x,L(bas),np.where(eq>=y,L(haut),l))
_g=np.array([ni(r) for r in np.arange(0,4,.01)])
def marge(b,lo=.5,hi=3.): return lambda eq,l: _g[np.clip((np.clip(b*(10+eq)/10,lo,hi)*100).astype(int),0,399)]
DY=[('Fixe 1,25 %',1.25,None),('Fixe 1,5 %',1.5,None),('Fixe 1,75 %',1.75,None),('Fixe 2 %',2,None),
('1,5 %, moitié sous −3 %',1.5,frein(-3,.75)),('1,5 %, moitié sous −5 %',1.5,frein(-5,.75)),('1,5 %, 1 % sous −5 %',1.5,frein(-5,1)),('2 %, moitié sous −3 %',2,frein(-3,1)),('2 %, moitié sous −5 %',2,frein(-5,1)),
('1,5 %, 2 % au-dessus de +3 %',1.5,accel(3,2)),('1,5 %, 2,5 % au-dessus de +3 %',1.5,accel(3,2.5)),('1,5 %, 2 % au-dessus de +5 %',1.5,accel(5,2)),('1,25 %, 2 % au-dessus de +3 %',1.25,accel(3,2)),('1 %, 2 % au-dessus de +2 %',1,accel(2,2)),
('1,5 %, 0,75 % sous −4 %, 2 % sur +3 %',1.5,deux(-4,.75,3,2)),('1,5 %, 1 % sous −4 %, 2 % sur +3 %',1.5,deux(-4,1,3,2)),
('Proportionnel à la marge, base 1,5 %',1.5,marge(1.5)),('Proportionnel à la marge, base 2 %',2,marge(2.)),
('1,5 %, 2,5 % sous −5 % (tout pour le tout)',1.5,frein(-5,2.5)),
('50k à 2 %, les autres 1,5 %',[2,1.5,1.5,1.5,1.5],None),('50k à 1 %, les autres 1,5 %',[1,1.5,1.5,1.5,1.5],None),('Un compte sur deux : 1,25 % / 2 %',[1.25,2],None),('Un compte sur deux : 1 % / 2 %',[1,2],None)]
if __name__=='__main__':
    J=[(('dyn',m,n),m,0,e,dict(rf=rf,rc=1.5,taille=100,res=1,dyn=None)) for m in('OR','DK') for n,rf,d in DY for e in(1,.5)]
    # les fonctions ne passent pas entre processus : exécution par nom
    def go2(a): k,m,y,e,kw=a; kw=dict(kw,dyn=dict((n,d) for n,_,d in DY).get(k[2]) if k[0]=='dyn' else None); return k,y,e,multi(tir(y,W=kw.pop('W',104)),table(m,e),**kw)
    import builtins; globals()['go2']=go2
    for m in('OR','DK'):
        for e in(1,.5): table(m,e)
    tir(0)
    J+=[(('achat',ta,re,ca,cy),'OR',0,e,dict(rf=1.5,rc=1.5,taille=ta,res=re,caisse=ca,cyc=cy)) for ta in(50,100,200) for re in(0,1,2) for ca,cy in((0,21),(0,10)) for e in(1,.5)]
    J+=[(('achat',ta,re,ca,21),'OR',0,e,dict(rf=1.5,rc=1.5,taille=ta,res=re,caisse=ca)) for ta in(100,200) for re in(1,2) for ca in(1000,2500) for e in(1,.5)]
    with Pool(4) as po: R=po.map(go2,J,chunksize=2)
    O={}
    for k,y,e,r in R: O.setdefault(k,{})[y,e]=r
    pickle.dump(O,open('alloc3.pkl','wb'))
    for k,o in O.items():
        a,b=o[0,1],o[0,.5]; print(f"{str(k[1:]):62s} 6m {a['p6']:.0f}/{b['p6']:.0f} 12m {a['p12']:.0f}/{b['p12']:.0f} méd {a['t400'] or 99:.1f}/{b['t400'] or 99:.1f} | net12 {a['m12']:.0f}/{b['m12']:.0f} p10 {a['d12']:.0f} | net24 {a['m24']:.0f}/{b['m24']:.0f} p10 {a['d24']:.0f}/{b['d24']:.0f} | mort {a['mort']:.1f}/{b['mort']:.1f} perdus {a['perdus']:.1f}/{b['perdus']:.1f} sans {a['sans']:.1f}/{b['sans']:.1f} alloc {a['a12']:.0f}")
