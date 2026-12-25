# Réussite du challenge FTMO deux phases : règle or, Desk Key, les deux. Sortie challenge.json
import io,contextlib,json
with contextlib.redirect_stdout(io.StringIO()): from us import *
import datetime as D
from multiprocessing import Pool
Q=X[pr((h>=8.5)&(h<14))&X.ok&(X.act=='XAUUSD')]; TR={k:[(j,float(v)) for j,v in zip(z.jour,z[f'r{k}'])] for k in('1','2','3','EX') for z in[s(Q,k)]}
dk=json.load(open('dk.json')); TR['DK']=[(d,r) for t,d,a,r in dk['tr']]
d0=D.date(2024,1,1); NW=152                       # 1/1/2024 -> 28/11/2026, semaines de 5 séances
YR=np.array([(d0+D.timedelta(7*w)).isocalendar()[0] for w in range(NW)]); DAY=[d0+D.timedelta(7*w+i) for w in range(NW) for i in range(5)]; IX={str(d):i for i,d in enumerate(DAY)}
def serie(k,edge=1.):
    r=np.array([x for _,x in TR[k]]); a=(r[r>0].sum()-(1-edge)*r.sum())/r[r>0].sum(); n=np.zeros(NW*5); g=np.zeros(NW*5); t=np.zeros(NW*5)
    for (d,x) in TR[k]:
        if d not in IX: continue
        i=IX[d]; x=x*a if x>0 else x; n[i]+=x; g[i]+=min(x,0); t[i]=1
    return n,g,t
Z=serie('1'); Z=tuple(np.zeros_like(x) for x in Z)
def jour(idx,A,B,p1,p2,frein=None):
    """idx (N,T) indices de séances. p=(risque or, risque Desk Key) par phase. Renvoie état (1 réussi, -1 perdu, 0 en cours), durée, phase du dernier état, durée phase 1"""
    N,T=idx.shape; eq=np.zeros(N); ph=np.zeros(N,int); st=np.zeros(N,int); du=np.full(N,T); t1=np.full(N,-1); nt=np.zeros(N); ro=np.array([p1[0],p2[0]]); rd_=np.array([p1[1],p2[1]]); tg=np.array([10.,5.]); why=np.zeros(N,int)
    for t in range(T):
        i=idx[:,t]; on=st==0
        if not on.any(): break
        w=(eq<10*0+tg[ph])  # objectif atteint mais moins de 4 jours : on ne risque plus rien
        f=np.where(w,1.,0.)
        if frein: f=f*np.where(eq<=-frein,.5,1.)
        a=ro[ph]*f; b=rd_[ph]*f; low=a*A[1][i]+b*B[1][i]; ko=on&((low<=-5)|(eq+low<=-10)); why[on&(low<=-5)&(eq+low>-10)]=1
        st[ko]=-1; du[ko]=t+1; on&=~ko; eq=np.where(on,eq+a*A[0][i]+b*B[0][i],eq); nt+=np.maximum(A[2][i]*(ro[ph]>0),B[2][i]*(rd_[ph]>0)); nt=np.where(w,nt,nt+1)
        ok=on&(eq>=tg[ph]-1e-9)&(nt>=4); fin=ok&(ph==1); st[fin]=1; du[fin]=t+1; p=ok&(ph==0); t1[p]=t+1; ph[p]=1; eq[p]=0; nt[p]=0
    return st,du,ph,t1,why
def tirage(y,N,W,bl=1,seed=5):
    g=np.random.default_rng(seed); ws=np.flatnonzero(YR==y) if y else np.arange(NW-1); st=g.integers(0,len(ws)-bl+1,(N,W//bl)); w=(ws[st][:,:,None]+np.arange(bl)).reshape(N,-1); return (w[:,:,None]*5+np.arange(5)).reshape(N,-1)
def mes(r):
    st,du,ph,t1,why=r; ok=st==1; p1=t1>0; m=lambda x:round(float(np.median(x))/21.7,1) if len(x) else None
    return dict(both=100*ok.mean(),p1=100*p1.mean(),p2=100*ok.sum()/max(p1.sum(),1),ko=100*(st==-1).mean(),cours=100*(st==0).mean(),med=m(du[ok]),p90=round(float(np.percentile(du[ok],90))/21.7,1) if ok.any() else None,i3=100*(ok&(du<=65)).mean(),i6=100*(ok&(du<=130)).mean(),i12=100*(ok&(du<=260)).mean(),jour=100*why[st==-1].sum()/len(st))
PL=[]
for k in('1','2','3','EX'):
    for r in(1,1.25,1.5,2,2.5,3): PL.append((f'or|{k}|{r}',k,(r,0),(r,0),None))
for a,b in((2,1.25),(2,1.5),(2.5,1.5),(2.5,1.25),(3,1.5)): PL.append((f'or|1|{a}>{b}','1',(a,0),(b,0),None))
for a in(1.5,2,2.5,3): PL.append((f'or|1|{a}f','1',(a,0),(a,0),3))
for r in(1,1.25,1.5): PL.append((f'dk|{r}','1',(0,r),(0,r),None))
PL.append(('dk|1.25>1','1',(0,1.25),(0,1),None))
for k in('1','3'):
    for g,d in((1,1),(1.25,1.25),(1.5,1),(1.5,1.25),(2,1),(2,1.25)): PL.append((f'2|{k}|{g}+{d}',k,(g,d),(g,d),None))
    for g,d in((1.5,1.25),(2,1.25)): PL.append((f'2|{k}|{g}+{d}>1+1',k,(g,d),(1,1),None))
def un1(a):
    (n,k,p1,p2,f),y,e=a; idx=tirage(y,10000,104); return n,y,e,mes(jour(idx,serie(k,e),serie('DK',e),p1,p2,f))
if __name__=='__main__':
    J=[(p,y,e) for p in PL for y,e in((2024,1),(2025,1),(2026,1),(0,1),(0,.5))]
    with Pool(4) as po: R=po.map(un1,J,chunksize=4)
    O={}
    for n,y,e,m in R: O.setdefault(n,{})[f'{y}' if e==1 else 'moitie']=m
    # départs réels : premier jour de chaque mois
    dep=[next(i for i,d in enumerate(DAY) if d>=D.date(y,m,1)) for y in(2024,2025,2026) for m in range(1,13) if (y,m)<(2026,12)]
    for n,k,p1,p2,f in PL:
        l=[]
        for i in dep:
            r=jour(np.arange(i,NW*5-1)[None],serie(k),serie('DK'),p1,p2,f); l.append([int(r[0][0]),round(float(r[1][0])/21.7,1)])
        O[n]['dep']=l
    json.dump(O,open('challenge.json','w'))
    print('plan                      2024 / 2025 / 2026 | 3 ans : 2 phases (p1,p2) perdu en cours médiane p90 | 3m 6m 12m | moitié | départs réels ok/perdu/en cours')
    for n,o in O.items():
        a=o['0']; d=[x[0] for x in o['dep']]; print(f"{n:22s} {o['2024']['both']:4.0f} {o['2025']['both']:4.0f} {o['2026']['both']:4.0f} | {a['both']:5.1f} ({a['p1']:.0f},{a['p2']:.0f}) ko {a['ko']:4.1f} enc {a['cours']:4.1f} med {a['med']} p90 {a['p90']} | {a['i3']:.0f} {a['i6']:.0f} {a['i12']:.0f} | {o['moitie']['both']:.0f} ko {o['moitie']['ko']:.0f} | {d.count(1)}/{d.count(-1)}/{d.count(0)} jour {a['jour']:.1f}")
