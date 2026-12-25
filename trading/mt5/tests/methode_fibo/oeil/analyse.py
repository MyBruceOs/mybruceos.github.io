import csv,random,statistics as S
R={int(r['n']):r for r in csv.DictReader(open('oeil_resultats.csv'))}
A={int(r['n']):r['v'] for r in csv.DictReader(open('reponses.csv'),delimiter=';')}
assert sorted(R)==sorted(A)==list(range(1,41))
random.seed(1)
def cmp(ns,k,lab):
    o=[float(R[n][k]) for n in ns if A[n]=='oui'];x=[float(R[n][k]) for n in ns if A[n]=='non'];d=S.mean(o)-S.mean(x);al=o+x;c=0;B=40000
    for _ in range(B):
        random.shuffle(al); c+= S.mean(al[:len(o)])-S.mean(al[len(o):])>=d-1e-12
    se=(S.variance(o)/len(o)+S.variance(x)/len(x))**.5
    print(f"{lab:26} oui n={len(o)} tot {sum(o):+.1f} moy {S.mean(o):+.2f} gagn {sum(v>0 for v in o)} | non n={len(x)} tot {sum(x):+.1f} moy {S.mean(x):+.2f} gagn {sum(v>0 for v in x)} | ecart {d:+.2f} [{d-2*se:+.2f};{d+2*se:+.2f}] p={c/B:.3f}")
al=range(1,41)
for k in('r1618','r3','rs'): cmp(al,k,k)
print('--- exploratoire'); cmp(range(1,23),'r1618','1-22'); cmp(range(23,41),'r1618','23-40')
