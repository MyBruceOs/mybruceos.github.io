# Règles du robot (tendance H1, niveau H4, CHoCH M1 + MM100) mais entrée sur le retour à 50 % du mouvement creux -> plus haut
import io,contextlib,bisect,sys
with contextlib.redirect_stdout(io.StringIO()): from rob_rb import *
FR=float(sys.argv[1]) if len(sys.argv)>1 else .5; MAXW=int(sys.argv[2]) if len(sys.argv)>2 else 60; DEEP=.70 if FR<=.6 else .9
H=M._C['H1'][0]; m1=M.sma(H[:,4],100); ma=M.sma(B[:,4],100); n=len(B); day_=np.array([str(x) for x in day]) if False else day
def gen(D,ma,mode,q=3,L=60):
    o,h,l,c=(D[:,a].tolist() for a in (1,2,3,4)); hn,ln=D[:,2],D[:,3]; rm=np.full(n,np.inf); rm[L:]=np.lib.stride_tricks.sliding_window_view(ln,L)[:n-L].min(1); isl=(ln<=rm); isl[:L]=False; isl=isl.tolist()
    ok=np.ones(n,bool)
    for a in range(1,q+1): ok[a:]&=hn[a:]>hn[:-a]; ok[:-a]&=hn[:-a]>=hn[a:]
    phi=np.flatnonzero(ok).tolist(); m=ma.tolist(); tm=T.tolist(); out=[]; PLx=-1; done=True
    for i in range(L,n):
        if isl[i]:
            PLx=i; done=not c[i]<m[i]; ch=mb=None; ready=False; tch=False; hh=h[i]; rl=1e18; a=bisect.bisect_left(phi,i)-1; lh=phi[a] if a>=0 else -1; continue
        if done or PLx<0: continue
        if tm[i]-tm[PLx]>MAXW*60: done=True; continue
        lo=l[PLx]; ci=c[i]
        if ready:
            if not tch:
                lv=lo+(1-FR)*(hh-lo)
                if l[i]<=lv:
                    tch=True; rl=l[i]
                    if mode=='pile': out.append((i,PLx,min(lv,o[i]),lo-.5,hh,True)); done=True; continue
                elif h[i]>hh: hh=h[i]
            if tch:
                rl=min(rl,l[i])
                if rl<hh-DEEP*(hh-lo): done=True; continue
                if mode=='fini' and ci>o[i] and ci>max(h[i-5:i]): out.append((i,PLx,ci,lo-.5,hh,False)); done=True; continue
                if mode=='bos' and ci>hh: out.append((i,PLx,ci,rl-.5,hh,False)); done=True; continue
        else:
            if h[i]>hh: hh=h[i]
            if ch is None and lh>=0 and lh+q<=i and ci>h[lh]: ch=i
            if mb is None and ci>m[i]: mb=i
            ready=ch is not None and mb is not None
    return out
def run(mode):
    X=[]
    for d in (1,-1):
        D=B if d>0 else BS
        for i,p,e,sl,hh,lim in gen(D,d*ma,mode):
            R_=e-sl; dy=str(day[i])
            if R_<1.5 or dy<'2024' or dy in NFP or not 480<=mins[i]<1200 or 780<=mins[i]<870: continue
            j=int(np.searchsorted(en1,i+1,'right'))-1; 
            if not (d*(H[j,4]-m1[j])>0 and d*(m1[j]-m1[j-10])>0): continue
            lo=D[p,3]; a=int(np.searchsorted(T,T[i]+(1320-mins[i])*60)); h_,l_=D[i:a,2],D[i:a,3]; r=[]; e_=[]
            for tp in (e+R_,e+2*R_,e+3*R_,lo+1.618*(hh-lo)):
                s=l_<=sl; g=h_>=tp; g=g.copy(); g[0]=False
                if not lim: s=s.copy(); s[0]=False
                x=s.argmax() if s.any() else 10**9; y=g.argmax() if g.any() else 10**9
                if x==y==10**9: r.append((D[a-1,4]-e)/R_); e_.append(a-1)
                elif x<=y: r.append(-1.); e_.append(i+x)
                else: r.append((tp-e)/R_); e_.append(i+y)
            k=int(np.searchsorted(en1,p+1,'right'))-1; X.append((i,p,d*lo,.25*at[k],dy[:4],e_,np.array(r)-.35/R_,R_))
    X.sort(key=lambda x:x[0]); return X
def fl(X,PV):
    f=[]
    for x in X: f.append(((np.abs(PV[:,2]-x[2])<=x[3])&(PV[:,0]<=x[1])&(T[x[1]]-T[np.minimum(PV[:,1].astype(int),n-1)]<=60*86400)).any())
    return np.array(f)
if __name__=='__main__':
    print('retour',FR,'délai max',MAXW,'min')
    for mode,nm in (('pile','pile au niveau'),('fini','repli terminé'),('bos','BOS, stop sous le repli')):
        X=run(mode); a,b=fl(X,Q),fl(X,P)
        for g,w in (('tes niveaux',a),('petits niveaux',b&~a),('tous niveaux H4',a|b),('hors niveau',~(a|b))):
            for z,t_ in ((0,'1R'),(2,'3R'),(3,'161,8')):
                o=[];u=-1
                for x,y in zip(X,w):
                    if y and x[0]>u: o.append((x[4],x[6][z])); u=x[5][z]
                r=np.array([v[1] for v in o]); y=np.array([v[0] for v in o])
                if len(r)>3: print(f'{nm:24s} {g:16s} {t_:6s} {len(r):4d} {100*(r>0).mean():3.0f}% {r.mean():+.2f} t={r.mean()/r.std()*len(r)**.5:+.1f} |',' '.join(f'{r[y==k].sum():+6.1f}({(y==k).sum()})' for k in YS))
