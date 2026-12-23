from niv import *
x=piv(14400,6); x=x[t[x.conf]>=t[0]+20*86400].reset_index(drop=True); E=run(x); pp,pc,pi=x.p.values,x.conf.values,x.i.values
E['nb']=[((np.abs(pp-p)<=.6*ATR[j])&(pc<j)&(t[pi]>t[j]-60*86400)).sum() for j,p in zip(E.j,E.p)]
y=pd.to_datetime(t[E.j],unit='s').year
for n,m in (('rouge',E.nb>1),('bleu',E.nb==1),('rouge 1re/2e',(E.nb>1)&(E.nt<2)),('bleu 1re/2e',(E.nb==1)&(E.nt<2))): print('rebond',n,m.sum(),f'{100*E.r1[m].mean():.1f}%',[f'{100*E.r1[m&(y==k)].mean():.0f}' for k in (2024,2025,2026)])
