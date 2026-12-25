from rentab import *
from zoneinfo import ZoneInfo
NYZ=ZoneInfo('America/New_York'); M1=np.fromfile('XAUUSD/m1.bin').reshape(-1,5)
V24='0118 0125 0205 0206 0319 0320 0325 0424 0501 0502 0503 0509 0523 0524 0527 0529 0531 0603 0604 0605 0611 0617 0618 0702 0729 0807 0902 0909 1002 1025 1107 1115'
V25='0113 0305 0306 0408 0428 0501 0512 0515 0516 0527 0528 0609 0630 0707 0708 0709 0725 0729 0731 0801 0811 0812 0815 0821 0917 1023 1024 1027 1028 1103 1231'
V26='0108 0130 0205 0209 0309 0313 0316 0317 0323 0327 0413 0501 0505 0518 0520 0528 0619 0625 0708 0715 0828 0908 0922 1023 1102 1117 1120'
VEN={f'{y}-{x[:2]}-{x[2:]}' for y,l in((2024,V24),(2025,V25),(2026,V26)) for x in l.split()}   # ventes, d'après desk_setups
dec=lambda t,d:3600 if d<'2025-12-31' and D.datetime.fromtimestamp(t,NYZ).dst() else 0   # ancien export : été +1 h
o=sorted((t,d,r) for t,d,a,r in dk['tr'] if a=='OR'); L=[]
# jours communs aux deux stratégies : entrée, sortie, prix d'entrée, second trade (desk_setups)
COM={}
for x in """2024-01-19,1705677720,1705687200,2025.075,0 2024-02-26,1708963800,1708970400,2027.59,0 2024-03-07,1709825160,1709834400,2152.81,0 2024-03-11,1710169320,1710176400,2179.96,0 2024-04-04,1712239740,1712244840,2285.925,1712243160 2024-04-24,1713968760,1713969540,2321.505,0 2024-04-25,1714053600,1714053600,2328.985,0 2024-05-02,1714660560,1714662000,2295.26,0 2024-05-27,1716822000,1716823620,2355.655,0 2024-07-18,1721315940,1721322000,2462.03,0 2024-09-16,1726497420,1726497420,2582.37,0 2024-09-17,1726584900,1726586940,2573.92,0
2024-10-18,1729261620,1729261680,2707.19,1729263540 2025-03-06,1741276140,1741284000,2915.885,0 2025-05-16,1747405620,1747411260,3177.52,0 2025-05-26,1748268660,1748278800,3331.535,1748272080 2025-06-09,1749479460,1749481380,3316.515,0 2025-07-23,1753284060,1753286100,3412.7,0 2025-08-26,1756219620,1756223760,3374.245,0 2025-09-25,1758810840,1758811020,3738.005,0 2025-10-08,1759933260,1759934160,4040.17,0 2025-11-11,1762876500,1762884000,4104.705,1762877580 2025-12-01,1764601860,1764612000,4232.18,0 2025-12-31,1767195120,1767204000,4340.27,1767197820
2026-01-14,1768404720,1768413600,4612.90,0 2026-01-29,1769701200,1769707620,5167.84,1769703360 2026-02-25,1772033160,1772042400,5180.62,1772038080 2026-03-09,1773063000,1773067440,5098.17,1773065760 2026-03-16,1773668040,1773668100,5023.95,0 2026-03-17,1773756480,1773762060,5018.24,0 2026-03-23,1774273260,1774275480,4446.86,0 2026-03-25,1774446600,1774454400,4548.88,0 2026-04-02,1775136780,1775137800,4593.99,0 2026-05-01,1777643400,1777643520,4603.96,0 2026-06-25,1782392400,1782392400,4013.85,0 2026-08-21,1787319240,1787327640,4575.51,1787322840""".split():
    d,a,b_,p,s2=x.split(','); COM[d]=(int(a)-dec(int(a),d),int(b_)-dec(int(a),d),float(p),int(s2)-dec(int(a),d) if int(s2) else 0)
for t,d,r in o: L.append(dict(t=t-dec(t,d),d=d,r=r,s=-1 if d in VEN else 1,sec=bool(L and L[-1]['d']==d)))
A1=pd.DataFrame(L); Z3=s(Q,'3'); Z1=s(Q,'1')
B={k:pd.DataFrame(dict(t=M1[z.a.values,0].astype(int),fin=M1[np.minimum(z[f'x{k}'].values.astype(int),len(M1)-1),0].astype(int),d=z.jour.values,r=z[f'r{k}'].values,s=z.d.values)) for k,z in(('1',Z1),('3',Z3))}
hh_=lambda t:[(x:=D.datetime.fromtimestamp(int(v),ZoneInfo('Europe/Paris'))).hour+x.minute/60 for v in t]
def serie_p(v):
    a=m=0
    for x in v: a=a+1 if x<0 else 0; m=max(m,a)
    return m
if __name__=='__main__':
    ok=[]
    for d,(a_,b_,p,s2) in COM.items(): i=np.searchsorted(M1[:,0],a_); e_=.0015*p; ok.append(M1[i,3]-e_<=p<=M1[i,2]+e_)
    print('contrôle : prix d\'entrée retrouvé à la minute (à 0,15 % près)',sum(ok),'/',len(ok),[d for d,k in zip(COM,ok) if not k])
    for n,f in(('OR DESK KEY 3R',A1),('NOUVELLE 1R',B['1']),('NOUVELLE 3R',B['3'])):
        y=f.d.str[:4]; print(f"{n:15s} n {len(f)} ({len(f)/34.9:.1f}/mois) jours {f.d.nunique()} | WR {100*(f.r>0).mean():.1f}% par an",[f'{100*(f.r[y==a]>0).mean():.0f}% ({(y==a).sum()})' for a in('2024','2025','2026')],f"| R/trade {f.r.mean():+.2f} total {f.r.sum():+.1f}",[round(f.r[y==a].sum(),1) for a in('2024','2025','2026')],f"baisse {dd(f.r.values):.1f} série {serie_p(f.r)} gain moyen {f.r[f.r>0].mean():.2f} perte {f.r[f.r<0].mean():.2f}| heures Paris médiane {np.median(hh_(f.t)):.1f}",np.percentile(hh_(f.t),[10,90]).round(1))
        mo=f.groupby(f.d.str[:7]).r.agg(['sum','size']); print('     mois négatifs',(mo['sum']<0).sum(),'sur 35, mois sans trade',35-len(mo),'| trades par mois min-max',mo['size'].min(),mo['size'].max())
    print('second trades Desk Key',A1.sec.sum(),'WR sans second',round(100*(A1[~A1.sec].r>0).mean(),1),'heures 1ers', np.histogram(hh_(A1.t),bins=[13,14,14.5,15,15.5,16,16.5,17,17.5,18,20]),'\nnouvelle',np.histogram(hh_(B['3'].t),bins=[13,14,14.5,15,15.5,16,16.5,17,17.5,18,20]))
    b=B['3']; F1=A1[~A1.sec].set_index('d'); com=b[b.d.isin(F1.index)]; e=(com.t.values-F1.loc[com.d].t.values)/60; me=com.s.values==F1.loc[com.d].s.values
    print('jours communs',len(com),'même sens',me.sum(),'opposé',(~me).sum(),'| écart en minutes médian',np.median(abs(e)),'moins de 15 min',(abs(e)<=15).sum(),'dont même sens',((abs(e)<=15)&me).sum(),'moins de 30',(abs(e)<=30).sum())
    ov=np.array([COM[x.d][0]<=x.fin and COM[x.d][1]>=x.t for x in com.itertuples()]); print('positions ouvertes en même temps (premier trade Desk Key)',ov.sum(),'dont même sens',(ov&me).sum(),'| durée médiane nouvelle 1R / 3R en min',[float(np.median((B[k].fin-B[k].t)/60)) for k in('1','3')])
    for x,m,v in zip(com.itertuples(),me,ov): print('   ',x.d,'DK',*(f'{h:.2f}' for h in hh_(COM[x.d][:2])),'NV',*(f'{h:.2f}' for h in hh_([x.t,x.fin])),'même sens' if m else 'OPPOSÉ','ENSEMBLE' if v else '','R DK %.2f NV %.2f'%(A1[A1.d==x.d].r.sum(),x.r))
    ra=A1.groupby('d').r.sum(); ca=ra.loc[com.d].values; print('jours communs : deux gagnants',((ca>0)&(com.r.values>0)).sum(),'deux perdants',((ca<0)&(com.r.values<0)).sum(),'un seul',((ca>0)!=(com.r.values>0)).sum(),'| R nouvelle même sens %.2f opposé %.2f autres jours %.2f'%(com.r.values[me].mean(),com.r.values[~me].mean(),b[~b.d.isin(F1.index)].r.mean()))
    w=lambda f:np.bincount([IX[d]//5 for d in f.d],f.r,NW); mois=lambda f:f.groupby(f.d.str[:7]).r.sum().reindex([f'{y}-{m:02d}' for y in(2024,2025,2026) for m in range(1,13)][:35],fill_value=0)
    for k in('1','3'): c=np.corrcoef(w(A1),w(B[k]))[0,1]; u=pd.concat([A1,B[k]]).sort_values('t'); y=u.d.str[:4]; mu=mois(A1)+mois(B[k]); print(f'ENSEMBLE avec {k}R : n {len(u)} ({len(u)/34.9:.1f}/mois) WR {100*(u.r>0).mean():.1f}% total {u.r.sum():+.1f}',[round(u.r[y==a].sum(),1) for a in('2024','2025','2026')],f'baisse {dd(u.r.values):.1f} série {serie_p(u.r)} corr semaines {c:.2f} mois {np.corrcoef(mois(A1),mois(B[k]))[0,1]:.2f} mois négatifs {(mu<0).sum()} (Desk Key or seul {(mois(A1)<0).sum()}, nouvelle {(mois(B[k])<0).sum()})')
    # Desk Key avec / sans son or, avec la nouvelle règle
    full=list(dk['tr']); base=[x for x in full if x[2]!='OR']
    print('\nDesk Key complet : challenge à 1 % (2 phases, 3 ans / 2024 / 2025 / 2026 / moitié) et financé (garde-fou) €/mois')
    import rentab,challenge
    for nm,tr,g in(('5 graphiques avec son or',full,0),('sans son or',base,0),('nouvelle règle 3R à la place',base,1),('les deux ors',full,1)):
        dk['tr']=tr; TR['DK']=[(d,r) for t,d,a,r in tr]; CA.clear(); l=[]
        for y,e in((0,1),(2024,1),(2025,1),(2026,1),(0,.5)): l.append(mes(jour(tirage(y,10000,52,1,9),serie('3',e),serie('DK',e),(g,1),(g,1)))['both'])
        z=[]
        for r in(1.25,1.5):
            for y,e in((0,1),(0,.5)): z.append(res(chaine(tirage(y,8000,52,1,21),jours('3',g*r,r,e,True),jours('3',g,1,e,True),jours('3',g,1,e,True)))['moy'])
        print(f'{nm:32s}',np.round(l),'| 1.25 : {:.0f} (½ {:.0f}) | 1.5 : {:.0f} (½ {:.0f})'.format(*z),'| trades/mois %.1f'%((len(tr)+g*150)/34.9))
    print('\nUne seule stratégie or, challenge 2 phases 12 mois : 3 ans / 2024 / 2025 / 2026 / moitié')
    TR['DK']=[(d,r) for t,d,a,r in full if a=='OR']; dk['tr']=[x for x in full if x[2]=='OR']; CA.clear()
    for nm,k,g,d_ in(('or Desk Key 1 %','3',0,1),('or Desk Key 1,5 %','3',0,1.5),('nouvelle 1R 1,5 %','1',1.5,0),('nouvelle 3R 1 %','3',1,0),('nouvelle 3R 1,5 %','3',1.5,0),('les deux 1 % (3R)','3',1,1),('les deux 1,5 % (3R)','3',1.5,1.5),('les deux 1,5 % (1R)','1',1.5,1.5)):
        l=[mes(jour(tirage(y,10000,52,1,9),serie(k,e),serie('DK',e),(g,d_),(g,d_))) for y,e in((0,1),(2024,1),(2025,1),(2026,1),(0,.5))]
        z=[res(chaine(tirage(y,8000,52,1,21),jours(k,g,d_,e,True),jours(k,g,d_,e,True),jours(k,g,d_,e,True)))['moy'] for y,e in((0,1),(2024,1),(2025,1),(2026,1),(0,.5))]
        print(f'{nm:24s}',[round(x['both']) for x in l],'| mois médian',{k_:round(v,1) for k_,v in l[0].items() if 'm' in k_ and isinstance(v,float)},'| financé €/mois',np.round(z))
