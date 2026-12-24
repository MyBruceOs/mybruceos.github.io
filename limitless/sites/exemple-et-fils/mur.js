// Le mur : 142 pierres, une par bassin. Elles tombent à leur place, puis chacune dit sa commune et son année.
export const COMMUNES = [['Saint-Exemple', 31], ['Villeneuve-l’Essai', 24], ['Châteaumodèle', 22], ['Montbrouillon', 19], ['L’Isle-sur-Maquette', 17], ['Témoin-les-Bains', 16], ['Croquis-du-Rhône', 13]];
const V = 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const F = `precision highp float;varying vec2 p;uniform sampler2D uC,uI,uE;uniform float uH;uniform vec2 uP;uniform vec3 uT[14];uniform vec4 uB[14];uniform vec3 uFond;
float num(vec2 u){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;return floor(texture2D(uI,u).r*255.+.5);}
vec4 etat(float n){return texture2D(uE,vec2((n+.5)/144.,.5));}
vec4 teinte(vec2 u,float n){vec4 c=texture2D(uC,u),e=etat(n);float l=dot(c.rgb,vec3(.3,.59,.11));
  vec3 q=mix(c.rgb,uFond*(.62+.55*l)*c.a,e.g*.86);q=mix(q,c.rgb*1.16+vec3(.05,.035,.01)*c.a,e.b);return vec4(q,c.a);}
float est(vec2 w,float n){float m=num(w);return n>0.?1.-step(.5,abs(m-n)):(m>0.?step(.99,etat(m).r):0.);}
float couv(vec2 u,float n){vec2 q=u*uP-.5,f=fract(q),b=(floor(q)+.5)/uP,d=1./uP;return mix(mix(est(b,n),est(b+vec2(d.x,0.),n),f.x),mix(est(b+vec2(0.,d.y),n),est(b+d,n),f.x),f.y);}
float ici(vec2 w,float n){return n<=0.&&num(w)<.5?1.:est(w,n);}
vec4 bord(vec4 c,vec2 u,float n){float k=couv(u,n);if(k<=0.)return vec4(0.);vec2 d=5./uP;float z=min(min(ici(u+vec2(d.x,0.),n),ici(u-vec2(d.x,0.),n)),min(ici(u+vec2(0.,d.y),n),ici(u-vec2(0.,d.y),n)));return c*k*mix(smoothstep(.06,.24,dot(c.rgb,vec3(.3,.59,.11))),1.,z);}
void main(){vec2 u=vec2(p.x,(p.y-(1.-uH))/uH);vec4 c=vec4(0.);
  float n=num(u);if(n>0.)c=bord(teinte(u,n),u,0.);
  for(int i=0;i<14;i++){vec3 t=uT[i];if(t.x<=0.)continue;vec2 w=u+vec2(t.z*(u.y+t.y),t.y);vec4 q=uB[i];if(w.x<q.x||w.y<q.y||w.x>q.z||w.y>q.w)continue;vec4 d=bord(teinte(w,t.x),w,t.x);c=d+c*(1.-d.a);}
  gl_FragColor=c;}`;
const charge = (s) => new Promise((o, n) => { const i = new Image(); i.onload = () => o(i); i.onerror = n; i.src = s; });

export async function mur({ scene, toile, bulle, dire, annee, boutons }) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // trois murs, un par format d'écran : on change de mur quand l'écran tourne
  const tel = matchMedia('(max-width: 760px)'), haut = matchMedia('(max-aspect-ratio: 1/1)'), nom = () => tel.matches ? 'mur-m' : haut.matches ? 'mur-t' : 'mur';
  const images = (f) => Promise.all([charge(`m/${f}.webp`), charge(`m/${f}-pierres.png`)]);
  let format = nom(); const [couleur, carte] = await images(format);
  // à qui est chaque pierre : les plus anciennes en bas, les communes mêlées
  const N = 142; let g = 7; const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const sac = COMMUNES.flatMap(([, n], i) => Array(n).fill(i)); for (let i = N - 1; i > 0; i--) { const j = Math.floor(al() * (i + 1)); [sac[i], sac[j]] = [sac[j], sac[i]]; }
  const an = (i) => 1987 + Math.floor(Math.pow(i / N, .82) * 39.99);
  const c2 = document.createElement('canvas'), x2 = c2.getContext('2d', { willReadFrequently: true }); let px;
  const releve = (carte) => { c2.width = carte.width; c2.height = carte.height; x2.drawImage(carte, 0, 0); px = x2.getImageData(0, 0, c2.width, c2.height).data; }; releve(carte);
  const lire = (u, v) => { if (u < 0 || v < 0 || u >= 1 || v >= 1) return 0; return px[(Math.floor(v * c2.height) * c2.width + Math.floor(u * c2.width)) * 4]; };

  const gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(h)); return null; } gl.attachShader(pr, h); }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const posees = [], tex = (n, src, f, pm) => { gl.deleteTexture(posees[n] || null); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, posees[n] = gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
  tex(0, couleur, gl.LINEAR, true); tex(1, carte, gl.NEAREST, false); tex(2, null, gl.NEAREST, false);
  const u = (n) => gl.getUniformLocation(pr, n), U = { H: u('uH'), T: u('uT'), B: u('uB'), F: u('uFond') }; gl.uniform1i(u('uC'), 0); gl.uniform1i(u('uI'), 1); gl.uniform1i(u('uE'), 2); gl.uniform3f(U.F, .886, .627, .141);
  const E = new Uint8Array(144 * 4), doux = new Float32Array(144 * 2), chute = new Float32Array(42), HAUT = 1 / 1.7;   // le mur occupe le bas de la toile, le reste est l'espace de chute
  gl.uniform1f(U.H, HAUT); gl.uniform2f(u('uP'), c2.width, c2.height);

  // chaque pierre part à son heure : lentement au début, puis le rythme prend
  const depart = Array.from({ length: N }, (_, i) => 260 + 4300 * Math.pow(i / N, .74) + (al() - .5) * 90), DUREE = 430, FIN = depart[N - 1] + DUREE + 100;
  const pente = Array.from({ length: N }, () => (al() - .5) * .16);
  // la place de chaque pierre dans l'image ; celles qui touchent les bords tombent droit, sinon elles sortiraient du cadre
  const boites = new Float32Array(144 * 4), cadres = new Float32Array(56);
  const cadrer = () => {
    const W = c2.width, h = c2.height, B = Array.from({ length: 144 }, () => [W, h, 0, 0]);
    for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const k = px[(y * W + x) * 4]; if (k) { const b = B[k]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } }
    B.forEach((b, k) => { boites.set([(b[0] - 2) / W, (b[1] - 2) / h, (b[2] + 3) / W, (b[3] + 3) / h], k * 4); if (k && k <= N && (b[0] < W * .09 || b[2] > W * .91)) pente[k - 1] = 0; });
    gl.uniform2f(u('uP'), W, h);
  };
  cadrer();
  let t0 = calme ? -1e9 : 0, commune = -1, vise = 0, bat = -1, id = 0, vu = false, fini = false, avant = 0;
  const pose = (t) => { let n = 0, k = 0; chute.fill(0); for (let i = 0; i < N; i++) { const f = (t - depart[i]) / DUREE; if (f >= 1) { E[(i + 1) * 4] = 255; n = i + 1; } else if (f > 0 && k < 14) { const r = 1 - f * f; chute[k * 3] = i + 1; chute[k * 3 + 1] = r * .95; chute[k * 3 + 2] = pente[i] * r; k++; n = i + 1; } } return n; };
  function peint(t) {
    const q = Math.min(devicePixelRatio || 1, 2), w = Math.round(toile.clientWidth * q), h = Math.round(toile.clientHeight * q); if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; gl.viewport(0, 0, w, h); }
    const n = pose(t - t0); let bouge = t - t0 < FIN;
    for (let i = 1; i <= N; i++) {
      const c = sac[i - 1], a = commune >= 0 && c !== commune ? 1 : 0, b = (commune >= 0 && c === commune) || vise === i ? 1 : 0;
      for (const [k, z] of [[0, a], [1, b]]) { const o = i * 2 + k, d = z - doux[o]; doux[o] += calme ? d : d * .16; if (Math.abs(d) > .004) bouge = true; else doux[o] = z; E[i * 4 + 1 + k] = doux[o] * 255; }
      E[i * 4 + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE2); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 144, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, E); gl.uniform3fv(U.T, chute); for (let k = 0; k < 14; k++) cadres.set(boites.subarray(chute[k * 3] * 4, chute[k * 3] * 4 + 4), k * 4); gl.uniform4fv(U.B, cadres);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (annee && n !== bat) { bat = n; annee.textContent = n ? an(Math.min(N - 1, n - 1)) : 1987; }
    return bouge;
  }
  const tour = (t) => { id = 0; if (!t0) t0 = t; if (!fini && scrollY > 30) t0 -= 2.5 * Math.min(60, t - avant); avant = t;   // le visiteur descend déjà : le montage se presse
    const b = peint(t); if (!fini && t - t0 >= FIN) { fini = true; scene.dataset.monte = 1; scene.dispatchEvent(new Event('monte')); } if (b && vu) id = requestAnimationFrame(tour); };
  const relance = () => { if (!id && vu) id = requestAnimationFrame(tour); };
  new IntersectionObserver(([e]) => { vu = e.isIntersecting; relance(); }, { threshold: .15 }).observe(toile);
  new ResizeObserver(relance).observe(toile); toile.addEventListener('webglcontextlost', () => { scene.classList.remove('vive'); document.documentElement.classList.remove('js'); });
  const tourne = async () => { const f = nom(); if (f === format) return; format = f; const [a, b] = await images(f); if (f !== format || gl.isContextLost()) return; tex(0, a, gl.LINEAR, true); tex(1, b, gl.NEAREST, false); releve(b); cadrer(); oublie(); relance(); };
  tel.addEventListener('change', tourne); haut.addEventListener('change', tourne);

  const premier = COMMUNES.map((_, c) => an(sac.indexOf(c)));
  const choisir = (c) => { commune = c; boutons.forEach((b, i) => b.setAttribute('aria-pressed', i === c)); dire.textContent = c < 0 ? dire.dataset.repos : `${COMMUNES[c][1]} bassins à ${COMMUNES[c][0]}, le premier en ${premier[c]}.`; oublie(); relance(); };
  let tenu = -1; dire.dataset.repos = dire.textContent;
  boutons.forEach((b, i) => { b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') choisir(i); }); b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') choisir(tenu); }); b.addEventListener('click', () => { tenu = tenu === i ? -1 : i; choisir(tenu); }); });
  // la pierre qu'on désigne, à la souris ou d'un appui du doigt ; le grand chiffre donne son année une fois le mur monté
  const chiffre = (a) => { if (annee && bat === N) annee.textContent = a || an(N - 1); }, oublie = () => { vise = 0; bulle.classList.remove('la'); chiffre(commune >= 0 && premier[commune]); };
  const montrer = (e) => {
    const r = toile.getBoundingClientRect(), n = lire((e.clientX - r.left) / r.width, ((e.clientY - r.top) / r.height - (1 - HAUT)) / HAUT); vise = n; chiffre(n ? an(n - 1) : commune >= 0 && premier[commune]);
    if (n) { bulle.textContent = `${COMMUNES[sac[n - 1]][0]}, ${an(n - 1)}`; const s = scene.getBoundingClientRect(); bulle.style.translate = `${Math.min(e.clientX - s.left + 16, s.width - bulle.offsetWidth - 12)}px ${e.clientY - s.top - 52}px`; }
    bulle.classList.toggle('la', !!n); relance();
  };
  toile.addEventListener('pointermove', montrer, { passive: true }); toile.addEventListener('click', montrer);
  toile.addEventListener('pointerleave', () => { oublie(); relance(); });
  return true;
}
