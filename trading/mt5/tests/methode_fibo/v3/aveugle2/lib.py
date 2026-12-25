import numpy as np,ctypes as ct,sys,datetime as D
sys.dont_write_bytecode=True
F='/tmp/claude-0/-home-user-mybruceos-github-io/64ba7183-745b-5600-b960-cda29332c41b/scratchpad/fibo';sys.path.insert(0,F)
from zoneinfo import ZoneInfo
import calend
R=np.fromfile(F+'/m1.bin').reshape(-1,5).copy();n=len(R);t=R[:,0].astype(np.int64)
hr=t//3600;u,inv=np.unique(hr,return_inverse=True)
def off(z):
    z=ZoneInfo(z);return np.array([int(D.datetime.fromtimestamp(int(x)*3600,z).utcoffset().total_seconds()) for x in u],np.int64)[inv]
par=t+off('Europe/Paris');srv=t+off('America/New_York')+7*3600
pm=((par%86400)//60).astype(np.int32);pd=(par//86400).astype(np.int32)
ep=D.date(1970,1,1)
bad=np.array([(D.date.fromisoformat(k)-ep).days for k,v in calend.EV.items() if any(x[1] in('CPI','Emploi (NFP)','Fed') for x in v)])
news=np.isin(pd,bad).astype(np.int32)
L=ct.CDLL('./det.so');P=lambda a:a.ctypes.data_as(ct.c_void_p)
F_='i s limit stop risk X top xi ci chlev zbot ztop ztype ztf nz loc bias liq S si p1i p1h p2i atr1h exp0'.split()
L.sim.restype=ct.c_double;L.sim.argtypes=[ct.c_int]+[ct.c_void_p]*3+[ct.c_int]*2+[ct.c_double]*4+[ct.c_void_p]*2
def detect(RR,s,km=5,loc=.5,peek=-1):
    m=len(RR);o=np.zeros((20000,len(F_)))
    k=L.detect(m,P(RR),P(srv),P(pm),P(pd),P(news),s,km,ct.c_double(loc),peek,P(o),20000);return o[:k]
def real(o): # back to real prices for sells
    o=o.copy();s=o[:,1:2]
    for c in ('limit','stop','X','top','chlev','zbot','ztop','liq','S','p1h'):o[:,F_.index(c)]*=s[:,0]
    return o
def setups(km=5,loc=.5):
    o=np.vstack([detect(R,1,km,loc),detect(R,-1,km,loc)]);o=real(o);o=o[t[o[:,0].astype(int)]>=1704063600];return o[np.argsort(o[:,0],kind='stable')]
def sim(i,s,e,st,tg,cost=.35):
    a,b=ct.c_int(),ct.c_int();r=L.sim(n,P(R),P(pm),P(pd),int(i),int(s),e,st,tg,cost,ct.byref(a),ct.byref(b));return r,a.value,b.value
C={k:j for j,k in enumerate(F_)}
