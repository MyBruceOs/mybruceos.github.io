import csv,random,subprocess
R=lambda f:list(csv.DictReader(open(f)));r=R('setups.csv');random.seed(11);bad=0;n=0
for x in random.sample(r,60):
    subprocess.run(['./det','../m1.bin','news.txt','tr.csv',x['j']],check=True);t=R('tr.csv')
    j=int(x['j']);prev=[y for y in r if int(y['j'])<j];ok=[y for y in t if y['tag']=='F']==prev
    P=[y for y in t if y['tag']=='P' and y['s']==x['s']];ok&=len(P)==1 and all(P[0][k]==x[k] for k in x if k!='tag');n+=1;bad+=not ok
print('truncation at entry:',n,'tested',bad,'different')
