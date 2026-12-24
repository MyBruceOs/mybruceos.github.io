// La 143e pierre : elle quitte le mur, passe de main en main et finit dans le trou qui l'attend au pied de la page.
// Le défilement décide quand elle part, la pesanteur décide comment elle tombe. Posée, elle n'est qu'un élément de la page :
// elle défile avec son appui, sans calcul. La boucle d'animation ne tourne que pendant une chute ou un choc.

/* Réglages, en hauteurs d'écran et en secondes. PART : l'appui suivant est assez visible pour qu'elle parte ; RETOUR : marge avant qu'elle remonte ;
   ECART : plus grand écart voulu entre deux appuis ; GESTE, sur un outil puis sur un rebord, et TENUE, le temps minimal de pose : en temps normal, puis
   quand elle a pris du RETARD sur le lecteur ; ELAN : vitesse au décrochage ; TROP_VITE : au-delà, elle attend au-dessus de l'écran */
const G = 2.6, PART = .84, RETOUR = .08, ECART = .70, GESTE = [[.26, .20], [.18, .14]], TENUE = [.12, .04], RETARD = .65, ELAN = [.22, .45], REMBOBINE = .34, TROP_VITE = 1.8;
/* La planche : 24 vues d'un tour, les vues 0 et 12 avec leur reste de mortier, puis l'ombre portée sur un outil. En pixels de case, depuis le centre :
   PIEDS, le bord avant du dessous quand elle pose sur l'une de ses quatre faces ; APLOMB, en degrés, ce qui met cette face à plat, elle est mal équarrie ; ASSISE, le milieu du dessous (sur un outil vu de trois quarts) ;
   COUPE, la demi-hauteur et la demi-profondeur du bloc, vu de 18 degrés au-dessus. PIED : le point de contact dans la case de l'ombre.
   MORTIER : ce qu'elle s'enfonce dans la truelle, en largeurs de pierre. BASCULE : jusqu'où elle verse autour de son arête avant de quitter un rebord */
const CASE = [400, 260], PIED = [.388, .576], LARGE = 346, ASSISE = 67.3, PIEDS = [90, 91, 90, 100], APLOMB = [-1, 2, 2, 1], COUPE = [70.7, 77], PLONGEE = Math.PI / 10, MORTIER = .076, BASCULE = 34;
/* Le trou dans le pan de mur, en fractions ; puis la pierre posée sur chaque mur d'ouverture : place, hauteur, travers. Ce mur est vu de face : elle aussi */
const TROU = [.6788, .2669], MURS = { mur: [.727, .066, 3], 'mur-t': [.779, .034, -3], 'mur-m': [.80, .030, 1] }, FACE = -1;
/* Les outils, dans l'ordre de la page ; leur point de contact est l'origine de transformation donnée par le CSS. En fractions de l'image, pointe :
   d'où la pierre part, main : autour de quoi l'outil tourne. En degrés, penche : la bascule, choc : l'enfoncement, cran : ce que la clé garde,
   fer : la pente de l'appui. recul : l'outil se retire de dessous la pierre, qui reste sur l'axe */
const OUTILS = [
  { nom: 'pelle', pointe: [.0368, .8421], main: [.4595, .5383], penche: 22, choc: 9, cran: 0, fer: 0, recul: 1 },
  { nom: 'truelle', pointe: [.0239, .8898], main: [.6367, .3776], penche: 22, choc: 7, cran: 0, fer: 0, recul: 1 },
  { nom: 'cle', pointe: [.0189, .2242], main: [.8804, .6868], penche: 8, choc: 0, cran: 11, fer: 5.4, recul: 0 },
];
const OMBRE = '#1a0f05';   // un brun presque noir : plus sombre que tous les fonds de la page, il ne peut qu'assombrir

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lisse = (x) => (x = borne(x)) * x * (3 - 2 * x), mele = (a, b, t) => a + (b - a) * t;
const tourne = (x, y, d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const face = (v) => Math.round((v + .1) / 6) * 6;            // la face sur laquelle elle pose, en vues
// le bord avant du dessous, sous le centre, quand le bloc est tourné à la vue v en partant de la face f : c'est l'arête autour de laquelle elle verse
const pied = (v, f) => {
  const [a, b] = f / 6 % 2 ? [COUPE[1], COUPE[0]] : COUPE, c = Math.cos(PLONGEE), s = Math.sin(PLONGEE), t = (v - f) * Math.PI / 12, haut = a * c + b * s;
  return PIEDS[(f / 6 % 4 + 4) % 4] - haut + Math.cos(t) * haut + Math.sin(t) * (b * c - a * s);
};
// les deux faces visibles du bloc à la vue v : haut, arête entre elles et bas, sous le centre ; n : quel angle du bloc fait cette arête
const profil = (v) => {
  const t = v * Math.PI / 12, c = Math.cos(PLONGEE), s = Math.sin(PLONGEE); let y = [], pres = -1e9, n = 0;
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([j, k], m) => { const h = j * COUPE[0] * Math.cos(t) - k * COUPE[1] * Math.sin(t), z = k * COUPE[1] * Math.cos(t) + j * COUPE[0] * Math.sin(t); y[m] = z * s - h * c; if (z * c + h * s > pres) { pres = z * c + h * s; n = m; } });
  return { haut: Math.min(...y), arete: y[n], bas: Math.max(...y), n };
};
const charge = (s) => new Promise((o, n) => { const i = new Image(); i.onload = () => o(i); i.onerror = n; i.src = s; });

export async function chute({ scene }) {
  const doc = document.documentElement, q = (s) => [...document.querySelectorAll(s)], calme = matchMedia('(prefers-reduced-motion: reduce), (max-height: 499px)');
  const [planche] = await Promise.all([charge('m/pierre.webp'), document.fonts.ready]); if (calme.matches) return doc.classList.remove('chute');
  const phrase = q('.rocher strong')[0], filets = q('.prix li'), communes = q('.communes button'), muret = q('.muret')[0], sections = q('.enseigne, .sol, .equipe, .prix, .soir');
  // un calque de la taille de la page, qui rogne ce qui dépasse et laisse passer les clics
  const calque = document.createElement('div'); calque.className = 'calque'; calque.setAttribute('aria-hidden', 'true'); document.body.append(calque);
  const ajoute = (cls) => { const e = document.createElement('canvas'); e.className = cls; calque.append(e); return e; };
  const ombre = ajoute('pierre-ombre'), touche = ajoute('pierre-touche'), pierre = ajoute('pierre');
  const montre = (e, oui) => { e.style.visibility = oui ? 'visible' : 'hidden'; }, va = (e, x, y, r = 0, z = 1) => { e.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${z.toFixed(3)})`; };
  const outils = q('.qui').map((qui, n) => ({ ...OUTILS[n], qui, img: qui.querySelector('img') }));
  // l'empreinte dans le mortier : même image, même place ; montrée sous la pierre, puis découverte à mesure qu'elle glisse
  const marque = outils[1].img.cloneNode(); Object.assign(marque, { src: 'm/truelle-empreinte.webp', alt: '', className: 'marque' }); outils[1].img.after(marque); outils[1].marque = marque;

  // la page : écran, largeur et échelle de la pierre, appuis, et pour chacun ses seuils de défilement (départ vers lui, retour au précédent)
  let H, P, K, A = [], S, R, fin, forme = null;
  // la pierre : appui courant, film de la chute, dernier choc
  let i = -1, film = null, choc = null, crantee = false, attend = false, horloge = 0, avant = 0, boucle = 0;
  const rang = (nom) => A.findIndex((a) => a.nom === nom), ecran = (n) => A[n].y - scrollY;

  function mesurer() {
    H = doc.clientHeight; const W = doc.clientWidth, y0 = scrollY, haut = matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)').matches;
    const boite = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + y0, l: r.width, h: r.height }; }, mr = boite(muret), mu = boite(scene);
    P = mr.l * .1571; K = P / LARGE; sections.forEach((e) => { e.haut = boite(e).y; });
    for (const o of outils) {
      const s = getComputedStyle(o.img), [ox, oy] = s.transformOrigin.split(' ').map(parseFloat), b = boite(o.qui), rel = ([x, y]) => [x * o.img.offsetWidth - ox, y * o.img.offsetHeight - oy];
      Object.assign(o, { x: b.x + o.img.offsetLeft + ox, y: b.y + o.img.offsetTop + oy, sens: s.scale.startsWith('-1') ? -1 : 1, versPointe: rel(o.pointe), versMain: rel(o.main), cx: ox / o.img.offsetWidth });
    }
    const X = outils[0].x, bord = (nom, y, libre = true, x = X) => ({ nom, x, y, libre, rho: 0, e: 1 }), [fx, fy, travers] = MURS[W <= 760 ? 'mur-m' : haut ? 'mur-t' : 'mur'];
    // sur la phrase, elle pose sur le haut des capitales, un peu en surplomb : elle partira par la gauche, dans la gouttière, à côté du texte
    const texte = document.createRange(); texte.selectNodeContents(phrase); const ligne = texte.getClientRects()[0], gauche = ligne.left, corps = parseFloat(getComputedStyle(phrase).fontSize), f = filets.map(boite);
    // sur le rebord du vert, elle se décale s'il le faut pour ne pas couvrir la dernière rangée de communes
    const rangees = communes.map(boite), xVert = haut ? X : Math.max(X, ...rangees.filter((b) => b.y + b.h - 12 > sections[2].haut - .56 * P).map((b) => b.x + b.l + .68 * P));
    const L = [
      { ...bord('mur', mu.y + fy * mu.h, false, mu.x + fx * mu.l), rho: travers, e: haut ? .9 : .92 },
      ...W <= 760 ? rangees.slice(1).filter((b, n) => { const t = boite(communes[n].lastElementChild); return t.x + t.l < X - .54 * P; }).map((b) => bord('commune', b.y - 1)) : [], bord('vert', sections[2].haut, true, xVert),
      ...outils.filter((o) => !o.img.complete || o.img.naturalWidth).map((o) => ({ ...bord(o.nom, o.y, false, o.x), outil: o })),
      bord('creme', sections[3].haut, true, haut ? X : X - P * .5),
      ...haut ? [...f.map((b) => bord('filet', b.y)), bord('filet', f.at(-1).y + f.at(-1).h - 3, W > 760)] : [{ ...bord('phrase', (ligne.top + ligne.bottom) / 2 + y0 - corps * .37, false, gauche + .22 * P), coin: gauche }],
      bord('soir', sections[4].haut, true, haut ? X : gauche - .66 * P), bord('trou', mr.y + TROU[1] * mr.h + PIEDS[0] * K, false, mr.x + TROU[0] * mr.l),
    ];
    // des appuis facultatifs, on ne garde que ceux qu'il faut pour rester sous l'écart voulu, au plus près d'un partage égal : le chemin le moins coûteux
    const cout = [0], de = []; L.forEach((a, n) => { if (n) cout[n] = 1e9; for (let m = n - 1; m >= 0; m--) { const e = (a.y - L[m].y) / ECART / H, c = cout[m] + 1 + e * e + 99 * Math.max(0, e - 1); if (c < cout[n]) { cout[n] = c; de[n] = m; } if (!L[m].libre) break; } });
    A = []; for (let n = L.length - 1; n >= 0; n = de[n] ?? -1) A.unshift(L[n]);
    fin = A.length - 1; const max = doc.scrollHeight - H;
    // sa rotation, en vues : un quart de tour d'un rebord, un demi-tour de la pelle et pour finir, aucun quand elle emporte son mortier ou quitte la phrase.
    // On compte depuis la fin, le trou attend la vue 0 ; sur un outil et sur le mur d'ouverture elle pose toujours à plat, vue 0 ou 12
    A[fin].vue = 0; for (let n = fin - 1; n >= 0; n--) {
      const { nom, outil } = A[n], v = A[n + 1].vue, quart = v / 6 % 2, q = outil || !n ? (quart ? 1 : nom === 'truelle' ? 0 : 2) : nom === 'phrase' ? 0 : n + 1 === fin ? 2 : 1; A[n].vue = v - 6 * q;
    }
    A[0].vue += FACE; for (const a of A) { a.face = face(a.vue); if (a !== A[0] && a !== A[fin] && !a.outil) a.rho = APLOMB[(a.face / 6 % 4 + 4) % 4]; }
    S = A.map((a, n) => n ? Math.max(24, Math.min(a.y - PART * H, max - 6, Math.max(A[n - 1].y - .1 * H, a.y - .96 * H))) : -1e9); R = S.map((s) => Math.max(s - RETOUR * H, 8));
    const px = Math.min(devicePixelRatio || 1, 2), taille = (c, l, h, f) => { c.width = l * f; c.height = h * f; c.style.width = `${l}px`; c.style.height = `${h}px`; c.vue = null; }, [l, h] = CASE.map((c) => c * K);
    taille(pierre, l, h, Math.min(px, 1 / K)); taille(ombre, l, h, .4); taille(touche, l * 1.5, h * 1.5, px);
  }

  /* ---- l'outil : où va un point du fer quand il penche de d degrés autour de la main et recule de rx (repère de l'image, contact en 0) */
  const levier = (o, d, rx, [x, y]) => { const [a, b] = tourne(x - o.versMain[0], y - o.versMain[1], d); return [a + o.versMain[0] + rx, b + o.versMain[1]]; };
  const placer = (o, d, rx) => { o.d = d; for (const e of [o.img, o.marque]) if (e) d || rx ? va(e, ...levier(o, d, rx, [0, 0]), d) : e.style.transform = ''; };
  const repos = (o) => crantee ? -o.cran : 0;
  // le geste de départ, u de 0 à 1 : l'outil penche, la pierre glisse jusqu'à la pointe, l'outil se retire d'autant
  const geste = (o, u) => { const d = -o.cran - o.penche * lisse(u), g = borne((u - .25) / .75) ** 2, [x, y] = levier(o, d, 0, o.versPointe.map((v) => v * g)); return { d, rx: o.recul ? -x : 0, x: o.recul ? 0 : x, y }; };

  /* ---- la pierre : son centre (x, y), son travers (rho), sa taille (e), sa vue et sa hauteur au-dessus de la page (z) */
  const centre = (a, x, y, rho, base) => { const [u, v] = tourne(0, -base * K * a.e, rho); return { x: x + u, y: y + v, rho, e: a.e, vue: a.vue, z: 0 }; };
  function posee(n, d) {              // au repos sur l'appui n, l'outil étant penché de d
    const a = A[n], o = a.outil; if (!o) return centre(a, a.x, a.y, a.rho, pied(a.vue, a.face));
    d ??= repos(o); const [x, y] = levier(o, d, 0, [0, 0]); return centre(a, a.x + x * o.sens, a.y + y, (o.fer + d) * o.sens, ASSISE);
  }
  function depart(n, u) {             // elle glisse de l'outil, ou verse par-dessus le rebord sans que son arête le quitte
    const a = A[n], o = a.outil;
    if (a.coin) {                     // sur la phrase : elle glisse vers le bord du texte, puis verse autour du coin
      const d = mele(a.coin - a.x, .30 * P, lisse(u)), rho = a.rho * (1 - u) - 26 * borne(u * 1.9 - .9) ** 2, [x, y] = tourne(-d, -pied(a.vue, a.face) * K, rho); return { x: a.coin + x, y: a.y + y, rho, e: a.e, vue: a.vue, z: .1 * u };
    }
    if (!o) { const t = u ** 1.7, vue = a.vue + BASCULE / 15 * t; return { ...centre(a, a.x, a.y, a.rho * (1 - t), pied(vue, a.face)), vue, z: .12 * t }; }
    const g = geste(o, u); return { ...centre(a, a.x + g.x * o.sens, a.y + g.y, (o.fer + g.d) * o.sens, ASSISE), z: .1 * u };
  }
  const mortiers = ['truelle', 'cle'];   // elle emporte un peu du lit de la truelle, et le garde jusqu'à ce qu'elle quitte la clé
  // en retard : l'appui suivant est déjà haut dans l'écran. Elle écourte alors sa pose et son geste, jamais la pesanteur
  const tard = (n) => +(n >= 0 && n < fin && ecran(n + 1) < RETARD * H);
  // une chute de a vers b : le geste (ta), puis la pesanteur seule (tb). « air » : la pierre est déjà lancée, à la vitesse air.v
  function tourner(a, b, air) {
    const g = G * H, r = tard(a), ta = air ? 0 : GESTE[r][A[a].outil ? 0 : 1], d = air || depart(a, 1), c = posee(b, A[b].nom === 'cle' ? 0 : undefined), mou = A[b].nom === 'truelle' ? MORTIER * P : 0;
    const v = air ? air.v : Math.max(ELAN[r] * H, (d.y - depart(a, 1 - .016 / ta).y) / .016), tb = (Math.sqrt(v * v + 2 * g * Math.max(12, c.y - mou - d.y)) - v) / g; while (c.vue < d.vue - .01) c.vue += 24;
    // w : sa vitesse de rotation au décrochage, rapportée à la moyenne de la chute. D'un rebord elle tourne déjà, d'un outil elle prend son élan
    const w = air ? 1 : A[a].outil || c.vue - d.vue < .01 ? 0 : borne((d.vue - depart(a, 1 - .016 / ta).vue) / .016 * tb / (c.vue - d.vue), 0, 3.4);
    return { a, b, ta, tb, v, g, d, c, w, s: 0, sens: 1, fin: ta + tb, mortier: !air && mortiers.includes(A[a].nom) };
  }
  function pose({ a, ta, tb, v, g, d, c, w, s }) {
    if (s < ta) return depart(a, s / ta); const t = Math.min(s - ta, tb), p = t / tb, m = (k) => mele(d[k], c[k], p);
    return { x: m('x'), y: d.y + v * t + g * t * t / 2, rho: m('rho'), e: m('e'), vue: mele(d.vue, c.vue, p + (w - 1) * p * (1 - p) ** 2), z: Math.max(d.z * (1 - p), Math.sin(Math.PI * p) ** .7) };
  }

  /* ---- le dessin */
  const vignette = (c, n) => c.getContext('2d').drawImage(planche, n % 6 * CASE[0], Math.floor(n / 6) * CASE[1], ...CASE, 0, 0, c.width, c.height);
  const vierge = (c) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); return x; };
  // entre deux vues de la planche, on garde la plus proche, une seule et bien nette, et on étire en hauteur ses deux faces de ce qu'il faut : elle tourne sans à-coup
  function etirer(c, n, m, v) {
    const x = vierge(c), k = c.height / CASE[1], mi = CASE[1] / 2, A = profil(n), B = profil(v), sx = m % 6 * CASE[0], sy = Math.floor(m / 6) * CASE[1], r = (a, b) => borne(a / b, .6, 1.6);
    if (Math.abs(v - n) < .02) return vignette(c, m);
    if (A.n !== B.n) { const h = c.height * r(B.bas, A.bas); return x.drawImage(planche, sx, sy, ...CASE, 0, (c.height - h) / 2, c.width, h); }
    const coupe = mi + A.arete, y = Math.round((mi + B.arete) * k), h1 = coupe * k * r(B.arete - B.haut, A.arete - A.haut), h2 = (CASE[1] - coupe) * k * r(B.bas - B.arete, A.bas - A.arete);
    x.drawImage(planche, sx, sy, CASE[0], coupe, 0, y - h1, c.width, h1); x.drawImage(planche, sx, sy + coupe, CASE[0], CASE[1] - coupe, 0, y, c.width, h2);
  }
  function dessiner(p, mortier) {
    const v = (p.vue % 24 + 24) % 24, n = Math.round(v), j = n % 24, m = mortier && j % 12 === 0 ? 24 + j / 12 : j, vue = m + v.toFixed(2);
    if (pierre.vue !== vue) { pierre.vue = vue; etirer(pierre, n, m, v); }
    if (ombre.vue !== j) { ombre.vue = j; const x = vierge(ombre); vignette(ombre, j); x.globalCompositeOperation = 'source-in'; x.fillStyle = OMBRE; x.fillRect(0, 0, ombre.width, ombre.height); }
  }
  // sur un outil, l'ombre portée se découpe à la forme du fer ; sur un rebord, celle du CSS suffit
  function decouper(o) {
    if (touche.vue === o) return; touche.vue = !o || o.img.complete ? o : null; touche.classList.toggle('fer', !!o); const x = vierge(touche), u = touche.width / 600 / K; if (!o) return; const [ox, oy] = getComputedStyle(o.img).transformOrigin.split(' ').map(parseFloat);
    vignette(touche, 26); x.globalCompositeOperation = 'destination-in'; x.setTransform(u * o.sens, 0, 0, u, PIED[0] * touche.width, PIED[1] * touche.height); x.drawImage(o.img, -ox, -oy, o.img.offsetWidth, o.img.offsetHeight); x.resetTransform();
  }
  function peindre() {
    const f = film, t = choc && !f ? horloge - choc.t : 9;
    for (const o of outils) {         // au repos, dans le geste, ou sous le choc
      let d = repos(o), rx = 0; const m = Math.exp(-10 * t);
      if (f && A[f.a]?.outil === o) { const g = geste(o, Math.min(1, f.s / f.ta)), k = 1 - lisse((f.s - f.ta) / Math.min(.5, f.tb)); d = mele(-o.cran, g.d, k); rx = g.rx * k; }
      else if (f?.rebours && A[f.b].outil === o) d = -o.cran * lisse((f.s / f.fin - .6) / .4);
      else if (t < 1 && A[i].outil === o) d = o.cran ? -o.cran * (1 - m * (Math.cos(16 * t) + .62 * Math.sin(16 * t))) : -o.choc * m * Math.sin(23 * t);
      placer(o, d, rx);
    }
    if (i < 0 && !f) { for (const e of [pierre, ombre, touche]) montre(e, false); return; }
    const p = f ? pose(f) : posee(i, A[i].outil?.d), ici = f ? f.a < 0 || f.s - f.ta > f.tb / 2 ? f.b : f.a : i, a = A[ici], coin = [p.x - CASE[0] / 2 * K, p.y - CASE[1] / 2 * K];
    // le contact : un seul rebond de trois pixels ; la phrase cède un peu sous le poids ; dans le mortier, elle s'enfonce sans rebondir
    const mou = a.nom === 'truelle', cede = !f && a.nom === 'phrase' && t < .45 ? .03 * P * Math.exp(-11 * t) * Math.sin(20 * t) : 0; phrase.style.transform = cede ? `translateY(${cede.toFixed(2)}px)` : '';
    coin[1] += mou ? (f ? 0 : -MORTIER * P * (1 - lisse(t / .18))) : cede - (t < .11 ? 12 * t / .11 * (1 - t / .11) : 0);
    // l'ombre de contact, courte : sous elle tant qu'elle est posée, sur l'appui quand elle arrive
    const o = a.outil, la = f && f.s > f.ta ? f.c : p, loin = la === p ? 0 : ici === f.b ? borne((la.y - p.y) / P) : 1, pres = borne(1 - 2 * loin), base = o ? ASSISE : pied(a.vue, a.face) - 3, [bx, by] = tourne(0, base * K, la.rho);
    // l'ombre sur la page : vers le bas à droite, elle s'écarte et pâlit avec la hauteur ; d'un outil, elle tombe loin derrière lui. Dans le trou, l'image du mur a déjà la sienne
    const z = a.outil ? Math.max(.5, p.z) : p.z; dessiner(p, f ? f.mortier : mortiers.includes(a.nom)); va(pierre, ...coin, p.rho, p.e);
    va(ombre, coin[0] + (.06 + .20 * z) * P, coin[1] + (.05 + .40 * z) * P, p.rho, p.e * (1 + .06 * z)); ombre.style.opacity = ((.50 - .30 * z) * (a.nom === 'trou' ? loin : 1)).toFixed(3); ombre.style.filter = `blur(${((.026 + .055 * z) * P).toFixed(1)}px)`;
    decouper(o); va(touche, la.x + bx - PIED[0] * 600 * K, la.y + by - PIED[1] * 390 * K, o ? la.rho - o.fer * o.sens : a.nom === 'mur' ? la.rho : 0); touche.style.opacity = pres * pres * (o || a.nom === 'mur' ? .9 : .62);
    for (const e of [pierre, ombre]) montre(e, true); montre(touche, pres && a.nom !== 'trou' && a.nom !== 'phrase'); muret.classList.toggle('pleine', !f && i === fin);
    // l'empreinte : cachée devant la pierre tant qu'elle n'y est pas passée
    const r = rang('truelle'), sur = f ? f.a : i; montre(marque, r > 0 && sur >= r && !(mou && t < .08)); if (r > 0 && sur >= r) {
      const g = sur > r ? 1 : f ? borne((f.s / f.ta - .25) / .75) ** 2 : 0, x = 100 * mele(outils[1].cx, outils[1].pointe[0], g); marque.style.maskImage = g < 1 ? `linear-gradient(90deg, #0000 ${(x - 4).toFixed(1)}%, #000 ${(x + 2).toFixed(1)}%)` : '';
    }
    pierre.dataset.sur = f ? 'vol' : a.nom;
  }

  /* ---- la conduite */
  let vu = 0, quand = 0, vitesse = 0, rappel = 0;
  const lancer = (f) => { film = f; choc = null; if (!boucle) { avant = 0; boucle = requestAnimationFrame(tour); } };
  // elle entre par le haut de l'écran, déjà lancée, et tombe sur le premier appui qui le mérite
  const entree = (b) => ({ x: A[b].x, y: scrollY - (PIEDS[3] + 4) * K, v: (.6 + Math.min(TROP_VITE, performance.now() - quand < 90 ? vitesse : 0)) * H, rho: 4, e: A[b].e, vue: A[b].vue - 12, z: 1 });
  // deux appuis de retard : elle saute un rebord ; un outil ou la phrase, seulement s'il a quitté l'écran
  const viser = (b) => { while (b < fin && scrollY >= S[b + 1] && (A[b].libre || ecran(b) < 0)) b++; return b; };
  function decider() {
    if (film) return; const y = scrollY, monte = scene.dataset.monte;
    if (i < fin && (i < 0 || y >= S[i + 1])) {
      if (i < 0 && y < S[1] && !monte) return;                 // le mur n'est pas fini : elle attend son tour
      const b = i < 0 && y < S[1] ? 0 : viser(Math.max(1, i + 1)), dehors = i < 0 || ecran(i) < 0;
      if (dehors && performance.now() - quand < 90 && vitesse > TROP_VITE) { clearTimeout(rappel); rappel = setTimeout(decider, 100); } else lancer(tourner(i, b, dehors && entree(b)));
    } else if (i > 0 && y < R[i]) {                             // le film se rembobine vers le dernier appui à l'écran
      let a = i - 1; while (a > 0 && y < R[a]) a--; if (!a && !monte) return;
      const f = tourner(a, i); lancer({ ...f, c: { ...posee(i), vue: f.c.vue }, s: f.fin, sens: -1, rebours: true });
    }
  }
  // en vol : le visiteur remonte, l'appui visé sort par le haut, ou la page laisse la pierre au-dessus de l'écran
  function corriger() {
    const f = film, y = scrollY; if (f.sens < 0) { if (y >= S[f.b]) f.sens = 1; return; } if (f.a >= 0 && y < R[f.b]) { f.sens = -1; return; }
    const p = pose(f), b = f.b < fin && y >= S[f.b + 1] && ecran(f.b) < 0 ? viser(f.b + 1) : f.b;
    if (p.y - y < -PIEDS[3] * K) film = tourner(f.a, b, entree(b)); else if (b !== f.b) film = f.s >= f.ta ? tourner(f.a, b, { ...p, v: f.v + f.g * (f.s - f.ta) }) : { ...tourner(f.a, b), s: f.s };
  }
  function tour(t) {
    const dt = avant ? Math.min(.1, (t - avant) / 1000) : .016; avant = t; horloge += dt; boucle = 0; if (film) corriger();
    const f = film; if (f) {
      f.s += f.sens > 0 ? dt : -dt * f.fin / REMBOBINE * (.5 + Math.sin(Math.PI * borne(f.s / f.fin)));
      if (f.s >= f.fin) { film = null; i = f.b; crantee ||= A[i].nom === 'cle'; if (!f.rebours) choc = { t: horloge }; }
      else if (f.s <= 0) { film = null; i = f.a; crantee &&= i >= rang('cle'); }
      if (!film && attend) { attend = false; remesurer(); }
    }
    const age = choc && !film ? horloge - choc.t : 9; if (!film && age > TENUE[tard(i)]) decider();
    peindre(); if (film || age < .8) boucle ||= requestAnimationFrame(tour); else if (choc) { choc = null; peindre(); }
  }
  // sans animation : au chargement au milieu de la page, après une rotation, un zoom ou un retour en arrière
  function installer(n = -1) {
    if (n < 0) { n = 0; while (n < fin && scrollY >= S[n + 1]) n++; if (i === n + 1 && scrollY >= R[i]) n = i; }
    if (!n && !scene.dataset.monte) n = -1;                    // le mur se monte encore : elle n'est pas là, elle tombera la dernière
    film = choc = null; i = n; crantee = rang('cle') > 0 && i >= rang('cle'); peindre();
  }
  // la page a changé de taille. À largeur égale (une barre d'adresse se replie), une chute commencée se finit et la pierre garde son appui
  function remesurer() {
    const f = [doc.clientWidth, devicePixelRatio, doc.clientHeight, doc.scrollHeight], egale = forme && f[0] === forme[0] && f[1] === forme[1]; if (forme && f.join() === forme.join()) return;
    if (film && egale) { attend = true; return; }
    const de = egale && A[i], neuve = !forme; forme = f; mesurer(); if (neuve && i < 0 && scrollY <= 40) return decider(); if (!de) { installer(); return decider(); }
    const n = A.reduce((m, a, k) => a.nom === de.nom && (m < 0 || Math.abs(a.y - de.y) < Math.abs(A[m].y - de.y)) ? k : m, -1); if (n < 0) return installer(); i = n; peindre(); decider();
  }
  const defile = () => { const t = performance.now(); if (t > quand) vitesse = Math.abs(scrollY - vu) / H * 1000 / Math.max(8, t - quand); vu = scrollY; quand = t; decider(); };

  const arret = new AbortController(), o = { signal: arret.signal, passive: true }, taille = new ResizeObserver(remesurer);
  remesurer(); vu = scrollY; taille.observe(document.body);
  addEventListener('scroll', defile, o); addEventListener('resize', remesurer, o); scene.addEventListener('monte', decider, o);
  addEventListener('pageshow', (e) => { if (e.persisted) { forme = null; remesurer(); } }, o);
  document.addEventListener('visibilitychange', () => { if (document.hidden && film) installer(film.sens > 0 ? film.b : Math.max(0, film.a)); }, o);
  for (const { img } of outils) { img.loading = 'eager'; img.addEventListener('error', () => { forme = null; remesurer(); }, o); }
  // mouvement réduit demandé en route : la page redevient celle qui se passe d'animation
  calme.addEventListener('change', () => { arret.abort(); taille.disconnect(); cancelAnimationFrame(boucle); clearTimeout(rappel); calque.remove(); marque.remove(); for (const { img } of outils) img.style.transform = ''; phrase.style.transform = ''; doc.classList.remove('chute'); }, o);
}
