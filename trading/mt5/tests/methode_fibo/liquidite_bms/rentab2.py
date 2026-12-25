from rentab import *
from collections import Counter
S5=((0,1),(0,.5),(2024,1),(2025,1),(2026,1))
P1=[('DK 1',('3',0,1)),('DK 1.25',('3',0,1.25)),('DK 1.5',('3',0,1.5)),('DK 2',('3',0,2)),('DK 1 + or 1',('3',1,1)),('DK 1.25 + or 1',('3',1,1.25)),('DK 1.5 + or 1',('3',1,1.5)),('DK 1.5 + or 1.5',('3',1.5,1.5)),('DK 2 + or 2',('3',2,2)),('DK 1.5 + or1R 1.5',('1',1.5,1.5))]
def ch(f,a,b=None): b=b or a; g=1 if f[1] else 0; return (f[0],a*g,a,b*g,b)
if __name__=='__main__':
    J={}
    for n,f in P1:
        for st in(None,5,8,10,15,20):
            for me in(True,False): J[n,'stop',st,me]=(f,ch(f,1),st,me,True,False)
        for a,b in((1,1),(1.25,1),(1.25,1.25),(1.5,1),(1.5,1.5),(2,1),(2,1.5),(2,2),(2.5,2.5),(3,3)): J[n,'ch',a,b]=(f,ch(f,a,b),None,True,True,False)
        J[n,'scale',0,0]=(f,ch(f,1),None,True,True,True); J[n,'scale',10,0]=(f,ch(f,1),10,True,True,True)
    A2=[(k,(k[0],f,c,st,me,ga,y,e,sc)) for k,(f,c,st,me,ga,sc) in J.items() for y,e in S5]
    with Pool(4) as po: R=po.map(un2,[a for _,a in A2],chunksize=8)
    O={}
    for (k,a),(_,r) in zip(A2,R): O.setdefault(k,{})[a[6],a[7]]=r
    f3=lambda o:f"{o[0,1]['moy']:.0f} ({o[2024,1]['moy']:.0f}/{o[2025,1]['moy']:.0f}/{o[2026,1]['moy']:.0f}) ½ {o[0,.5]['moy']:.0f} p10 {o[0,1]['p10']:.0f} perdus {o[0,1]['per']:.1f} achats {o[0,1]['ach']:.1f} sans {o[0,1]['sans']:.1f}"
    for n,_ in P1:
        print('\n##',n)
        for me in(True,False): print('  retrait','14 j puis mensuel' if me else 'à la demande','|',' | '.join(f"arrêt {st}: {O[n,'stop',st,me][0,1]['moy']:.0f}/½{O[n,'stop',st,me][0,.5]['moy']:.0f} perd {O[n,'stop',st,me][0,1]['per']:.1f}" for st in(None,5,8,10,15,20)))
        print('  challenge',' | '.join(f"{a}>{b}: {O[n,'ch',a,b][0,1]['moy']:.0f}/½{O[n,'ch',a,b][0,.5]['moy']:.0f} ach {O[n,'ch',a,b][0,1]['ach']:.1f}" for a,b in((1,1),(1.25,1),(1.25,1.25),(1.5,1),(1.5,1.5),(2,1),(2,1.5),(2,2),(2.5,2.5),(3,3))))
        print('  détail 1>1',f3(O[n,'ch',1,1])); print('  avec évolution FTMO : sans arrêt',f3(O[n,'scale',0,0]),'| arrêt 10',f3(O[n,'scale',10,0]))
    import pickle; pickle.dump(O,open('rentab2.pkl','wb'))
