from lib import *
import json
o=setups(3,.5);rng=np.random.default_rng(7)
# truncation: prices from the entry minute on are absent (replaced by garbage; the detector stops before them)
bad_=0;ks=rng.choice(len(o),80,replace=False)
for k in ks:
    i=int(o[k,0]);A=R[:i+1].copy();A[i,1:]=1.0
    q=real(detect(A,int(o[k,1]),3,.5,peek=i)); bad_+= not(len(q)==1 and np.array_equal(q[0],o[k]))
print('truncation mismatches',bad_,'of 80')
free=-1;tr=[]
for q in o:
    i,s=int(q[0]),int(q[1])
    if i<=free:continue
    e,st,rk=q[2],q[3],q[4];tg=q[C['liq']] if q[C['liq']]!=0 else e+s*4*rk
    r,x,w=sim(i,s,e,st,tg);free=x;tr.append((q,r,w,abs(tg-e)/rk,tg))
Rn=np.array([x[1] for x in tr]);ii=np.array([int(x[0][0]) for x in tr]);wk=(pd[ii]+3)//7
def boot(v,w,B=10000):
    a=np.arange(wk.min(),wk.max()+1);S=np.bincount(w-a[0],v,len(a));N=np.bincount(w-a[0],minlength=len(a));g=np.random.default_rng(1).integers(0,len(a),(B,len(a)));return np.percentile(S[g].sum(1)/N[g].sum(1),[2.5,97.5])
yr=np.array([(ep+D.timedelta(int(pd[i]))).year for i in ii])
def rep(name,v):print(name,'n',len(v),'mean %.3f'%v.mean(),'ci',np.round(boot(v,wk),3),'total %.1f'%v.sum(),'win %.1f%%'%(100*(v>0).mean()),{int(y):(int((yr==y).sum()),round(v[yr==y].mean(),3),round(v[yr==y].sum(),1)) for y in set(yr)})
print('setups',len(o));rep('PRIMARY',Rn)
w=np.array([x[2] for x in tr]);print('stop/target/time',np.bincount(w,minlength=3),'mean R time',Rn[w==2].mean(),'target R median',np.median([x[3] for x in tr]),'cost R mean',np.mean([.35/x[0][4] for x in tr]))
s_=np.array([x[0][1] for x in tr]);print('buys',(s_>0).sum(),Rn[s_>0].mean(),'sells',(s_<0).sum(),Rn[s_<0].mean())
for nm,f in {'161.8':lambda q:q[C['X']]+1.618*(q[C['top']]-q[C['X']]),'3R':lambda q:q[2]+q[1]*3*q[4],'4R':lambda q:q[2]+q[1]*4*q[4],'261.8':lambda q:q[C['X']]+2.618*(q[C['top']]-q[C['X']])}.items():
    rep(nm,np.array([sim(int(x[0][0]),int(x[0][1]),x[0][2],x[0][3],f(x[0]))[0] for x in tr]))
print('gross primary mean',np.mean(Rn+np.array([.35/x[0][4] for x in tr])))
# random baseline
start=int(np.searchsorted(t,1704063600));hour=pm//60;M=np.zeros((500,len(tr)))
for k,(q,r,ww,tR,tg) in enumerate(tr):
    i=int(q[0]);lo=max(start,np.searchsorted(t,t[i]-56*86400));hi=np.searchsorted(t,t[i]+56*86400)
    c=lo+np.flatnonzero((hour[lo:hi]==hour[i])&(news[lo:hi]==0)&(pd[lo:hi]!=pd[i]));s=int(q[1])
    for b,j in enumerate(rng.choice(c,500)):
        e=R[j,1];M[b,k]=sim(j,s,e,e-s*q[4],e+s*tR*q[4])[0]
m=M.mean(1);print('random mean %.3f'%m.mean(),'95%%',np.round(np.percentile(m,[2.5,97.5]),3),'p(random>=primary) %.3f'%((m>=Rn.mean()).mean()))
d=Rn-M.mean(0);print('excess %.3f'%d.mean(),boot(d,wk))
np.savetxt('trades.csv',[[t[int(x[0][0])],*x[0][1:5],x[4],x[3],x[1],x[2],*x[0][13:18]] for x in tr],delimiter=',',fmt='%.4f',header='utc,side,entry,stop,risk,target,targetR,netR,why(0stop 1tp 2time),ztype,ztf,nz,loc,bias')
