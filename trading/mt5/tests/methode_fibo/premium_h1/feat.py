import sys,os,json,glob; a=sys.argv[1]; F='/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo'; os.chdir(F+'/pd/'+a); sys.path[:0]=[F]
import numpy as np,pandas as pd,strat as S
S.COST=json.load(open('../cost.json'))[a]['cost']; T,M=S.T,S.M
def rng(k,a,e):
    s,en,b=S.TF['H1']; i=S.at('H1',a)
    if k=='120': w=b[max(0,i-119):i+1]
    else:
        q=[]
        for sg in (1,-1):
            p,v,cf,st=S.PV['H1',6,sg]; j=np.searchsorted(cf,a,'right')-1
            if j<0: return np.nan
            q.append(p[j])
        w=b[min(q):i+1]
    z=M[s[i+1] if i+1<len(s) else a:a]; hi=max([w[:,1].max(),e]+([z[:,2].max()] if len(z) else [])); lo=min([w[:,2].min(),e]+([z[:,3].min()] if len(z) else [])); return (e-lo)/(hi-lo) if hi>lo else np.nan
def build(m):
    g=S.glob.glob; S.glob.glob=lambda p:g(f'd{m}_*.pkl'); X=S.build(m); S.glob.glob=g; X['m']=m
    for k in ('sw','120'):
        p=np.array([rng(k,r.a,r.e) for r in X.itertuples()]); X['f'+k]=np.where(X.d>0,1-p,p) # 1 = très bon côté (discount pour un achat, premium pour une vente)
    X['knife']=(X.H4<0)&(X.H1<0)&(X.M15<0)&(X.sw==0)
    for t in (1.,1.5,2.,3.):
        q=[S.sim(r,t) for r in X.itertuples()]; X[f'r{t:g}']=[v for v,_ in q]; X[f'x{t:g}']=[x for _,x in q]
    X['act']=a; X['cR']=S.COST/X.R; X['t']=T[X.a]; return X.drop(columns=['lq'])
pd.concat([build(1),build(5)]).to_pickle('../f_'+a+'.pkl')
