import sys,glob,re
from an import load,one
def ln(n,y,k):
    r=y['r'+k]; g=r.groupby(y.day.str[:4]).sum(); c=len(r)
    return f'{n:26s} {c:4d} {100*(r>0).mean() if c else 0:3.0f}% {r.mean() if c else 0:+.2f} t={r.mean()/r.std()*c**.5 if c>2 else 0:+.1f} '+' '.join(f'{v:+6.1f}' for v in g)
if __name__=='__main__':
    for k in ('pA','3'):
        print('---',k)
        for f in sorted(glob.glob('v_k*.csv')): print(ln(f[3:-4],one(load(f),k),k))
        for f in sorted(glob.glob('v_k*-ref.csv'))+sorted(glob.glob('v_e[24]-sl1-*amd0.csv')):
            x=load(f)
            for a,b in ((1,'avec tendance H1'),(0,'sans'),(-1,'contre')): print(ln(f[3:-4]+' '+b,one(x[x.tr==a],k),k))
