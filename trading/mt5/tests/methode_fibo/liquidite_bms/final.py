# Grille finale : or 3R sans doubler l'or de Desk Key, garde-fou strict. Sorties final.pkl
import pickle, rentab
from rentab3 import *
b_=B['3']; OUV={x.d for x in b_.itertuples() if x.d in COM and COM[x.d][0]<=x.t<=COM[x.d][1]}
for k in('1','3'): GT[k+'s']=[x for x in GT[k] if x[1] not in OUV]; TR[k+'s']=[(d,r) for t,d,r in GT[k+'s']]
CB={}
def jours(k,g,d,edge,garde,plaf=4.8):
    key=(k,g,d,edge,garde)
    if key not in CB:
        n=np.zeros(NW*5); lo=np.zeros(NW*5); c=np.zeros(NW*5)
        for i,l in enumerate(trades(k,edge)):
            p=q=0.
            for src,x in l:
                r=g if src=='G' else d
                if garde: r=min(r,max(0.,(plaf-q)/1.08))
                if r<.2: continue
                n[i]+=r*x; q+=r; p+=r*max(-x,0); c[i]+=1
            lo[i]=-p
        CB[key]=(n,lo,c)
    return CB[key]
rentab.jours=jours
PL=[('Desk Key seule 1 %','3s',0,1),('Desk Key seule 1,25 %','3s',0,1.25),('Desk Key seule 1,5 %','3s',0,1.5),('Desk Key seule 2 %','3s',0,2),
('Desk Key 1 % + or 3R 1 %','3s',1,1),('Desk Key 1,25 % + or 3R 1 %','3s',1,1.25),('Desk Key 1,25 % + or 3R 1,25 %','3s',1.25,1.25),('Desk Key 1,5 % + or 3R 1 %','3s',1,1.5),('Desk Key 1,5 % + or 3R 1,5 %','3s',1.5,1.5),('Desk Key 1,5 % + or 1R 1,5 %','1s',1.5,1.5),('Desk Key 2 % + or 3R 1 %','3s',1,2),('Desk Key 2 % + or 3R 2 %','3s',2,2)]
if __name__=='__main__':
    print('trades or gardés',len(GT['3s']),'écartés',len(OUV))
    S5=((0,1),(2024,1),(2025,1),(2026,1),(0,.5)); J={}
    for n,k,g,d in PL:
        f=(k,g,d); ch=lambda a,b:(k,a if g else 0,a,b if g else 0,b)
        for st in(None,5,8,10,12,15,20):
            for me in(True,False): J[n,'stop',st,me]=(f,ch(1.5,1.5),st,me,True,False)
        for a,b in((1,1),(1.25,1),(1.5,1),(1.5,1.5),(2,1.5),(2,2),(3,3)): J[n,'ch',a,b]=(f,ch(a,b),None,True,True,False)
        J[n,'sans garde',0,0]=(f,ch(1.5,1.5),None,True,False,False)
    A2=[(q,(q[0],f,c,st,me,ga,y,e,sc)) for q,(f,c,st,me,ga,sc) in J.items() for y,e in S5]
    with Pool(4) as po: R=po.map(un2,[a for _,a in A2],chunksize=8)
    O={}
    for (q,a),(_,r) in zip(A2,R): O.setdefault(q,{})[a[6],a[7]]=r
    print('\n€/mois, challenge 1,5/1,5 %, 14 j puis mensuel : 3 ans | 2024 2025 2026 | ½ | pire 10 % | perdus/an, challenges, mois sans | sans garde-fou')
    for n,*_ in PL:
        o=O[n,'stop',None,True]; z=o[0,1]; print(f"{n:32s} {z['moy']:.0f} | {o[2024,1]['moy']:.0f} {o[2025,1]['moy']:.0f} {o[2026,1]['moy']:.0f} | ½ {o[0,.5]['moy']:.0f} | {z['p10']:.0f} | {z['per']:.1f} {z['ach']:.1f} {z['sans']:.1f} | sans garde {O[n,'sans garde',0,0][0,1]['moy']:.0f}")
    print('\narrêt (3 ans/½, perdus)')
    for n,*_ in PL:
        for me in(True,False): print(f"{n:32s}",'mensuel ' if me else 'demande ',' '.join(f"{st}:{O[n,'stop',st,me][0,1]['moy']:.0f}/{O[n,'stop',st,me][0,.5]['moy']:.0f} ({O[n,'stop',st,me][0,1]['per']:.1f})" for st in(None,5,8,10,12,15,20)))
    print('\nrisque en challenge')
    for n,*_ in PL: print(f"{n:32s}",' '.join(f"{a}/{b}:{O[n,'ch',a,b][0,1]['moy']:.0f}/{O[n,'ch',a,b][0,.5]['moy']:.0f} ({O[n,'ch',a,b][0,1]['ach']:.1f})" for a,b in((1,1),(1.25,1),(1.5,1),(1.5,1.5),(2,1.5),(2,2),(3,3))))
    print('\nréussite du challenge 12 mois avec le garde-fou')
    for g,d in((0,1),(0,1.5),(1,1),(1,1.5),(1.5,1.5),(2,2)):
        for e in(1,.5):
            i=tirage(0,8000,52,1,9); a=jours('3s',g,d,e,True); r=chaine(i,a,a,a,None,True,0); 
            # premier passage : part des parcours financés sans challenge raté
            N=8000; eq=np.zeros(N); ph=np.zeros(N,int); st=np.zeros(N,int); nt=np.zeros(N); fin=np.zeros(N)
            for t in range(i.shape[1]):
                go=st==0; x=a[0][i[:,t]]; l=a[1][i[:,t]]; ko=go&((l<=-5)|(eq+l<=-10)); eq=np.where(go&~ko,eq+x,eq); nt+=go&(a[2][i[:,t]]>0); st[ko]=-1; tg=np.where(ph==0,10,5); up=go&~ko&(eq>=tg)&(nt>=4); f2=up&(ph==1); st[f2]=1; fin[f2]=t; p1=up&(ph==0); ph[p1]=1; eq[p1]=0; nt[p1]=0
            print(f'  DK {d} or {g} avantage {e}: réussi {100*(st==1).mean():.0f}% raté {100*(st==-1).mean():.0f}% médiane {np.median(fin[st==1])/21:.1f} mois',end='')
        print()
    # déroulé réel
    DD=[str(x) for x in DAY]; T=sum(x<'2026-11-28' for x in DD); idx=np.arange(T)[None]; RL={}
    for nm,g,d,st,me in(('Desk Key seule 1,5 %',0,1.5,None,True),('Desk Key 1,5 % + or 3R 1 %',1,1.5,None,True),('la même, arrêt à +10 % puis retrait tout de suite',1,1.5,10,False),('la même, arrêt à +10 % jusqu’au retrait du mois',1,1.5,10,True),('Desk Key 1,25 % + or 3R 1 %',1,1.25,None,True),('Desk Key 1,5 % + or 3R 1,5 %',1.5,1.5,None,True)):
        F=jours('3s',g,d,1,True); c=jours('3s',1.5 if g else 0,1.5,1,True); full=chaine(idx,F,c,c,st,me,2); cum=[chaine(idx[:,:t],F,c,c,st,me,2)[0][0] for t in range(1,T+1)]; dv=np.diff(np.r_[0,cum]); o_={m:0. for m in MO}
        for t,v in enumerate(dv):
            if DD[t][:7] in o_: o_[DD[t][:7]]+=v
        RL[nm]=(o_,full[1][0],full[2][0]); v=np.array(list(o_.values())); print(nm,'total',round(v.sum()),'par an',[round(sum(o_[m] for m in MO if m[:4]==y)) for y in('2024','2025','2026')],'perdus',full[1][0],'challenges',full[2][0],'mois sans',(v<=0).sum(),'\n   ',[round(x) for x in v])
    pickle.dump((O,RL),open('final.pkl','wb'))
