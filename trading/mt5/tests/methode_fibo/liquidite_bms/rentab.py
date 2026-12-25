# Argent net d'un compte 50k financé, racheté quand il saute. Sortie rentab.json
from challenge import *
T_=pd.to_datetime(np.fromfile('XAUUSD/m1.bin').reshape(-1,5)[:,0],unit='s').astype('datetime64[s]').astype(np.int64).values if False else np.fromfile('XAUUSD/m1.bin').reshape(-1,5)[:,0]
GT={k:[(int(T_[a]),j,float(v)) for a,j,v in zip(z.a,z.jour,z[f'r{k}'])] for k in('1','3') for z in[s(Q,k)]}
EUR=50000/100*.8/1.15; PRIX=345.
def trades(k,edge):
    L=[]
    for src,tr in(('G',GT[k]),('D',[(t,d,r) for t,d,a,r in dk['tr']])):
        r=np.array([x[2] for x in tr]); a=(r[r>0].sum()-(1-edge)*r.sum())/r[r>0].sum(); L+=[(t,d,src,x*a if x>0 else x) for t,d,x in tr]
    D_=[[] for _ in range(NW*5)]
    for t,d,src,x in sorted(L):
        if d in IX: D_[IX[d]].append((src,x))
    return D_
CA={}
def jours(k,g,d,edge,garde,plafond=4.8):
    """résultat et pertes cumulées de chaque séance en % du capital, garde-fou : lot réduit si pertes du jour + risque > plafond"""
    key=(k,g,d,edge,garde)
    if key not in CA:
        n=np.zeros(NW*5); lo=np.zeros(NW*5); c=np.zeros(NW*5)
        for i,l in enumerate(trades(k,edge)):
            p=0.
            for src,x in l:
                r=g if src=='G' else d
                if r==0: continue
                if garde: r=min(r,max(0.,(plafond-p)/1.08)) 
                if r<.2: continue
                n[i]+=r*x; p+=r*max(-x,0); c[i]+=1
            lo[i]=-p
        CA[key]=(n,lo,c)
    return CA[key]
def chaine(idx,F,C1,C2,stop=None,mens=True,debut=2,scale=False,trace=False):
    """F,C1,C2 : jours() du financé, phase 1, phase 2. Etats 2 financé, 0/1 challenge. Renvoie net €, comptes perdus, challenges achetés, versements (N,mois)"""
    N,T=idx.shape; ph=np.full(N,debut); eq=np.zeros(N); w=np.zeros(N,int); nt=np.zeros(N); nx=np.full(N,9); net=np.zeros(N); per=np.zeros(N); ach=np.zeros(N); rb=np.zeros(N); V=np.zeros((N,(T+20)//21)); fin=np.zeros(N); size=np.ones(N); part=np.ones(N); ws=np.zeros(N,int); wg=np.zeros(N); wp=np.zeros(N)
    if debut==0: net-=PRIX; ach+=1; rb+=PRIX
    n_=np.stack([C1[0],C2[0],F[0]]); l_=np.stack([C1[1],C2[1],F[1]]); c_=np.stack([C1[2],C2[2],F[2]]); tg=np.array([10.,5.,1e9])
    for t in range(T):
        i=idx[:,t]; att=w>0; w=np.maximum(w-1,0); f=ph==2; fin+=f
        go=~att
        if stop: go=go&~(f&(eq>=stop))
        hit=~f&(eq>=tg[ph]); go=go&~hit; nt+=~att&~f&hit   # objectif atteint, jours minimum à compléter
        low=np.where(go,l_[ph,i],0.); x=np.where(go,n_[ph,i],0.); nt+=np.where(go&(c_[ph,i]>0),1,0)
        ko=go&((low<=-5)|(eq+low<=-10)); per+=ko&f
        eq=np.where(ko,0,eq+x); wg+=np.where(f&~ko,x,0); net-=PRIX*ko; ach+=ko; rb=np.where(ko,PRIX,rb); nt[ko]=0; ph=np.where(ko,0,ph); w=np.where(ko,1,w); size[ko]=1; part[ko]=1
        ok=~ko&(ph<2)&(eq>=tg[ph])&(nt>=4); a=ok&(ph==0); b=ok&(ph==1); ph[a]=1; ph[b]=2; eq[ok]=0; nt[ok]=0; w[a]=1; w[b]=2; nx[b]=t+2+10; ws[b]=t; wg[b]=0; wp[b]=0
        p=(ph==2)&(w==0)&(t>=nx)&(eq>0)&(~b)
        if not mens and stop: p=p&((eq>=stop)|(t>=nx+11))   # à la demande : retrait dès l'arrêt atteint, sinon au bout d'un mois
        g=np.where(p,eq*EUR*size*part+rb,0); net+=g; V[:,t//21]+=g; rb[p]=0; eq[p]=0; nx[p]=t+(21 if mens else 10); w[p]=2; wp+=p
        if scale:
            q=(ph==2)&(t-ws>=84); up=q&(wg>=10)&(wp>=2)&(eq>=0); size[up]+=.25; part[up]=1.125; ws[q]=t; wg[q]=0; wp[q]=0
    return net,per,ach,V,fin/T
def res(r):
    net,per,ach,V,fin=r; M=V.shape[1]; q=np.percentile(net,[10,50,90]); return dict(moy=float(net.mean())/M,med=float(q[1])/M,p10=float(q[0])/M,p90=float(q[2])/M,neg=100*float((net<=0).mean()),per=float(per.mean()),ach=float(ach.mean()),sans=float((V<=0).mean()*12),fin=100*float(fin.mean()))
def un2(a):
    nom,(kf,gf,df),(kc,g1,d1,g2,d2),st,me,ga,y,e,sc=a; idx=tirage(y,8000,52,1,21); return a,res(chaine(idx,jours(kf,gf,df,e,ga),jours(kc,g1,d1,e,ga),jours(kc,g2,d2,e,ga),st,me,2,sc))
C0=('3',0,1,0,1); CO=('3',1,1,1,1)
if __name__=='__main__':
    J=[]; S5=((0,1),(0,.5),(2024,1),(2025,1),(2026,1))
    for g3 in(0,1):
        for d in(1,1.25,1.5,1.75,2,2.5,3):
            for go in((0,) if not g3 else (1,d) if d!=1 else (1,)):
                for ga in(False,True):
                    for y,e in S5: J.append((f'F',('3',go,d),CO if g3 else C0,None,True,ga,y,e,False))
    with Pool(4) as po: R=po.map(un2,J,chunksize=4)
    D1={}
    for a,r in R: D1.setdefault((a[1],a[5]),{})[(a[6],a[7])]=r
    print('FINANCÉ, challenge à 1 %, retrait 14 j puis mensuel, sans arrêt | €/mois moyen 3 ans, 2024/25/26, moitié | médiane p10 | comptes perdus/an, achats, mois sans versement/12')
    for (f,ga),o in D1.items():
        z=o[0,1]; print(f"DK {f[2]} or3R {f[1]} garde {int(ga)} | {z['moy']:.0f} | {o[2024,1]['moy']:.0f} {o[2025,1]['moy']:.0f} {o[2026,1]['moy']:.0f} | moitié {o[0,.5]['moy']:.0f} | méd {z['med']:.0f} p10 {z['p10']:.0f} | {z['per']:.1f} {z['ach']:.1f} {z['sans']:.1f} fin {z['fin']:.0f}%")
