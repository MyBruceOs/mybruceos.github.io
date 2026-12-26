import sys; sys.path.insert(0,'/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/suivi')
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('garde7.py',encoding='utf-8').read())
import base as Bz
OR=('7710900','7710901'); X=[x for x in sans if x[2] not in OR]; or0=[x for x in sans if x[2] in OR]
print('or existant',len(or0),round(sum(x[3] for x in or0),1))
def cpt(k,risk=1.35,g=4.6):
    o3=[]; 
    for p in Bz.O: r,i=Bz.sortie(p,**k); o3.append((p['t'],p['t']+60*(i+1),'7711300',r-p['c_']))
    ev=sorted([(x[0],0,x) for x in or0]+[(x[0],1,x) for x in o3],key=lambda z:(z[0]//60,z[1])); L=[]; perdu=[]; saute=0; fin=0; q=None
    for t,s,x in ev:
        if t<fin and x[2][:6]!=(q or '')[:6]:
            if s: saute+=1
            else: perdu.append(x[3])
            continue
        if t>=fin or x[1]>fin: fin=max(fin,x[1]) if t<fin else x[1]; q=x[2]
        L.append(x)
    T=X+L; t_,W,red,ref=sim(T,risk,g); n3=[x for x in L if x[2]=='7711300']
    an=[round(sum(x[3]*risk*CO.get(x[2],1) for x in T if jour(x[0])[:4]==y)) for y in('2024','2025','2026')]
    return f"Or 3R pris {len(n3)} ({sum(x[3] for x in n3):+.1f}R) sautés {saute} | or existant bloqué {len(perdu)} ({sum(perdu):+.1f}R) | compte {t_:.1f} % {an} pire jour {W[0][0]} sous -4 %: {sum(w[0]<-4 for w in W)}"
def be(a,b): return lambda m:b if m>=a-1e-9 else -1.
for n,k in(('3R',dict(tp=3)),('4R',dict(tp=4)),('5R',dict(tp=5)),('6R',dict(tp=6)),('sans objectif',dict(tp=None)),('3R, zéro à 1,5',dict(tp=3,stop=be(1.5,0))),('4R, zéro à 1,5',dict(tp=4,stop=be(1.5,0))),('5R, zéro à 1,5',dict(tp=5,stop=be(1.5,0))),('5R, zéro à 2',dict(tp=5,stop=be(2,0))),('suit 1R dès 2,5R',dict(tp=None,stop=lambda m:m-1 if m>=2.5 else -1.)),('suit 1R dès 1,5R',dict(tp=None,stop=lambda m:m-1 if m>=1.5 else -1.))): print(f'{n:18s}',cpt(k))
