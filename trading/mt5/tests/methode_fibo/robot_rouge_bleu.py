import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from placebo import *
Q,_=piv(6); f6=flag(Q)
nb=np.array([((np.abs(Q[:,2]-PX[q])<=TOL[q]*2.4)&(Q[:,0]<=PL_[q])&(T[PL_[q]]-T[np.minimum(Q[:,1].astype(int),len(T)-1)]<=60*86400)).sum() for q in range(len(C))])
show('robot actuel',f0); show('robot, tes niveaux',f6); show('robot, rouges',f6&(nb>1)); show('robot, bleus',f6&(nb==1)); show('robot actuel, hors de tes niveaux',f0&~f6)
