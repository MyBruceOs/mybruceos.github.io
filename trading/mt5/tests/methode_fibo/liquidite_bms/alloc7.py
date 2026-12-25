import alloc; alloc.BL=8   # blocs de 8 semaines : les vraies séries de pertes sont gardées
from alloc6 import *
S5=((0,1),(2024,1),(2025,1),(2026,1),(0,.5))
BASE=dict(taille=100,res=2,rc=1.35)
RS=(1,1.25,1.35,1.5,1.75,2,2.5,3)
def replay(m,pl,e=1,cap=None,**kw):
    """vrai déroulé : départ au premier jour de chaque mois, suite réelle des séances"""
    DD=[str(x) for x in DAY]; T=sum(x<'2026-11-28' for x in DD); st=[i for i in range(T) if i==0 or DD[i][:7]!=DD[i-1][:7]]; R={}
    for s in st:
        i=np.arange(s,T)[None]; t4,CC,pe,ac,al,_=multi(i,table(m,e,pl),brut=True,**dict(BASE,**kw)); R[DD[s][:7]]=(int(t4[0]),T-s,float(pe[0]),float(ac[0]))
    # argent reçu mois par mois, départ janvier 2024
    tb=table(m,e,pl); cum=[]; mois=[]
    for t in range(1,T+1):
        if t==T or DD[t][:7]!=DD[t-1][:7]:
            z=multi(np.arange(t)[None],tb,brut=True,**dict(BASE,**kw)); mois.append(DD[t-1][:7]); cum.append((float(z[5][0]),float(z[2][0]),float(z[3][0])))
    return R,mois,cum
if __name__=='__main__':
    J=[]
    for nm,m,p in(('sans','DK',4.8),('garde','OR',4.2),('main','OM1',4.8)):
        for r in RS:
            for y,e in S5: J.append(((nm,0,r),m,p,0,y,e,dict(BASE,rf=r,rc=1.35)))
            for y,e in S2: J.append(((nm,.05,r),m,p,.05,y,e,dict(BASE,rf=r,rc=1.35)))
    for q,re in(('les 2 tout de suite',0),('1 tout de suite, 1 en réserve',1),('les 2 en réserve',2)):
        for ta,bu in((50,690),(100,1080),(200,2160)):
            for y,e in S5: J.append((('achat',q,ta),'OM1',4.8,0,y,e,dict(taille=ta,rc=1.35,rf=1.35,budget=bu,**(dict(res=0,caisse=0) if re==0 else dict(res=0,caisse=PX[ta]) if re==1 else dict(res=2)))))
    O=vas(J); pickle.dump(O,open('alloc7.pkl','wb'))
    g=lambda o,q,f='.0f':' '.join(format(o[s][q],f).rjust(5) for s in S5 if s in o)
    for k,o in O.items(): print(f"{str(k):48s}",'6m',g(o,'p6'),'| 12m',g(o,'p12'),'| méd',' '.join(f"{o[s]['t400'] or 99:.1f}" for s in S5 if s in o),'| net12',g(o,'m12'),'| net24',g(o,'m24'),'| mort',g(o,'mort','.1f'),'| perdus',g(o,'perdus','.1f'))
