// Le bassin du client, en volume, à ses cotes. WebGL 2, sans bibliothèque.

import { COMMUN, PLEIN, programme, pleinEcran, repere } from './glsl.js';

export const REVETEMENTS = {
  sable: { nom: 'Sable', a: [.50, .44, .32], b: [.66, .60, .46], pastille: '#7fd0c8' },
  gris: { nom: 'Gris ardoise', a: [.10, .13, .15], b: [.20, .24, .26], pastille: '#2d6b80' },
  vert: { nom: 'Vert de Bali', a: [.05, .17, .14], b: [.20, .36, .28], pastille: '#1f7a68' },
};

const SCENE = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 uTaille, uDemi;
uniform vec3 uPos, uDroite, uHaut, uAvant, uA, uB;
uniform float uFocale, uT, uVolet, uBois;
${COMMUN}
const float NIV = -.13, FOND = -1.5;
const vec3 L = vec3(-.38, .80, .46);

float dedans(vec2 p, vec2 d){ vec2 q = d - abs(p); return min(q.x, q.y); }

vec3 herbe(vec2 p){
  float n = nuage(p * 1.1), f = bruit(p * vec2(46., 30.)), g = bruit(p * 13.);
  vec3 c = mix(vec3(.050, .098, .026), vec3(.125, .195, .050), .55 * n + .30 * f + .25 * g);
  return c * (.92 + .16 * step(.5, fract((p.x + p.y * .35) * .55)));
}

// Ombre d'arbre, trouée de lumière.
float feuillage(vec2 p){
  vec2 q = p - vec2(-uDemi.x - 1.6, -uDemi.y - .9);
  float masse = 1. - smoothstep(1.3, 3.6, length(q * vec2(.82, 1.)));
  float trous = smoothstep(.42, .60, nuage(p * 1.9 + vec2(sin(uT * .3) * .05, 0.)));
  return 1. - .68 * masse * (1. - trous * .75);
}

vec3 sol(vec2 p){
  float d = -dedans(p, uDemi);
  vec3 c;
  if (d < .36){
    // Margelle
    vec2 g = p / .5; float px = fwidth(g.x) + fwidth(g.y);
    vec2 f = abs(fract(g) - .5);
    c = vec3(.68, .67, .61) * (.92 + .14 * hasard(floor(g)));
    c *= 1. - .35 * smoothstep(.485 - px, .5, abs(p.x) > uDemi.x ? f.y : f.x);
    c *= mix(.72, 1., smoothstep(.345, .33, d)) * mix(.8, 1., smoothstep(.0, .03, d));
  } else if (d < 1.75 + .55 * step(uDemi.y, p.y)){
    if (uBois > .5){
      float y = p.y / .14, px = fwidth(y);
      c = mix(vec3(.30, .20, .125), vec3(.42, .30, .20), hasard(vec2(floor(y), floor(p.x / 1.9 + hasard(vec2(floor(y), 3.)) * 5.))));
      c *= .9 + .2 * bruit(vec2(p.x * 3., y * 9.));
      c *= 1. - .6 * smoothstep(.44 - px, .5, abs(fract(y) - .5));
    } else {
      vec2 g = p / vec2(.9, .6); g.x += .5 * mod(floor(g.y), 2.);
      float px = fwidth(p.x / .9) + fwidth(g.y);
      vec2 f = abs(fract(g) - .5);
      c = mix(vec3(.47, .45, .40), vec3(.60, .575, .515), hasard(floor(g))) * (.9 + .2 * nuage(p * 4.));
      c *= 1. - .35 * smoothstep(.485 - px, .5, max(f.x, f.y));
    }
  } else c = herbe(p) * mix(.6, 1., smoothstep(0., .14, d - 1.75 - .55 * step(uDemi.y, p.y)));
  return c;
}

vec3 pente(vec2 p){
  vec2 g = vec2(0); float t = uT;
  #define ONDE(D, K, W, A) { vec2 d = D; g += d * (K * A * cos(dot(d, p) * K + t * W)); }
  ONDE(vec2(.83, .55), 3.1, 1.2, .0085)
  ONDE(vec2(-.42, .91), 5.3, 1.6, .0052)
  ONDE(vec2(.97, -.24), 8.7, 2.1, .0024)
  ONDE(vec2(-.71, -.70), 14.1, 2.7, .0012)
  return normalize(vec3(-g.x, 1., -g.y));
}

// Escalier d'angle : quatre marches au coin gauche, près de nous.
float haut(vec2 p){
  vec2 q = abs(p - vec2(-uDemi.x, uDemi.y));
  float r = max(q.x, q.y), m = 0.;
  if (r < .5) m = 1.12; else if (r < .85) m = .84; else if (r < 1.2) m = .56; else if (r < 1.55) m = .28;
  return FOND + m;
}

vec3 paroi(vec3 p, vec3 n){
  vec2 u = abs(n.y) > .5 ? p.xz : abs(n.x) > .5 ? p.zy : p.xy;
  vec3 c = mosaique(u, .1, uA, uB);
  float e = caustique(p.xz * .30 + p.y * .1, uT * .5 + 11.);
  vec2 s = p.xz + L.xz / L.y * (NIV - p.y);
  float soleil = smoothstep(-.10, .12, dedans(s, uDemi)) * feuillage(s);
  return c * (.42 + soleil * max(dot(n, L), .15) * (.75 + 1.7 * e));
}

vec3 ciel(vec3 d){ return mix(vec3(.46, .66, .72), vec3(.16, .42, .56), pow(max(d.y, 0.), .55)); }

vec3 eau(vec3 p, vec3 rd){
  vec3 n = pente(p.xz), r = refract(rd, n, .75);
  // Marche dans l'eau jusqu'au fond, aux marches ou aux parois.
  vec3 s = sign(r);
  vec2 k = (s.xz * uDemi - p.xz) / r.xz;
  float kf = (FOND - p.y) / r.y, km = min(k.x, k.y);
  vec3 nn = vec3(0, 1, 0); float t = kf;
  if (km < kf){ t = km; nn = k.x < k.y ? vec3(-s.x, 0, 0) : vec3(0, 0, -s.z); }
  float pas = t / 40.;
  for (int i = 1; i < 40; i++){
    vec3 q = p + r * pas * float(i);
    if (q.y < haut(q.xz)){
      vec3 a = p + r * pas * float(i - 1);
      t = pas * float(i);
      nn = a.y >= haut(q.xz) ? vec3(0, 1, 0) : abs(q.x + uDemi.x) > abs(q.z - uDemi.y) ? vec3(1, 0, 0) : vec3(0, 0, -1);
      break;
    }
  }
  vec3 c = paroi(p + r * t, nn);
  vec3 ab = exp(-t * vec3(.62, .10, .085));
  c = c * ab + vec3(.015, .20, .24) * (1. - ab) * .8;
  vec3 rr = reflect(rd, n); rr.y = abs(rr.y);
  float f = .02 + .98 * pow(1. - max(dot(-rd, n), 0.), 5.);
  c = mix(c, ciel(rr), f);
  c += pow(max(dot(rr, L), 0.), 700.) * 4. * feuillage(p.xz);
  return c;
}

vec3 couleur(vec2 e){
  vec3 rd = normalize(uAvant * uFocale + uDroite * e.x + uHaut * e.y), ro = uPos;
  // Haie au fond du jardin.
  float zh = -uDemi.y - 4.6;
  if (rd.z < 0.){
    float t = (zh - ro.z) / rd.z; vec3 p = ro + rd * t;
    float h = 1.75 + .22 * nuage(p.xx * 1.3) + .07 * bruit(p.xx * 9.);
    if (p.y > h) return ciel(rd) * vec3(1., 1., .98);
    if (p.y > 0.){
      float n = nuage(p.xy * 4.5), m = bruit(p.xy * 26.);
      vec3 c = mix(vec3(.020, .055, .020), vec3(.115, .195, .050), n * .8 + m * .35);
      return c * (.45 + .75 * smoothstep(0., h, p.y));
    }
  }
  if (rd.y >= 0.) return ciel(rd);
  vec3 p = ro - rd * (ro.y / rd.y);
  if (dedans(p.xz, uDemi) > 0.){
    float xv = -uDemi.x + 2. * uDemi.x * uVolet * .42;
    vec3 q = ro + rd * ((NIV - ro.y) / rd.y);
    if (dedans(q.xz, uDemi) < 0.){
      // Haut de paroi, hors d'eau.
      vec3 c = mix(uA, uB, .6) * (.55 + .3 * bruit(p.xz * 9.));
      return c;
    }
    if (uVolet > 0. && q.x > uDemi.x * 2. - uDemi.x - 2. * uDemi.x * uVolet * .42){
      float x = q.x / .075, px = fwidth(x);
      vec3 c = vec3(.72, .735, .72) * (1. - .28 * smoothstep(.36 - px, .5, abs(fract(x) - .5)));
      float bord = q.x - (uDemi.x - 2. * uDemi.x * uVolet * .42);
      return c * (.55 + .5 * feuillage(q.xz) * smoothstep(-.02, .10, dedans(q.xz + L.xz / L.y * -NIV, uDemi))) * mix(.7, 1., smoothstep(0., .04, bord));
    }
    return eau(q, rd);
  }
  return sol(p.xz) * (.24 + .80 * feuillage(p.xz));
}

void main(){
  vec2 px = 1. / uTaille;
  vec3 c = vec3(0);
  for (int i = 0; i < 2; i++){
    vec2 d = (i == 0 ? vec2(.25, -.25) : vec2(-.25, .25)) * px;
    c += couleur(((v + d) * 2. - 1.) * vec2(uTaille.x / uTaille.y, 1.));
  }
  o = vec4(tons(c * .5 * 1.02), 1.);
}`;

export function lancerBassin(toile, depart, options = {}) {
  const gl = toile.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: !!options.capture });
  if (!gl) return null;
  const { p, u } = programme(gl, PLEIN, SCENE);
  pleinEcran(gl);
  const e = { L: 8, l: 4, volet: false, bois: false, revetement: 'sable', angle: -.42, hauteur: .62, ...depart };
  const calme = options.capture || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, boucle = 0, visible = false, L = e.L, l = e.l, volet = e.volet ? 1 : 0, q = 1, lent = .016, n = 0, prec = 0;
  let a = REVETEMENTS[e.revetement].a.slice(), b = REVETEMENTS[e.revetement].b.slice();

  function dimensionner() {
    const r = toile.getBoundingClientRect();
    if (!r.width) return;
    const k = options.capture ? 1 : Math.min(1.5, devicePixelRatio || 1) * q;
    w = toile.width = Math.max(2, Math.round(r.width * k)); h = toile.height = Math.max(2, Math.round(r.height * k));
  }
  function dessiner(t) {
    if (!w) return;
    const R = REVETEMENTS[e.revetement], f = calme ? 1 : .12;
    L += (e.L - L) * f; l += (e.l - l) * f; volet += ((e.volet ? 1 : 0) - volet) * f * .5;
    if (calme) volet = e.volet ? 1 : 0;
    a = a.map((x, i) => x + (R.a[i] - x) * f); b = b.map((x, i) => x + (R.b[i] - x) * f);
    const asp = w / h, focale = 2.3;
    const portee = Math.max((L + 2.6) / asp, (l + 2.4) * .92) * focale * .62 + 2.2;
    const ca = Math.cos(e.angle), sa = Math.sin(e.angle), ch = Math.cos(e.hauteur), sh = Math.sin(e.hauteur);
    const cible = [0, -.2, -l * .06];
    const pos = [cible[0] + portee * ch * sa, cible[1] + portee * sh, cible[2] + portee * ch * ca];
    const [r, up, av] = repere(pos, cible);
    gl.useProgram(p); gl.viewport(0, 0, w, h);
    gl.uniform2f(u.uTaille, w, h); gl.uniform2f(u.uDemi, L / 2, l / 2);
    gl.uniform3fv(u.uPos, pos); gl.uniform3fv(u.uDroite, r); gl.uniform3fv(u.uHaut, up); gl.uniform3fv(u.uAvant, av);
    gl.uniform3fv(u.uA, a); gl.uniform3fv(u.uB, b);
    gl.uniform1f(u.uFocale, focale); gl.uniform1f(u.uT, (t / 1000) % 1000);
    gl.uniform1f(u.uVolet, volet); gl.uniform1f(u.uBois, e.bois ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function pas(t) {
    boucle = 0;
    if (!visible || document.hidden) return;
    const dt = prec ? Math.min(.2, (t - prec) / 1000) : .016; prec = t;
    dessiner(t);
    if (++n > 10) lent = lent * .9 + dt * .1;
    if (n > 40 && lent > .034 && q > .5) { q *= .8; n = 11; lent = .016; dimensionner(); }
    if (!calme) boucle = requestAnimationFrame(pas);
  }
  const relancer = () => { if (!boucle && visible) { prec = 0; boucle = requestAnimationFrame(pas); } };

  // Tourner autour du bassin : glisser, ou flèches gauche et droite.
  if (!options.capture) {
    let x0 = null;
    toile.addEventListener('pointerdown', (ev) => { x0 = ev.clientX; toile.setPointerCapture(ev.pointerId); });
    toile.addEventListener('pointermove', (ev) => { if (x0 === null) return; tourner((ev.clientX - x0) * -.006); x0 = ev.clientX; });
    const fin = () => { x0 = null; };
    toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', fin);
    toile.addEventListener('keydown', (ev) => { const d = { ArrowLeft: .08, ArrowRight: -.08 }[ev.key]; if (d) { ev.preventDefault(); tourner(d); } });
    new ResizeObserver(() => { dimensionner(); relancer(); }).observe(toile);
    new IntersectionObserver(([x]) => { visible = x.isIntersecting; relancer(); }).observe(toile);
    document.addEventListener('visibilitychange', relancer);
  }
  function tourner(d) { e.angle = Math.max(-.95, Math.min(.95, e.angle + d)); relancer(); }
  dimensionner();
  return { regler(x) { Object.assign(e, x); relancer(); }, tourner, image(t) { dimensionner(); dessiner(t); } };
}
