// Le tracé en vrai volume : on tire un coin, le trou se creuse, l'eau monte, les camions de terre arrivent.
import * as T from '../../assets/lib/three-leger.js';
const ROUGE = '#d3211a', FOND = 1.5, CAMION = 15;
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), douce = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, sortie = (x) => 1 - Math.pow(1 - borne(x, 0, 1), 3);
export const camions = (L, l) => Math.ceil(L * l * 1.55 * 1.3 / CAMION);

// bureau : la même maquette vue de plus loin, posée sur le bureau de Julie (bureau.js). avance() dit alors où en est le recul.
export function trace3d({ toile, scene, etat, change, indice, bureau, avance }) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let r; try { r = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: false, powerPreference: 'low-power' }); } catch { return null; }
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(bureau ? '#ffffff' : ROUGE);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 200);
  const sol_ = new T.HemisphereLight('#ffffff', bureau ? '#ffb0a4' : '#ff6a55', 1.55), sun = new T.DirectionalLight('#fff4e2', 2.5); sun.position.set(-13, 20, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -22, right: 26, top: 20, bottom: -18, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; S.add(sol_, sun);
  const ombre = (m, c = true, d = true) => { m.castShadow = c; m.receiveShadow = d; return m; };

  // le sol : du rouge pur, percé au bassin, quadrillé au mètre, qui ne prend que les ombres
  const uB = { value: new T.Vector2(4, 2) }, uT = { value: 0 }, uQ = { value: 1 };
  const matSol = new T.ShadowMaterial({ transparent: false });
  matSol.onBeforeCompile = (s) => {
    s.uniforms.uB = uB; s.uniforms.uQ = uQ;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vM;\nvoid main() {\n vM=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vM;uniform vec2 uB;uniform float uQ;\nvoid main() {\n if(abs(vM.x)<uB.x+.06&&abs(vM.z)<uB.y+.06)discard;')
      .replace(/gl_FragColor = vec4\( color, opacity \* \( 1\.0 - getShadowMask\(\) \) \);/, `vec3 ro=vec3(.651,.0152,.0103);vec2 g=abs(fract(vM.xz-.5)-.5)/fwidth(vM.xz);float t=1.-min(min(g.x,g.y),1.);float loin=${bureau ? '1.' : 'smoothstep(26.,7.,length(vM.xz))'};ro=mix(ro,ro*.66,t*loin*uQ);gl_FragColor=vec4(mix(ro*.40,ro,getShadowMask()),1.);`);
  };
  const sol = ombre(new T.Mesh(new T.PlaneGeometry(240, 240), matSol), false); sol.rotation.x = -Math.PI / 2; S.add(sol);
  const table = bureau?.({ T, S, sun, sol, ombre }) || null;

  // le bassin : cuve blanche, marches, margelles, eau
  const blanc = new T.MeshLambertMaterial({ color: '#f4f6f5' }), pierre = new T.MeshLambertMaterial({ color: '#ffffff' }), bas = new T.Group(); S.add(bas);
  const uN = { value: 0 }, uG = { value: Array.from({ length: 6 }, () => new T.Vector3(0, 0, -99)) };
  const cuve = blanc.clone(); cuve.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT, uN });
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vM;\nvoid main() {\n vM=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vM;uniform float uT,uN;
float reflets(vec2 q,float t){q+=1.1*sin(q.yx*.31+vec2(0.,2.));vec2 i=q;float c=1.;for(int n=1;n<6;n++){float h=t*(1.-3.5/float(n));i=q+vec2(cos(h-i.x)+sin(h+i.y),sin(h-i.y)+cos(h+i.x));c+=1./length(1.25/vec2(sin(i.x+h),cos(i.y+h)));}return pow(abs(1.17-pow(c/5.,1.4)),8.);}
void main() {`).replace('#include <opaque_fragment>', `float sous=uN-vM.y;if(sous>0.){float a=reflets(vM.xz*2.1+vM.y*.9,uT*.6);outgoingLight*=mix(vec3(1.),vec3(.17,.75,.87),.66+.26*smoothstep(0.,1.5,sous));outgoingLight+=vec3(.80,1.,.96)*a*.85*(.35+.65*dot(outgoingLight,vec3(.4)));}
#include <opaque_fragment>`);
  };
  const murs = [0, 1, 2, 3].map(() => { const m = ombre(new T.Mesh(new T.BoxGeometry(1, 1, 1), cuve)); bas.add(m); return m; }), dalle = ombre(new T.Mesh(new T.BoxGeometry(1, .2, 1), cuve), false); bas.add(dalle);
  const marches = [0, 1, 2].map(() => { const m = ombre(new T.Mesh(new T.BoxGeometry(1, 1, 1), cuve)); bas.add(m); return m; });
  const marg = [0, 1, 2, 3].map(() => { const m = ombre(new T.Mesh(new T.BoxGeometry(1, 1, 1), pierre)); S.add(m); return m; });
  const matEau = new T.ShaderMaterial({
    transparent: true, uniforms: { uT, uG, uO: { value: 0 } },
    vertexShader: 'varying vec3 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);vM=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vM;uniform float uT,uO;uniform vec3 uG[6];
void main(){vec2 q=vM.xz;vec2 s=vec2(cos(q.x*2.1+q.y*1.2+uT*1.1),cos(q.y*2.7-q.x*.8+uT*1.3))*.05+vec2(cos(q.x*5.3-uT*1.7),cos(q.y*4.7+q.x*2.+uT*1.5))*.025;
for(int i=0;i<6;i++){vec3 g=uG[i];float a=uT-g.z;if(a<0.||a>4.)continue;vec2 e=q-g.xy;float d=length(e),f=d-a*1.9;s+=e/max(d,.05)*cos(f*6.)*exp(-f*f*2.)*exp(-a*1.1)*.34;}
vec3 n=normalize(vec3(s.x,1.,s.y)),v=normalize(cameraPosition-vM),l=normalize(vec3(-13.,20.,7.));float fr=.04+.62*pow(1.-max(dot(n,v),0.),3.);
float sp=pow(max(dot(n,normalize(l+v)),0.),190.);vec3 c=mix(vec3(.10,.62,.74),vec3(.93,.98,1.),fr*1.3);gl_FragColor=vec4(c+sp*.9,(.30+fr*.7+sp)*uO);
#include <colorspace_fragment>
}` });
  const eau = new T.Mesh(new T.PlaneGeometry(1, 1), matEau); eau.rotation.x = -Math.PI / 2; S.add(eau);

  // le trait de bombe blanche, tremblé comme sur un vrai chantier
  const matTrait = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uB, uP: { value: 0 }, uE: { value: .42 }, uO: { value: 1 } },
    vertexShader: 'varying vec2 vQ;void main(){vec4 w=modelMatrix*vec4(position,1.);vQ=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 vQ;uniform vec2 uB;uniform float uP,uE,uO;float al(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float br(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(al(i),al(i+vec2(1,0)),f.x),mix(al(i+vec2(0,1)),al(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 b=uB+uE,q=vQ;vec2 d=abs(q)-b;float e=abs(length(max(d,0.))+min(max(d.x,d.y),0.))+(br(q*2.3)-.5)*.05;
float per=4.*(b.x+b.y),s;if(abs(d.y)<abs(d.x)?true:false)s=q.y>0.?(b.x-q.x):(2.*b.x+2.*b.y+q.x+b.x);else s=q.x<0.?(2.*b.x+b.y-q.y):(4.*b.x+2.*b.y+q.y+b.y);
float a=smoothstep(.085,.035,e)*(.72+.28*br(q*26.))+smoothstep(.2,.05,e)*step(.80,al(floor(q*42.)))*.55;gl_FragColor=vec4(1.,1.,1.,a*step(s/per,uP)*uO);}` });
  const trait = new T.Mesh(new T.PlaneGeometry(40, 30), matTrait); trait.rotation.x = -Math.PI / 2; trait.position.y = .012; S.add(trait);

  // la cote, peinte au sol
  const c2 = document.createElement('canvas'); c2.width = 2048; c2.height = 384; const x2 = c2.getContext('2d'), tx = new T.CanvasTexture(c2); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const cote = new T.Mesh(new T.PlaneGeometry(12, 2.25), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); cote.rotation.x = -Math.PI / 2; cote.position.y = .014; S.add(cote);
  const n = (x) => String(x).replace('.', ','); let dit = '';
  function peindre() { const t = `${n(etat.L)} × ${n(etat.l)} m`; if (t === dit) return; dit = t; x2.clearRect(0, 0, 2048, 384); x2.fillStyle = '#fff'; x2.font = '900 360px Overpass, Arial'; if ('letterSpacing' in x2) x2.letterSpacing = '-12px'; x2.textBaseline = 'alphabetic'; x2.fillText(t, 0, 318); tx.needsUpdate = true; }

  // la poignée, au coin
  const poignee = new T.Group(), disque = new T.Mesh(new T.CylinderGeometry(.42, .42, .16, 40), new T.MeshLambertMaterial({ color: '#1a1a1a' })), anneau = new T.Mesh(new T.RingGeometry(.56, .68, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: T.DoubleSide }));
  ombre(disque); disque.position.y = .3; anneau.rotation.x = -Math.PI / 2; anneau.position.y = .4; poignee.add(disque, anneau); S.add(poignee);

  // les camions de terre, garés par rangs de cinq pour qu'on les voie tous
  const cab = new T.MeshLambertMaterial({ color: '#ffffff' }), noir = new T.MeshLambertMaterial({ color: '#1a1a1a' }), terre = new T.MeshLambertMaterial({ color: '#7c1710', flatShading: true }), vitre = new T.MeshLambertMaterial({ color: '#2c3438' });
  const boite = (g, m, w, h, d, x, y, z) => { const b = ombre(new T.Mesh(new T.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); g.add(b); return b; }, tas = new T.IcosahedronGeometry(1, 2); { const p = tas.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .13 * Math.sin(p.getX(i) * 9.1) * Math.cos(p.getZ(i) * 7.3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } tas.computeVertexNormals(); }
  const roue = new T.CylinderGeometry(.5, .5, .34, 28); roue.rotateZ(Math.PI / 2);
  const flotte = Array.from({ length: 9 }, (_, i) => {
    const g = new T.Group(); boite(g, noir, 1.5, .24, 7.1, 0, .72, 0); boite(g, cab, 2.3, 2.1, 1.7, 0, 1.9, 2.75); boite(g, vitre, 2.04, .86, .06, 0, 2.3, 3.62); boite(g, noir, 2.1, .3, .1, 0, .98, 3.62);
    boite(g, cab, 2.3, .16, 4.9, 0, 1.0, -.75); boite(g, cab, .12, 1.35, 4.9, -1.12, 1.7, -.75); boite(g, cab, .12, 1.35, 4.9, 1.12, 1.7, -.75); boite(g, cab, 2.3, 1.75, .12, 0, 1.9, 1.66); boite(g, cab, 2.3, 1.35, .12, 0, 1.7, -3.16);
    const t = ombre(new T.Mesh(tas, terre)); t.scale.set(1.02, .8, 2.3); t.position.set(0, 1.95, -.75); g.add(t);
    for (const z of [2.6, 1.15, -1.55, -2.75]) for (const x of [-.95, .95]) { const w = ombre(new T.Mesh(roue, noir)); w.position.set(x, .5, z); g.add(w); }
    g.scale.setScalar(.64); g.userData = { x: (i % 5) * 1.95 - .6, z: -7.6 - Math.floor(i / 5) * 5.4, p: 0 }; S.add(g); return g;
  });
  // deux arbres rouges, pour l'échelle
  const feuille = new T.MeshLambertMaterial({ color: '#b3150f', flatShading: true });
  for (const [x, z, k] of table ? table.arbres : [[12.6, -5.2, .8], [14.6, -1.6, .6]]) { const g = new T.Group(), tr = ombre(new T.Mesh(new T.CylinderGeometry(.12, .2, 2.2, 10), feuille)); tr.position.y = 1.1; g.add(tr); for (const [a, b, c, s] of [[0, 3.1, 0, 1.5], [.9, 2.6, .4, 1.05], [-.8, 2.7, -.3, 1.1], [.1, 3.9, -.4, 1.0]]) { const f = ombre(new T.Mesh(new T.IcosahedronGeometry(s, 1), feuille)); f.position.set(a, b, c); f.rotation.set(a, b, c); g.add(f); } g.position.set(x, 0, z); g.scale.setScalar(k); S.add(g); }

  // géométrie du moment
  const fait = calme || !!table; let L = etat.L, l = etat.l, creuse = fait ? 1 : 0, niveau = creuse;
  const pose = (m, w, h, d, x, y, z) => { m.scale.set(w, h, d); m.position.set(x, y, z); };
  function forme() {
    const a = L / 2, b = l / 2, f = Math.max(.02, FOND * creuse); uB.value.set(a, b); bas.visible = creuse > .004;
    const j = .05 * creuse, g = f + j, y0 = (j - f) / 2; pose(murs[0], .3, g, l + .6, -a - .15, y0, 0); pose(murs[1], .3, g, l + .6, a + .15, y0, 0); pose(murs[2], L, g, .3, 0, y0, -b - .15); pose(murs[3], L, g, .3, 0, y0, b + .15); dalle.scale.set(L + .6, 1, l + .6); dalle.position.y = -f - .1;
    marches.forEach((m, i) => { const h = f * (.26 * (3 - i)); pose(m, .34, h, l, -a + .17 + i * .34, -f + h / 2, 0); });
    const e = .1 * douce(creuse * 1.6 - .5), w = .42; marg.forEach((m) => { m.visible = e > .004; }); pose(marg[0], w, e, l + 2 * w, -a - w / 2, e / 2, 0); pose(marg[1], w, e, l + 2 * w, a + w / 2, e / 2, 0); pose(marg[2], L, e, w, 0, e / 2, -b - w / 2); pose(marg[3], L, e, w, 0, e / 2, b + w / 2);
    matTrait.uniforms.uE.value = .42 + .3 * douce(creuse * 1.6 - .5);
    const y = -f + (f - .13) * niveau; uN.value = niveau > .01 ? y : -99; eau.visible = niveau > .01; eau.scale.set(L, l, 1); eau.position.y = y; matEau.uniforms.uO.value = Math.min(1, niveau * 4);
    cote.position.set(-a - .72 + 6, .014, b + .72 + .3 + 1.12); poignee.position.set(a + .5, 0, b + .5);
  }

  // la caméra : à plat comme un plan, puis elle se penche
  let W = 1, H = 1, portrait = false, sx = 0, sy = 0, mx = 0, my = 0;
  function vue(p) {
    if (table) return table.vue({ cam, p, W, H, portrait, sx, sy });
    const el = (90 - 53 * douce(p)) * Math.PI / 180 + sy * .05, az = -.34 * douce(p) + sx * .09, D = (portrait ? 34 : 37.5) * (portrait ? 1 : borne(1.62 / (W / H), 1, W < H ? 1.7 : W < 1100 ? 1.8 : 1.5)), c = portrait ? [.7, 0, -1.9] : [.2, 0, -.7];
    cam.position.set(c[0] + Math.sin(az) * Math.cos(el) * D, Math.sin(el) * D, c[2] + Math.cos(az) * Math.cos(el) * D); cam.up.set(0, 1, p < .001 ? -1e-3 : 0); cam.lookAt(c[0], c[1], c[2]);
    if (portrait) cam.setViewOffset(W, H, 0, H * .055, W, H); else if (W < H) cam.setViewOffset(W, H, -W * .075, -H * .1, W, H); else cam.setViewOffset(W, H, -W * .17, H * .015, W, H);
  }
  function taille() { const w = scene.clientWidth, h = scene.clientHeight; if (!w || !h) return; W = w; H = h; portrait = w < 760; r.setPixelRatio(Math.min(devicePixelRatio || 1, portrait ? 1.75 : 1.5)); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = portrait ? 30 : 26; cam.updateProjectionMatrix(); }

  // tirer le coin
  const ray = new T.Raycaster(), plan = new T.Plane(new T.Vector3(0, 1, 0), 0), P = new T.Vector3(), v2 = new T.Vector2();
  const touche = (e) => { const q = toile.getBoundingClientRect(); v2.set((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2); ray.setFromCamera(v2, cam); return ray.ray.intersectPlane(plan, P); };
  const larg = indice?.offsetWidth || 0; let tire = false, ng = 0, vuIndice = true;
  const pres = () => Math.hypot(P.x - poignee.position.x, P.z - poignee.position.z) < (portrait ? 1.5 : 1.1);
  if (table) scene.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } });
  else {
  toile.addEventListener('pointerdown', (e) => { if (!touche(e)) return; if (pres()) { tire = true; vuIndice = false; toile.setPointerCapture(e.pointerId); e.preventDefault(); toile.style.cursor = 'grabbing'; } else if (Math.abs(P.x) < L / 2 && Math.abs(P.z) < l / 2) uG.value[ng++ % 6].set(P.x, P.z, uT.value); });
  toile.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } if (!touche(e)) return;
    if (tire) { const pas = (x) => Math.round(x * 2) / 2, a = borne(pas((P.x - .5) * 2), 5, 11), b = borne(pas((P.z - .5) * 2), 2.5, 5.5); if (a !== etat.L || b !== etat.l) { etat.L = a; etat.l = b; change(); maj(); } } else toile.style.cursor = pres() ? 'grab' : '';
  });
  const lache = () => { tire = false; toile.style.cursor = ''; }; toile.addEventListener('pointerup', lache); toile.addEventListener('pointercancel', lache);
  toile.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (touche(t) && pres()) e.preventDefault(); }, { passive: false });
  }

  let t0 = 0, der = 0, id = 0, vu = false, p = calme ? 1 : table ? borne(avance(), 0, 1) : 0, lent = 16, k = 0, essai = 0, fige = false, ombres = '';
  function tour(t) {
    id = 0; if (!t0) t0 = t; const dt = Math.min(.05, (t - der) / 1000 || .016); if (der && t - der < 200) lent += (t - der - lent) * .05; der = t; uT.value += dt; const s = (t - t0) / 1000;
    // image trop lente : on baisse la définition, et on la rend si ça n'accélère rien (cadence plafonnée à 30 par le téléphone)
    if (!fige && ++k % 90 === 0) { const q = r.getPixelRatio(); if (essai && lent > essai * .8) { r.setPixelRatio(q / .75); r.setSize(W, H, false); fige = true; } else if (lent > 30 && q > .95) { essai = lent; r.setPixelRatio(q * .75); r.setSize(W, H, false); } else essai = 0; }
    matTrait.uniforms.uP.value = fait ? 1 : douce((s - .2) / 1.3);
    if (fait) { const v = table && !calme ? borne(avance(), 0, 1) : 1; p += (v - p) * (calme ? 1 : 1 - Math.exp(-dt * 9)); } else { p = douce((s - 1.35) / 1.9); creuse = sortie((s - 2.0) / 1.3); niveau = sortie((s - 2.9) / 2.2); }
    L += (etat.L - L) * (fait ? 1 : 1 - Math.exp(-dt * 11)); l += (etat.l - l) * (fait ? 1 : 1 - Math.exp(-dt * 11)); sx += (mx - sx) * .05; sy += (my - sy) * .05;
    const nb = camions(etat.L, etat.l); flotte.forEach((g, i) => { const v = i < nb && (fait || s > 2.6 + i * .14) ? 1 : 0; g.userData.p += (v - g.userData.p) * (fait ? 1 : 1 - Math.exp(-dt * 5)); g.visible = g.userData.p > .003; const q = 1 - g.userData.p; g.position.set(g.userData.x, 0, g.userData.z - q * q * 34); });
    cote.material.opacity = fait ? 1 : douce((s - 2.3) / .5); poignee.visible = !table && (calme || s > 3.4); const pp = 1 + .14 * Math.sin(uT.value * 3.2) * (tire ? 0 : 1); anneau.scale.setScalar(pp); anneau.material.opacity = 1.1 - (pp - .86) * 1.6;
    peindre(); forme(); vue(p); const bouge = [L.toFixed(3), l.toFixed(3), creuse.toFixed(3), poignee.visible, flotte.reduce((a, g) => a + g.userData.p, 0).toFixed(3), table?.tour({ p, dt, calme })].join(); if (bouge !== ombres) { ombres = bouge; r.shadowMap.needsUpdate = true; } r.render(S, cam);
    if (indice) { P.copy(poignee.position); if (!portrait) P.x += .95; P.project(cam); const x = (P.x + 1) / 2 * W, serre = portrait || x > W - larg - 18; indice.style.transform = `translate(${Math.min(x, W - larg - 18).toFixed(1)}px, ${((1 - P.y) / 2 * H - (serre ? portrait ? 56 : 62 : 21)).toFixed(1)}px)`; indice.classList.toggle('la', vuIndice && poignee.visible); }
    if (vu && !calme) id = requestAnimationFrame(tour);
  }
  toile.addEventListener('webglcontextrestored', () => { ombres = ''; });
  const maj = () => { if (calme) tour(performance.now()); };
  new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu && !id) { der = 0; id = requestAnimationFrame(tour); } }).observe(toile);
  new ResizeObserver(() => { taille(); maj(); }).observe(scene); taille();
  return { maj, tour };
}
