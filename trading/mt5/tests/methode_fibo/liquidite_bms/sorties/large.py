"""Mêmes entrées, échantillon large : or autres trades, autres heures, autres actifs. usage : large.py ACTIF"""
import sys,json,numpy as np,pandas as pd; A=sys.argv[1]
S='/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/'
M=np.fromfile(S+f'fibo/pd/{A}/m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); X=pd.read_pickle(S+f'fibo/pd/ext_{A}.pkl')
U=pd.to_datetime(T,unit='s',utc=True); PA=np.asarray(U.tz_convert('Europe/Paris').tz_localize(None).values.astype('datetime64[s]').astype(np.int64))
s=np.r_[0,np.flatnonzero(np.diff(T//3600))+1]; e=np.r_[s[1:],len(T)]; hc=M[e-1,4]; n=120; x=np.arange(n)-(n-1)/2; K=np.searchsorted(e,X.b.values,'right')-1
def t5(k):
    if k<n-1: return 0
    y=hc[k-n+1:k+1]; y=y-y.mean(); q=(x*y).sum(); return np.sign(q)*q*q/((x*x).sum()*(y*y).sum())
X['T5']=[d*t5(k) for d,k in zip(X.d,K)]
X=X[(X.T5>=.4)&(X.hp>=8)&(X.hp<20)].sort_values('a'); o3={r[0] for r in json.load(open(S+'dk120/o3.json'))} if A=='XAUUSD' else set()
V={'2':(2,None),'3':(3,None),'4':(4,None),'5':(5,None),'6':(6,None),'sans':(None,None),'3 be1.5':(3,(1.5,0)),'5 be1.5':(5,(1.5,0)),'5 be2':(5,(2,0)),'5 be2.5':(5,(2.5,0)),'suit1 des2':(None,('t',2,1)),'suit1 des3':(None,('t',3,1)),'5 suit1.5 des2':(5,('t',2,1.5))}
def sim(o,hi,lo,c,tp,st):
    if st is None:
        a=np.flatnonzero(lo<=-1+1e-9); a=a[0] if len(a) else 1<<30; g=np.flatnonzero(hi>=tp-1e-9) if tp else []; g=g[0] if len(g) else 1<<30
        return (-1.,a) if a<=g and a<1<<30 else (tp,g) if g<1<<30 else (c[-1],len(c)-1)
    m=np.r_[0,np.maximum.accumulate(np.maximum(hi,0))[:-1]]
    sl=np.where(m>=st[0]-1e-9,st[1],-1.) if st[0]!='t' else np.where(m>=st[1]-1e-9,m-st[2],-1.)
    a=np.flatnonzero(lo<=sl+1e-9); a=a[0] if len(a) else 1<<30; g=np.flatnonzero(hi>=tp-1e-9) if tp else []; g=g[0] if len(g) else 1<<30
    return (min(sl[a],o[a]) if a else sl[a],a) if a<=g and a<1<<30 else (tp,g) if g<1<<30 else (c[-1],len(c)-1)
R=[]
for r in X.itertuples():
    f=int(np.searchsorted(PA,PA[r.a]//86400*86400+22*3600)); b=M[r.a:f]
    if len(b)<5: continue
    d=r.d; o=d*(b[:,1]-r.e)/r.R; hi=d*((b[:,2] if d>0 else b[:,3])-r.e)/r.R; lo=d*((b[:,3] if d>0 else b[:,2])-r.e)/r.R; c=d*(b[:,4]-r.e)/r.R; hi[0]=0
    q=[sim(o,hi,lo,c,*v) for v in V.values()]; st=np.flatnonzero(lo<=-1+1e-9); st=st[0] if len(st) else 1<<30; a=np.flatnonzero(hi>=1.5-1e-9); a=a[0] if len(a) else 1<<30
    R.append((T[r.a],r.jour,r.hp,r.fv>=.05,bool(r.ind),T[r.a] in o3,r.c,a<st,T[r.a]+60*q[-3][1],*[z[0]-r.c for z in q]))
pd.DataFrame(R,columns=['t','jour','hp','fv','ind','o3','c','att','fin','%s']).to_pickle(f'l_{A}.pkl') if 0 else pd.DataFrame(R,columns=['t','jour','hp','fv','ind','o3','c','att','fin',*V]).to_pickle(f'l_{A}.pkl')
