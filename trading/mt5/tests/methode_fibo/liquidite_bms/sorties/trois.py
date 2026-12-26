from base import *
from grille import be
g=lambda **k:np.array([sortie(p,**k)[0] for p in O]); a,b=g(tp=3),g(tp=5); to=a>=3-1e-6; y=np.array([p['y'] for p in O])
print('non touchés 3R :',(~to).sum(),'écart max entre 3R et 5R :',np.abs(a-b)[~to].max())
v=b[to]; print('touchés',to.sum(),'à 3R :',a[to].sum(),'à 5R :',v.sum().round(1))
for n,m in(('5R',v>=5-1e-6),('entre 3 et 5',(v>3)&(v<5-1e-6)),('sous 3',v<3)): print(n,m.sum(),'total à 5R',v[m].sum().round(2),'à 3R',3*m.sum(),'diff',(v[m]-3).sum().round(2),np.sort(v[m]).round(2).tolist())
for q in(2024,2025,2026): w=b[to&(y==q)]; print(q,len(w),'3R',3*len(w),'5R',w.sum().round(1),'5R touchés',(w>=5-1e-6).sum(),'mieux',(w>3).sum(),'moins',(w<3).sum())
for s in(0,1,1.5,2,2.5): r=g(tp=5,stop=be(3,s)); print(f'5R avec stop à +{s}R une fois 3R touché : 28 trades {r[to].sum():.1f}, sous 3R {(r[to]<2.99).sum()}, pire {r[to].min():.1f}, total net {(r-[p["c_"] for p in O]).sum():.1f}', [round((r-[p["c_"] for p in O])[y==q].sum(),1) for q in(2024,2025,2026)])
r=g(tp=5,part=(3,.5)); print('moitié à 3R reste 5R : 28 trades',r[to].sum().round(1),'pire',r[to].min(),'total net',(r-[p['c_'] for p in O]).sum().round(1))
G=pd.read_pickle('l_XAUUSD.pkl'); jo=set(G[G.o3].jour); rng=np.random.default_rng(3)
for n,X in(('les 150',G[G.o3]),('autres jours, 14h30-20h',G[(G.hp>=14.5)&~G.jour.isin(jo)]),('autres trades, 14h30-20h',G[(G.hp>=14.5)&~G.o3]),('or 8h-20h, tous sauf 150',G[~G.o3])):
    Z=X[X['3']+X.c>=3-1e-6]; d=(Z['5']+Z.c).values; w=Z.t.values//604800; u,iv=np.unique(w,return_inverse=True); s=np.bincount(iv,d); c=np.bincount(iv); k=rng.integers(0,len(u),(4000,len(u))); B=s[k].sum(1)/c[k].sum(1)
    print(f'{n:28s} {len(X)} trades, touchent 3R {len(Z)}, puis en visant 5R : moyenne {d.mean():.2f}R [{np.quantile(B,.05):.2f};{np.quantile(B,.95):.2f}], 5R touchés {100*(d>=5-1e-6).mean():.0f}%, sous 3R {100*(d<3).mean():.0f}%')
