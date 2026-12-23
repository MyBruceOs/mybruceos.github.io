// L'eau de la page d'accueil, en WebGL 2, sans bibliothèque.
// Un lancer de rayon par pixel : surface, réfraction, fond en mosaïque,
// feuilles qui flottent ou qui coulent, puis l'horizon.

import { COMMUN, PLEIN, programme, pleinEcran, repere } from './glsl.js';
import { dessinerDevis, dessinerPage } from './papiers.js';

const SCENE = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 uTaille;
uniform vec3 uPos, uDroite, uHaut, uAvant;
uniform float uFocale, uT, uAgite, uSoir, uNuit, uCercle, uPage, uOmbre, uPortrait;
uniform vec4 uZone;            // centre x, centre z, côté, active
uniform vec4 uFeuille[5];      // x, y, z, angle
uniform float uEchelle[5];
uniform sampler2D uOndes, uDevis, uProjet;
${COMMUN}

const float FOND = 1.45, BORD = -9.;

vec3 soleil(){ return normalize(mix(vec3(.42, .82, .30), vec3(.22, .045, -1.), uSoir)); }

vec3 ciel(vec3 d){
  float y = max(d.y, 0.);
  vec3 jour = mix(vec3(.62, .82, .84), vec3(.16, .44, .52), pow(y, .5));
  vec3 soir = mix(vec3(.98, .34, .29), vec3(.10, .25, .29), smoothstep(0., .13, y));
  soir = mix(soir, vec3(.010, .066, .086), smoothstep(.06, .30, y));
  vec3 nuit = mix(vec3(.040, .115, .125), vec3(.012, .058, .074), smoothstep(0., .16, y));
  nuit = mix(nuit, vec3(.004, .022, .032), smoothstep(.15, .6, y));
  vec3 c = mix(jour, soir, uSoir);
  vec3 s = soleil();
  float a = max(dot(d, s), 0.);
  c += uSoir * vec3(1.2, .52, .34) * (pow(a, 34.) * .26 + pow(a, 1400.) * 4.);
  float n = nuage(d.xz / (y + .22) * .9 + vec2(uT * .004, 0.));
  c += (n - .45) * mix(vec3(.34), vec3(.55, .22, .20) * smoothstep(.0, .12, y) * exp(-y * 5.), uSoir);
  return max(mix(c, nuit, uNuit), 0.);
}

// Pente de la surface : houle calculée + ondes laissées par le curseur.
vec3 surface(vec2 p, float loin){
  float t = uT, h = 0.; vec2 g = vec2(0);
  float a = uAgite;
  vec2 q = p + .22 * vec2(sin(p.y * 1.7 + t * .35), cos(p.x * 1.4 - t * .3));
  #define ONDE(D, K, W, A) { vec2 d = D; float f = dot(d, q) * K + t * W; h += A * sin(f); g += d * (K * A * cos(f)); }
  ONDE(vec2(.83, .55), 5.2, 1.5, .0062 * a)
  ONDE(vec2(-.42, .91), 7.9, 1.9, .0040 * a)
  ONDE(vec2(.97, -.24), 12.3, 2.5, .0021 * a)
  ONDE(vec2(-.71, -.70), 18.7, 3.1, .0011 * a)
  ONDE(vec2(.18, -.98), 27.1, 3.9, .0006 * a)
  g /= 1. + loin * loin * .015;
  if (uZone.w > 0.){
    vec2 u = (p - uZone.xy) / uZone.z + .5;
    if (all(greaterThan(u, vec2(.01))) && all(lessThan(u, vec2(.99)))){
      float e = 1. / 256.;
      float c = texture(uOndes, u).r;
      vec2 k = vec2(texture(uOndes, u + vec2(e, 0)).r - texture(uOndes, u - vec2(e, 0)).r,
                    texture(uOndes, u + vec2(0, e)).r - texture(uOndes, u - vec2(0, e)).r);
      vec2 b = smoothstep(vec2(0), vec2(.08), u) * smoothstep(vec2(0), vec2(.08), 1. - u);
      g += k / (2. * e * uZone.z) * b.x * b.y; h += c * b.x * b.y;
    }
  }
  return vec3(g, h);
}

float courbure(vec2 p){
  if (uZone.w <= 0.) return 0.;
  vec2 u = (p - uZone.xy) / uZone.z + .5;
  if (any(lessThan(u, vec2(.02))) || any(greaterThan(u, vec2(.98)))) return 0.;
  float e = 2. / 256., c = texture(uOndes, u).r;
  return texture(uOndes, u + vec2(e, 0)).r + texture(uOndes, u - vec2(e, 0)).r
       + texture(uOndes, u + vec2(0, e)).r + texture(uOndes, u - vec2(0, e)).r - 4. * c;
}

vec2 local(int i, vec2 p){
  vec4 f = uFeuille[i];
  float c = cos(f.w), s = sin(f.w);
  vec2 d = p - f.xz;
  return vec2(c * d.x + s * d.y, -s * d.x + c * d.y) / (vec2(.21, .297) * uEchelle[i]);
}

vec4 papier(int i, vec2 q){
  vec2 u = q + .5;
  vec2 x = dFdx(u), y = dFdy(u);
  // Coins légèrement arrondis par l'eau, bord lissé.
  vec2 d = (.5 - abs(q)) * vec2(.21, .297) * uEchelle[i];
  float bord = min(d.x, d.y);
  float a = smoothstep(0., max(length(uPos) * .0012, .0009), bord);
  if (a <= 0.) return vec4(0);
  vec2 k = vec2(.2, .5);
  vec2 at = vec2((float(i) + clamp(u.x, .004, .996)) * .2, clamp(u.y, .003, .997) * .5);
  vec3 c = textureGrad(uDevis, at, x * k, y * k).rgb;
  c = mix(c, textureGrad(uDevis, at + vec2(0, .5), x * k, y * k).rgb, uCercle);
  if (i == 4) c = mix(c, textureGrad(uProjet, u, x, y).rgb, uPage);
  return vec4(c * c, a);
}

vec3 fond(vec2 p, float prof, vec3 L){
  vec3 c = mosaique(p, .05, vec3(.045, .205, .200), vec3(.150, .400, .370));
  c *= .82 + .36 * nuage(p * 1.3);
  float eclat = caustique(p * .62 + .1 * vec2(uT * .1, 0.), uT * .55 + 20.);
  float lum = .62 + 1.25 * eclat * mix(1., .35, uSoir) * (1. - uNuit);
  lum += -courbure(p + L.xz / L.y * prof) * 95.;
  float ombre = 1.;
  for (int i = 0; i < 5; i++){
    float dy = uFeuille[i].y + prof;
    vec2 q = abs(local(i, p + L.xz / L.y * dy));
    float flou = .06 + dy * .16;
    float m = (1. - smoothstep(.5 - flou, .5 + flou, q.x)) * (1. - smoothstep(.5 - flou, .5 + flou, q.y));
    ombre *= 1. - .62 * m;
  }
  lum = max(lum, .1) * ombre;
  c *= mix(1., .5, uSoir) * lum;
  // La nuit, les projecteurs du bassin.
  if (uNuit > 0.){
    float r = 0.;
    for (int k = 0; k < 3; k++){ vec2 b = p - vec2(float(k) * 3.4 - 3.4, -1.6); r += exp(-dot(b, b) * .32); }
    c = mix(c, c * .12 + vec3(.05, .62, .60) * r * (.55 + .9 * eclat), uNuit);
  }
  return c;
}

vec3 eau(vec3 ro, vec3 rd, vec2 p, float dist){
  vec3 s = surface(p, dist);
  vec3 n = normalize(vec3(-s.x, 1., -s.y));
  vec3 L = soleil();
  vec3 Lf = normalize(mix(vec3(.42, .82, .30), vec3(.3, .85, -.25), uSoir));
  vec3 r = refract(rd, n, .75);
  float k = FOND / max(-r.y, .05);
  vec2 pf = p + r.xz * k;
  float parcours = min(k, 9.);
  vec3 c = fond(pf, FOND, Lf);

  // Les devis qui coulent, vus à travers l'eau.
  for (int i = 0; i < 4; i++){
    float y = -uFeuille[i].y;
    if (y < .012) continue;
    float kk = y / max(-r.y, .05);
    vec2 q = local(i, p + r.xz * kk);
    if (abs(q.x) < .5 && abs(q.y) < .5){
      vec4 f = papier(i, q);
      float e = caustique((p + r.xz * kk) * .62, uT * .55 + 20.);
      c = mix(c, f.rgb * (.55 + .6 * e) * mix(1., .4, uSoir), f.a * .94);
      parcours = mix(parcours, kk, f.a);
    }
  }
  vec3 abs_ = exp(-parcours * vec3(.88, .20, .24));
  c = c * abs_ + mix(vec3(.012, .115, .130), vec3(.004, .050, .062), uSoir) * (1. - abs_);

  vec3 rr = reflect(rd, n);
  rr.y = abs(rr.y);
  float fr = .02 + .98 * pow(1. - max(dot(-rd, n), 0.), 5.);
  vec3 refl = ciel(rr);
  c = mix(c, refl, clamp(fr * mix(1.5, 1., uSoir), 0., 1.));
  float sp = pow(max(dot(rr, L), 0.), mix(420., 220., uSoir));
  c += sp * mix(vec3(3.2), vec3(1.5, .7, .46), uSoir) * (1. - uNuit);
  return c;
}

void main(){
  vec2 e = (v * 2. - 1.) * vec2(uTaille.x / uTaille.y, 1.);
  vec3 rd = normalize(uAvant * uFocale + uDroite * e.x + uHaut * e.y);
  vec3 c = vec3(0);
  float t = -uPos.y / min(rd.y, -1e-4);
  vec2 p = uPos.xz + rd.xz * t;
  vec3 pf = vec3(0);

  if (rd.y >= -.0006) c = ciel(rd);
  else {
    c = eau(uPos, rd, p, t);
    if (p.y < BORD){
      // Au-delà du bassin : la mer, à peine distincte.
      vec3 s = surface(p * .35, t);
      vec3 rr = reflect(rd, normalize(vec3(-s.x * .5, 1., -s.y * .5)));
      rr.y = abs(rr.y);
      c = min(ciel(rr) * .86, vec3(1.5));
      c = mix(c, min(ciel(vec3(rd.x, .004, rd.z)), vec3(1.1)), smoothstep(40., 500., t));
    }
    float b = abs(p.y - BORD), px = min(fwidth(p.y), .4);
    if (t < 60.) c = mix(c, ciel(normalize(vec3(rd.x, .5, rd.z))) * .30, (1. - smoothstep(.05, .05 + px, b)) * .8);

    // Ombre de contact, puis les feuilles posées sur l'eau.
    vec3 s = surface(p, t);
    for (int i = 0; i < 5; i++){
      if (uFeuille[i].y < -.012) continue;
      float vis = smoothstep(-.012, -.002, uFeuille[i].y);
      vec2 pp = p - rd.xz / rd.y * (-s.z * 1.6 - .004 - .0015 * float(i));
      vec2 q = local(i, pp);
      vec2 m = max(abs(q) - .5, 0.) * vec2(.21, .297) * uEchelle[i];
      c *= 1. - .42 * vis * exp(-length(m) * 95.) * step(.0001, length(m));
      vec4 f = papier(i, q);
      if (f.a > 0.){
        vec3 n = normalize(vec3(-s.x * 1.5, 1., -s.y * 1.5));
        vec3 L = normalize(mix(vec3(.42, .82, .30), vec3(.3, .6, -.5), uSoir));
        float l = .20 + 1.14 * max(dot(n, L), 0.);
        vec3 w = f.rgb * l * mix(vec3(.93, .95, .93), vec3(.60, .47, .47), uSoir);
        w = mix(w, w * vec3(.16, .26, .30), uNuit);
        c = mix(c, w, f.a * vis);
      }
    }
  }
  // Ombre portée côté texte, pour que la lecture reste confortable.
  float cote = mix(1. - smoothstep(.0, .74, v.x), smoothstep(.36, .9, v.y), uPortrait);
  c *= 1. - uOmbre * .80 * cote;
  c = tons(c);
  c += (hasard(gl_FragCoord.xy + fract(uT) * 61.) - .5) / 200.;
  o = vec4(c, 1.);
}`;

const ONDES = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uOndes;
uniform vec4 uGoutte[6];     // u, v, rayon, force
void main(){
  float e = 1. / 256.;
  vec2 s = texture(uOndes, v).rg;
  float m = (texture(uOndes, v + vec2(e, 0)).r + texture(uOndes, v - vec2(e, 0)).r
           + texture(uOndes, v + vec2(0, e)).r + texture(uOndes, v - vec2(0, e)).r) * .25;
  s.g += (m - s.r) * 1.7;
  s.g *= .986; s.r += s.g; s.r *= .9985;
  for (int i = 0; i < 6; i++){
    float d = length(v - uGoutte[i].xy) / max(uGoutte[i].z, .001);
    s.r += uGoutte[i].w * exp(-d * d * 3.);
  }
  o = vec4(s, 0., 1.);
}`;

const mix = (a, b, t) => a + (b - a) * t;
const doux = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mixV = (a, b, t) => a.map((x, i) => mix(x, b[i], t));

// Une pose par temps du récit : 0 l'accroche, 1 la comparaison, 2 la page projet, 3 l'horizon, 4 la nuit.
const POSES = {
  paysage: {
    cam: [
      { p: [-.10, 1.52, .98], c: [-.16, 0, .02], f: 2.5 },
      { p: [0, 1.78, .62], c: [0, 0, -.13], f: 2.5 },
      { p: [-.20, 1.50, .62], c: [-.22, 0, .0], f: 2.5 },
      { p: [0, .62, 3.4], c: [0, 1.75, -9], f: 1.62 },
      { p: [0, .95, 3.6], c: [0, .55, -9], f: 1.6 },
    ],
    feuilles: [
      [[.20, -.30, -.30], [-.74, .10, .02], [-.08, -.52, -.9]],
      [[.60, -.33, .20], [-.37, .10, -.015], [-.10, .40, .7]],
      [[.16, .22, .17], [0, .10, .01], [.72, -.46, -.4]],
      [[.66, .19, -.38], [.37, .10, -.02], [.80, .34, 1.1]],
      [[.41, -.05, -.06], [.74, .10, .015], [.31, -.01, .05]],
    ],
    echelle: [1.34, 1.48, 2.05],
  },
  portrait: {
    cam: [
      { p: [0, 1.72, .72], c: [0, 0, -.13], f: 2.45 },
      { p: [0, 1.76, .52], c: [0, 0, -.15], f: 2.45 },
      { p: [0, 1.76, .46], c: [0, 0, -.17], f: 2.45 },
      { p: [0, .62, 3.2], c: [0, .55, -9], f: 1.75 },
      { p: [0, .95, 3.6], c: [0, .2, -9], f: 1.6 },
    ],
    feuilles: [
      [[-.20, .02, -.30], [-.17, .01, .03], [-.27, -.10, -.9]],
      [[.20, .00, .24], [.06, .05, -.03], [.27, -.13, .7]],
      [[-.17, .25, .16], [-.13, .17, -.02], [-.26, .40, -.4]],
      [[.19, .27, -.34], [.08, .22, .035], [.27, .36, 1.1]],
      [[.01, .13, -.05], [-.02, .32, .0], [0, .12, .03]],
    ],
    echelle: [.84, .84, 1.50],
  },
};

export async function lancerEau(toile, options = {}) {
  const gl = toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!options.capture });
  if (!gl) return null;
  if (document.fonts) await Promise.all([document.fonts.load('600 24px Anybody'), document.fonts.load('400 15px Commissioner'), document.fonts.load('650 15px Commissioner')]).catch(() => {});

  const scene = programme(gl, PLEIN, SCENE);
  pleinEcran(gl);

  const image = (source) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  const tDevis = image(dessinerDevis());
  const tProjet = image(dessinerPage());

  // Ondes du curseur : deux textures à virgule flottante, si l'appareil sait faire.
  let ondes = null;
  if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) {
    const cree = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 256, 0, gl.RGBA, gl.HALF_FLOAT, null);
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return ok ? { t, f } : null;
    };
    const a = cree(), b = cree();
    if (a && b) ondes = { a, b, ...programme(gl, PLEIN, ONDES) };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const etat = { temps: 0, visible: true, marche: true };
  let echelle = 1, l = 0, h = 0, portrait = false, precedent = 0, boucle = 0, lent = 0, images = 0;
  const gouttes = [];
  const feuilles = Array.from({ length: 5 }, () => ({ dx: 0, dz: 0, da: 0, vx: 0, vz: 0, va: 0 }));
  let vue = null;

  function dimensionner() {
    const r = toile.getBoundingClientRect();
    const dpr = Math.min(options.capture ? 2 : window.devicePixelRatio || 1, 2);
    const plafond = Math.sqrt(1500000 / Math.max(1, r.width * r.height));
    const k = options.capture ? dpr : Math.min(dpr, Math.max(plafond, .75)) * echelle;
    l = Math.max(2, Math.round(r.width * k)); h = Math.max(2, Math.round(r.height * k));
    toile.width = l; toile.height = h;
    portrait = r.width / r.height < .9;
  }

  function calcul(t) {
    const P = portrait ? POSES.portrait : POSES.paysage;
    const i = Math.min(3, Math.floor(t)), f = doux(t - i);
    const A = P.cam[i], B = P.cam[i + 1];
    const pos = mixV(A.p, B.p, f), cible = mixV(A.c, B.c, i === 2 ? doux(f) : f);
    const cote = !portrait && l / h < 1.5 ? 1 - (1.5 - l / h) * .28 : 1;
    return { pos, axes: repere(pos, cible), focale: mix(A.f, B.f, f) * cote };
  }

  const lancer = (x, y) => {
    if (!vue) return null;
    const [r, u, f] = vue.axes, ex = (x * 2 - 1) * (l / h), ey = 1 - y * 2;
    const d = [0, 1, 2].map((i) => f[i] * vue.focale + r[i] * ex + u[i] * ey);
    if (d[1] >= -.02) return null;
    const k = -vue.pos[1] / d[1];
    return [vue.pos[0] + d[0] * k, vue.pos[2] + d[2] * k];
  };

  function zone(t) { return t > 2.5 ? [0, 1.2, 6] : [0, 0, 2.6]; }

  let dernier = null;
  function toucher(x, y, force = 1) {
    const p = lancer(x, y);
    if (!p) { dernier = null; return; }
    const v = dernier ? [p[0] - dernier[0], p[1] - dernier[1]] : [0, 0];
    dernier = p;
    const vit = Math.min(.12, Math.hypot(...v));
    const [cx, cz, c] = zone(etat.temps);
    const u = (p[0] - cx) / c + .5, w = (p[1] - cz) / c + .5;
    if (gouttes.length < 6 && u > 0 && u < 1 && w > 0 && w < 1) gouttes.push([u, w, .020, -(.0007 + vit * .024) * force * (c / 2.6)]);
    if (etat.temps < 1.6) feuilles.forEach((s) => {
      if (s.x === undefined) return;
      const d = Math.hypot(s.x - p[0], s.z - p[1]);
      const k = Math.exp(-d * d * 38) * force;
      s.vx += v[0] * k * 2.2; s.vz += v[1] * k * 2.2;
      s.va += ((s.x - p[0]) * v[1] - (s.z - p[1]) * v[0]) * k * 34;
    });
  }
  function goutte(x, y, force = 1) {
    const p = lancer(x, y); if (!p) return;
    const [cx, cz, c] = zone(etat.temps);
    gouttes.push([(p[0] - cx) / c + .5, (p[1] - cz) / c + .5, .03, -.016 * force]);
  }

  function dessiner(ms, dt) {
    const s = ms / 1000, t = etat.temps;
    vue = calcul(t);
    const P = portrait ? POSES.portrait : POSES.paysage;
    const pose = Math.min(2, t), i = Math.min(1, Math.floor(pose)), f = doux(pose - i);
    const pos4 = new Float32Array(20), ech = new Float32Array(5);
    const coule = doux((t - 1.12) / .78);
    feuilles.forEach((q, n) => {
      const a = P.feuilles[n][i], b = P.feuilles[n][i + 1];
      if (dt) {
        const k = Math.min(dt, .05);
        q.vx += -q.dx * 1.5 * k; q.vz += -q.dz * 1.5 * k; q.va += -q.da * 1.2 * k;
        const fr = Math.exp(-1.5 * k);
        q.vx *= fr; q.vz *= fr; q.va *= fr;
        q.dx += q.vx * k * 6; q.dz += q.vz * k * 6; q.da += q.va * k * 3;
        q.dx = Math.max(-.3, Math.min(.3, q.dx)); q.dz = Math.max(-.3, Math.min(.3, q.dz));
      }
      const vie = t < 2 ? 1 - .75 * doux(Math.abs(pose - 1) < .5 ? 1 - Math.abs(pose - 1) * 2 : 0) : .35;
      const x = mix(a[0], b[0], f) + q.dx + Math.sin(s * .31 + n * 1.9) * .012 * vie;
      const z = mix(a[1], b[1], f) + q.dz + Math.cos(s * .27 + n * 2.6) * .011 * vie;
      const ang = mix(a[2], b[2], f) + q.da + Math.sin(s * .23 + n * 2.1) * .045 * vie;
      const retard = n < 4 ? Math.min(1, Math.max(0, coule * 1.5 - n * .12)) : 0;
      q.x = x; q.z = z;
      pos4.set([x, n < 4 ? -doux(retard) * (1.30 + n * .02) : 0, z, ang], n * 4);
      const e = P.echelle;
      ech[n] = n === 4 ? mix(e[i], e[i + 1], f) : e[Math.min(1, i)];
    });

    const zz = zone(t);
    if (ondes && dt) {
      gl.useProgram(ondes.p);
      gl.viewport(0, 0, 256, 256);
      gl.activeTexture(gl.TEXTURE0);
      for (let k = 0; k < 2; k++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, ondes.b.f);
        gl.bindTexture(gl.TEXTURE_2D, ondes.a.t);
        gl.uniform1i(ondes.u.uOndes, 0);
        const g = new Float32Array(24);
        if (k === 0) gouttes.splice(0, 6).forEach((x, n) => g.set(x, n * 4));
        gl.uniform4fv(ondes.u.uGoutte, g);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        [ondes.a, ondes.b] = [ondes.b, ondes.a];
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } else gouttes.length = 0;

    const { u } = scene;
    gl.useProgram(scene.p);
    gl.viewport(0, 0, l, h);
    [ondes ? ondes.a.t : tDevis, tDevis, tProjet].forEach((x, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.uniform1i(u.uOndes, 0); gl.uniform1i(u.uDevis, 1); gl.uniform1i(u.uProjet, 2);
    gl.uniform2f(u.uTaille, l, h);
    gl.uniform3fv(u.uPos, vue.pos);
    gl.uniform3fv(u.uDroite, vue.axes[0]); gl.uniform3fv(u.uHaut, vue.axes[1]); gl.uniform3fv(u.uAvant, vue.axes[2]);
    gl.uniform1f(u.uFocale, vue.focale);
    gl.uniform1f(u.uT, s % 1000);
    gl.uniform1f(u.uAgite, t < 1 ? mix(1.15, .72, t) : t < 2 ? mix(.72, .42, t - 1) : mix(.42, .22, Math.min(1, t - 2)));
    gl.uniform1f(u.uSoir, doux((t - 2.05) / .8));
    gl.uniform1f(u.uNuit, doux((t - 3.05) / .9));
    gl.uniform1f(u.uCercle, doux((t - .62) / .3));
    gl.uniform1f(u.uPage, doux((t - 1.45) / .4));
    gl.uniform1f(u.uOmbre, t < 2 ? 1 : mix(1, .25, doux((t - 2) * 1.4)));
    gl.uniform1f(u.uPortrait, portrait ? 1 : t > .5 && t < 1.5 ? doux(1 - Math.abs(t - 1) * 2) : 0);
    gl.uniform4f(u.uZone, zz[0], zz[1], zz[2], ondes ? 1 : 0);
    gl.uniform4fv(u.uFeuille, pos4);
    gl.uniform1fv(u.uEchelle, ech);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function pas(ms) {
    boucle = 0;
    if (!etat.marche || !etat.visible || document.hidden) return;
    const dt = precedent ? Math.min(.1, (ms - precedent) / 1000) : .016;
    precedent = ms;
    dessiner(ms, dt);
    // Si l'appareil peine, on baisse la définition plutôt que la fluidité.
    images++;
    if (images > 12) lent = lent * .92 + dt * .08;
    if (images > 60 && lent > .030 && echelle > .5) { echelle *= .82; images = 13; lent = 0.018; dimensionner(); }
    boucle = requestAnimationFrame(pas);
  }
  const relancer = () => { if (!boucle) { precedent = 0; boucle = requestAnimationFrame(pas); } };

  dimensionner();
  addEventListener('resize', () => { dimensionner(); if (!boucle) dessiner(performance.now(), 0); });
  document.addEventListener('visibilitychange', relancer);
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); etat.marche = false; options.perdu && options.perdu(); });

  return {
    aller(t) { etat.temps = t; if (!etat.marche && etat.visible) dessiner(precedent || 4000, 0); },
    montrer(x) { if (x !== etat.visible) { etat.visible = x; if (x) relancer(); } },
    animer(x) { etat.marche = x; if (x) relancer(); },
    demarrer: relancer,
    image(ms) { dimensionner(); dessiner(ms, 0); },
    toucher, goutte,
    dessinee: () => images > 0,
  };
}
