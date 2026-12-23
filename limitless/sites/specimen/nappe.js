// Une nappe d'eau s'ouvre au milieu de l'écran : on voit déjà la maison suivante à travers, puis l'eau se calme et l'image est nette.
// Sans WebGL, sans JavaScript ou en mouvement réduit, les trois planches se recouvrent comme avant.
const SOMMET = 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FOND = `precision highp float;varying vec2 p;
uniform sampler2D uA,uB;uniform vec4 uCa,uCb;uniform float uP,uT,uAsp,uV,uDa,uDb,uBas;
float ca(float x){return x*x;}
float al(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float br(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(al(i),al(i+vec2(1,0)),f.x),mix(al(i+vec2(0,1)),al(i+vec2(1,1)),f.x),f.y);}
float s2(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
// houle des bords : trois ondes lentes, qui s'aplatissent quand la nappe remplit l'écran
float houle(float x,float f){return sin(x*2.6+uT*.55+f)*.60+sin(x*4.9-uT*.7+f*2.3)*.27+sin(x*8.7+uT*1.15+f*.7)*.13;}
// bord haut et bord bas de la nappe : elle naît fine, prend du ventre, puis lâche les coins
vec2 bords(float x){
  float n=s2(0.,.14,uP),v=s2(.07,.76,uP),q=s2(.50,1.,uP),h=s2(.54,.985,uP),amp=(.040+uV*.05)*(1.-q*.7);
  float ventre=exp(-ca((x-.56*uAsp-.05*sin(uT*.3))/(max(uAsp,.95)*(.22+.34*v))));
  // les côtés remontent un instant avant de tomber, en retard sur le ventre : c'est ce qui fait liquide
  float elan=s2(.05,.24,uP)*(1.-s2(.26,.56,uP)),cote=1.-ventre;
  float milieu=.515+houle(x,0.)*amp-.062*elan*cote;
  float haut=milieu-.007*n-.09*v-h*.66;
  float bas=milieu+.007*n+v*(.05+.44*ventre)-.03*elan*cote*v+q*.66+(houle(x+.45,1.4)-houle(x,0.))*amp*v*1.1;
  return vec2(haut,mix(haut,bas,n));}
vec2 mi(vec2 u){return 1.-abs(1.-abs(u));}
vec3 ia(vec2 q){return texture2D(uA,mi((q+vec2(0.,uDa)-.5)*uCa.xy+uCa.zw)).rgb;}
vec3 ib(vec2 q){return texture2D(uB,mi((q+vec2(0.,uDb)-.5)*uCb.xy+uCb.zw)).rgb;}
vec3 bas(vec3 c){float k=s2(uBas,1.,p.y);return mix(c,vec3(.067,.133,.114),k*.78);}
void main(){
  vec3 c;
  if(uP<=.0005){gl_FragColor=vec4(bas(ia(p)),1.);return;}
  if(uP>=.9995){gl_FragColor=vec4(bas(ib(p)),1.);return;}
  float x=p.x*uAsp;vec2 b=bords(x);float e=.004;vec2 bg=bords(x-e),bd=bords(x+e);
  // distances aux bords corrigées de leur pente, pour un liseré d'épaisseur égale
  float ph=(bd.x-bg.x)/(2.*e),pb=(bd.y-bg.y)/(2.*e);
  float dh=(p.y-b.x)/sqrt(1.+ph*ph),db=(b.y-p.y)/sqrt(1.+pb*pb);
  float d=min(dh,db),ep=b.y-b.x;
  float px=1.3/900.;
  // dehors : la maison qu'on quitte, avec l'ombre portée de la nappe
  vec3 dehors=bas(ia(p));float om=exp(-max(-db,0.)*16.)*step(p.y,1.)*step(b.y,p.y);dehors*=1.-.34*om*s2(.02,.3,uP);
  if(d<-px*2.){gl_FragColor=vec4(dehors,1.);return;}
  // dedans : une lame d'eau bombée au bord, plate au centre
  float R=min(.060,ep*.5),u=clamp(d/max(R,.0005),0.,1.),pen=(1.-u)*(1.-u);
  vec2 nb=dh<db?normalize(vec2(-ph,1.)):normalize(vec2(pb,-1.));   // vers l'intérieur
  float calme=1.-s2(.40,.985,uP);
  vec2 q=vec2(x*2.1,p.y*5.2),e2=vec2(.12,0.);
  #define ON(z) (br(z+uT*vec2(.30,.18))*.72+br(z*2.3-uT*vec2(.22,.34)+5.)*.18)
  float o0=ON(q);vec2 on=vec2(ON(q+e2.xy)-o0,ON(q+e2.yx)-o0)/.12;
  vec2 pousse=vec2(1./uAsp,1.);
  // réfraction : la houle déplace l'image, le bord la comprime
  vec2 dec=on*pousse*(.040*calme+.004)-nb*pousse*pen*R*.30;
  vec2 v=p+dec;
  vec3 r=vec3(ib(v+dec*.006).r,ib(v).g,ib(v-dec*.007).b);
  // l'eau : dense et sombre quand la nappe est fine, puis de plus en plus claire
  // elle s'éclaircit par le milieu ; les bords restent verts en dernier
  float trou=1.-s2(-.42,0.,length(vec2((x-.56*uAsp)/max(uAsp,.95),(p.y-.54)*.8))-1.12*s2(.26,.90,uP));
  float dense=mix(2.15,0.,s2(.14,.96,uP))*(.74+.26*u)*(1.-.62*trou);
  r=r*exp(-vec3(1.05,.66,.70)*dense)+vec3(.010,.030,.026)*(1.-exp(-dense*1.4));
  // reflet du ciel sur la houle, rasant en haut de nappe
  float pente=on.y+on.x*.4,rf=s2(.35,1.5,pente)*.34*(1.-.55*p.y);
  vec3 ciel=texture2D(uA,mi((vec2(p.x+on.x*.03,.05+.03*on.y+uDa)-.5)*uCa.xy+uCa.zw),5.).rgb*vec3(.93,.98,.99);
  r=mix(r,ciel,rf*calme);
  // le bord : l'eau y renvoie la maison qu'on quitte, retournée, avec un trait sombre et un filet de jour
  float f=s2(1.,.90,uP),fr=pow(1.-u,2.6);
  vec3 dos=ia(clamp(p-nb*pousse*(.05+.16*u),vec2(.01),vec2(.99)));
  r=mix(r,dos*vec3(.50,.60,.57),fr*.80*f);
  r*=1.-.62*f*(1.-s2(0.,.10,u));
  float fil=exp(-ca((u-.17)/.055))*(dh<db?.62:.34)+exp(-ca((u-.50)/.09))*(dh<db?.05:.13);
  fil*=s2(.004,.016,R);
  r+=vec3(.94,.98,.95)*fil*f*(.55+.45*sin(x*2.3+uT*.4+1.));
  r=mix(r,bas(r),s2(.55,.95,uP));
  c=mix(dehors,r,s2(-px,px,d));
  gl_FragColor=vec4(c,1.);}`;

const image = (src) => new Promise((ok, non) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = non; i.src = src; });
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (x) => { x = borner(x); return x * x * (3 - 2 * x); };
// en hauteurs d'écran : on regarde une maison, la nappe passe, on regarde la suivante
const POSE = .4, PASSE = 1.15, ENTRE = .5, COURSE = POSE * 2 + PASSE * 2 + ENTRE;

export async function nappe(suite) {
  const cadre = suite.querySelector('.cadre'), toile = suite.querySelector('canvas'), maisons = [...suite.querySelectorAll('li')];
  const opt = { antialias: false, alpha: false, powerPreference: 'low-power' };
  const gl2 = toile.getContext('webgl2', opt), gl = gl2 || toile.getContext('webgl', opt);
  if (!gl) return false;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, FOND]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(h)); return false; }
    gl.attachShader(pr, h);
  }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uA', 'uB', 'uCa', 'uCb', 'uP', 'uT', 'uAsp', 'uV', 'uDa', 'uDb', 'uBas']) U[n] = gl.getUniformLocation(pr, n);
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);

  const debout = () => innerWidth <= innerHeight, large = () => innerWidth * Math.min(devicePixelRatio || 1, 2) > 1750;
  const source = (m) => debout() ? m.querySelector('source').getAttribute('srcset') : large() ? m.querySelector('img').getAttribute('srcset').split(', ')[1].split(' ')[0] : m.querySelector('img').getAttribute('src');
  const pause = () => new Promise((r) => setTimeout(r, 30));
  const tx = maisons.map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; });
  const prop = []; let format = null;
  async function charger() {
    format = debout(); const im = await Promise.all(maisons.map((m) => image(source(m)).then(async (i) => { await i.decode?.().catch(() => {}); return i; })));
    for (let n = 0; n < im.length; n++) { await pause(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx[n]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im[n]); if (gl2) gl.generateMipmap(gl.TEXTURE_2D); prop[n] = im[n].naturalWidth / im[n].naturalHeight; }
  }
  await charger();

  let W = 0, H = 0, C = 1, k = 1;   // C : course du défilement en pixels ; k : part de définition gardée quand l'appareil peine
  function taille() {
    W = cadre.clientWidth; H = cadre.clientHeight; C = suite.clientHeight - H;
    const d = Math.min(devicePixelRatio || 1, 2), e = Math.min(d, Math.max(1, d * k), Math.sqrt(3.4e6 / (W * H)));
    toile.width = Math.round(W * e); toile.height = Math.round(H * e); gl.viewport(0, 0, toile.width, toile.height); gl.uniform1f(U.uAsp, W / H); gl.uniform1f(U.uBas, (W < 760 ? .42 : .52) * maisons[0].clientHeight / H);
  }
  // l'image couvre l'écran avec 9 % de réserve, pour glisser sans montrer son bord
  const couvre = (a) => { const r = W / H, z = 1.09; return r > a ? [1 / z, a / r / z, .5, .5] : [r / a / z, 1 / z, .5, .5]; };
  const etape = (y) => {   // position dans la suite, en hauteurs d'écran, vers « maison + avancement de la nappe »
    let n = 0; y -= POSE; while (n < maisons.length - 2 && y > PASSE + ENTRE) { y -= PASSE + ENTRE; n++; }
    return [n, borner(y / PASSE)];
  };
  const milieu = (n) => n * (PASSE + ENTRE) + (n ? -ENTRE / 2 + POSE : 0);   // là où l'on est posé sur la maison n

  let y = null, vite = 0, id = 0, der = 0, vu = false, lent = 0, nb = 0;
  const lire = () => borner(-suite.getBoundingClientRect().top / C) * COURSE;
  function dessiner(t) {
    const [n, p] = etape(y);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx[n]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx[n + 1]);
    gl.uniform4fv(U.uCa, couvre(prop[n])); gl.uniform4fv(U.uCb, couvre(prop[n + 1]));
    gl.uniform1f(U.uP, p); gl.uniform1f(U.uT, t / 1000 % 3600); gl.uniform1f(U.uV, Math.min(1, Math.abs(vite) * .35));
    gl.uniform1f(U.uDa, borner((y - milieu(n)) * .030, -.04, .04)); gl.uniform1f(U.uDb, borner((y - milieu(n + 1)) * .030, -.04, .04));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // le nom de la maison devient net quand l'eau se calme, et son plan se trace
    maisons.forEach((m, i) => {
      const a = i < n || i > n + 1 ? 0 : i === n ? 1 - doux((p - .30) / .20) : doux((p - .80) / .18), l = i === n + 1 ? doux((p - .82) / .16) : 1;
      if (m.a === a && m.l === l) return; m.a = a; m.l = l; const b = m.lastElementChild; b.style.opacity = a;
      b.style.filter = a && a < 1 && i > n ? `blur(${((1 - a) * 12).toFixed(1)}px)` : '';
      m.querySelector('.plan svg').style.clipPath = l < 1 ? `inset(-4px ${((1 - l) * 100).toFixed(2)}% -12px -4px)` : 'none';
    });
    return p > 0 && p < 1;
  }
  function tour(t) {
    id = 0; if (!vu || document.hidden) return;
    const dt = Math.min(64, t - der || 16), but = lire(); der = t; if (y === null) y = but;
    const av = y; y += (but - y) * (1 - Math.exp(-dt / 90)); if (Math.abs(but - y) < .0006) y = but; vite += ((y - av) / dt * 1000 - vite) * .12;
    const bouge = dessiner(t);
    if (bouge && nb++ > 4) { lent = lent * .9 + dt * .1; if (nb > 30 && lent > 40 && toile.width > W) { k *= .75; nb = 0; lent = 16; taille(); dessiner(t); } }
    if (bouge || y !== but || Math.abs(vite) > .01) id = requestAnimationFrame(tour);
  }
  const reveil = () => { if (!id && vu) { der = performance.now(); id = requestAnimationFrame(tour); } };
  // photos arrivées en cours de route : on attend une maison bien posée, ou d'être sorti, pour que l'échange ne se voie pas
  const pose = () => { const b = suite.getBoundingClientRect(), e = -b.top / maisons[0].clientHeight; return e < POSE || b.bottom < 0 || Math.abs(e % (PASSE + ENTRE + .15) - .1) < .15; };
  if (!pose()) await new Promise((ok) => { const f = () => { if (pose()) { removeEventListener('scroll', f); ok(); } }; addEventListener('scroll', f, { passive: true }); });
  suite.classList.add('vive'); taille(); y = lire(); dessiner(performance.now());
  const oeil = new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu) { y = null; reveil(); } }, { rootMargin: '20%' }); oeil.observe(suite);
  addEventListener('scroll', reveil, { passive: true }); document.addEventListener('visibilitychange', reveil);
  const regard = new ResizeObserver(async () => {
    if (cadre.clientWidth === W && cadre.clientHeight === H) return;
    const garde = vu && y > 0 && y < COURSE ? y : null; taille();
    if (garde !== null) scrollTo({ top: scrollY + suite.getBoundingClientRect().top + garde / COURSE * C, behavior: 'instant' });
    y = lire(); dessiner(performance.now()); reveil();
    if (debout() !== format) { await charger().catch(() => {}); dessiner(performance.now()); }
  });
  regard.observe(cadre);
  // contexte perdu ou mouvement réduit demandé en route : on rend les trois planches d'origine
  const quitter = () => { vu = false; oeil.disconnect(); regard.disconnect(); suite.classList.remove('vive'); maisons.forEach((m) => { m.lastElementChild.removeAttribute('style'); m.querySelector('.plan svg').removeAttribute('style'); }); };
  toile.addEventListener('webglcontextlost', quitter);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { if (e.matches) quitter(); });
  return true;
}
