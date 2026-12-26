import pandas as pd,numpy as np
V=['2','3','4','5','6','sans','3 be1.5','5 be1.5','5 be2','5 be2.5','suit1 des2','suit1 des3','5 suit1.5 des2']; rng=np.random.default_rng(2)
def l(n,X):
    if len(X)<30: return print(n,len(X))
    w=X.t.values//604800; u,iv=np.unique(w,return_inverse=True); D=np.zeros(len(u)); np.add.at(D,iv,(X['5']-X['3']).values); b=D[rng.integers(0,len(u),(3000,len(u)))].sum(1)/len(X)
    print(f'{n:42s} {len(X):5d} | '+' '.join(f'{X[v].mean():+.3f}' for v in V)+f' | 5R-3R {D.sum()/len(X):+.3f} [{np.quantile(b,.05):+.3f};{np.quantile(b,.95):+.3f}]')
print('R moyen par trade :',' | '.join(V)); G=pd.read_pickle('l_XAUUSD.pkl'); print('retrouvés',G.o3.sum(),'/150')
w=(G.hp>=14.5)
l('Or 3R (les 150)',G[G.o3]); l('or 14h30-20h, qualité, pas les 150',G[w&G.fv&G.ind&~G.o3]); l('or 14h30-20h, autres',G[w&~(G.fv&G.ind)&~G.o3]); l('or 14h30-20h, tous sauf 150',G[w&~G.o3]); l('or 8h-14h30, qualité',G[~w&G.fv&G.ind]); l('or 8h-14h30, autres',G[~w&~(G.fv&G.ind)]); l('or 8h-20h, tous sauf 150',G[~G.o3])
for y in '2024','2025','2026': l('  or tous sauf 150, '+y,G[~G.o3&(G.jour.str[:4]==y)])
for a in 'US100 US500 UK100 GER40 EURUSD GBPUSD'.split(): X=pd.read_pickle(f'l_{a}.pkl'); l(a+' 14h30-20h',X[X.hp>=14.5])
