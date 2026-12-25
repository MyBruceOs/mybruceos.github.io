# 40 exemples à l'aveugle avec contexte D / H4 / H1 / M15 / M5. Rien après l'entrée n'est écrit dans oeil/*.json. Les résultats vont dans oeil_resultats.csv (à ne pas ouvrir avant les réponses).
import numpy as np, pandas as pd, json, glob, os, calend
M=np.fromfile('m1.bin').reshape(-1,5); T=M[:,0].astype(np.int64); W=.3; SEED=2412
U=pd.to_datetime(T,unit='s',utc=True); PA=U.tz_convert('Europe/Paris'); LOC=PA.tz_localize(None).asi8//(10**9 if str(PA.tz_localize(None).dtype)=='datetime64[ns]' else 1); NY7=(U.tz_convert('America/New_York')+pd.Timedelta(hours=7)).tz_localize(None)
def grp(k):
    k=np.asarray(k); s=np.r_[0,np.flatnonzero(k[1:]!=k[:-1])+1]; e=np.r_[s[1:],len(T)]
    return s,np.c_[M[s,1],np.maximum.reduceat(M[:,2],s),np.minimum.reduceat(M[:,3],s),M[e-1,4]]
TF=dict(D=grp(NY7.floor('1D').asi8),H4=grp(NY7.floor('4h').asi8),H1=grp(T//3600),M15=grp(T//900),M5=grp(T//300)); NB=dict(D=260,H4=360,H1=420,M15=420,M5=420)
secs=lambda x:int(pd.Timestamp(x).timestamp())
def sample():
    X=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob('dt5_*.pkl'))]).sort_values('m').drop_duplicates(['m','d']).reset_index(drop=True)
    B=pd.read_pickle('bt5.pkl'); B=B[B.ent=='50 % direct'].set_index('id'); vus=set(pd.read_csv('exemples_choisis.csv',parse_dates=['m']).m)
    X=X[X.index.isin(B.index)&~X.m.isin(vus)&(X.m>='2024-06-01')]; top=lambda m:any(n in('CPI','Emploi (NFP)','Fed') for _,n in calend.EV.get(str(m.tz_convert('Europe/Paris').date()),[])); X=X[~X.m.map(top)]; N=len(X); out=[]
    def frais(r): # 100 % du Fibonacci encore à jour à la minute d'entrée
        i=np.searchsorted(T,secs(r.m)); q=M[i:i+5]; q=q[T[i:i+5]<secs(r.m)+300]; w=np.flatnonzero((q[:,3]<=r.e+1e-9) if r.d>0 else (q[:,2]>=r.e-1e-9))[0]; z=q[:w]; return not len(z) or ((z[:,2].max()<=r.Hi+1e-9) if r.d>0 else (z[:,3].min()>=r.Hi-1e-9))
    for i in np.random.default_rng(SEED).permutation(X.index.values):
        if frais(X.loc[i]) and all(abs(X.m[i]-X.m[k])>pd.Timedelta(days=4) for k in out): out.append(i)
        if len(out)==40: break
    return X.loc[sorted(out)],B,N
def piv(h,n): return [p for p in range(n,len(h)-n) if h[p]>h[p-n:p].max() and h[p]>=h[p+1:p+n+1].max()]
def trend(b,n):
    H=piv(b[:,1],n); L=piv(-b[:,2],n); u=[(p,'HH' if i and b[p,1]>b[H[i-1],1] else 'LH',1) for i,p in enumerate(H)][1:]+[(p,'HL' if b[p,2]>b[L[i-1],2] else 'LL',-1) for i,p in enumerate(L) if i]
    if len(H)<2 or len(L)<2: return 0,u
    a,c=b[H[-1],1]-b[H[-2],1],b[L[-1],2]-b[L[-2],2]; return (1 if a>0 and c>0 else -1 if a<0 and c<0 else 0),u
def one(r,n):
    d=int(r.d); m0=secs(r.m); i0,i1=np.searchsorted(T,[m0,m0+300]); q=np.flatnonzero((M[i0:i1,3]<=r.e+1e-9) if d>0 else (M[i0:i1,2]>=r.e-1e-9)); a=i0+q[0]; mid=pd.Timestamp(PA[a].date()); base=int((mid-pd.Timestamp(0)).total_seconds())
    lt=lambda i:int((LOC[i]-base)//60); tl=lambda x:lt(min(np.searchsorted(T,secs(x)),a)); pc=lambda x:int(round(x*100)); o=dict(n=n,d=d,cas=r.cas,jour=mid.weekday(),h=lt(a),e=pc(r.e),tf={},st={},tr={})
    full={}
    for k,(s,b) in TF.items():
        j=np.searchsorted(s,a,'right')-1; w=b[:j].copy(); st=s[:j]
        z=M[s[j]:a]; op=M[s[j],1]; cur=[op,max([op,r.e]+list(z[:,2])),min([op,r.e]+list(z[:,3])),r.e]; full[k]=(st,w); c=max(0,j-NB[k])
        o['tf'][k]=[[lt(x)]+[pc(v) for v in y] for x,y in zip(np.r_[st[c:],s[j]],np.vstack([w[c:],cur]))]
        if k in('D','H4','H1'):
            t_,u=trend(w,6 if k=='H1' else 3); o['tr'][k]=t_; o['st'][k]=[[lt(st[p]),pc(w[p,1] if g>0 else w[p,2]),x,g] for p,x,g in u if p>=c]
    s4,b4=full['H4']; s1,b1=full['H1']; A=r.atr; lv=[]; cl=b1[:,3]
    for sg,h in ((1,b4[:,1]),(-1,-b4[:,2])):
        for p in piv(h,6):
            if T[a]-T[s4[p]]>60*86400: continue
            cf=s4[min(p+7,len(s4)-1)] ; g=cl[np.searchsorted(s1,cf):]*sg; lv.append([lt(s4[p]),pc(sg*h[p]),sg,int((g>h[p]+W*A).any())])
    o['lv']=lv
    # plus longues obliques H4 non cassées, une montante et une descendante
    gl=[]
    def poly(x1,y1,g,nm): # x en index H1
        xs=list(range(x1,len(s1),24))+[len(s1)]; return dict(k=nm,p=[[lt(s1[x]) if x<len(s1) else lt(a),pc(y1+g*(x-x1))] for x in xs])
    for sg in (1,-1):
        l=sg*(b1[:,2] if sg>0 else b1[:,1]); c=sg*cl; R=[]; best=None
        for p in piv(-(sg*(b4[:,2] if sg>0 else b4[:,1])),3):
            if T[a]-T[s4[p]]<60*86400: x=np.searchsorted(s1,s4[p]); R.append(int(x+np.argmin(l[x:x+4])))
        R=R[-10:]
        for i in range(len(R)):
            for j in range(i+1,len(R)):
                x,y=R[i],R[j]
                if l[y]<=l[x] or y-x<12: continue
                g=(l[y]-l[x])/(y-x); yy=l[x]+g*(np.arange(x,len(s1))-x)
                if (c[x:]<yy-.05*A).any() or (l[x:]<yy-.3*A).any(): continue
                if best is None or y-x>best[1]-best[0]: best=(x,y,g)
        if best: gl.append(poly(best[0],sg*l[best[0]],sg*best[2],'ctx'))
    if not pd.isna(r.l1):
        x,y=[int(np.searchsorted(s1,np.searchsorted(T,secs(v)))) for v in (r.l1,r.l2)]; gl.append(poly(x,r.lp1,(r.lp2-r.lp1)/(y-x),'setup'))
    o['li']=gl
    if not pd.isna(r.zp): o['z']=dict(t=tl(r.zt),p=pc(r.zp),w=pc(W*A),tf=r.ztf)
    if r.cas=='B': o['tb']=tl(r.tb)
    m5=lambda x:int(np.searchsorted(TF['M5'][0],np.searchsorted(T,secs(x)))); g=(r.P2-r.HS)/(m5(r.p2)-m5(r.s)); xe=min(m5(r.K)+2,m5(r.m)); o['mi']=[[tl(r.s),pc(r.HS)],[lt(min(TF['M5'][0][xe],a)),pc(r.HS+g*(xe-m5(r.s)))]]
    o['ch']=[tl(r.LH),tl(r.K),pc(r.hLH)]; o['fi']=[tl(r.j),pc(r.L),pc(r.Hi),tl(r.iH)]; o['stop']=pc(r.L-d*.5)
    q=b4[-120:]; ih,il=int(np.argmax(q[:,1])),int(np.argmin(q[:,2])); of=len(b4)-len(q); x=[(ih,q[ih,1]),(il,q[il,2])]; x.sort(); o['gf']=[[lt(s4[of+i]),pc(v)] for i,v in x]
    ss=[]; dy=lambda h0,h1:np.searchsorted(LOC,[base+h0*3600,base+h1*3600]); we=48 if mid.weekday()==0 else 0
    for nm,h0,h1 in (('Asie',0,8),('Londres',8,14),('New York veille',-10-we,-2-we),('veille',-24-we,-we)):
        x,y=dy(h0,h1)
        if y<=a and y-x>60: ss+=[[lt(x),pc(M[x:y,2].max()),'haut '+nm],[lt(x),pc(M[x:y,3].min()),'bas '+nm]]
    o['se']=ss; o['ev']=sorted([x,y] for x,y in calend.EV.get(str(mid.date()),[])); assert max(b[-1][0] for b in o['tf'].values())<=lt(a); return o,int(T[a])
if __name__=='__main__':
    X,B,N=sample(); R=[]
    for n,(i,r) in enumerate(X.iterrows(),1):
        o,ta=one(r,n); json.dump(o,open(f'oeil/e{n:02d}.json','w'),separators=(',',':')); R.append((n,r.m,r.d,r.cas,r.tr,B.r1618[i],B.r3[i],B.rs[i]))
    pd.DataFrame(R,columns='n m d cas tr r1618 r3 rs'.split()).to_csv('oeil_resultats.csv',index=False); print('possibles',N,'choisis',len(R),X.cas.value_counts().to_dict(),X.d.value_counts().to_dict(),X.groupby(X.m.dt.year).size().to_dict(),'écart min',X.m.diff().min()); print(sum(os.path.getsize(f) for f in glob.glob('oeil/e*.json'))/1e6,'Mo')
