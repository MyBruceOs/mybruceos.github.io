import os; from base import *
exec(open('large2.py').read().split("print('R moyen")[0])
G=pd.read_pickle('l_XAUUSD.pkl'); jo=set(G[G.o3].jour); H=G[(G.hp>=14.5)&~G.jour.isin(jo)]; print('Autres jours que les 150 :'); l('or 14h30-20h, tous',H); l('or 14h30-20h, qualité',H[H.fv&H.ind])
F=H.sort_values('t').groupby('jour').first().reset_index(); l('or 14h30-20h, 1er du jour',F)
# détail des trades qui touchent 3R
q={t:[sortie(p,tp=t) for p in O] for t in(3,4,5,None)}; to=[i for i in range(150) if q[3][i][0]>=3-1e-6]; print('\ntouchent 3R :',len(to))
for t in(4,5,None): v=np.array([q[t][i][0] for i in to]); print(t,'moyenne',v.mean().round(2),'mieux que 3R',(v>3.01).sum(),'moins bien',(v<2.99).sum(),'dont perdants',(v<0).sum(),'dont stop',(v<=-.99).sum(),sorted(v.round(1)))
for t in(3,4,5,None):
    r=np.array([x[0] for x in q[t]]); m=np.array([x[1] for x in q[t]]); g=r>.1; print('objectif',t,': durée médiane',np.median(m),'min, moyenne',m.mean().round(),'| sortie objectif',sum(r>=(t or 99)-1e-6),'stop',sum(r<=-.99),'22h',sum((r>-.99)&(r<(t or 99)-1e-6)),'dont gagnants',sum((r>0.1)&(r<(t or 99)-1e-6)),'| gain moyen gagnant',r[g].mean().round(2))
# sans les meilleurs trades
b=bilan(O,tp=3); c=bilan(O,tp=5); d=np.sort(c-b)[::-1]; print('5R-3R :',(c-b).sum().round(1),'sans le meilleur',d[1:].sum().round(1),'sans les 3 meilleurs',d[3:].sum().round(1),'| frais doublés 3R',(b-[p['c_'] for p in O]).sum().round(1),'5R',(c-[p['c_'] for p in O]).sum().round(1))
z=pd.DataFrame({'m':[p['j'][:7] for p in O],'3R':b,'4R':bilan(O,tp=4),'5R':c}).groupby('m').sum(); z=z.reindex([f'{y}-{m:02d}' for y in(2024,2025,2026) for m in range(1,13)]); z.to_pickle('mois.pkl')
for v in('3R','4R','5R'): print(v,'mois positifs',(z[v]>0).sum(),'négatifs',(z[v]<0).sum(),'pire',z[v].min().round(1)); [print('  ',y,' '.join(f'{x:+5.1f}' for x in z[v][z.index.str[:4]==y])) for y in('2024','2025','2026')]
