from challenge import *
from collections import Counter,defaultdict
G=[(g,d) for d in((1,1),(1.25,1),(1.25,1.25)) for g in(1,1.25,1.5)]
PP=[(f'DK {d[0]}>{d[1]}','1',(0,d[0]),(0,d[1])) for d in((1,1),(1.25,1),(1.25,1.25))]+[(f'{k}R {g} + DK {d[0]}>{d[1]}',k,(g,d[0]),(g,d[1])) for k in('3','2','1') for g,d in G]
def f1(a):
    (n,k,p1,p2),y,e=a; return n,y,e,mes(jour(tirage(y,30000,52,1,9),serie(k,e),serie('DK',e),p1,p2))
if __name__=='__main__':
    c=Counter(a for _,_,a,_ in dk['tr']); R=defaultdict(float)
    for t,d,a,r in dk['tr']: R[a,d[:4]]+=r
    for a in c: print(a,c[a],'trades',[round(R[a,y],1) for y in('2024','2025','2026')])
    gd={d for t,d,a,r in dk['tr'] if a=='OR'}; q=TR['3']; print('or 3R :',len(q),'trades, jours communs avec or Desk Key',sum(d in gd for d,_ in q),'| jours avec un trade Desk Key',sum(d in {x[1] for x in dk['tr']} for d,_ in q))
    A_,B_=serie('3'),serie('DK'); print('pires jours DK',sorted([(round(B_[1][i],2),str(DAY[i]),round(A_[1][i],2)) for i in range(NW*5)])[:6])
    w=lambda z:np.add.reduceat(z[0],np.arange(0,NW*5,5)); print('corrélation semaines',round(np.corrcoef(w(A_),w(B_))[0,1],2))
    with Pool(4) as po: Rr=po.map(f1,[(p,y,e) for p in PP for y,e in((2024,1),(2025,1),(2026,1),(0,1),(0,.5))],chunksize=2)
    O={}
    for n,y,e,m in Rr: O.setdefault(n,{})[str(y) if e==1 else 'moitie']=m
    dep=[next(i for i,d in enumerate(DAY) if d>=D.date(y,m,1)) for y in(2024,2025,2026) for m in range(1,13) if (y,m)<(2026,12)]
    for n,k,p1,p2 in PP:
        O[n]['dep']=[[int(r[0][0]),round(float(r[1][0])/21.7,1)] for i in dep for r in[jour(np.arange(i,NW*5-1)[None],serie(k),serie('DK'),p1,p2)]]; o=O[n]; a=o['0']; dd_=[x[0] for x in o['dep']]
        print(f"{n:24s} {o['2024']['both']:.0f} {o['2025']['both']:.0f} {o['2026']['both']:.0f} | {a['both']:.1f} ({a['p1']:.0f},{a['p2']:.0f}) méd {a['med']} p90 {a['p90']} 2m? 3m {a['i3']:.0f} 6m {a['i6']:.0f} | moitié {o['moitie']['both']:.0f} | jour {a['jour']:.1f} | {dd_.count(1)}/{dd_.count(-1)}/{dd_.count(0)}")
    json.dump(O,open('duo.json','w'))
