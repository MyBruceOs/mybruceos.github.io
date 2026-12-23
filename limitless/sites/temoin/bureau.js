// Le bureau de Julie : le terrain qu'on vient de tirer n'était qu'une maquette, posée entre le téléphone et le planning.
// Même échelle que trace3d.js, au 1/50 : une unité vaut un mètre du jardin, donc deux centimètres du bureau.
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), douce = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, mel = (a, b, t) => a + (b - a) * t;
const BORD = [-8.8, 13.2, -16.8, 7.8], EP = 2;   // le plateau rouge : gauche, droite, fond, devant, puis son épaisseur

export const bureau = ({ avant }) => ({ T, S, sun, sol, ombre }) => {
  const mat = (color, plus) => new T.MeshLambertMaterial({ color, ...plus }), noir = mat('#242424'), blanc = mat('#ffffff'), rouge = mat('#dd2119');
  const [x0, x1, z0, z1] = BORD;
  sol.geometry = new T.PlaneGeometry(x1 - x0, z1 - z0); sol.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 36, bottom: -40, near: 1, far: 130 }); sun.position.set(-30, 46, 20); sun.shadow.radius = 4; sun.shadow.camera.updateProjectionMatrix();

  // un solide arrondi : un profil convexe étiré en largeur, aux arêtes rabattues
  function galet(pts, larg, biseau, m, rayon = .6) {
    const P = [], n = pts.length;
    pts.forEach((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), r = Math.min(p[2] ?? rayon, lu * .48, lv * .48);
      const A = [p[0] - u[0] / lu * r, p[1] - u[1] / lu * r], B = [p[0] + v[0] / lv * r, p[1] + v[1] / lv * r], na = [u[1] / lu, -u[0] / lu], nb = [v[1] / lv, -v[0] / lv];
      for (let k = 0; k <= 7; k++) { const t = k / 7, x = mel(mel(A[0], p[0], t), mel(p[0], B[0], t), t), y = mel(mel(A[1], p[1], t), mel(p[1], B[1], t), t); let nx = mel(na[0], nb[0], t), ny = mel(na[1], nb[1], t); const l = Math.hypot(nx, ny); P.push([x, y, nx / l, ny / l]); } });
    const pos = [], nor = [], ind = [], N = P.length, R = []; for (let j = 0; j <= 6; j++) R.push([-1, 1 - j / 6]); for (let j = 0; j <= 6; j++) R.push([1, j / 6]);
    for (const [s, t] of R) { const w = t * Math.PI / 2, c = Math.cos(w), d = Math.sin(w); for (const [x, y, nx, ny] of P) { pos.push(s * (larg / 2 - biseau + biseau * d), y - ny * biseau * (1 - c), x - nx * biseau * (1 - c)); nor.push(s * d, ny * c, nx * c); } }
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; ind.push(a, a + N, b, b, a + N, b + N); }
    for (const [j, s] of [[0, -1], [R.length - 1, 1]]) { const c = pos.length / 3; let sy = 0, sz = 0; for (let i = 0; i < N; i++) { sy += pos[(j * N + i) * 3 + 1]; sz += pos[(j * N + i) * 3 + 2]; } pos.push(pos[j * N * 3], sy / N, sz / N); nor.push(s, 0, 0); const d = pos.length / 3; for (let i = 0; i < N; i++) { const q = (j * N + i) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nor.push(s, 0, 0); } for (let i = 0; i < N; i++) s > 0 ? ind.push(c, d + (i + 1) % N, d + i) : ind.push(c, d + i, d + (i + 1) % N); }
    return ombre(new T.Mesh(geo(pos, nor, ind), m));
  }
  const geo = (pos, nor, ind) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(ind); return g; };
  // un boyau le long d'une courbe : le combiné, le cordon, l'anse de la tasse
  function boyau(courbe, n, rayons, m, c = 14) {
    const g = new T.BufferGeometry(), pos = new Float32Array((n + 1) * c * 3), nor = new Float32Array((n + 1) * c * 3), ind = [], A = new T.Vector3(), B = new T.Vector3(), t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), haut = new T.Vector3(0, 0, 1);
    for (let j = 0; j < n; j++) for (let i = 0; i < c; i++) { const a = j * c + i, b = j * c + (i + 1) % c; ind.push(a, a + c, b, b, a + c, b + c); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(ind);
    g.trace = (f) => { for (let j = 0; j <= n; j++) { const s = j / n, [ra, rb] = rayons(s); f(Math.max(0, s - .002), A); f(Math.min(1, s + .002), B); t.subVectors(B, A).normalize(); f(s, A); u.crossVectors(haut, t).normalize(); v.crossVectors(t, u); for (let i = 0; i < c; i++) { const w = i / c * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), q = (j * c + i) * 3; pos[q] = A.x + u.x * x * ra + v.x * y * rb; pos[q + 1] = A.y + u.y * x * ra + v.y * y * rb; pos[q + 2] = A.z + u.z * x * ra + v.z * y * rb; nor[q] = u.x * x * rb + v.x * y * ra; nor[q + 1] = u.y * x * rb + v.y * y * ra; nor[q + 2] = u.z * x * rb + v.z * y * ra; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
    g.trace(courbe); const o = ombre(new T.Mesh(g, m)); o.frustumCulled = false; return o;
  }
  const cyl = (r, h, m, x, y, z, r2 = r, n = 40) => { const c = ombre(new T.Mesh(new T.CylinderGeometry(r2, r, h, n), m)); c.position.set(x, y, z); return c; };

  // la table : la page elle-même, blanche, qui ne prend que les ombres
  const matTable = new T.ShadowMaterial({ transparent: false }); matTable.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace(/gl_FragColor = vec4\( color, opacity \* \( 1\.0 - getShadowMask\(\) \) \);/, 'gl_FragColor=vec4(mix(vec3(.60,.585,.58),vec3(1.),getShadowMask()),1.);'); };
  const table = ombre(new T.Mesh(new T.PlaneGeometry(600, 600), matTable), false); table.rotation.x = -Math.PI / 2; table.position.y = -EP; S.add(table);
  // les quatre chants du plateau
  for (const [w, h, x, z, ry] of [[x1 - x0, EP, (x0 + x1) / 2, z1, 0], [x1 - x0, EP, (x0 + x1) / 2, z0, Math.PI], [z1 - z0, EP, x1, (z0 + z1) / 2, Math.PI / 2], [z1 - z0, EP, x0, (z0 + z1) / 2, -Math.PI / 2]]) { const c = ombre(new T.Mesh(new T.PlaneGeometry(w, h), rouge)); c.position.set(x, -h / 2, z); c.rotation.y = ry; S.add(c); }

  // le téléphone
  const tel = new T.Group(); tel.position.set(-15.6, -EP, 8.6); tel.rotation.y = .42; S.add(tel);
  tel.add(galet([[-4.6, 0, .5], [5.2, 0, .5], [5.2, 1.3, .7], [-.6, 4.3, 1.4], [-4.3, 4.3, 1.1]], 11.4, .55, noir));
  const face = new T.Group(); face.position.set(0, 2.98, 2.02); face.rotation.x = Math.atan2(3, 5.8); tel.add(face);
  for (let i = 0; i < 12; i++) { const t = galet([[-.5, 0, .2], [.5, 0, .2], [.5, .34, .2], [-.5, .34, .2]], 1.28, .12, i === 11 ? rouge : blanc); t.position.set(((i % 3) - 1) * 1.72, .1, (Math.floor(i / 3) - 1.5) * 1.3 + .05); face.add(t); }
  for (const x of [-3.4, 3.4]) for (const z of [-3.6, -1.1]) tel.add(cyl(.42, .9, noir, x, 4.6, z, .34));
  const comb = new T.Group(); tel.add(comb); comb.add(boyau((s, o) => { const x = (s - .5) * 9.4; return o.set(x, 1.55 - Math.pow(Math.abs(x) / 4.7, 2.6) * .75, 0); }, 40, (s) => { const e = Math.pow(Math.abs(s - .5) * 2, 3); return [.62 + .25 * e, .86 + .3 * e]; }, noir, 20));
  for (const x of [-4.55, 4.55]) { comb.add(cyl(1.42, 1.0, noir, x, .28, 0, 1.24)); comb.add(cyl(1.24, .5, noir, x, .98, 0, .8)); comb.add(cyl(1.3, .12, noir, x, -.26, 0, 1.42)); }
  const bout = new T.Vector3(), pied = new T.Vector3(-5.5, .9, 1.4), Q = new T.Vector3();
  const file = (s, o) => { const a = Math.sin(Math.PI * s), v = s * Math.PI * 2 * 21, r = .36 * Math.min(1, s * 12, (1 - s) * 12); o.lerpVectors(pied, bout, s); o.y -= a * mel(1.2, 2.6, leve); o.x -= a * mel(1.6, 2.4, leve); o.y = Math.max(.45, o.y); o.x += Math.cos(v) * r; o.y += Math.sin(v) * r * .6; o.z += Math.sin(v) * r; return o; };
  let leve = 0, fil = -1, debout = false; const cordon = boyau((s, o) => o.set(s, 0, 0), 520, () => [.13, .13], noir, 6); tel.add(cordon);

  // le planning, avec votre visite déjà posée dessus
  const c = document.createElement('canvas'); c.width = 1400; c.height = 1000; const g = c.getContext('2d');
  g.fillStyle = '#1d1d1d'; g.fillRect(0, 0, 1400, 1000); const cw = 252, gx = 70, gy = 170, jour = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.'];
  g.fillStyle = '#fff'; g.font = '900 62px Overpass, Arial'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = '-2px'; jour.forEach((j, i) => g.fillText(j, gx + i * cw + 6, 128));
  g.fillStyle = '#4a4a4a'; for (let i = 0; i <= 5; i++) g.fillRect(gx + i * cw - 3, gy, 4, 760); for (let i = 0; i <= 4; i++) g.fillRect(gx, gy + i * 190, 5 * cw, 4);
  g.fillStyle = '#fff'; for (const [i, j, h] of [[0, 0, 2], [0, 3, 1], [1, 1, 3], [2, 0, 1], [3, 0, 2], [3, 3, 1], [4, 0, 1], [4, 2, 1]]) g.fillRect(gx + i * cw + 14, gy + j * 190 + 16, cw - 32, h * 190 - 32);
  g.fillStyle = '#e02a20'; g.fillRect(gx + 2 * cw + 14, gy + 2 * 190 + 16, cw - 32, 348); g.fillStyle = '#fff'; g.font = '900 74px Overpass, Arial'; g.fillText('Vous', gx + 2 * cw + 34, gy + 2 * 190 + 106); g.font = '800 50px Overpass, Arial'; g.fillText('14 h', gx + 2 * cw + 36, gy + 2 * 190 + 176);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const plan = new T.Group(); plan.position.set(25, -EP, -6.4); plan.rotation.y = -.14; S.add(plan);
  const bloc = ombre(new T.Mesh(new T.BoxGeometry(20.6, .5, 15), noir)); bloc.position.y = .25; const page = ombre(new T.Mesh(new T.PlaneGeometry(19.6, 14), new T.MeshLambertMaterial({ map: tx })), false); page.rotation.x = -Math.PI / 2; page.position.y = .52; plan.add(bloc, page);

  // la tasse et le crayon
  const tasse = new T.Group(); tasse.position.set(19, -EP, 9); S.add(tasse);
  tasse.add(ombre(new T.Mesh(new T.CylinderGeometry(2.15, 1.95, 4.4, 48, 1, true), mat('#dd2119', { side: T.DoubleSide })))); tasse.children[0].position.y = 2.2; tasse.add(cyl(1.95, .2, rouge, 0, .1, 0)); tasse.add(cyl(2.08, .1, mat('#2a1512'), 0, 3.5, 0));
  const lev = new T.Mesh(new T.RingGeometry(1.97, 2.15, 48), rouge); lev.rotation.x = -Math.PI / 2; lev.position.y = 4.4; tasse.add(lev);
  tasse.add(boyau((s, o) => { const w = -1.25 + s * 2.5; return o.set(2.0 + Math.cos(w) * 1.35, 2.25 + Math.sin(w) * 1.3, 0); }, 24, () => [.3, .26], rouge, 12)); tasse.rotation.y = -.5;
  const crayon = new T.Group(); crayon.position.set(3, -EP + .36, 12.6); crayon.rotation.set(Math.PI / 2, 0, 0); crayon.rotation.order = 'YXZ'; crayon.rotation.set(Math.PI / 2, 1.32, 0); S.add(crayon);
  crayon.add(cyl(.4, 6.6, rouge, 0, 0, 0, .4, 6), cyl(.4, .9, noir, 0, -3.7, 0, .4, 6), cyl(.4, 1.1, mat('#f1d9bd'), 0, 3.85, 0, .14, 6), cyl(.14, .4, noir, 0, 4.6, 0, 0, 6));

  return {
    arbres: [[9.8, -7.4, .8], [11.4, -3.4, .6]],
    // en largeur, le planning est à droite ; en hauteur, il passe à gauche, derrière le téléphone
    vue({ cam, p, W, H, sx, sy }) {
      const e = douce(p), a = W / H, d = a < 1, f = 2 * Math.tan(cam.fov * Math.PI / 360); if (d !== debout) { debout = d; plan.position.set(d ? -20.5 : 25, -EP, d ? -10.5 : -6.4); plan.rotation.y = d ? .1 : -.14; tasse.visible = !d; }
      const D = 5.5 * Math.pow((d ? (45.5 - 3.5 * borne((H - 640) / 120, 0, 1)) / (f * a) : 101 * borne(1.6 / a, 1, 1.7)) / 5.5, e), el = mel(80, d ? 50 : 47, e) * Math.PI / 180 + sy * .03, az = mel(.5, d ? -.1 : -.2, e) + sx * .05, c = [mel(0, d ? -3.4 : 1, e), mel(-.6, -1, e), mel(0, d ? 1 : -1, e)];
      cam.position.set(c[0] + Math.sin(az) * Math.cos(el) * D, c[1] + Math.sin(el) * D, c[2] + Math.cos(az) * Math.cos(el) * D); cam.up.set(0, 1, 0); cam.lookAt(c[0], c[1], c[2]);
      cam.setViewOffset(W, H, d ? 0 : -W * .13 * e, d ? H * (W < 760 ? .02 - .04 * borne((H - 640) / 200, 0, 1) : -.05) * e : 0, W, H); cam.far = 600; avant?.(p);
    },
    // au bout du recul, Julie décroche
    tour({ p, dt, calme }) {
      const v = p > .82 ? 1 : 0; leve = calme ? 1 : borne(leve + Math.sign(v - leve) * dt * 1.5, 0, 1); if (leve === fil) return leve.toFixed(3) + debout; fil = leve; const q = douce(leve);
      comb.position.set(-1.2 * q, 5.15 + 4.6 * q, -2.35 + 1.4 * q); comb.rotation.set(.3 * q, .22 * q, .42 * q); comb.updateMatrix(); bout.set(-5.7, .3, 0).applyMatrix4(comb.matrix); cordon.geometry.trace(file); return leve.toFixed(3) + debout;
    },
  };
};
