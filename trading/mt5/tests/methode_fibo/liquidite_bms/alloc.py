# Plusieurs comptes FTMO jusqu'à 400 k$ : quel risque ? Moteur vectorisé
import rentab
from final import *
rentab.jours=jours
NIV=np.array([0,.5,.75,1,1.2,1.25,1.3,1.35,1.4,1.45,1.5,1.6,1.75,2,2.25,2.5,2.75,3,3.5]); PX={50:345.,100:540.,200:1080.}
def ni(r): return int(np.argmin(abs(NIV-r)))
TB={}
def main(r,edge,mx):
    """or pris à la main, sans garde-fou : pas d'or si Desk Key a déjà ouvert mx trades dans la journée"""
    n=np.zeros(NW*5); lo=np.zeros(NW*5); c=np.zeros(NW*5)
    for i,l in enumerate(trades('3s',edge)):
        k=0
        for src,x in l:
            if src=='G' and k>=mx: continue
            k+=src!='G'; q=min(1.,r) if src=='G' else r; n[i]+=q*x; lo[i]-=q*max(-x,0); c[i]+=1
    return n,lo,c
def table(mode,edge,plaf=4.8):
    """mode 'DK' : Desk Key seule sans garde-fou ; 'OR' : + or 3R à 1 % (ou au risque de Desk Key s'il est plus bas), garde-fou ; 'OR=' : or au même risque"""
    if (mode,edge,plaf) not in TB:
        CB.clear()   # la clé de final.jours ne contient pas le plafond
        if mode[:2]=='OM': TB[mode,edge,plaf]=tuple(np.stack([l[k] for l in [main(r,edge,int(mode[2:])) if r>0 else (np.zeros(NW*5),)*3 for r in NIV]]) for k in range(3)); return TB[mode,edge,plaf]
        L=[jours('3s',0 if mode[:2]=='DK' else min(1.,r) if mode=='OR' else r,r,edge,mode[-1]=='g' or mode[:2]=='OR',plaf) if r>0 else (np.zeros(NW*5),)*3 for r in NIV]
        TB[mode,edge,plaf]=tuple(np.stack([l[k] for l in L]) for k in range(3))
    return TB[mode,edge,plaf]
SL={50:[50]*8,100:[50,100,100,100,50],200:[50,200,100,50]}
def multi(idx,tb,rf,rc,taille,res,rp2=None,dyn=None,cyc=21,evo=True,budget=None,horizons=(6,12,24),pause=2,caisse=0,vite=None,brut=False,rfa=None,rfs=None,cus=0.,rep=0.,repdeb=False,frac=1.):
    """rf : risque financé ; rc, rp2 : challenge ; res : rachats gardés en réserve (0,1,2) ; dyn(eq, i, niveau de base) -> niveaux"""
    n_,l_,c_=tb; N,T=idx.shape; A=SL[taille] if isinstance(taille,int) else taille; M=len(A); px=np.array([PX[a] for a in A]); rp2=rp2 or rc
    B=budget if budget is not None else px[1]+(px[2] if len(px)>2 else 0); keep={0:0,1:B-px[1],2:B}[res]+caisse   # 0 : tout acheter ; 1 : un achat, le reste en réserve ; 2 : tout en réserve
    ph=np.full((M,N),-1); ph[0]=2; eq=np.zeros((M,N)); w=np.zeros((M,N),int); nt=np.zeros((M,N)); nx=np.full((M,N),10); deja=np.zeros((M,N),bool); deja[0]=True; rb=np.zeros((M,N)); sz=np.array(A,float)[:,None]*np.ones((1,N)); part=np.full((M,N),.8); ws=np.zeros((M,N),int); wg=np.zeros((M,N)); wp=np.zeros((M,N))
    cash=np.full(N,float(B)); t400=np.full(N,9999); kk=np.zeros((M,N)); hau=np.full(N,float(B)); creux=np.zeros(N); alloc=np.zeros((T//21+1,N)); perdus=np.zeros(N); ach=np.zeros(N); verse=np.zeros((T//21+1,N)); CC=[]; mort=np.zeros(N,bool); lrf=ni(rf) if np.isscalar(rf) else np.array([ni(rf[i%len(rf)]) for i in range(M)]); l1,l2=ni(rc),ni(rp2); a_=np.array(A,float)
    for t in range(T):
        # achats
        used=((ph>=0)*a_[:,None]).sum(0)
        for i in range(M):
            v=ph[i]<0; ok=v&(used+a_[i]<=400)&(cash>=px[i])&(deja[i]|(cash-px[i]>=keep-1e-6))
            if ok.any(): cash-=px[i]*ok; ach+=ok; ph[i][ok]=0; eq[i][ok]=0; nt[i][ok]=0; w[i][ok]=0; rb[i][ok]=px[i]; deja[i]|=ok; used=used+a_[i]*ok
        d=idx[:,t]; att=w>0; w=np.maximum(w-1,0); go=(ph>=0)&~att
        lev=np.where(ph==0,l1,np.where(ph==1,l2,lrf if np.isscalar(lrf) else lrf[:,None]))
        if dyn is not None: lev=np.where(ph==2,dyn(eq,lev),lev)
        if rfa is not None: lev=np.where((ph==2)&(((ph==2)*a_[:,None]).sum(0)>=400),ni(rfa),lev)   # risque une fois à 400k
        if rfs is not None: lev=np.where((ph==2)&((ph>=0).sum(0)==1),ni(rfs),lev)   # risque quand il ne reste qu'un compte
        x=n_[lev,d]*go; lo=l_[lev,d]*go; ko=go&((lo<=-5)|(eq+lo<=-10)); f=ph==2; perdus+=(ko&f).sum(0)
        eq=np.where(ko,0,eq+x); wg+=np.where(f,x,0); nt+=go&(c_[lev,d]>0); ph=np.where(ko,-1,ph)
        up=go&~ko&(nt>=4)&(((ph==0)&(eq>=10))|((ph==1)&(eq>=5)))
        if up.any(): b=up&(ph==1); ph=np.where(up,ph+1,ph); eq[up]=0; nt[up]=0; w[up]=1; w[b]=2; nx[b]=t+2+10; ws[b]=t; wg[b]=0; wp[b]=0; sz=np.where(b,a_[:,None],sz); part[b]=.8
        kk=np.where(ph==2,kk,0)
        p=(ph==2)&(w==0)&(t>=nx)&(eq>np.maximum(cus,kk))&~up
        if p.any():
            # report FTMO (« Reward Rollover ») : la part est d'abord prélevée, puis on reporte jusqu'à rep % ; retirable plus tard à 100 %
            net_=np.where(p,(eq-np.maximum(cus,kk))*part,0.); ro=np.where(repdeb|(t400<9999),np.minimum(np.maximum(rep-kk,0),net_*frac),0.) if rep else 0.
            g=np.where(p,(net_-ro)/100*sz*1000/1.15+rb*(net_>ro),0); s_=g.sum(0); cash+=s_; verse[t//21]+=s_; rb[p&(net_>ro)]=0; kk=np.where(p,kk+ro,kk); eq=np.where(p,np.maximum(cus,kk),eq); nx=np.where(p,t+(cyc if vite is None else np.where(t400<9999,cyc,vite)),nx); w[p]=pause; wp+=p&(net_>ro)
        if evo:
            q=(ph==2)&(t-ws>=84)
            if q.any(): u=q&(wg>=10)&(wp>=2)&(eq>=0); sz=np.where(u,sz+.25*a_[:,None],sz); part[u]=.9; ws[q]=t; wg[q]=0; wp[q]=0
        fa=((ph==2)*a_[:,None]).sum(0); t400=np.where((t400==9999)&(fa>=400),t,t400); alloc[t//21]+=fa/21; mort=((ph>=0).sum(0)==0)&(cash<px.min()); hau=np.maximum(hau,cash); creux=np.maximum(creux,np.where(t400<9999,hau-cash,0))
        if (t+1)%21==0: CC.append((cash-B).copy())
    if brut: return t400,np.array(CC),perdus,ach,alloc,cash-B
    CC=np.array(CC); r=dict(t400=float(np.median(t400)/21) if np.median(t400)<9999 else None,mort=100*float(mort.mean()),perdus=float(perdus.mean()/(T/252)),ach=float(ach.mean()/(T/252)),creux=float(np.percentile(creux,95)),creux99=float(np.percentile(creux,99)),sans=float((verse[:T//21]<=0).mean()*12))
    for h in horizons:
        if h*21<=T: r[f'p{h}']=100*float((t400<h*21).mean()); z=CC[h-1]; r[f'm{h}']=float(z.mean())/1000; r[f'd{h}']=float(np.percentile(z,10))/1000; r[f'e{h}']=float(np.median(z))/1000; r[f'a{h}']=float(alloc[:h].mean())
    return r
ID={}; BL=1   # longueur des blocs en semaines
def gliss(tb,x): return tb[0]+tb[1]*x,tb[1]*(1+x),tb[2]
def tir(y,N=4000,W=104,bl=None,seed=33):
    bl=bl or BL
    k=(y,N,W,bl,seed)
    if k not in ID: ID[k]=tirage(y,N,W,bl,seed)
    return ID[k]
def go(a):
    k,mode,y,e,kw=a; kw=dict(kw); W=kw.pop('W',104); return k,y,e,multi(tir(y,W=W),table(mode,e),**kw)
def lance(J):
    with Pool(4) as po: R=po.map(go,J,chunksize=4)
    O={}
    for k,y,e,r in R: O.setdefault(k,{})[y,e]=r
    return O
def li(r): return f"400k: 6m {r['p6']:.0f}% 12m {r['p12']:.0f}% méd {r['t400'] and round(r['t400'],1)} | alloc moy 12m {r['a12']:.0f}k | net 12m {r['m12']:.0f} (p10 {r['d12']:.0f}) 24m {r['m24']:.0f} (p10 {r['d24']:.0f}) k€ | mort {r['mort']:.1f}% perdus/an {r['perdus']:.1f} achats/an {r['ach']:.1f} sans {r['sans']:.1f}"
if __name__=='__main__':
    for m in('DK','OR'):
        for r in(1,1.5,2,2.5,3): t_=table(m,1); print(m,r,'moy/séance',round(t_[0][ni(r)][:760].mean(),3),'pire jour',round(t_[1][ni(r)].min(),2),'jours <= -5 :',int((t_[1][ni(r)]<=-5).sum()))
    J=[((m,ta,re,rf,rc),m,0,e,dict(rf=rf,rc=rc,taille=ta,res=re)) for m in('DK','OR') for ta in(50,100,200) for re in(0,1,2) for rf in(1.5,2) for rc in(1.5,) for e in(1,.5)]
    O=lance(J)
    for k,o in O.items(): print(k,'\n   ',li(o[0,1]),'\n  ½',li(o[0,.5]))
