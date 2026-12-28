/* Desk US · aperçu : le simulateur de la maquette (« Mon plan » et « Comparer »).
   Mêmes calculs que la maquette, vérifiés contre « Rejouer l'histoire » du site (assets/sim.js), dont on reprend aussi les séances du backtest. */
(function(){
'use strict';
const AP=window.AP,{f,n,sg,dec,cl,val,relief}=AP.f,$=i=>document.getElementById(i),SEANCES=window.DeskSimEngine.MONTHS;
AP.simu={};
// écrire en relief : R pour une phrase, W pour une valeur seule
const R_=s=>relief(f(s)),W=s=>val(f(s)),DIV=(a,v,c='')=>`<div class="ligne"><span>${R_(a)}</span><b class="${/\d/.test(v)?'val':'mot'} ${c}">${W(v)}</b></div>`;
// ---- simulateur : vraies séances du backtest, tirées par mois entiers. DN = résultat du jour, DG = plus bas du jour, en R
const DN=[],DG=[],MS=[];SEANCES.forEach(m=>{MS.push([DN.length,m.length]);m.forEach(([a,b])=>{DN.push(a);DG.push(b)})});
const GAINS=DN.reduce((a,v)=>a+(v>0?v:0),0),NET=DN.reduce((a,v)=>a+v,0);
// avantage gardé : on réduit les journées gagnantes, jamais les pertes
const avec=e=>{const a=e>=1?1:Math.max(0,(GAINS-(1-e)*NET)/GAINS);return DN.map(v=>v>0?v*a:v)};
const GESTION=[
 ['regle','Ta règle','Moitié sous −3 %'],
 ['fixe','Risque fixe','Toujours pareil'],
 ['deux','Deux paliers','Moitié à −3 %, quart à −6 %'],
 ['avance','Plus fort en avance','Et × 1,5 dès +3 %'],
 ['serie','Moitié après 3 pertes','Jusqu\'au prochain gain'],
 ['perso','La tienne','']];
// x = où en est le compte en %, p = journées perdantes de suite
const facteur=(g,x,p,S)=>g==='fixe'?1:g==='regle'?(x<=-3?.5:1):g==='deux'?(x<=-6?.25:x<=-3?.5:1):g==='avance'?(x>=3?1.5:x<=-3?.5:1):g==='serie'?(p>=3?.5:1):(x<=-S.seuil?1/S.div:1);
const hasard=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PARC={};
function parcours(N,T){const c=N+'x'+T;if(PARC[c])return PARC[c];const r=hasard(7),P=new Int16Array(N*T);for(let k=0;k<N;k++){let t=0;while(t<T){const [a,l]=MS[Math.floor(r()*MS.length)];for(let i=0;i<l&&t<T;i++)P[k*T+t++]=a+i}}return PARC[c]=P}
// un compte FTMO : S.depart = 'finance' ou 'challenge'. Tout est en % du capital de départ.
// 10 séances avant le premier versement, puis 21 ; 80 % pour toi, le compte revient à son départ
function ftmo(P,o,T,S,g,dn,suivi){
 let ph=S.depart==='challenge'?1:3,x=0,p=0,j=0,att=0,verse=0,creux=0,prochain=9,finance=ph===3?0:-1,perdu=-1;
 for(let t=0;t<T;t++){
  const d=P[o+t];
  if(perdu<0&&att>0&&--att===0){ph++;x=0;p=0;j=0;if(ph===3){finance=t;prochain=t+9}}
  let jour=0;
  if(perdu<0&&att===0){
   const r=(ph===3?S.risque:S.risqueCh)*facteur(g,x,p,S);let n=dn[d]*r,b=DG[d]*r;
   if(S.garde&&b<=-4.6)n=b=-4.6;
   if(x+b<creux)creux=x+b;
   if(b<=-5||x+b<=-10){perdu=t;jour=b;x+=b}
   else{
    x+=n;jour=n;if(DN[d]||DG[d]){j++;p=dn[d]<0?p+1:0}
    if(ph===1&&x>=10&&j>=4)att=1;else if(ph===2&&x>=5&&j>=4)att=2;
    else if(ph===3&&!S.sansVersement&&t>=prochain&&x>0){verse+=x*.8;x=0;prochain=t+21}
   }
  }
  if(suivi)suivi(t,jour,verse,perdu);
 }
 return {verse,creux,perdu,finance,x};
}
// un compte à toi : risque sur le solde, creux compté depuis le plus haut, retrait en fin de mois au-dessus du plus haut
function propreSim(P,o,T,S,g,dn,suivi,fins){
 let b=100,haut=100,hw=100,p=0,creux=0,sorti=0;
 for(let t=0;t<T;t++){
  const d=P[o+t],r=S.risque*facteur(g,(b/haut-1)*100,p,S)/100,avant=b;
  creux=Math.min(creux,(b*(1+DG[d]*r)/haut-1)*100);b*=1+dn[d]*r;if(b>haut)haut=b;
  if(DN[d]||DG[d])p=dn[d]<0?p+1:0;const jour=(b/avant-1)*100;
  if((fins?fins[t]:t%21===20)&&b>hw){const w=(b-hw)*S.retrait/100;b-=w;sorti+=w;haut-=w;hw=b}
  if(suivi)suivi(t,jour,b+sorti-100,-1);
 }
 return {verse:b+sorti-100,creux,perdu:-1,finance:0,solde:b,sorti};
}
const qt=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:0,tri=a=>a.sort((x,y)=>x-y);
const NP=1200;
function simule(S,g){
 const T=S.duree*21,P=parcours(NP,T),dn=avec(S.avantage),R=[],C=Array.from({length:S.duree+1},()=>new Float64Array(NP)),f=S.ftmo?ftmo:propreSim;
 for(let k=0;k<NP;k++)R.push(f(P,k*T,T,S,g,dn,(t,j,v)=>{if(t%21===20)C[(t+1)/21][k]=v}));
 const v=tri(R.map(r=>r.verse)),c=tri(R.map(r=>r.creux)),del=tri(R.filter(r=>r.finance>=0).map(r=>r.finance+1)),part=h=>R.filter(h).length/NP;
 return {med:qt(v,.5),bas:qt(v,.1),haut:qt(v,.9),creux:qt(c,.5),creuxBas:qt(c,.1),garde:part(r=>r.perdu<0),reussi:part(r=>r.finance>=0),delai:qt(del,.5),rouge:part(r=>r.verse<0),rien:part(r=>r.verse<=0),
  courbe:C.map(a=>{const x=tri(Array.from(a));return [qt(x,.1),qt(x,.5),qt(x,.9)]})};
}
// une année du backtest rejouée dans l'ordre, avec un compte neuf au 1er janvier
function rejoue(S,g,an){
 const ms=MS.slice(an*12,an*12+12),P=[],fins=[],mo=[];ms.forEach(([a,l],i)=>{for(let k=0;k<l;k++){P.push(a+k);mo.push(i);fins.push(k===l-1)}});
 const M=ms.map(()=>0);let mort=-1;const r=(S.ftmo?ftmo:propreSim)(P,0,P.length,S,g,avec(S.avantage),(t,j,v,x)=>{if(S.ftmo)M[mo[t]]+=j;else M[mo[t]]=(1+M[mo[t]]/100)*(100+j)-100;if(x===t)mort=mo[t]},fins);
 return {M:M.map((v,i)=>mort>=0&&i>mort?null:v),mort,verse:r.verse,finance:r.finance,creux:r.creux};
}
// où en serait le compte après n séances, sans versement
function attendu(S,g,n){const P=parcours(NP,n),dn=avec(S.avantage),A=[];for(let k=0;k<NP;k++)A.push(ftmo(P,k*n,n,{...S,depart:'finance',garde:1,sansVersement:1},g,dn));return A}
// ---- « Mon plan » : plusieurs comptes FTMO + le compte propre, mois par mois. Même mécanique que « Rejouer l'histoire » du site,
// avec en plus la gestion du risque et le garde-fou. Argent en euros, taille des comptes en dollars.
const PRIX=[[10000,89],[25000,250],[50000,345],[100000,540],[200000,1080]],prixDe=t=>PRIX.find(x=>x[0]===t)[1],FX=1.15,COTE=1080,CAP=400000;
function chemin(L){let T=0;for(const m of L)T+=MS[m][1];const P=new Int16Array(T),fin=new Int16Array(T).fill(-1),deb=new Int16Array(T).fill(-1);let t=0;
 L.forEach((m,j)=>{const [a,l]=MS[m];deb[t]=j;for(let i=0;i<l;i++)P[t++]=a+i;fin[t-1]=j});return {P,T,fin,deb,L}}
const suite=(dep,H)=>Array.from({length:H},(_,j)=>(dep+j)%MS.length);
const melange=(graine,H)=>{const r=hasard(graine);return Array.from({length:H},()=>Math.floor(r()*MS.length))};
// le compte de départ, puis des 100k (et plus petits pour finir) achetés avec les versements, jusqu'à 400 000 $
function comptesDe(Z){const A=[Z.taille];if(Z.nouveaux){let u=Z.taille;while(u+100000<=CAP){A.push(100000);u+=100000}for(const t of [50000,25000,10000])if(u+t<=CAP){A.push(t);u+=t}}return A}
function jouer(C,Z,dn,det){
 const {P,T,fin,deb}=C,A=Z.ftmo?comptesDe(Z):[],res=Z.rachat||Z.nouveaux?Z.reserve:0,M=[];
 const S=A.map((t,i)=>({ph:0,x:0,p:0,j:0,att:0,taille:t,part:.8,pris:false,rembourse:true,prix:0,prochain:0,w0:0,wg:0,wn:0}));
 let caisse=Z.ftmo?Math.min(COTE,res)+(Z.depart==='challenge'?prixDe(Z.taille):0):0,paye=0,recu=0,achats=0,perdus=0,finances=0,ev=[];
 const caisse0=caisse,b0=Z.ftmo?0:Z.capital;let b=b0,haut=b0,hw=b0,pp=0,creux=0;
 const financer=(s,i,t)=>{s.ph=3;s.x=0;s.p=0;s.j=0;s.prochain=t+9;s.taille=A[i];s.part=.8;s.w0=t;s.wg=0;s.wn=0;finances++;if(det)ev.push(['finance',i,A[i]])};
 if(Z.ftmo&&Z.depart!=='challenge'){financer(S[0],0,0);S[0].pris=true;ev=[]}
 const perdre=(s,i,t,why)=>{if(s.ph===3)perdus++;if(det)ev.push([s.ph===3?'perdu':'rate',i,A[i],why]);s.ph=0};
 for(let t=0;t<T;t++){
  // achats : le compte de départ ou un compte perdu se rachète ; un compte de plus attend un premier versement et laisse la réserve intacte
  let pris=0;for(let i=0;i<A.length;i++)if(S[i].ph)pris+=A[i];
  for(let i=0;i<A.length;i++){const s=S[i];if(s.ph||(s.pris&&!Z.rachat)||(!s.pris&&i>0&&paye<=0))continue;const prix=prixDe(A[i]);
   if(caisse<prix||pris+A[i]>CAP||(!s.pris&&i>0&&caisse-prix<res))continue;
   caisse-=prix;achats+=prix;pris+=A[i];Object.assign(s,{ph:1,x:0,p:0,j:0,pris:true,prix,rembourse:false});if(det)ev.push(['achat',i,A[i],prix])}
  const d=P[t],o=deb[t]>=0&&Z.mois[deb[t]];
  if(o&&o.perte)for(let i=0;i<A.length;i++)if(S[i].ph===3)perdre(S[i],i,t,'essai');
  if(b>0){creux=Math.min(creux,(b*(1+DG[d]*Z.risqueP*facteur(Z.g,(b/haut-1)*100,pp,Z)/100)/haut-1)*100);b*=Math.max(0,1+dn[d]*Z.risqueP*facteur(Z.g,(b/haut-1)*100,pp,Z)/100);if(b>haut)haut=b;if(DN[d]||DG[d])pp=dn[d]<0?pp+1:0}
  for(let i=0;i<A.length;i++){const s=S[i];if(!s.ph)continue;
   if(s.att>0){if(--s.att)continue;if(s.ph===1){s.ph=2;s.x=0;s.p=0;s.j=0}else financer(s,i,t)}
   const r=Z.risque*facteur(Z.g,s.x,s.p,Z);let g=DG[d]*r,v=dn[d]*r;if(Z.garde&&g<=-4.6)g=v=-4.6;
   if(g<=-5||s.x+g<=-10){perdre(s,i,t,g<=-5?'jour':'total');continue}
   s.x+=v;if(DN[d]||DG[d]){s.j++;s.p=dn[d]<0?s.p+1:0}
   if(s.ph===1){if(s.x>=10&&s.j>=4)s.att=1}
   else if(s.ph===2){if(s.x>=5&&s.j>=4)s.att=2}
   else{s.wg+=v;
    if(t>=s.prochain&&s.x>0){let p=s.x*s.part*s.taille/100/FX;if(!s.rembourse){p+=s.prix;s.rembourse=true}s.prochain=t+21;s.wn++;s.x=0;caisse+=p;recu+=p;paye+=p;if(det)ev.push(['verse',i,s.taille,p])}
    if(Z.scaling&&t-s.w0>=84){if(s.wg>=10&&s.wn>=2&&s.x>=0){s.taille=Math.min(2e6,s.taille+.25*A[i]);s.part=.9;if(det)ev.push(['scale',i,s.taille])}s.w0=t;s.wg=0;s.wn=0}}
  }
  if(fin[t]>=0){const m=Z.mois[fin[t]]||{},ex=Math.max(0,caisse-res),propre=ex*(m.part??Z.part)/100,moi=ex-propre,ajout=Z.ftmo?0:(m.ajout??Z.ajout);
   caisse-=ex;b+=propre+ajout;haut+=propre+ajout;hw+=propre+ajout;let retrait=0;
   if(b>hw){retrait=(b-hw)*(m.retrait??Z.retrait)/100;b-=retrait;haut-=retrait;hw=b}
   M.push({recu,achats,propre,moi,retrait,ajout,caisse,solde:b,ev});recu=achats=0;if(det)ev=[]}
 }
 const so=c=>M.reduce((a,x)=>a+x[c],0),poche=so('moi')+so('retrait'),aj=so('ajout');
 return {M,poche,moi:so('moi'),retrait:so('retrait'),verse:so('propre'),ajout:aj,recu:so('recu'),achats:so('achats'),caisse,caisse0,solde:b,gagne:poche+b+caisse-caisse0-b0-aj,vide:M.filter(x=>x.moi+x.retrait<=.5).length,perdus,finances,creux};
}
// 600 tirages au hasard avec les mêmes réglages : pour savoir si celui qu'on regarde est chanceux
const NT=600,TIR={};
const tirages=H=>TIR[H]||(TIR[H]=Array.from({length:NT},(_,k)=>chemin(melange(1000+k*7919,H))));
function rangTirage(Z,H,dn,gagne){const R=tirages(H).map(c=>jouer(c,Z,dn,0)),q=c=>{const a=tri(R.map(r=>r[c]));return [.1,.5,.9].map(p=>qt(a,p))};
 return {mieux:R.filter(r=>r.gagne<gagne-1e-6).length/NT,poche:q('poche'),solde:q('solde'),gagne:q('gagne'),vide:q('vide'),creux:q('creux'),perte:R.filter(r=>r.perdus>0).length/NT}}
// ---- écran Simulateur
const SIM={ftmo:1,depart:'finance',taille:50000,capital:10000,risque:1.35,risqueCh:1.35,risqueP:1,retrait:50,duree:12,avantage:1,g:'regle',seuil:4,div:3,garde:1};
const SP=(x={})=>({...SIM,risque:SIM.ftmo?SIM.risque:SIM.risqueP,...x});
const rond=v=>Math.abs(v)<10000?Math.round(v/50)*50:Math.round(v/100)*100,pz=(v,d=2)=>v.toFixed(d).replace(/\.?0+$/,'').replace('.',','),pct0=v=>Math.round(v*100)+' %';
const sur10=p=>p>=.995?'presque à chaque fois':p>=.95?'plus de 9\u00a0fois sur\u00a010':p<.05?'moins d\'une fois sur 10':Math.round(p*10)+'\u00a0fois sur\u00a010';
const DEBUT={regle:'Avec ta règle',fixe:'À risque fixe',deux:'Avec deux paliers',avance:'Plus fort en avance',serie:'Moitié après 3 pertes',perso:'Avec la tienne'};
const choix2=(cle,opts,nom)=>`<div class="seg plein" role="group" aria-label="${nom}">${opts.map(([v,l])=>`<button data-s="${cle}" data-val="${v}" aria-pressed="${String(SIM[cle])===String(v)}">${l}</button>`).join('')}</div>`;
const curseur=(cle,nom,min,max,pas)=>`<label class="curseur"><span>${nom}</span><b class="num" id="v-${cle}"></b><input type="range" data-r="${cle}" min="${min}" max="${max}" step="${pas}" value="${SIM[cle]}"></label>`;
function comparer(){
 const F=SIM.ftmo,ch=F&&SIM.depart==='challenge';
 $('vue').innerHTML=`<div class="ecran sim"><header>${entree()}<p class="dit num" id="sdit"></p><p class="suite num" id="ssuite"></p></header>
 <section class="g"><div class="regl">${choix2('ftmo',[[1,'Avec FTMO'],[0,'Sans FTMO']],'Règles FTMO')}
 ${F?choix2('depart',[['finance','Compte financé'],['challenge','Challenge']],'Départ'):''}
 ${F?`<label class="champ"><span>Taille du compte</span><select data-r="taille">${[10000,25000,50000,100000,200000].map(v=>`<option value="${v}" ${v===SIM.taille?'selected':''}>${n(v)}</option>`).join('')}</select></label>`:`<label class="champ"><span>Ton capital, en €</span><input type="number" inputmode="numeric" data-r="capital" min="500" max="1000000" step="500" value="${SIM.capital}"></label>`}
 ${ch?curseur('risqueCh','Risque pendant le challenge',.5,2.5,.05):''}${F?curseur('risque',ch?'Risque une fois financé':'Risque par trade',.5,2.5,.05):curseur('risqueP','Risque par trade',.25,2.5,.05)}
 ${F?'':`<div><p class="petit">Retrait chaque mois, sur les gains</p>${choix2('retrait',[[0,'Rien'],[50,'La moitié'],[100,'Tout']],'Retrait')}</div>`}</div>
 <div><h3>Ta gestion du risque</h3><div class="gest" id="gest"></div><p class="note" id="gnote"></p></div></section>
 <section class="d"><div><div class="tete"><h3>Ta projection</h3><div class="seg" role="group" aria-label="Durée">${[12,24,36].map(v=>`<button data-s="duree" data-val="${v}" aria-pressed="${SIM.duree===v}" aria-label="${v} mois">${v/12} an${v>12?'s':''}</button>`).join('')}</div></div>
 <div class="proj" id="proj"></div><p class="lit num" id="lit" aria-live="polite"></p><div class="lignes num" id="chif"></div>
 <p class="petit" style="margin-top:22px">Ton avantage en réel</p>${choix2('avantage',[[1,'Backtest'],[.75,'75 %'],[.5,'La moitié']],'Avantage gardé en réel')}</div>
 <div id="rej"></div></section>
 <section class="g2">${F&&!ch?'<div id="moip" hidden></div>':''}<div><h3>D'où viennent ces chiffres</h3><p class="note" style="margin:0">${f(`Vrai calcul : ${NP} parcours faits de vrais mois de ton backtest, de janvier 2024 à novembre 2026, frais déduits. Cinq graphiques, sans l'Or 5R. FTSE matin à 0,8 fois le risque.`)}</p><p class="note">${F?'Un seul compte, sans rachat. Calcul à la journée, donc un peu plus sévère que Desk Key, qui baisse le risque dès le trade suivant.':'Avant impôts. Sans FTMO, les paliers partent de ton plus haut solde. Desk Key les compte depuis le départ : il faudra l\'adapter.'}</p></div></section></div>`;
 etiq();calcule();
}
function etiq(){if(SIM.mode==='plan')return etiqPlan();for(const c of ['risque','risqueCh','risqueP'])if($('v-'+c))$('v-'+c).textContent=f(pz(SIM[c])+' %')}
let moisLu=0,proj=null;
const base=()=>SIM.ftmo?SIM.taille:SIM.capital;
const dev=x=>SIM.ftmo?x:String(x).replace(/\$/g,'€');
function calculeC(){
 if(!$('gest'))return;
 const F=SIM.ftmo,ch=F&&SIM.depart==='challenge',S=SP(),b=base()/100,$$=v=>dev(n(rond(v*b))),s$=v=>dev(sg(rond(v*b))),R={};
 for(const [i] of GESTION)R[i]=simule(S,i);
 const r=R[SIM.g],m=SIM.avantage===.5?r:simule(SP({avantage:.5}),SIM.g),an=SIM.duree+' mois';
 $('sdit').textContent=f(!F?`${DEBUT[SIM.g]}, ${s$(r.med)} en ${an}.`:ch?`${DEBUT[SIM.g]}, le challenge passe ${sur10(r.reussi)}.`:`${DEBUT[SIM.g]}, le compte tient ${sur10(r.garde)}.`);
 const moitie=SIM.avantage===.5?'C\'est avec la moitié de l\'avantage du backtest.':`Si ton avantage est de moitié en réel : ${F?$$(m.med):s$(m.med)}${F?', et '+sur10(ch?m.reussi:m.garde):''}.`;
 $('ssuite').innerHTML=R_((!F?`C'est le milieu des parcours, avec un creux de ${dec(r.creux,0)} %. `:ch?`En ${r.delai} séances, puis ${$$(r.med)} versés sur ${an}, au milieu des parcours. `:`Sur ${an}, ${$$(r.med)} versés au milieu des parcours. `)+moitie);
 // les stratégies, côte à côte
 const rg2=v=>pz(S.risque*v)+' %';
 $('gest').innerHTML=`<div class="gt"><span></span><span>${F?ch?'Challenge réussi':'Compte gardé':'Gros creux'}</span><span>${F?'Versé':'Gain'}</span></div>`+GESTION.map(([i,nom,regle])=>`<button data-s="g" data-val="${i}" aria-pressed="${SIM.g===i}"><span><b>${nom}</b><small>${f(i==='perso'?`Divisé par ${SIM.div} sous −${SIM.seuil} %`:i==='fixe'?'Toujours '+rg2(1):regle)}</small></span><span class="num">${F?W(pct0(ch?R[i].reussi:R[i].garde)):W(dec(R[i].creuxBas,0)+' %')}</span><span class="num">${W(F?$$(R[i].med):s$(R[i].med))}</span></button>`).join('')+(SIM.g==='perso'?`<div class="perso"><p class="petit">Baisser le risque sous</p>${choix2('seuil',[[2,'−2 %'],[3,'−3 %'],[4,'−4 %'],[5,'−5 %']],'Seuil')}<p class="petit">Le diviser par</p>${choix2('div',[[2,'2'],[3,'3'],[4,'4']],'Diviseur')}</div>`:'');
 $('gnote').textContent=f(F?`Sur ${an}. Versé : la moitié des parcours fait mieux, l'autre moins bien.`:`Sur ${an}. Gros creux : dépassé une fois sur dix. Gain : la moitié des parcours fait mieux.`);
 // projection
 proj={C:r.courbe.map(q=>q.map(v=>v*b)),F};moisLu=SIM.duree;trace();
 const lg=DIV;
 $('chif').innerHTML=F?(ch?lg('Durée du challenge, au milieu',r.delai+' séances'):'')+lg('Rien touché en '+an,pct0(r.rien))+lg('Creux du compte, au milieu',dec(r.creux)+' %')+(ch?lg('Compte encore en vie à la fin',pct0(r.garde)):lg('Creux, une fois sur dix',dec(r.creuxBas)+' %')):lg('Finir en perte sur '+an,pct0(r.rouge))+lg('Creux, au milieu',dec(r.creux)+' %')+lg('Creux, une fois sur dix',dec(r.creuxBas)+' %');
 // toi, contre la projection : toujours avec tes vrais réglages
 if($('moip')){
  const l=AP.simu.compte&&AP.simu.compte();$('moip').hidden=!l;
  if(l){const j=l.seances,x=(l.solde/l.init-1)*100,A=attenduMoi(j),q=[.1,.5,.9].map(p=>qt(A,p)),lo=Math.min(-10,x-1),hi=Math.max(q[2]+3,x+2),X=v=>((v-lo)/(hi-lo)*100).toFixed(1)+'%',ici=x<q[0]?'Tu es sous la zone habituelle.':x>q[2]?'Tu es au-dessus de la zone habituelle.':'Tu es dans la zone habituelle.',nom=l.demo?'La démo':'Toi';
  $('moip').innerHTML=`<h3>${nom}, contre la projection</h3><div class="jauge" role="img" aria-label="${f(`${nom} ${dec(x)} %, backtest de ${dec(q[0])} à ${dec(q[2])} %`)}"><i class="zone" style="left:${X(q[0])};right:calc(100% - ${X(q[2])})"></i><i class="mil" style="left:${X(q[1])}"></i><i class="toi" style="left:${X(x)}"></i></div><div class="lignes num">${lg(nom+', après '+j+(j>1?' séances':' séance'),dec(x)+' %')}${lg('Backtest, au milieu',dec(q[1])+' %')}${lg('Backtest, 8 fois sur 10','de '+dec(q[0],0)+' à '+dec(q[2],0)+' %')}</div><p class="note">${l.demo?ici.replace('Tu es','Elle est'):ici} Ici, je prends tes vrais réglages, pas ceux du simulateur.</p>`;}
 }
 // backtest rejoué, année par année
 const Y=[0,1,2].map(a=>rejoue(S,SIM.g,a)),NM=['Janv.','Févr.','Mars','Avril','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'];
 const cel=(y,i)=>{const v=y.M[i];return y.mort>=0&&i>y.mort?'<td class="doux">perdu</td>':v===undefined?'<td></td>':`<td class="${cl(v)}" style="--f:${Math.round(14+Math.min(1,Math.abs(v)/25)*42)}%">${dec(v)}</td>`};
 $('rej').innerHTML=`<h3>Ton backtest rejoué, en %</h3><table class="mois num"><thead><tr><th></th><th>2024</th><th>2025</th><th>2026</th></tr></thead><tbody>${NM.map((x,i)=>`<tr><th scope="row">${x}</th>${Y.map(y=>cel(y,i)).join('')}</tr>`).join('')}</tbody><tfoot>${ch?`<tr><th scope="row">Financé en</th>${Y.map(y=>`<td>${y.finance<0?'Raté':f(y.finance+1+' j')}</td>`).join('')}</tr>`:''}<tr><th scope="row">${F?'Versé':'Gain'}</th>${Y.map(y=>`<td>${F?$$(y.verse):s$(y.verse)}</td>`).join('')}</tr></tfoot></table><p class="note">Un compte neuf chaque 1er janvier, avec la gestion choisie. 2026 s'arrête en novembre.${ch?' « j » : jours de bourse.':''}</p>`;
}
// où en serait le compte après j séances, avec la règle d'origine
const CA={};const attenduMoi=j=>CA[j]||(CA[j]=tri(attendu({...SIM,risque:1.35,avantage:1},'regle',j).map(r=>r.x)));
function trace(){
 const {C:Q}=proj,H=Q.length-1,mx=Math.max(...Q.map(q=>q[2]),1),mn=Math.min(0,...Q.map(q=>q[0])),p10=Math.pow(10,Math.floor(Math.log10((mx-mn)/3))),pas=[1,2,2.5,5,10].map(v=>v*p10).find(v=>(mx-mn)/v<=4),hi=Math.ceil(mx/pas)*pas,lo=Math.floor(mn/pas)*pas,X=i=>(i/H*100).toFixed(2),Y=v=>((hi-v)/(hi-lo)*100).toFixed(2);
 const li=[];for(let v=lo;v<=hi+1e-6;v+=pas)li.push(v);
 $('proj').innerHTML=`<div class="plan"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="zone" d="M${Q.map((q,i)=>X(i)+' '+Y(q[2])).join('L')}L${Q.map((q,i)=>X(i)+' '+Y(q[0])).reverse().join('L')}Z"/><path class="med" d="M${Q.map((q,i)=>X(i)+' '+Y(q[1])).join('L')}"/></svg>${li.map(v=>`<i class="gr" style="top:${Y(v)}%"><span>${f((v<0?'−':'')+dev(Math.abs(v)>=1000?pz(Math.abs(v)/1000,1)+'\u00a0k$':Math.round(Math.abs(v))+'\u00a0$'))}</span></i>`).join('')}<i class="cur" id="cur"></i><i class="bil" id="bil"></i><input type="range" id="scrub" min="0" max="${H}" step="1" value="${H}" aria-label="Mois de la projection"></div><div class="axe"><span>Départ</span><span>${H/2} mois</span><span>${H} mois</span></div>`;
 proj.Y=Y;proj.H=H;lit(H);
}
function lit(i){
 const q=proj.C[i],x=i/proj.H*100;$('cur').style.left=$('bil').style.left=x+'%';$('bil').style.top=proj.Y(q[1])+'%';$('scrub').setAttribute('aria-valuetext','Mois '+i);
 const v=proj.F?w=>n(rond(w)):w=>dev(sg(rond(w)));
 $('lit').innerHTML=R_(i===0?'Glisse sur la courbe pour lire chaque mois.':`Mois ${i} : ${v(q[1])} au milieu. Une fois sur dix, moins de ${v(q[0])}. Une fois sur dix, plus de ${v(q[2])}.`);
}
// ---- écran « Mon plan »
Object.assign(SIM,{mode:'plan',dep:0,graine:1,melange:0,scaling:1,rachat:1,nouveaux:1,reserve:COTE,part:50,ajout:0,mois:{}});
const eu=v=>n(Math.round(v)).replace('$','€'),seu=v=>(Math.round(v)<0?'−':'+')+eu(v),reu=v=>eu(rond(v));
const NOMS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],histo=i=>NOMS[i%12]+' '+(2024+Math.floor(i/12));
const RESET=['duree','ftmo','melange','dep','capital'];
let PL=null,ref=null,cle='',mOuvert=-1,anOuverts=new Set([0]),cleListe='',attR=0,neuf=false;
const lesMois=()=>SIM.melange?melange(SIM.graine,SIM.duree):suite(SIM.dep,SIM.duree);
// un réglage bouge : je garde le résultat d'avant, pour montrer l'écart
function changer(c){if(RESET.includes(c)){ref=null;cle=''}else if(cle!==c){ref=PL&&PL.r;cle=c}}
const jouerPlan=(Z,det=1)=>jouer(chemin(lesMois()),Z,avec(Z.avantage),det);
function simuler(){SIM.mode==='plan'?monPlan():comparer()}
function calcule(){SIM.mode==='plan'?calculePlan():calculeC()}
const entree=()=>`<div class="seg mode" role="group" aria-label="Vue du simulateur">${[['plan','Mon plan'],['comparer','Comparer']].map(([v,l])=>`<button data-s="mode" data-val="${v}" aria-pressed="${SIM.mode===v}">${l}</button>`).join('')}</div>`;
const bascule=(c,l,d)=>`<li><button class="inter" role="switch" data-o="${c}" aria-checked="${!!SIM[c]}"><span>${l}<small>${f(d)}</small></span><i></i></button></li>`;
const glisseur=(c,l,a,b,p)=>`<label class="curseur"><span>${l}</span><b class="num" id="v-${c}"></b><input type="range" data-r="${c}" min="${a}" max="${b}" step="${p}" value="${SIM[c]}"></label>`;
// les réglages se plient ; leur valeur reste écrite sur la ligne. Ouverts d'office quand il y a la place
let plis=null;const CHEV='<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
const pli=(i,t,h)=>`<div class="pli"><button data-pli="${i}" aria-expanded="${!!plis[i]}" aria-controls="pl-${i}"><span>${t}</span><span class="v num" id="pv-${i}"></span>${CHEV}</button><div class="regl" id="pl-${i}" ${plis[i]?'':'hidden'}>${h}</div></div>`;
const PT=c=>`<i class="pt" style="--c:var(--${c})"></i>`;
function monPlan(){
 const F=SIM.ftmo,dt=SIM.depart+'-'+SIM.taille;if(!plis){const g=innerWidth>=760;plis={comptes:g,risque:g,argent:g}}
 $('vue').innerHTML=`<div class="ecran sim monplan"><header>${entree()}<p class="dit num" id="sdit"></p><p class="suite num" id="ssuite"></p><div class="actes"><button class="bouton" id="parler" hidden>En parler avec l'agent</button></div></header>
 <section class="z-tir regl"><h3>Le tirage</h3><div class="deuxb"><button class="bouton plein" id="hasard">Au hasard</button>${SIM.melange?'<p class="note">Mois tirés dans le désordre</p>':`<select data-r="dep" aria-label="Mois de départ">${MS.map((_,i)=>`<option value="${i}" ${i===SIM.dep?'selected':''}>${histo(i)}</option>`).join('')}</select>`}</div>
 ${choix2('melange',[[0,'Mois dans l\'ordre'],[1,'Mélangés']],'Ordre des mois')}${choix2('duree',[[12,'1 an'],[24,'2 ans'],[36,'3 ans']],'Durée')}</section>
 <section class="z-bil fixe num"><div><span>${PT('gainb')}${F?'Pour toi':'Retiré pour toi'}</span><b id="k-poche"></b><small id="d-poche"></small></div><div><span>${PT('propreb')}Compte propre</span><b id="k-solde"></b><small id="d-solde"></small></div></section>
 <section class="z-moi"><div><div class="tete"><h3>Mois par mois</h3><button class="plus" id="mefface" hidden></button></div><p class="leg num">${F?'<span><i style="background:var(--gainb)"></i>Pour toi</span><span><i style="background:var(--propreb)"></i>Vers ton compte propre</span><span><i class="ray"></i>Challenges</span>':'<span><i style="background:var(--propreb)"></i>Ton compte propre, à la fin du mois</span>'}</p><div class="proj" id="barres"></div><p class="lit num" id="lm"></p>
 <div class="num" id="mliste"></div><p class="note">${F?'En gros, ce qui est pour toi. En violet, ton compte propre à la fin du mois.':'En gros, ce que le mois a rapporté. En violet, ton compte à la fin du mois.'}</p></div>
 <div><h3>Face aux autres tirages</h3><div class="gt3 num" id="autres"></div><p class="note num" id="anote"></p></div></section>
 <section class="z-ia" id="parle"></section>
 <section class="z-reg"><h3>Tes réglages</h3><div>${pli('comptes','Tes comptes',`${choix2('ftmo',[[1,'Avec FTMO'],[0,'Sans FTMO']],'Règles FTMO')}${F?`<label class="champ"><span>Au départ</span><select data-r="dt" class="large">${[50000,100000,200000,25000,10000].flatMap(t=>[['finance','financé'],['challenge','en challenge']].map(([d,l])=>`<option value="${d}-${t}" ${dt===d+'-'+t?'selected':''}>${t/1000}k ${l}</option>`)).join('')}</select></label>
 <ul class="liste">${bascule('scaling','Scaling','+25 % tous les 4 mois si le compte a pris 10 %, et 90 % pour toi')}${bascule('rachat','Racheter un compte perdu','Avec la réserve')}${bascule('nouveaux','Ajouter des comptes','Avec les versements, jusqu\'à 400 000 $')}</ul>`:`<label class="champ"><span>Ton capital, en €</span><input type="number" inputmode="numeric" data-r="capital" min="500" max="1000000" step="500" value="${SIM.capital}"></label>`}`)}
 ${pli('risque','Ton risque',`<label class="champ"><span>Gestion</span><select data-r="g" class="large">${GESTION.map(([i,l])=>`<option value="${i}" ${i===SIM.g?'selected':''}>${f(i==='perso'?`La tienne (÷${SIM.div} sous −${SIM.seuil} %)`:l)}</option>`).join('')}</select></label>${F?glisseur('risque','Par trade, chez FTMO',.5,2.5,.05):''}${glisseur('risqueP','Par trade, sur ton compte propre',.25,2.5,.05)}
 <div><p class="petit">Ton avantage en réel</p>${choix2('avantage',[[1,'Backtest'],[.75,'75 %'],[.5,'La moitié']],'Avantage gardé en réel')}</div>`)}
 ${pli('argent','Où va l\'argent',`${F?`<div id="b-res" ${SIM.rachat||SIM.nouveaux?'':'hidden'}>${glisseur('reserve','Réserve pour les challenges',0,10000,SIM.reserve%100?20:100)}</div>${glisseur('part','Vers le compte propre',0,100,5)}`:glisseur('ajout','Tu ajoutes chaque mois',0,3000,50)}${glisseur('retrait','Tu retires de ses gains',0,100,5)}`)}</div></section>
 <section class="z-src"><h3>D'où viennent ces chiffres</h3><p class="note" style="margin:0">Les vrais mois de ton backtest, de janvier 2024 à novembre 2026, frais déduits. Après novembre 2026, on reprend à janvier 2024. Cinq graphiques, sans l'Or 5R.</p><p class="note">Montants avant impôts, à 1 € pour 1,15 $. ${F?'Tes comptes prennent les mêmes trades : ils gagnent ensemble, et peuvent se perdre ensemble.':''} C'est le passé rejoué, pas une promesse.</p></section></div>`;
 cleListe='';etiq();calculePlan(true);if(AP.discussion)AP.discussion.monte($('parle'),'simuler');
}
// la valeur écrite sur chaque réglage plié
function enBref(){
 if(!$('pv-comptes'))return;const F=SIM.ftmo;
 $('pv-comptes').textContent=f(F?`${SIM.taille/1000}k ${SIM.depart==='challenge'?'en challenge':'financé'}`:eu(SIM.capital));
 $('pv-risque').textContent=f(pz(F?SIM.risque:SIM.risqueP)+' %'+(SIM.avantage<1?', avantage '+(SIM.avantage===.5?'moitié':'75 %'):''));
 $('pv-argent').textContent=f(F?`${100-SIM.part} % pour toi`:SIM.ajout?`${eu(SIM.ajout)} par mois`:'Rien à ajouter');
}
function etiqPlan(){
 const T={risque:v=>pz(v)+' %',risqueP:v=>pz(v)+' %',reserve:v=>eu(v),part:v=>v+' %, toi '+(100-v)+' %',retrait:v=>v?v+' %':'Rien',ajout:v=>v?eu(v):'Rien'};
 for(const c in T)if($('v-'+c)){$('v-'+c).textContent=f(T[c](SIM[c]));const x=document.querySelector(`[data-r="${c}"]`);if(x)x.setAttribute('aria-valuetext',f(T[c](SIM[c])))}
}
function calculePlan(tout){
 if(!$('barres'))return;
 const Z=SP({risque:SIM.risque}),r=jouerPlan(Z),m=SIM.avantage===.5?null:jouerPlan({...Z,avantage:.5},0),F=SIM.ftmo;PL={...PL,r,m,Z};
 $('k-poche').innerHTML=W(reu(r.poche));$('k-solde').innerHTML=W(reu(r.solde));enBref();
 for(const c of ['poche','solde']){const d=ref?r[c]-ref[c]:0,x=$('d-'+c);x.textContent=Math.abs(d)>=1?seu(Math.abs(d)<1000?d:Math.sign(d)*rond(Math.abs(d))):'';}
 const an=SIM.duree+' mois';
 $('sdit').textContent=f(F?r.poche>0?`${reu(r.poche)} pour toi en ${an}.`:`Rien pour toi en ${an}.`:`${reu(r.solde)} sur ton compte propre en ${an}.`);
 barres();majMois();
 clearTimeout(attR);if(tout===true)rangPlan();else attR=setTimeout(rangPlan,110);
}
const chance=p=>p>=.95?'c\'est un des meilleurs tirages':p<.05?'c\'est un des pires tirages':'ce tirage fait mieux que '+Math.round(p*10)+'\u00a0sur\u00a010';
function rangPlan(){
 if(!$('autres'))return;const {r,m,Z}=PL,F=SIM.ftmo,q=PL.q=rangTirage(Z,SIM.duree,avec(SIM.avantage),r.gagne);
 $('ssuite').innerHTML=R_((F?`Ton compte propre finit à ${reu(r.solde)}, et `:r.ajout||r.poche?`${r.ajout?`Tu y as ajouté ${reu(r.ajout)}`:'Tu n\'as rien ajouté'}, retiré ${reu(r.poche)}, et `:'Sans rien ajouter ni retirer, ')+chance(q.mieux)+(m?`. Avec la moitié de ton avantage : ${reu(F?m.poche:m.solde)}${F?' pour toi':''}.`:'.'));
 const L=[[F?'Pour toi':'Retiré pour toi',reu(r.poche),reu(q.poche[1])],['Compte propre à la fin',reu(r.solde),reu(q.solde[1])],...(F?[]:[['Plus gros creux',dec(r.creux,0)+' %',dec(q.creux[1],0)+' %']]),...(F?[['Mois sans rien pour toi',r.vide+' sur '+SIM.duree,q.vide[1]+' sur '+SIM.duree],['Comptes financés perdus',r.perdus,q.perte<.005?'Jamais':q.perte<.05?'Très rare':Math.round(q.perte*10)+' fois sur 10']]:[])];
 $('autres').innerHTML=`<span></span><span>Ce tirage</span><span>Au milieu des tirages</span>`+L.map(([a,b,c])=>`<b>${a}</b><span>${W(b)}</span><span>${W(c)}</span>`).join('');
 const c=F?q.poche:q.solde;$('anote').innerHTML=R_(`Sur ${NT} tirages avec tes réglages, 1 sur 10 finit sous ${reu(c[0])} ${F?'pour toi':'sur ton compte'}, et 1 sur 10 au-dessus de ${reu(c[2])}.`);
}
const nice=v=>{if(v<=0)return 0;const p=Math.pow(10,Math.floor(Math.log10(v)));return [1,1.5,2,2.5,3,4,5,6,8,10].map(x=>x*p).find(x=>x>=v-1e-9)},ke=v=>f(v>=1e6?pz(v/1e6,2)+' M€':v>=1000?pz(v/1000,1)+' k€':Math.round(v)+' €').replace(/ (?=k€|M€|€)/,'\u00a0');
function barres(){
 const M=PL.r.M,F=SIM.ftmo,H=M.length,up=M.map(x=>F?x.moi+x.retrait:x.solde),bas=M.map(x=>F?x.propre:0),ch=M.map(x=>F?x.achats:0),a=nice(Math.max(...up,1)),b=nice(Math.max(...M.map((_,i)=>bas[i]+ch[i]))),T=a+b,z=a/T*100,P=v=>(v/T*100).toFixed(2)+'%';
 $('barres').innerHTML=`<div class="plan bar${neuf?' neuf':''}" id="bzone" role="img" aria-label="${f(F?`Par mois, au-dessus : pour toi, jusqu'à ${eu(Math.max(...up))}. En dessous : vers ton compte propre et challenges. Le détail est dans les cases.`:'Solde de ton compte propre à la fin de chaque mois. Le détail est dans les cases.')}">${[[0,a],[z,0],...(b?[[100,b]]:[])].filter(([y],i)=>!i||y>9).map(([y,v])=>`<i class="gr" style="top:${y}%"><span>${v?ke(v):'0'}</span></i>`).join('')}${M.map((_,i)=>`<i class="co${i===mOuvert?' on':''}" style="left:${i/H*100}%;width:${100/H}%"><u class="${F?'h':'h p'}" style="bottom:${100-z}%;height:${P(up[i])}"></u>${bas[i]>0?`<u class="b" style="top:calc(${z}% + 2px);height:${P(bas[i])}"></u>`:''}${ch[i]>0?`<u class="c ray" style="top:calc(${z}% + ${P(bas[i])} + 4px);height:${P(ch[i])}"></u>`:''}</i>`).join('')}</div><div class="axe"><span>Mois 1</span><span>${H/2}</span><span>${H}</span></div>`;
 neuf=false;lireMois(-1);
}
function lireMois(i){
 const x=$('lm');if(!x)return;if(i<0||!PL.r.M[i]){x.textContent='Touche un mois pour voir le détail, ou pour changer seulement celui-là.';return}
 const y=PL.r.M[i];x.innerHTML=R_(`Mois ${i+1}, comme ${histo(lesMois()[i])} : `+(SIM.ftmo?`${eu(y.moi+y.retrait)} pour toi, ${eu(y.propre)} vers ton compte propre${y.achats>0?`, ${eu(y.achats)} de challenges`:''}.`:`${eu(y.solde)} sur ton compte${y.retrait>0?`, ${eu(y.retrait)} retirés`:''}.`));
}
// ce qui s'est passé dans le mois, en mots courts
function faits(y){
 const c=(t,k)=>y.ev.filter(e=>e[0]===t&&(k===undefined||e[3]===k)).length,pl=(x,a,b)=>x>1?x+'\u00a0'+b:a.replace(/^1 /,'1\u00a0'),L=[],p=c('perdu');
 if(p)L.push(pl(p,'Compte perdu','comptes perdus')+(c('perdu','essai')?', ton essai':c('perdu','jour')?', perte du jour':', perte totale'));
 if(c('rate'))L.push(pl(c('rate'),'Challenge raté','challenges ratés'));if(c('finance'))L.push(pl(c('finance'),'Compte financé','comptes financés'));if(c('verse'))L.push(pl(c('verse'),'1 versement','versements'));
 if(c('scale'))L.push('Scaling');if(c('achat'))L.push(pl(c('achat'),'1 challenge acheté','challenges achetés'));return L;
}
const COURT=['Janv.','Févr.','Mars','Avril','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'],moisCourt=i=>COURT[i%12]+' '+(24+Math.floor(i/12));
// ce que le mois t'a rapporté : versements chez FTMO, gain du compte sans FTMO
const rapporte=i=>{const M=PL.r.M,y=M[i];return SIM.ftmo?y.moi+y.retrait:y.solde-(i?M[i-1].solde:SIM.capital)-y.ajout+y.retrait};
// un seul mot par case, le plus important
const MOTS=[['perdu','Perdu',1],['rate','Raté',1],['scale','Scaling'],['finance','Financé'],['achat','Challenge']],motDuMois=y=>MOTS.find(([k])=>y.ev.some(e=>e[0]===k));
function majMois(){
 const M=PL.r.M,F=SIM.ftmo,H=M.length,mo=lesMois(),ans=H/12;if(mOuvert>=0)anOuverts.add(Math.floor(mOuvert/12));
 const k2=[H,mOuvert,F,[...anOuverts].sort()].join();
 if(cleListe!==k2){cleListe=k2;
  $('mliste').innerHTML=Array.from({length:ans},(_,a)=>{const o=ans===1||anOuverts.has(a);return (ans>1?`<button class="an" data-an="${a}" aria-expanded="${o}"><span>Année ${a+1}${CHEV}</span><b class="val" id="at-${a}"></b></button>`:'')+(o?`<div class="mg">${Array.from({length:12},(_,k)=>{const i=a*12+k;return `<button class="cm" data-mo="${i}" id="cm-${i}" aria-expanded="${i===mOuvert}"></button>${i===mOuvert?unMois(i):''}`}).join('')}</div>`:'')}).join('')}
 const G=M.map((_,i)=>rapporte(i)),mx=Math.max(1,...G.map(Math.abs));
 for(let a=0;a<ans;a++)if($('at-'+a)){const t=G.slice(a*12,a*12+12).reduce((x,v)=>x+v,0);$('at-'+a).innerHTML=W(F?eu(t):seu(t));$('at-'+a).className='val '+(Math.abs(t)<1?'doux':cl(t))}
 for(let i=0;i<H;i++){const b=$('cm-'+i);if(!b)continue;const y=M[i],g=G[i],nul=Math.abs(g)<1,m=motDuMois(y),x=SIM.mois[i],L=faits(y);
  b.className='cm num '+(nul?'zero':cl(g));b.style.setProperty('--f',Math.round(10+Math.sqrt(Math.abs(g)/mx)*34)+'%');
  b.innerHTML=`<span class="m">${moisCourt(mo[i])}</span><b>${nul?W('0 €'):W(F?eu(g):seu(g))}</b><span class="p"><i></i>${f(eu(y.solde))}</span>${m?`<span class="tag${m[2]?' non':''}">${m[1]}</span>`:''}${x?'<i class="chg"></i>':''}`;
  b.setAttribute('aria-label',f(`${moisCourt(mo[i])}, mois ${i+1} : ${F?eu(g)+' pour toi':seu(g)}, compte propre ${eu(y.solde)}${L.length?', '+L.join(', ').toLowerCase():''}${x?', changé par toi':''}`))}
 if(mOuvert>=0&&M[mOuvert]&&$('ml'))detailMois(mOuvert);
 const c=Object.keys(SIM.mois).filter(i=>i<H).length;$('mefface').hidden=!c;$('mefface').textContent=c>1?`Effacer mes ${c} changements`:'Effacer mon changement';
}
const valM=(i,c)=>SIM.mois[i]&&SIM.mois[i][c]!==undefined?SIM.mois[i][c]:SIM[c];
const glisseM=(i,c,l,b,p)=>`<label class="curseur"><span>${l}</span><b class="num" id="vm-${c}"></b><input type="range" data-mr="${c}" min="0" max="${b}" step="${p}" value="${valM(i,c)}"></label>`;
const unMois=i=>`<div class="pm"><h4 id="mt"></h4><div class="duo num" id="md"></div><div class="lignes num" id="ml"></div><div class="change"><h4>Changer seulement ce mois</h4>${SIM.ftmo?glisseM(i,'part','Vers le compte propre',100,5):glisseM(i,'ajout','Tu ajoutes',3000,50)}${glisseM(i,'retrait','Tu retires de ses gains',100,5)}${SIM.ftmo?`<button class="inter" role="switch" id="perte" aria-checked="${!!(SIM.mois[i]&&SIM.mois[i].perte)}"><span>Et si je perdais mes comptes financés ce mois-ci ?</span><i></i></button>`:''}<button class="plus" id="mregle" ${SIM.mois[i]?'':'hidden'}>Revenir à la règle du plan</button></div></div>`;
function detailMois(i){
 const y=PL.r.M[i],F=SIM.ftmo,g=rapporte(i),l=(a,v,c='')=>v===null?'':DIV(a,v,c),q=(v,s='')=>Math.abs(v)<.5?null:s+eu(v),MOT={achat:e=>['Challenge acheté','−'+eu(e[3])],finance:()=>['Compte financé',''],verse:e=>['Versement',eu(e[3])],scale:e=>['Scaling','Passe à '+n(e[2])],perdu:e=>['Compte perdu',e[3]==='jour'?'Perte du jour':e[3]==='essai'?'Ton essai':'Perte totale'],rate:e=>['Challenge raté',e[3]==='jour'?'Perte du jour':'Perte totale']};
 // plusieurs fois la même chose dans le mois : une seule ligne, avec le total, et les comptes en petit
 const GR={achat:['challenges achetés',1,'−'],finance:['comptes financés'],verse:['versements',1,''],scale:['comptes en scaling'],perdu:['comptes perdus'],rate:['challenges ratés']},taille=e=>pz(e[2]/1000)+'k';
 const groupe=k=>{const E=y.ev.filter(e=>e[0]===k),mal=k==='perdu'||k==='rate';if(!E.length)return '';
  if(E.length===1){const e=E[0],[a,b]=MOT[k](e);return l(`${a}, compte ${e[1]+1}${k==='scale'?'':` (${taille(e)})`}`,b,mal?'perte':'')}
  const [nom,som,sg0]=GR[k],T=k==='scale'?'Ils passent à '+E.map(taille).join(', '):k==='perdu'||k==='rate'?[...new Set(E.map(e=>MOT[k](e)[1]))].join(', '):E.map(taille).join(', ');
  return `<div class="ligne"><span>${E.length} ${nom}<small>${f(T)}</small></span><b class="val ${mal?'perte':''}">${som?W(sg0+eu(E.reduce((x,e)=>x+e[3],0))):''}</b></div>`};
 $('mt').textContent=f(`Mois ${i+1}, comme ${histo(lesMois()[i])}`);
 $('md').innerHTML=`<div><span>${PT('gainb')}${F?'Pour toi':'Ce mois-ci'}</span><b class="${Math.abs(g)<1?'doux':cl(g)}">${W(F||Math.abs(g)<1?eu(g):seu(g))}</b></div><div><span>${PT('propreb')}Compte propre</span><b>${W(eu(y.solde))}</b></div>`;
 $('ml').innerHTML=['perdu','rate','achat','finance','verse','scale'].map(groupe).join('')+(y.moi>=.5&&y.retrait>=.5?l('Pour toi, des versements',q(y.moi)):'')+l('Vers ton compte propre',q(y.propre))+l('Tu ajoutes',q(y.ajout))+l(F?'Pour toi, retiré du compte propre':'Retiré, pour toi',q(y.retrait))+l('Réserve à la fin du mois',F?eu(y.caisse):null);
 for(const [c,t] of [['part',v=>v+' %, toi '+(100-v)+' %'],['retrait',v=>v?v+' %':'Rien'],['ajout',v=>v?eu(v):'Rien']])if($('vm-'+c))$('vm-'+c).textContent=f(t(valM(i,c)));
 $('mregle').hidden=!SIM.mois[i];
}
function noteMois(i,c,v){const x={...(SIM.mois[i]||{})};if(v===undefined)delete x[c];else x[c]=v;SIM.mois={...SIM.mois,[i]:x};if(!Object.keys(x).length)delete SIM.mois[i]}
function ouvreMois(i,voir){mOuvert=mOuvert===i&&!voir?-1:i;barres();majMois();const b=document.querySelector(`[data-mo="${i}"]`);if(b){b.focus({preventScroll:true});if(voir)b.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}}
function clicPlan(b){
 if(b.id==='parler')AP.discussion.montre();
 else if(b.id==='hasard'){ref=null;cle='';neuf=true;mOuvert=-1;if(SIM.melange)SIM.graine=1+Math.floor(Math.random()*1e6);else{let d;do d=Math.floor(Math.random()*MS.length);while(d===SIM.dep);SIM.dep=d;const s=document.querySelector('[data-r=dep]');if(s)s.value=d}calculePlan()}
 else if(b.dataset.o){const c=b.dataset.o;changer(c);SIM[c]=SIM[c]?0:1;b.setAttribute('aria-checked',!!SIM[c]);if($('b-res'))$('b-res').hidden=!(SIM.rachat||SIM.nouveaux);calculePlan()}
 else if(b.dataset.mo)ouvreMois(+b.dataset.mo);
 else if(b.dataset.an){const a=+b.dataset.an;if(anOuverts.has(a)){anOuverts.delete(a);if(Math.floor(mOuvert/12)===a){mOuvert=-1;barres()}}else anOuverts.add(a);majMois();document.querySelector(`[data-an="${a}"]`).focus({preventScroll:true})}
 else if(b.dataset.pli){const c=b.dataset.pli;plis[c]=!plis[c];b.setAttribute('aria-expanded',plis[c]);$('pl-'+c).hidden=!plis[c]}
 else if(b.id==='perte'){changer('perte'+mOuvert);const v=b.getAttribute('aria-checked')!=='true';noteMois(mOuvert,'perte',v||undefined);b.setAttribute('aria-checked',v);calculePlan()}
 else if(b.id==='mregle'||b.id==='mefface'){changer(b.id);if(b.id==='mregle')SIM.mois=Object.fromEntries(Object.entries(SIM.mois).filter(([i])=>+i!==mOuvert));else SIM.mois={};cleListe='';calculePlan();const x=document.querySelector(`[data-mo="${Math.max(0,mOuvert)}"]`);if(x)x.focus({preventScroll:true})}
 else return false;
 return true;
}
function glissePlan(x){
 if(x.dataset.mr){const c=x.dataset.mr;changer(c+mOuvert);noteMois(mOuvert,c,+x.value===SIM[c]?undefined:+x.value);calculePlan();return true}
 const c=x.dataset.r;if(SIM.mode!=='plan'||!c)return false;
 if(c==='capital'&&!(+x.value>=500&&+x.value<=1e6))return true;
 changer(c);if(c==='dt'){const [d,t]=x.value.split('-');SIM.depart=d;SIM.taille=+t}else SIM[c]=c==='g'?x.value:+x.value;etiq();calculePlan();return true;
}
Object.assign(AP.simu,{SIM,PL:()=>PL,simuler,calcule,changer,etiq,lit,clicPlan,glissePlan,lireMois,ouvreMois,
 choisir(c,v){changer(c);SIM[c]=v;if(c==='duree'){anOuverts=new Set([0]);mOuvert=-1}if(['g','seuil','div'].includes(c))calcule();else simuler()},
 // on change de compte : le simulateur repart de sa taille
 repart(x){Object.assign(SIM,x);ref=null;cle='';mOuvert=-1},
 // une proposition de l'agent : elle change plusieurs réglages d'un coup, et rend ceux d'avant pour pouvoir annuler
 applique(o,c){
  const avant={};for(const k in o)avant[k]=SIM[k];
  ref=RESET.some(k=>k in o&&o[k]!==SIM[k])?null:jouerPlan(SP({risque:SIM.risque}));cle=c;
  if('duree' in o&&o.duree!==SIM.duree){anOuverts=new Set([0]);mOuvert=-1}
  Object.assign(SIM,o,{mode:'plan'});return avant;
 },
 // les mêmes calculs, pour la discussion
 moteur:{PRIX,GESTION,melange,suite,avec,jouer,chemin,rangTirage,histo,faits,eu,seu,rond,pz}});
})();
