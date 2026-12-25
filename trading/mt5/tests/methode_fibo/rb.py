import glob,sys
from an import load,one
from tab import ln
for k in ('pA','3'):
    print('--- sortie',k)
    for f in sorted(glob.glob('v_u-*.csv')):
        x=load(f)
        for n,m in (('tout',x.nb>0),('rouge',x.nb>1),('bleu',x.nb==1)): print(ln(f[4:-4]+' '+n,one(x[m],k),k))
