// Fonctions communes aux deux scènes d'eau (accueil et bassin de la démo).

export const COMMUN = `
float hasard(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

float bruit(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x),
             mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), f.x), f.y);
}

float nuage(vec2 p){
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++){ s += a * bruit(p); p = p * 2.03 + 17.; a *= .5; }
  return s;
}

// Réseau de lumière au fond de l'eau. Se répète tous les 1.
float caustique(vec2 p, float t){
  p = mod(p * 6.28318, 6.28318) - 250.;
  vec2 i = p;
  float c = 1.;
  for (int n = 0; n < 4; n++){
    float d = t * (1. - 3.5 / float(n + 1));
    i = p + vec2(cos(d - i.x) + sin(d + i.y), sin(d - i.y) + cos(d + i.x));
    c += 1. / length(vec2(p.x / (sin(i.x + d) / .005), p.y / (cos(i.y + d) / .005)));
  }
  c = 1.17 - pow(c / 4., 1.4);
  return pow(abs(c), 8.);
}

// Mosaïque : carreaux de côté c, joints adoucis selon la taille d'un pixel.
vec3 mosaique(vec2 p, float c, vec3 a, vec3 b){
  vec2 g = p / c, id = floor(g), f = abs(fract(g) - .5);
  float px = max(fwidth(g.x) + fwidth(g.y), .001);
  float joint = smoothstep(.5 - .045 - px * .5, .5 - .02 + px * .5, max(f.x, f.y));
  float r = hasard(id);
  vec3 col = mix(a, b, r * r) * (.86 + .28 * hasard(id + 7.));
  float net = clamp(1.6 - px * 2., 0., 1.);
  return mix(mix(a, b, .33), mix(col, col * .55 + .02, joint), net);
}

vec3 tons(vec3 c){ c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
`;

export function programme(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const nom = gl.getActiveUniform(p, i).name;
    u[nom.replace('[0]', '')] = gl.getUniformLocation(p, nom);
  }
  return { p, u };
}

export const PLEIN = `#version 300 es
in vec2 a; out vec2 v;
void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

export function pleinEcran(gl) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

// Repère de caméra : renvoie [droite, haut, avant].
export function repere(pos, cible) {
  const n = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = n(cible.map((x, i) => x - pos[i]));
  const r = n(c(f, [0, 1, 0]));
  return [r, c(r, f), f];
}
