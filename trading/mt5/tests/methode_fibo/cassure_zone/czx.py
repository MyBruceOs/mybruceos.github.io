import sys,os,json; a_=sys.argv[1]; SH=float(sys.argv[2]) if len(sys.argv)>2 else 0.; CUT=int(sys.argv[3]) if len(sys.argv)>3 else None
os.chdir('/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo/pd/'+a_); sys.path.insert(0,'../..')
import numpy as np,pandas as pd,calend
M=np.fromfile('m1.bin').reshape(-1,5); M=M[:CUT] if CUT else M; T=M[:,0].astype(np.int64); N=len(T); COST=json.load(open('../cost.json'))[a_]['cost']; U=pd.to_datetime(T,unit='s',utc=True)
lo_=lambda i:np.asarray(i.tz_localize(None).values.astype('datetime64[s]').astype(np.int64)); LOC=lo_(U.tz_convert('Europe/Paris')); S7=lo_(U.tz_convert('America/New_York'))+7*3600
def grp(k):
    s=np.r_[0,np.flatnonzero(k[1:]!=k[:-1])+1]; e=np.r_[s[1:],N]; return s,e,np.c_[M[s,1],np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]]
B={'H4':grp(S7//14400),'H1':grp(T//3600),5:grp(T//300),1:(np.arange(N),np.arange(N)+1,M[:,1:])}
piv=lambda h,n:np.array([p for p in range(n,len(h)-n) if h[p]>h[p-n:p].max() and h[p]>=h[p+1:p+n+1].max()],int)
s1,e1,b1=B['H1']; ATR=pd.Series(b1[:,1]-b1[:,2]).rolling(14).mean().values; W=.3; out=[]
for d in (1,-1):
    Q={k:(s,e,d*b[:,0],d*(b[:,1] if d>0 else b[:,2]),d*(b[:,2] if d>0 else b[:,1]),d*b[:,3]) for k,(s,e,b) in B.items()}; h,l,o=Q[1][3],Q[1][4],Q[1][2]; c1=Q['H1'][5]
    PV={m:piv(Q[m][3],2) for m in(1,5)}; PL5=piv(-Q[5][4],2); Z=[]
    for k,age in(('H4',60),('H1',20)):
        s,e,_,hh,_,_=Q[k]
        for p in piv(hh,6): Z.append((hh[p],e[p+6],T[s[p]]+age*86400,k))
    def ligne(m,sb,i): # valeur en i (barre m) de la ligne partant du sommet sb par les sommets confirmés, pente maximale
        P=PV[m]; q=P[np.searchsorted(P,sb+3):np.searchsorted(P,i-2,'right')]
        if not len(q): return None
        H=Q[m][3]; g=((H[q]-H[sb])/(q-sb)).max(); return (H[sb],g,q[-1]) if g<0 else None
    def add(typ,ent,m,i,e,sl,A,z,cap=1.5):
        zp=z[1]; q_=z[2:] or (0,0); z=z[0]
        # i = minute d'entrée ; e = prix signé
        if i>=N: return
        hr=(LOC[i]%86400)/3600
        if 8<=hr<20 and e-sl>=1.5 and e-sl<=cap*A: out.append((typ,ent,m,d,i,d*e,e-sl,A,z,d*zp,*q_))
    for p,cf,exp,tf in Z:
        k=np.searchsorted(e1,cf,'left')+0
        while k<len(c1) and e1[k]<=cf: k+=1
        A=ATR[min(k,len(ATR))-1]
        if not A>0: continue
        p=p+SH*A; u=None
        # cassure directe : première clôture M5 au-delà
        s5,e5,o5,h5,l5,c5=Q[5]; x=np.searchsorted(s5,cf); y=np.searchsorted(T[s5],exp); w=np.flatnonzero(c5[x:y]>p+W*A)
        if len(w):
            i=x+w[0]; hq_=np.searchsorted(e1,s5[i],'right')-1; A0=A; A=ATR[hq_]; sb=i-96+int(np.argmax(h5[max(0,i-96):i-3])) if i>96 else None; g=ligne(5,sb,i) if sb else None; r=PL5[np.searchsorted(PL5,i-2,'right')-1] if len(PL5) else 0
            if e5[i]<N:
                add('cassure','sans ligne',5,e5[i],o[e5[i]],l5[r]-.5,A,(tf,p))
                if g and c5[i]>g[0]+g[1]*(i-sb): add('cassure','ligne',5,e5[i],o[e5[i]],l5[r]-.5,A,(tf,p))
        A=ATR[min(k,len(ATR))-1]
        for q in range(k,min(k+1500,len(c1))):
            if T[e1[q]-1]>exp: break
            if c1[q]>p+W*A: u=q; break
        if u is None: continue
        A=ATR[u]; a0=e1[u]
        # retours
        end=np.searchsorted(T,T[a0-1]+5*86400); bad=[e1[q] for q in range(u+1,min(u+140,len(c1))) if c1[q]<p-W*A]; end=min([end]+bad[:1]); t=a0
        for ret in range(3):
            f=np.flatnonzero(h[t:end]>p+A)
            if not len(f): break
            f=t+f[0]; g=np.flatnonzero(l[f+1:end]<=p+W*A)
            if not len(g): break
            t0=f+1+g[0]; lim=min(t0+240,end); n0=max(a0-60,t0-480); sm=n0+int(np.argmax(h[n0:t0+1]))
            for m in(1,5):
                sq,eq,oq,hq,lq,cq=Q[m]; sb=np.searchsorted(sq,sm,'right')-1; i0=np.searchsorted(sq,t0,'right')-1; dn=set()
                for i in range(max(i0,sb+5),len(sq)):
                    if eq[i]>=lim or len(dn)==3: break
                    L=lq[sb:i+1].min()
                    if hq[sb]-L<.5*A or hq[i]>hq[sb]: 
                        if hq[i]>hq[sb]: break
                        continue
                    G=ligne(m,sb,i)
                    if G is None or not cq[i]>G[0]+G[1]*(i-sb): continue
                    n=eq[i]
                    if 'l' not in dn: dn.add('l'); add('retour','ligne',m,n,o[n],L-.5,A,(tf,p,sq[sb],G[1]))
                    if 'c' not in dn and cq[i]>hq[G[2]]:
                        dn.add('c'); add('retour','ligne+CHoCH',m,n,o[n],L-.5,A,(tf,p)); H=h[sq[i-1]:n].max()
                        for z in range(n,min(n+60,lim)):
                            x=L+.5*(H-L)
                            if l[z]<=x: add('retour','CHoCH puis 50 %',m,z,min(x,o[z]),L-.5,A,(tf,p)); break
                            H=max(H,h[z])
                        dn.add('f')
            t=t0
X=pd.DataFrame(out,columns='typ ent m d a e R atr tf zp sm g'.split()).sort_values(['typ','ent','m','a','R']).drop_duplicates(['typ','ent','m','a','d'])
X['day']=U[X.a].tz_convert('Europe/Paris').strftime('%Y-%m-%d'); X=X[(X.day>='2024')&~X.day.map(lambda x:any(n in('CPI','Emploi (NFP)','Fed') for _,n in calend.EV.get(x,[])))]
def sim(r,tp):
    a=r.a; b=np.searchsorted(LOC,LOC[a]//86400*86400+22*3600); d=r.d; H=d*(M[a:b,2] if d>0 else M[a:b,3])-d*r.e; L=d*(M[a:b,3] if d>0 else M[a:b,2])-d*r.e; O=d*(M[a:b,1]-r.e)
    s=np.flatnonzero(L<=-r.R+1e-9); s=s[0] if len(s) else 1<<30; g=H>=tp*r.R-1e-9
    if r.ent.endswith('%') : g[0]=False
    g=np.flatnonzero(g); g=g[0] if len(g) else 1<<30
    if s==g==1<<30: return d*(M[b-1,4]-r.e)/r.R-COST/r.R,T[b-1]
    return ((min(-r.R,O[s]) if s else -r.R)/r.R-COST/r.R,T[a+s]) if s<=g else (tp-COST/r.R,T[a+g])
if CUT: X.to_pickle(f'../cut_{a_}_{CUT}.pkl'); sys.exit()
for t in(1.,1.5,2.,3.):
    q=[sim(r,t) for r in X.itertuples()]; X[f'r{t:g}']=[v for v,_ in q]; X[f'x{t:g}']=[x for _,x in q]
X['act']=a_; X['cR']=COST/X.R; X['t']=T[X.a]; X['sh']=SH; X.to_pickle(f'../ex_{a_}.pkl')
