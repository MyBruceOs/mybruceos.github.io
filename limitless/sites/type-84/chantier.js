// Type 84 : le film du chantier au défilement, puis l'objet qui suit les cases cochées.
const doc = document.documentElement, $ = (s, d = document) => d.querySelector(s), calme = matchMedia('(prefers-reduced-motion: reduce)').matches, petit = matchMedia('(max-width: 760px)').matches;
// écran trop bas pour la scène (zoom à 200 %, petit téléphone couché) : la page reste à plat, liste des semaines comprise
const plat = matchMedia('(max-width: 760px) and (orientation: landscape)');
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), douce = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* le film */
async function film() {
  const pas0 = petit ? 2 : 1, T = (await (await fetch('f/temps.json')).json()).filter((_, i) => i % pas0 === 0), N = T.length, scene = $('.film'), toile = $('.objet canvas'), x = toile.getContext('2d'), [huit, quatre] = scene.querySelectorAll('.geant b'), cpt = $('.compteur'), dits = [...scene.querySelectorAll('.semaines li')], ticks = [...scene.querySelectorAll('.regle i')];
  toile.width = petit ? 720 : 1200; toile.height = petit ? 480 : 800;
  const chiffres = Array.from({ length: 9 }, (_, i) => { const s = document.createElement('span'); s.textContent = i + 1; s.style.transform = 'translateY(110%)'; cpt.append(s); return s; });
  // les images arrivent d'abord espacées, puis se complètent ; on ne garde décodées que celles qui sont proches
  const brut = Array(N).fill(null), prete = new Map(), encours = new Set(), nom = (i) => `f/${petit ? 'm' : 'g'}${String(i * pas0).padStart(2, '0')}.webp`;
  const ordre = [N - 1, 0]; for (const pas of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += pas) if (!ordre.includes(i)) ordre.push(i);
  let iv = N - 1, i_ = N - 1, dernier = -1, vu = false, id = 0;
  const decode = async (i) => { if (prete.has(i) || encours.has(i) || !brut[i]) return; encours.add(i); try { prete.set(i, await createImageBitmap(brut[i])); } catch { /* image illisible : on garde sa voisine */ } encours.delete(i); if (prete.size > 26) { const loin = [...prete.keys()].sort((a, b) => Math.abs(b - iv) - Math.abs(a - iv)).slice(0, prete.size - 26); loin.forEach((k) => { prete.get(k).close(); prete.delete(k); }); } dernier = -1; };
  const file = async (max = 999) => { while (ordre.length && max-- > 0) { const i = ordre.shift(); try { const r = await fetch(nom(i)); if (!r.ok) continue; brut[i] = await r.blob(); if (Math.abs(i - iv) < 13 || i === N - 1) await decode(i); } catch { return; } } };
  await file(1); if (!prete.size) { doc.classList.remove('vive'); return; }
  const proche = (i) => { for (let d = 0; d < N; d++) { if (prete.has(i - d)) return i - d; if (prete.has(i + d)) return i + d; } return -1; };
  // le fondu entre deux images ne dure que le milieu du passage : on voit presque toujours une image entière
  function dessine(v) {
    const a = Math.floor(v), f = douce(.3, .7, v - a); if (Math.abs(v - dernier) < .004) return; const p = proche(a); if (p < 0) return; dernier = v; x.globalAlpha = 1; x.clearRect(0, 0, toile.width, toile.height); x.drawImage(prete.get(p), 0, 0, toile.width, toile.height);
    if (p === a && f > .02 && prete.has(a + 1)) { x.globalAlpha = f; x.drawImage(prete.get(a + 1), 0, 0, toile.width, toile.height); }
  }
  let sem = 0, phase = -2, neuf = true;
  function tour() {
    id = 0; if (!vu) return; const haut = scene.offsetTop, p = plat.matches ? 0 : borne((scrollY - haut) / Math.max(1, scene.offsetHeight - innerHeight));
    iv = p < .2 ? (N - 1) * (1 - douce(.05, .19, p)) : (N - 1) * borne((p - .22) / .7); iv = Math.round(iv); /* à l'arrêt, toujours une image entière */ if (neuf) { neuf = false; i_ = iv; } i_ += (iv - i_) * .16; if (Math.abs(iv - i_) < .01) i_ = iv;
    for (let d = 0; d < 9; d++) { decode(borne(Math.round(iv) + d, 0, N - 1)); decode(borne(Math.round(iv) - d, 0, N - 1)); } dessine(i_);
    const ouvre = douce(.03, .17, p); huit.style.transform = `translateX(${-ouvre * 62}vw)`; quatre.style.transform = `translateX(${ouvre * 62}vw)`;
    const t = T[Math.round(i_)], n = p < .19 ? 0 : borne(Math.floor(t - .001) + 1, 1, 9); sem += (n - sem) * .13; chiffres.forEach((c, i) => { const y = (i + 1 - sem) * 105; c.style.visibility = Math.abs(y) < 112 ? '' : 'hidden'; if (Math.abs(y) < 112) c.style.transform = `translateY(${y.toFixed(2)}%)`; });
    scene.style.setProperty('--b', `${Math.max(0, haut - scrollY)}px`); scene.style.setProperty('--a', 1 - douce(.02, .08, p)); scene.style.setProperty('--av', p > .08 ? 'hidden' : 'visible'); scene.style.setProperty('--s', douce(.17, .22, p));
    const ph = !n ? -1 : n <= 3 ? 0 : n === 4 ? 1 : n <= 7 ? 2 : n === 8 ? 3 : 4; if (ph !== phase) { phase = ph; dits.forEach((d, i) => d.classList.toggle('la', i === ph)); } ticks.forEach((k, i) => k.style.setProperty('--k', n ? borne(t - i).toFixed(2) : 0));
    id = requestAnimationFrame(tour);
  }
  new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu && !id) id = requestAnimationFrame(tour); }).observe(scene);
  dessine(N - 1); doc.classList.add('prete'); for (let i = 0; i < 4; i++) file();
}
let lance = false;
const lancer = () => { doc.classList.toggle('vive', !plat.matches); if (lance || plat.matches) return; lance = true; const f = $('.film'); f.style.setProperty('--b', `${Math.max(0, f.offsetTop - scrollY)}px`); film().catch((e) => { console.warn(e); doc.classList.remove('vive', 'prete'); }); };
if (!calme) { lancer(); plat.addEventListener('change', lancer); }

/* le prix et l'objet : seize combinaisons, seize images */
const total = $('#total'), cases = [...document.querySelectorAll('.fiche input')], vue = $('.vue'), options = $('.options'), euros = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0');
let affiche = 54900, jeton = 0, but = 54900;
function choix() {
  but = cases.reduce((s, c) => s + (c.checked ? +c.value : 0), 46000); $('#dit').textContent = `Total : ${euros(but)} €`; $('#rappel').textContent = `${euros(but)}\u00a0€`;
  const de = affiche, t0 = performance.now(), moi = ++jeton; const compte = (t) => { if (moi !== jeton) return; const k = calme ? 1 : 1 - Math.pow(1 - borne((t - t0) / 520), 3); affiche = de + (but - de) * k; total.firstChild.data = euros(affiche); if (k < 1) requestAnimationFrame(compte); }; requestAnimationFrame(compte);
  const cle = cases.filter((c) => c.checked).map((c) => c.dataset.o).join('-'), src = `m/o-${cle}.webp`; options.classList.toggle('nuit', cle.includes('proj'));
  let im = [...vue.querySelectorAll('img')].find((i) => i.getAttribute('src') === src); if (!im) { im = new Image(1200, 800); im.alt = ''; im.src = src; vue.append(im); }
  im.decode().catch(() => {}).then(() => { if (moi !== jeton) return; vue.append(im); requestAnimationFrame(() => requestAnimationFrame(() => { if (moi !== jeton) return; im.classList.add('la'); setTimeout(() => { if (moi === jeton) vue.querySelectorAll('img').forEach((i) => i !== im && i.classList.remove('la')); }, calme ? 0 : 650); })); });
}
cases.forEach((c) => c.addEventListener('change', choix)); if (cases.map((c) => +c.checked).join('') !== '1000') choix();

/* le haricot se redresse */
{
  const ch = $('#haricot'), cote = $('.non text'), n = 96, q = Math.atan(.5), coins = { 7: q, 41: Math.PI - q, 55: Math.PI + q, 89: 2 * Math.PI - q }, rect = [], har = []; // un point exactement sur chaque angle
  for (let i = 0; i < n; i++) { const a = i in coins ? coins[i] : i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c) / 400, Math.abs(s) / 200); rect.push([600 + c / m, 200 + s / m]); const r = 1 + .16 * Math.cos(2 * a) - .30 * Math.exp(-Math.pow((((a + Math.PI / 2 + Math.PI) % (2 * Math.PI)) - Math.PI) / .62, 2)); har.push([600 + 430 * r * c * .92 + 26 * s, 212 + 205 * r * s * 1.12 + 34 * c]); }
  let k = calme ? 1 : 0, id = 0; const trace = () => { ch.setAttribute('d', 'M' + rect.map(([x, y], i) => `${(har[i][0] + (x - har[i][0]) * k).toFixed(1)} ${(har[i][1] + (y - har[i][1]) * k).toFixed(1)}`).join('L') + 'Z'); cote.style.opacity = douce(.82, 1, k); };
  // entier quand il entre à l'écran, rectangle au plus tard quand il est au milieu, ou en bas de page si l'on n'y arrive pas
  const suit = () => { id = 0; const r = ch.closest('svg').getBoundingClientRect(), reste = doc.scrollHeight - innerHeight - scrollY, fin = Math.max(innerHeight / 2 - r.height / 2, r.top - reste + 24), v = douce(-Math.max(innerHeight * .64, fin + 160), -fin, -r.top); if (Math.abs(v - k) > .001) { k += (v - k) * .2; if (Math.abs(v - k) < .004) k = v; trace(); id = requestAnimationFrame(suit); } };
  trace(); if (!calme) suit(); if (!calme) addEventListener('scroll', () => { if (!id) id = requestAnimationFrame(suit); }, { passive: true });
}
