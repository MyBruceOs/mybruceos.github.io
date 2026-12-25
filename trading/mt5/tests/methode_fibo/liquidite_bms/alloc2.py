from alloc import *
import sys
def court(o,ks): return ' '.join(ks(o))
if __name__=='__main__':
    # contrôle : un seul compte, sans plan d'évolution, face à final.py
    for mode,k,g in(('OR','3s',1),('DKg','3s',0)):
        for rf in(1.25,1.5,2):
            i=tir(0,8000,52,1,21); a=multi(i,table(mode,1),rf,1.5,[50],0,evo=False,budget=1e6); b=res(chaine(i,jours(k,g and min(1,rf),rf,1,True),*([jours(k,1 if g else 0,1.5,1,True)]*2)))
            print('contrôle',mode,rf,round(a['m12']*1000/12),'€/mois contre',round(b['moy']),'| perdus',round(a['perdus'],2),round(b['per'],2))
    RF=(1,1.25,1.5,1.75,2,2.25,2.5,3); RC=(1,1.25,1.5,2,2.5,3)
    J=[((m,ta,re,rf,rc),m,0,e,dict(rf=rf,rc=rc,taille=ta,res=re)) for m in('DK','OR') for ta,re in((100,2),(100,1),(200,1)) for rf in RF for rc in RC for e in(1,.5)]
    O=lance(J); pickle.dump(O,open('alloc2.pkl','wb'))
    for m in('DK','OR'):
        for ta,re in((100,2),(100,1),(200,1)):
            for nm,q,e in(('400k en 6 mois %','p6',1),('400k en 6 mois % ½','p6',.5),('net 12m k€','m12',1),('net 12m ½','m12',.5),('net 24m','m24',1),('net 24m ½','m24',.5),('mort %','mort',1),('mort ½','mort',.5),('alloc moy 12m','a12',1)):
                print(f'\n{m} taille {ta} réserve {re} : {nm}   (lignes = financé, colonnes = challenge {RC})')
                for rf in RF: print(f'  {rf:5}',' '.join(f"{O[m,ta,re,rf,rc][0,e][q]:7.1f}" for rc in RC))
