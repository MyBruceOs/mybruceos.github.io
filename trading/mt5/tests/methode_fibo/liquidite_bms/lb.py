"""Règle lue dans le journal : liquidité prise -> cassure de structure (BMS/CHoCH) -> retour à 50 %.
usage : lb.py ACTIF [CUT]   (dossier pd du scratchpad)"""
import sys,os,json; a_=sys.argv[1]; TEM=sys.argv[2:3]==['temoin']; CUT=int(sys.argv[2]) if len(sys.argv)>2 and not TEM else None
os.chdir('/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo/pd/'+a_); sys.path.insert(0,'../..')
import numpy as np,pandas as pd,calend
NL=int(os.environ.get('NL',15)); AG=int(os.environ.get('AG',30)); NS=int(os.environ.get('NS',5)); BR=int(os.environ.get('BR',120)); AT=int(os.environ.get('AT',90)); OV=float(os.environ.get('OV',.5)); TAG=os.environ.get('TAG','')
M=np.fromfile('m1.bin').reshape(-1,5); M=M[:CUT] if CUT else M; T=M[:,0].astype(np.int64); N=len(T); U=pd.to_datetime(T,unit='s',utc=True)
lo=lambda z:np.asarray(U.tz_convert(z).tz_localize(None).values.astype('datetime64[s]').astype(np.int64)); PA=lo('Europe/Paris'); NY=lo('America/New_York')
def grp(k):
    s=np.r_[0,np.flatnonzero(k[1:]!=k[:-1])+1]; e=np.r_[s[1:],N]; return s,e,np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]
def piv(h,n):
    r=pd.Series(h); a=r.rolling(n).max().shift(1).values; b=r[::-1].rolling(n).max().shift(1).values[::-1]
    return np.flatnonzero((h>a)&(h>=b))
s1,e1,h1,l1,_=grp(T//3600); atr=pd.Series(h1-l1).rolling(14).mean().values; k1=np.searchsorted(e1,np.arange(N),'right')-1; ATR=np.where(k1>=0,atr[np.maximum(k1,0)],np.nan)
BUF=.5; out=[]
for d in(-1,1):
    sg=-d; H=M[:,2] if d<0 else -M[:,3]; L=M[:,3] if d<0 else -M[:,2]   # sens « vente » : H = côté du stop
    LQ=piv(H,NL)
    # structure H1 : deux derniers sommets et creux confirmés
    hh=h1 if d<0 else -l1; ll=l1 if d<0 else -h1; ph=piv(hh,3); pl=piv(-ll,3)
    for m in(1,3):
        s,e,hm,lm,cm=grp(T//(60*m)); hs,ls,cs=(hm,lm,cm) if d<0 else (-lm,-hm,-cm); n=NS if m==1 else max(2,NS//2)
        PL=piv(-ls,n); bar=np.searchsorted(s,np.arange(N),'right')-1
        for p in LQ:
            v=H[p]
            if TEM:
                t=p+NL
                if t>=N or H[p+1:t+1].max()>v: continue
            z=min(N,p+720); f=np.flatnonzero(H[p+AG:z]>v)
            if not TEM:
                if not len(f): continue
                t=p+AG+f[0]
            if (not TEM and H[p+1:t].max()>v) or T[t]-T[p]>12*3600: continue
            A=ATR[t]
            if not A>0: continue
            j=bar[t]; E,je=(v,bar[p]) if TEM else (hs[j],j)
            for i in range(j,min(j+BR//m,len(s))):
                if hs[i]>=E: E=hs[i]; je=i
                if E-v>OV*A: break
                q=min(np.searchsorted(PL,je),np.searchsorted(PL,i-n,'right'))-1   # dernier creux confirmé avant l'extrême
                if q<0: break
                ref=PL[q]
                if i>je and cs[i]<ls[ref]:
                    b=e[i]; ex=s[je]+int(np.argmax(H[s[je]:e[je]])); lw=L[ex+1:b].min() if b>ex+1 else L[ex]
                    for w in range(b,min(b+AT,N)):
                        x=(E+lw)/2
                        if H[w]>=x:
                            x=max(x,sg*M[w,1]); R=E+BUF-x
                            if R>0 and T[w]-T[b-1]<(AT+30)*60:
                                K=k1[w]; a=ph[ph+3<=K][-2:]; c=pl[pl+3<=K][-2:]; tr=(1 if len(a)>1 and len(c)>1 and hh[a[1]]<hh[a[0]] and ll[c[1]]<ll[c[0]] else -1 if len(a)>1 and len(c)>1 and hh[a[1]]>hh[a[0]] and ll[c[1]]>ll[c[0]] else 0)
                                g0=max(0,min(ex-60,np.searchsorted(T,T[ex]-86400))); hi=g0+int(np.argmax(H[g0:ex-29])); lo_=hi+int(np.argmin(L[hi:ex])); rt=(E-L[lo_])/(H[hi]-L[lo_]) if H[hi]>L[lo_] else 9
                                out.append((m,d,p,t,b,w,sg*v,sg*E,sg*lw,sg*x,R,A,tr,rt,(t-p)))
                            break
                        lw=min(lw,L[w])
                    break
X=pd.DataFrame(out,columns='m d p t b a niv ext bas e R atr tr rt age'.split()).sort_values(['m','a','R']).drop_duplicates(['m','a','d']).reset_index(drop=True)
X['jour']=U[X.a].tz_convert('Europe/Paris').strftime('%Y-%m-%d'); X['hny']=(NY[X.a]%86400)/3600; X['hp']=(PA[X.a]%86400)/3600
X['news']=X.jour.map(lambda x:any(n in('CPI','Emploi (NFP)','Fed') for _,n in calend.EV.get(x,[])))
def sim(r,tp):
    a=r.a; b=np.searchsorted(PA,PA[a]//86400*86400+22*3600)
    if b<=a: return np.nan,a
    d=r.d; hi=d*((M[a:b,2] if d>0 else M[a:b,3])-r.e); lw=d*((M[a:b,3] if d>0 else M[a:b,2])-r.e)
    s=np.flatnonzero(lw<=-r.R+1e-9); s=s[0] if len(s) else 1<<30; g=hi>=tp*r.R-1e-9; g[0]=False; g=np.flatnonzero(g); g=g[0] if len(g) else 1<<30
    if s<=g and s<1<<30: return -1.,a+s
    return (float(tp),a+g) if g<1<<30 else (d*(M[b-1,4]-r.e)/r.R,b-1)
C=json.load(open('../cost.json'))[a_]['cost']; X['c']=C/X.R; X['act']=a_; X['wk']=(T[X.a]//86400+3)//7
for tp in(1,2,3): q=[sim(r,tp) for r in X.itertuples()]; X[f'r{tp}']=[i[0]-c for i,c in zip(q,X.c)]; X[f'x{tp}']=[i[1] for i in q]
X.to_pickle(f'../lb{TAG}{"T" if TEM else ""}_{a_}{"_%d"%CUT if CUT else ""}.pkl'); print(a_,len(X))
