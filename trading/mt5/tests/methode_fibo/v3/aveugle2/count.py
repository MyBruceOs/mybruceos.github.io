from lib import *
import collections
for km in (3,5):
  for loc in (.5,.62,1.):
    o=setups(km,loc);w=(t[-1]-1704063600)/604800
    y=collections.Counter(D.datetime.fromtimestamp(t[int(i)],D.UTC).year for i in o[:,0])
    print(km,loc,len(o),'per week %.1f'%(len(o)/w),'buy',int((o[:,1]>0).sum()),dict(y),'risk q',np.round(np.percentile(o[:,C['risk']],[10,50,90]),2),'type',collections.Counter(o[:,C['ztype']].astype(int)),'liqR',np.round(np.percentile(np.abs(o[:,C['liq']]-o[:,C['limit']])[o[:,C['liq']]!=0]/o[:,C['risk']][o[:,C['liq']]!=0],[25,50,75]),1),'noliq',int((o[:,C['liq']]==0).sum()))
