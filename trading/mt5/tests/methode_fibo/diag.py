from bt import *; from ba import ln
pd.set_option('display.width',220)
Y=pd.read_pickle('bt5.pkl'); X=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob('dt5_*.pkl'))]).sort_values('m').drop_duplicates(['m','d']).reset_index(drop=True)
y=Y[Y.ent=='50 % direct'].copy()
# les 9 exemples
ex=pd.read_csv('exemples_choisis.csv',parse_dates=['m'])
for n,m in ex.values:
    i=X.index[X.m==m]; q=y[y.id.isin(i)]; c=Y[(Y.id.isin(i))&(Y.ent=='une des trois')]
    print(int(n),m,'direct 161,8/3R/session',q[['r1618','r3','rs']].round(2).values.tolist(),'confirm',c[['r1618','r3','rs']].round(2).values.tolist(),'annonce pendant',q.nav.tolist())
# trajectoire
o=[]
for r in y.itertuples():
    s=X.loc[r.id]; d=r.d; a=np.searchsorted(T,r.t); e=d*s.L-.5+r.R; sl=d*s.L-.5; day=P(r.t).normalize(); b=np.searchsorted(T,int((day+pd.Timedelta(hours=22)).timestamp()))
    h=d*(M[a:b,2] if d>0 else M[a:b,3]); l=d*(M[a:b,3] if d>0 else M[a:b,2])
    if len(h)<2: continue
    st=np.flatnonzero(l<=sl); k=st[0] if len(st) else len(h); mfe=(h[1:max(k,1)].max()-e)/r.R if k>1 else 0; after=(h[k:].max()-e)/r.R if k<len(h) else np.nan; deep=(sl-l[k:].min())/r.R if k<len(h) else np.nan
    o.append((r.id,r.cas,r.d,r.t,k<len(h),mfe,after,deep,r.R/s.atr,(s.Hi-s.L)*d/s.atr,abs(s.HS-s.L)/s.atr))
z=pd.DataFrame(o,columns='id cas d t stop mfe apres prof Ratr imp mic'.split())
print('stop touché',z.stop.mean().round(3)); 
for q in (.5,1,1.5,2,2.2,3): print('atteint',q,'R avant le stop :',(z.mfe>=q).mean().round(3),'| hasard sans frais ~',round(1/(1+q),3))
w=z[z.stop]; print('stoppés qui repassent l entrée ensuite le même jour',(w.apres>=0).mean().round(2),'qui atteignent 2,2R ensuite',(w.apres>=2.2).mean().round(2),'dépassement médian du stop en R',w.prof.median().round(2))
# qualité 8/9 : rejets
c=y[y.cas=='C']; 
for n,m in (('C ventes',c.d==-1),('C achats',c.d==1),('C sans tendance',c.tr==0),('C contre tendance',c.tr!=0),('C zone H4',c.ztf=='H4'),('C zone H1',c.ztf=='H1'),('C ventes sans tendance (comme 8 et 9)',(c.d==-1)&(c.tr==0))): print(ln(n,c[m],'1618')); print(ln(n+' 3R',c[m],'3'))
# taille du mouvement (constat précédent)
y=y.merge(z[['id','Ratr','imp','mic']],on='id')
for a,b in ((0,1.2),(1.2,2),(2,3),(3,99)): print(ln(f'impulsion {a}-{b} ATR',y[(y.imp>=a)&(y.imp<b)],'1618')); print(ln(f'   A+B seulement',y[(y.imp>=a)&(y.imp<b)&(y.cas!="C")],'1618'))
