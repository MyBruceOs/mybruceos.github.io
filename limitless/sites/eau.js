// Une photo dont l'eau bouge vraiment : ondes calmes, ronds sous le pointeur, reflets.
// La photo reste dans la page : sans WebGL, sans JavaScript ou en mouvement réduit, on la voit telle quelle.
const SOMMET = 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const TETE = `precision highp float;varying vec2 p;
uniform sampler2D uImg,uMsk,uTxt;uniform vec4 uCov;uniform float uT,uHor,uAsp,uEntree,uMonte,uL,uW,uJour,uCalme;uniform vec4 uG[10];
float al(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float br(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(al(i),al(i+vec2(1,0)),f.x),mix(al(i+vec2(0,1)),al(i+vec2(1,1)),f.x),f.y);}
vec2 plan(vec2 uv){float d=max(uv.y-uHor,.004);return vec2((uv.x-.5)*uAsp/d,1.6/d);}
vec2 pente(vec2 uv,float force){
  float d=uv.y-uHor;vec2 q=plan(uv),s=vec2(0.);float loin=smoothstep(.02,.22,d);
  s+=vec2(cos(q.x*1.7+q.y*.9+uT*.7),cos(q.y*2.3-q.x*.6+uT*.9))*.30;
  s+=vec2(cos(q.x*3.9-q.y*2.1-uT*1.1),cos(q.y*4.7+q.x*1.3+uT*1.25))*.16*loin;
  s+=(vec2(br(q*2.6+uT*.35),br(q*2.6-uT*.3+9.))-.5)*.9*loin;
  s*=force;
  for(int i=0;i<10;i++){vec4 g=uG[i];if(g.w<=0.)continue;
    vec2 e=q-g.xy;float r=length(e),f=r-g.z*1.5;float w=cos(f*7.)*exp(-f*f*2.6)*exp(-g.z*.85)*g.w;s+=e/max(r,.05)*w*loin;}
  return s;}
`;
const AUBE = TETE + `
void main(){
  vec2 uv=p*uCov.xy+uCov.zw;vec4 m=texture2D(uMsk,uv);float d=uv.y-uHor;
  vec2 s=m.r>.01?pente(uv,uCalme):vec2(0.);
  vec2 dec=vec2(s.x*.010,s.y*.016)*smoothstep(0.,.3,d)*m.r;
  vec2 uw=uv+dec;uw.y=max(uw.y,min(uv.y,uHor+.012));
  vec3 c=texture2D(uImg,uw).rgb;
  vec3 encre=vec3(.055,.135,.115);
  // le titre, debout derrière la maison
  float a=texture2D(uTxt,p+vec2(0.,-uMonte)).a*m.g;
  c=mix(c,c*encre*1.9+encre*.55,a*.96);
  // son reflet, dans l'eau
  if(m.r>.01){vec2 pw=(uw-uCov.zw)/uCov.xy;float hs=(uHor-uCov.w)/uCov.y;vec2 pm=vec2(pw.x+dec.x*2.,2.*hs-pw.y+dec.y*3.);
    float b=texture2D(uTxt,pm+vec2(0.,-uMonte)).a*texture2D(uMsk,uw).b;
    c=mix(c,c*vec3(.30,.44,.40),b*.86);
    c+=vec3(.62,.70,.64)*max(0.,s.y+s.x*.4-.42)*.10*m.r*smoothstep(.02,.2,d);}
  // brume au ras de l'eau, puis le jour qui monte
  float br1=br(vec2(p.x*3.+uT*.03,p.y*9.))*.6+br(vec2(p.x*7.-uT*.05,p.y*20.))*.4;
  float hb=(uv.y-uHor-.012)/.055,bande=exp(-hb*hb);c=mix(c,vec3(.66,.71,.68),bande*br1*.34);
  float j=uEntree;c*=mix(vec3(.30,.37,.42),vec3(1.05,1.03,.99),j);c+=vec3(.05,.032,.0)*smoothstep(.45,1.,p.x)*(1.-p.y)*j;
  gl_FragColor=vec4(c,1.);}`;
const NUIT = TETE + `
void main(){
  vec2 uv=p*uCov.xy+uCov.zw;vec4 m=texture2D(uMsk,uv);float d=uv.y-uHor,bleu=m.r*step(uv.y,uHor);m.r*=step(uHor,uv.y);
  vec2 s=m.r>.01?pente(uv,uCalme):vec2(0.);
  vec2 dec=vec2(s.x*.0075,s.y*.0085)*smoothstep(.02,.4,d)*m.r;
  vec3 c=texture2D(uImg,uv+dec).rgb;
  // la lumière du bassin et celle de la fenêtre se règlent séparément
  vec4 mm=texture2D(uMsk,uv+dec);float g=mm.g,w=mm.b;
  vec3 eteint=c*vec3(.10,.15,.24)+vec3(.006,.012,.024)*m.r;
  float l=pow(uL,1.25);vec3 lit=c*mix(vec3(1.0,.80,.62),vec3(1.10,1.06,1.0),l);
  vec2 q=plan(uv)*vec2(1.5,1.1);float ca=pow(1.-abs(2.*br(q*1.2+vec2(uT*.22,-uT*.16)+br(q*.9-uT*.12)*1.3)-1.),5.);
  lit+=c*vec3(1.3,1.2,.95)*ca*m.r*.75*smoothstep(.02,.2,d);
  c=mix(c,mix(eteint,lit,l*1.12),g);
  c=mix(c,mix(c*vec3(.16,.2,.3),c,uW),w);
  // le ciel et le jardin entre chien et loup
  float h0=uHor-.035;vec3 bas=vec3(.93,.56,.38),mil=vec3(.60,.38,.50),haut=vec3(.13,.19,.40);
  float y=clamp((h0-uv.y)/h0,0.,1.);vec3 soir=mix(mix(bas,mil,smoothstep(0.,.32,y)),haut,smoothstep(.18,1.,y));
  float sx=(uv.x-.66)/.3;soir+=vec3(.10,.045,.0)*exp(-sx*sx)*(1.-y);soir*=.82+.18*br(vec2(uv.x*3.+uT*.01,uv.y*16.));
  vec3 leve=pow(max(c,0.),vec3(.56))*vec3(.74,.70,.84);
  vec3 cj=mix(c,leve,(1.-g*l)*(1.-w*uW*.55)*.92);cj=mix(cj,soir,bleu*(1.-exp(-3.*uJour)));
  if(m.r>.01){float yr=clamp((uv.y-uHor-.09)/.62+s.y*.09,0.,1.);vec3 rf=mix(mix(bas,mil,smoothstep(0.,.3,yr)),haut,smoothstep(.2,1.,yr));cj=mix(cj,cj*.6+rf*.44,m.r*(1.-l*.78));}
  c=mix(c,cj,uJour);float lum=dot(c,vec3(.3,.59,.11));
  // étoiles
  vec2 e=uv*vec2(uAsp,1.)*150.;float n=al(floor(e));vec2 f=fract(e)-.5;float st=step(.9925,n)*smoothstep(.16,.0,length(f+(vec2(al(floor(e)+3.),al(floor(e)+7.))-.5)*.6));
  c+=vec3(.8,.86,1.)*st*(.45+.4*sin(uT*1.4+n*90.))*bleu*smoothstep(.40,.05,uv.y)*(1.-uJour)*step(lum,.2);
  c*=mix(.12,1.,uEntree);
  gl_FragColor=vec4(c,1.);}`;

const image = (src) => new Promise((ok, non) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = non; i.src = src; });

export async function eau(o) {
  const { toile, scene, genre } = o, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = toile.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, genre === 'nuit' ? NUIT : AUBE]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(h)); return null; }
    gl.attachShader(pr, h);
  }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uImg', 'uMsk', 'uTxt', 'uCov', 'uT', 'uHor', 'uAsp', 'uEntree', 'uMonte', 'uL', 'uW', 'uJour', 'uCalme', 'uG']) U[n] = gl.getUniformLocation(pr, n);
  // deux cadrages : l'image et le masque suivent le format, même si l'on tourne l'appareil en cours de visite
  const debout = () => scene.clientWidth / scene.clientHeight < 1;
  const cadrage = (e) => (e ? o.etroit : o.large), charge = (e) => Promise.all([image(cadrage(e).image), image(cadrage(e).masque)]);
  let etroit = debout(), v = cadrage(etroit), asp;
  const [paire] = await Promise.all([charge(etroit), o.titre ? document.fonts.load(o.titre.police.replace('$', '100px'), o.titre.texte) : 0]);
  const tex = (n) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return t;
  };
  const ti = [tex(0), tex(1)], tt = tex(2);
  gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uMsk, 1); gl.uniform1i(U.uTxt, 2);
  const poser = (p) => {
    p.forEach((s, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, ti[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); });
    asp = p[0].naturalWidth / p[0].naturalHeight; gl.uniform1f(U.uHor, v.horizon); gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uCalme, v.calme ?? 1);
  };
  poser(paire);
  const etat = { entree: calme ? 1 : 0, monte: 0, l: 1, w: 1, jour: 0, ...(o.etat || {}) };
  let cov = [1, 1, 0, 0], echelle = Math.min(devicePixelRatio || 1, etroit ? 1.75 : 1.5), W = 0, H = 0;

  function taille() {
    const w = scene.clientWidth, h = scene.clientHeight; if (!w || !h) return; W = w; H = h;
    toile.width = Math.round(w * echelle); toile.height = Math.round(h * echelle); gl.viewport(0, 0, toile.width, toile.height);
    const r = w / h; let sx = 1, sy = 1; if (r > asp) sy = asp / r; else sx = r / asp;
    cov = [sx, sy, (1 - sx) * v.cadre[0], (1 - sy) * v.cadre[1]]; gl.uniform4fv(U.uCov, cov);
    if (o.titre) {
      const c = document.createElement('canvas'), k = Math.min(1, 2048 / toile.width), nom = o.titre.texte; c.width = toile.width * k; c.height = toile.height * k;
      const x = c.getContext('2d'), m = o.titre.marge(w) * echelle * k; x.font = o.titre.police.replace('$', '100px'); if ('letterSpacing' in x) x.letterSpacing = '-3.5px';
      const b = x.measureText(nom), larg = b.actualBoundingBoxRight + b.actualBoundingBoxLeft, pied = (v.pied - cov[3]) / cov[1] * c.height;
      // la largeur commande, sauf si l'accent devait sortir par le haut
      const plein = c.width - 2 * m, corps = Math.min(100 * plein / larg, 100 * (pied - 18 * echelle * k) / b.actualBoundingBoxAscent);
      // plus petit, le nom prend un peu d'air pour rester calé d'une marge à l'autre
      const air = Math.min(.065, (plein / corps - larg / 100) / (nom.length - 1)) - .035;
      x.font = o.titre.police.replace('$', corps + 'px'); if ('letterSpacing' in x) x.letterSpacing = (air * corps) + 'px';
      const g = x.measureText(nom).actualBoundingBoxLeft; x.fillStyle = '#fff'; x.fillText(nom, m + g, pied);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    }
    peint(performance.now());
  }

  // ronds dans l'eau
  const G = new Float32Array(40); let ng = 0; const nes = new Float64Array(10);
  function goutte(px, py, force = 1) {
    const u = px * cov[0] + cov[2], w = py * cov[1] + cov[3], d = w - v.horizon; if (d < .02) return;
    const i = ng++ % 10; G[i * 4] = (u - .5) * asp / d; G[i * 4 + 1] = 1.6 / d; G[i * 4 + 3] = force; nes[i] = performance.now();
  }
  let dx = 0, dy = 0, dt = 0;
  if (!calme) scene.addEventListener('pointermove', (e) => {
    const r = toile.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, n = performance.now();
    if (n - dt < 110 || Math.hypot(x - dx, y - dy) < .018) return; dx = x; dy = y; dt = n; goutte(x, y, .55);
  }, { passive: true });
  if (!calme) scene.addEventListener('pointerdown', (e) => { const r = toile.getBoundingClientRect(); goutte((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 1.5); }, { passive: true });

  function peint(t) {
    if (!W) return;
    for (let i = 0; i < 10; i++) { const a = (t - nes[i]) / 1000; G[i * 4 + 2] = a; if (a > 5) G[i * 4 + 3] = 0; }
    gl.uniform1f(U.uT, calme ? 4 : t / 1000 % 3600); gl.uniform4fv(U.uG, G);
    gl.uniform1f(U.uEntree, etat.entree); gl.uniform1f(U.uMonte, etat.monte); gl.uniform1f(U.uL, etat.l); gl.uniform1f(U.uW, etat.w); gl.uniform1f(U.uJour, etat.jour);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // on ne calcule que si la scène est à l'écran, et on allège si l'appareil peine
  // (un allégement qui n'accélère rien est annulé : la cadence est alors plafonnée par l'appareil, pas par le calcul)
  let vu = false, id = 0, der = 0, lent = 0, n = 0, essai = 0, fige = false;
  function tour(t) {
    id = 0; if (!vu || document.hidden) return;
    const e = t - der; der = t;
    if (e < 200 && !fige && ++n > 12) {
      lent = lent * .94 + e * .06;
      if (n % 60 === 0) {
        if (essai && lent > essai * .8) { echelle /= .72; fige = true; taille(); }
        else if (lent > 27 && echelle > .95) { essai = lent; echelle *= .72; taille(); }
        else essai = 0;
      }
    }
    o.avant?.(etat, t); peint(t); id = requestAnimationFrame(tour);
  }
  const relance = () => { if (!calme && !id && vu && !document.hidden) { der = performance.now(); id = requestAnimationFrame(tour); } };
  new IntersectionObserver(([e]) => { vu = e.isIntersecting; relance(); }).observe(toile);
  document.addEventListener('visibilitychange', relance);
  new ResizeObserver(async () => {
    const e = debout();
    if (e !== etroit) {
      const p = await charge(e).catch(() => null); if (debout() !== e || e === etroit) return;
      if (p) { etroit = e; v = cadrage(e); poser(p); } taille();
    } else if (scene.clientWidth !== W || Math.abs(scene.clientHeight - H) > 90) taille();
  }).observe(scene);
  toile.addEventListener('webglcontextlost', () => { toile.remove(); o.perdu?.(); });
  taille();
  return { etat, goutte, peint: () => peint(performance.now()), calme };
}
