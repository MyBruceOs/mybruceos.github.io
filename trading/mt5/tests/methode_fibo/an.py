import sys,pandas as pd,re
s=open(__import__('os').path.join(__import__('os').path.dirname(__file__),'../../DeskUS_RobotOr.mq5')).read(); NFP=set(x.replace('.','-') for x in re.findall(r'20\d\d\.\d\d\.\d\d',s))
def load(f):
    x=pd.read_csv(f); x['day']=pd.to_datetime(x.t,unit='s',utc=True).dt.tz_convert('Europe/Paris').dt.strftime('%Y-%m-%d'); return x[~x.day.isin(NFP)].sort_values('t')
def one(x,k):
    o=[];b=-1
    for i,(t,e) in enumerate(zip(x.t,x['x'+k])):
        if t<=b: continue
        o.append(i); b=e
    return x.iloc[o]
if __name__=='__main__':
    for f in sys.argv[1:]:
        x=load(f); print('==',f,len(x),'setups', 'achats',(x.d>0).sum())
        for k,n in (('1','1R'),('2','2R'),('f1','161,8'),('3','3R'),('f2','261,8')):
            y=one(x,k); r=y['r'+k]; g=r.groupby(y.day.str[:4]); print(f'  {n:6s} n={len(y):4d} win={100*(r>0).mean():3.0f}% moy={r.mean():+.2f} |',' '.join(f'{a} {b.sum():+.1f}({len(b)})' for a,b in g))
