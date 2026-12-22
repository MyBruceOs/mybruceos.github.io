import datetime as D
from zoneinfo import ZoneInfo
P=ZoneInfo('Europe/Paris'); fp=lambda t:D.datetime.fromtimestamp(int(t),P)
for pre,rk,g,trail in (('f',1500.,2800,True),('g',2000.,4600,False)):
  for i in range(3):
    L=[l.strip().split(',') for l in open(f'{pre}{i}.csv')]; bal=hi=mid=100000.; day=None; bad=half=cut=0
    for l in L:
        d=fp(int(l[0])+60).date()
        if d!=day: hi=max(hi,bal); mid=bal; day=d
        r=rk
        if bal<=(hi if trail else 100000)-3000+.005: r/=2; half+=1
        room=(g+bal-mid)/1.1
        if room<r: r=room; cut+=1
        u=abs(float(l[2])-float(l[3])); got=u*100*float(l[8])
        if not (r-u-.6<=got<=r+.6): bad+=1; print('écart',l,round(r),round(got))
        bal=float(l[10])
    print('une étape' if trail else 'deux étapes',2024+i,'trades',len(L),'solde',round(bal),'divisés',half,'réduits',cut,'écarts de risque',bad,'gardés la nuit',sum(fp(l[0]).date()!=fp(l[6]).date() for l in L),'fermetures',sorted({fp(l[6]).strftime('%H:%M') for l in L if l[7]=='heure'}))
