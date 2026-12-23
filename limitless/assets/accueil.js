// Cinq sites debout. On en choisit un, ou on fait défiler : quatre se retournent, et leur dos est le cockpit.
import { monterFormulaire } from './formulaire.js';
import { CONTACT } from './config.js';
import { typo } from './typo.js';
import { suivre, surListe, reveiller, borner, doux, entre, meler, paliers } from './defile.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const SITES = [
  ['Spécimen', '--sauge', 59800], ['Exemple & Fils', '--ciel', 56400], ['Type\u00a084', '--orange', 54900], ['Échantillon', '--mauve', 58700], ['Piscines Témoin', '--jaune', 57216],
];
const recit = $('#recit'), studio = $('#studio'), rang = $('#rang'), papiers = $('#papiers'), histoire = $('#histoire'), repere = $('#cockpit');
const cases = [...rang.children], panneaux = cases.map((c) => $('.panneau', c));
const grand = matchMedia('(min-width: 1024px) and (min-height: 600px)');
const calme = matchMedia('(prefers-reduced-motion: reduce)');
// Écran bas et large, ou page très agrandie : pas de scène collée, tout se lit à plat.
const bas = matchMedia('(orientation: landscape) and (max-height: 599px)');
let actif = -1, favori = -1, proche = 0, teinte = '--gris';

function derouler(t) {
  if (t === teinte) return;
  teinte = t;
  const p = document.createElement('div');
  p.className = 'papier';
  p.style.setProperty('--teinte', `var(${t})`);
  papiers.append(p);
  const ranger = () => { while (papiers.firstChild !== p && papiers.contains(p)) papiers.firstChild.remove(); };
  if (calme.matches) ranger(); else p.addEventListener('animationend', ranger, { once: true });
}

function retenir(i) {
  favori = i;
  document.documentElement.style.setProperty('--papier', `var(${SITES[i][1]})`);
  $('#constat').textContent = `Vous avez choisi ${SITES[i][0]} sans lire son devis`;
  typo($('#constat').parentNode);
  chiffrer(SITES[i][2]);
}

function choisir(i, viser = true, papier = true) {
  if (i === actif) return;
  const precedent = actif;
  actif = i;
  rang.classList.remove('entree');
  if (i < 0) delete studio.dataset.actif; else studio.dataset.actif = i;
  let r = 0;
  cases.forEach((c, n) => {
    c.classList.toggle('actif', n === i);
    const p = panneaux[n];
    if (n !== i) p.style.setProperty('--r', r++);
    // Le premier clic choisit, le second ouvre le site.
    if (n === i) { p.removeAttribute('role'); p.setAttribute('aria-label', `Ouvrir le site de ${SITES[n][0]}`); } else { p.setAttribute('role', 'button'); p.setAttribute('aria-label', `Choisir ${SITES[n][0]}`); }
  });
  if (papier) derouler(i < 0 ? '--gris' : SITES[i][1]);
  if (i >= 0) {
    retenir(i);
    $('#annonce-choix').textContent = `${SITES[i][0]} est au premier plan.`;
    if (viser) $('h2', cases[i]).focus({ preventScroll: true });
  } else if (viser && precedent >= 0) panneaux[precedent].focus({ preventScroll: true });
  tourner();
}

/* ---------- Les films des cinq sites ---------- */
// Au repos les cinq tournent. Un site choisi tourne seul. Hors champ, rien ne tourne.
const FILMS = ['specimen', 'exemple-et-fils', 'type-84', 'echantillon', 'temoin'], films = [], coupe = $('#films');
let arret = calme.matches || !!navigator.connection?.saveData, enVue = true, avancee = 0, pret = false;
const aTourner = (i) => pret && !arret && enVue && !document.hidden
  && (!grand.matches ? i === proche : avancee > .02 ? i === (favori < 0 ? 4 : favori) && avancee < .42 : actif < 0 || i === actif);
function tourner() {
  FILMS.forEach((nom, i) => {
    let v = films[i];
    if (!aTourner(i)) { v?.pause(); return; }
    if (!v) {
      v = films[i] = document.createElement('video');
      Object.assign(v, { muted: true, loop: true, playsInline: true, src: `assets/films/${nom}.mp4`, width: 560, height: 1063 });
      v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
      // Chaque film commence et finit par un fondu : on ne le montre qu'entre les deux, sinon l'affiche reste.
      v.addEventListener('timeupdate', () => v.classList.toggle('tourne', v.currentTime > .4 && v.currentTime < v.duration - .9));
      $('.vitre', panneaux[i]).append(v);
    }
    if (v.paused) v.play().catch((e) => { if (e.name === 'NotAllowedError') { arret = true; coupe.textContent = 'Lancer les films'; } });
  });
}
coupe.addEventListener('click', () => { arret = !arret; coupe.textContent = arret ? 'Relancer les films' : 'Arrêter les films'; tourner(); });
document.addEventListener('visibilitychange', tourner);
addEventListener('load', () => setTimeout(() => {
  pret = true; coupe.hidden = calme.matches; coupe.textContent = arret ? 'Lancer les films' : 'Arrêter les films';
  new IntersectionObserver(([e]) => { enVue = e.isIntersecting; tourner(); }).observe(rang);
  tourner();
}, 900));

/* ---------- Ouvrir un site : le panneau grandit jusqu'à remplir l'écran ---------- */
rang.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="sites/"]');
  if (!a || e.defaultPrevented) return;
  const b = $('.vitre', a.closest('li')).getBoundingClientRect(), pc = (x, t) => borner(x / t * 100, 0, 100).toFixed(2);
  try { sessionStorage.setItem('ouvre', [pc(b.top, innerHeight), pc(innerWidth - b.right, innerWidth), pc(innerHeight - b.bottom, innerHeight), pc(b.left, innerWidth)].join(' ')); sessionStorage.setItem('vu', panneaux.indexOf($('.panneau', a.closest('li')))); } catch {}
});

rang.addEventListener('click', (e) => {
  if (e.target.closest('[data-suivant]')) return choisir((actif + 1) % 5);
  if (e.target.closest('[data-cinq]')) return choisir(-1);
  const p = e.target.closest('.panneau');
  if (!p || !grand.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const i = panneaux.indexOf(p);
  if (i !== actif) { e.preventDefault(); choisir(i); }
});
rang.addEventListener('keydown', (e) => {
  const p = e.target.closest('.panneau');
  if (p && p.getAttribute('role') === 'button' && e.key === ' ') { e.preventDefault(); p.click(); }
});
studio.addEventListener('keydown', (e) => {
  if (actif < 0) return;
  if (e.key === 'Escape') choisir(-1);
  if (e.key === 'ArrowRight') choisir((actif + 1) % 5);
  if (e.key === 'ArrowLeft') choisir((actif + 4) % 5);
});
$('li:last-child .panneau', rang).addEventListener('animationend', () => rang.classList.remove('entree'), { once: true });

// La vue suit un peu la souris, comme quand on se déplace devant les panneaux.
let vue = 0;
if (!calme.matches && matchMedia('(hover: hover)').matches) {
  studio.addEventListener('pointermove', (e) => {
    vue = (e.clientX / innerWidth - .5) * 7;
    if (grand.matches && !studio.classList.contains('defile')) rang.style.setProperty('--vue', `${vue}deg`);
  }, { passive: true });
}

/* ---------- Téléphone : vignettes et carrousel ---------- */
const vignettes = document.createElement('div');
vignettes.className = 'vignettes cadre';
vignettes.innerHTML = panneaux.map((p, n) => `<button type="button" aria-label="Voir ${SITES[n][0]}"><img src="${$('img', p).getAttribute('src')}" alt="" width="560" height="1063"></button>`).join('');
rang.before(vignettes);
const marquer = (i) => [...vignettes.children].forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
marquer(0);
vignettes.addEventListener('click', (e) => {
  const i = [...vignettes.children].indexOf(e.target.closest('button'));
  if (i < 0) return;
  // Le dernier panneau arrête le rang avant l'avant-dernier : la vignette touchée fait foi, pas la position.
  vise = i; proche = i; tourner(); marquer(i); derouler(SITES[i][1]); retenir(i); peindreFace();
  rang.scrollTo({ left: cases[i].offsetLeft - cases[0].offsetLeft, behavior: calme.matches ? 'auto' : 'smooth' });
});
let attente = 0, vise = -1;
['pointerdown', 'wheel'].forEach((t) => rang.addEventListener(t, () => { vise = -1; }, { passive: true }));
rang.addEventListener('scroll', () => {
  if (grand.matches) return;
  clearTimeout(attente);
  attente = setTimeout(() => {
    const b = rang.getBoundingClientRect().left, d = cases.map((c) => Math.abs(c.getBoundingClientRect().left - b - 20));
    const i = vise >= 0 ? vise : rang.scrollLeft + rang.clientWidth > rang.scrollWidth - 8 ? 4 : d.indexOf(Math.min(...d));
    if (i === proche) return;
    proche = i; tourner(); marquer(i); derouler(SITES[i][1]); peindreFace(i);
    if (favori >= 0) retenir(i); else document.documentElement.style.setProperty('--papier', `var(${SITES[i][1]})`);
  }, 90);
}, { passive: true });

/* ---------- Le récit ---------- */
const dires = $$('.dire', histoire), volets = $$('.volet', histoire), places = volets.map((v) => $('.place', v));
const origine = new Map([...dires, ...volets].map((n) => { const m = document.createComment(''); n.before(m); return [n, m]; }));
const garni = volets.map(() => null);
function garnir(j, oui) {
  if (garni[j] === oui) return;
  garni[j] = oui;
  places[j].classList.toggle('vide', !oui);
  $$('[data-avec]', volets[j]).forEach((x) => { x.textContent = (oui ? x.dataset.avec : x.dataset.sans).replace(/ (?=\d|€)/g, '\u202f'); });
}
// Le devis de la famille Modèle est au prix du site choisi, et les totaux suivent.
function chiffrer(prix) {
  const e = (n) => `${n.toLocaleString('fr-FR').replace(/\s/g, '\u202f')}\u202f€`;
  $('em', places[1]).textContent = `${e(prix)}, à relire`;
  [0, 86100, 141800, 140000].forEach((n, j) => {
    if (n) $('.total b', volets[j]).dataset.avec = e(n + prix);
    const o = garni[j] ?? true; garni[j] = null; garnir(j, o);
  });
}
let acteVu = -1;
function dire(n) {
  if (n === acteVu) return;
  acteVu = n;
  dires.forEach((d) => d.classList.toggle('vu', +d.dataset.acte === n));
}
const Z = (s) => { const a = Math.abs(s); return a < 1 ? meler(-70, -40, a) : meler(-40, 40, a - 1); };

function cinq() {
  recit.classList.add('cinq');
  recit.prepend(repere);
  const boite = document.createElement('div');
  boite.className = 'dires';
  boite.append(...dires);
  studio.append(boite);
  const vol = document.createElement('div');
  vol.className = 'vol'; vol.hidden = true; vol.setAttribute('aria-hidden', 'true');
  vol.innerHTML = $('.carte', places[0]).outerHTML;
  studio.append(vol);
  const statut = $('em', vol);
  panneaux.forEach((p) => p.insertAdjacentHTML('beforeend', '<span class="tranche"></span><span class="tranche"></span>'));
  const barre = document.createElement('p');
  barre.className = 'barre'; barre.setAttribute('aria-hidden', 'true');
  barre.innerHTML = '<b>Votre cockpit</b>';
  studio.append(barre);
  let pose = -1, regard = 0;

  // Les volets se logent au dos des quatre sites que le visiteur n'a pas retenus.
  const loger = (f) => {
    if (f === pose) return;
    pose = f;
    $$('.dos', rang).forEach((d) => d.remove());
    panneaux.filter((_, i) => i !== f).forEach((p, j) => { const d = document.createElement('span'); d.className = 'dos'; d.append(volets[j]); p.append(d); });
  };
  const mesurer = () => {
    const pas = (recit.offsetHeight - studio.offsetHeight) / 7;
    return borner(-recit.getBoundingClientRect().top / pas, 0, 7);
  };
  const rendre = (p) => {
    const f = favori < 0 ? 4 : favori, avant = avancee;
    avancee = p;
    if ((avant > .02) !== (p > .02) || (avant < .42) !== (p < .42)) tourner();
    if (p < .02) {
      if (studio.classList.contains('defile')) {
        studio.classList.remove('defile', 'passe'); rang.inert = false;
        panneaux.forEach((x) => { x.style.transform = ''; x.style.zIndex = ''; x.style.transformOrigin = ''; x.style.removeProperty('--biais'); x.style.removeProperty('--w'); });
        rang.style.setProperty('--vue', `${vue}deg`);
      }
      vol.hidden = true; barre.style.clipPath = 'inset(100% 0 0)';
      dire(0);
      if (actif < 0) derouler('--gris');
      return;
    }
    if (!studio.classList.contains('defile')) {
      studio.classList.add('defile'); rang.classList.remove('entree'); regard = vue;
      if (actif >= 0) { choisir(-1, false, false); studio.classList.add('retour'); setTimeout(() => studio.classList.remove('retour'), 500); }
    }
    // Pendant le récit, les panneaux ne répondent plus au clavier ; ils répondent dès que la page est revenue en haut.
    rang.inert = mesurer() > .02;
    loger(f);
    regard += (vue - regard) * .08;
    const n = Math.round(p);
    studio.classList.toggle('passe', p > .42);
    dire(p > .42 ? Math.max(1, n) : 0);
    derouler(p > .42 ? SITES[f][1] : '--gris');

    // Le site retenu se range à gauche ; les quatre volets se rejoignent à droite et ne font plus qu'un écran.
    let r = 0;
    const W = studio.clientWidth, w = panneaux[f].offsetWidth, bord = parseFloat(getComputedStyle($('.entete', studio)).paddingLeft) + $('.entete', studio).offsetLeft, marge = Math.max(16, Math.min(bord, (W - 5.25 * w) / 2));
    // Au dos, les panneaux s'élargissent pendant qu'ils sont sur la tranche : le cockpit se lit mieux, et rien ne se voit.
    const wd = Math.max(w, Math.min(w * 1.34, (W - 2 * marge - w - 28) / 4));
    const joint = entre(p, 1.28, 1.84), droite = W / 2 - marge;
    panneaux.forEach((x, i) => {
      const favorite = i === f, j = favorite ? 0 : r++, s = i - 2;
      const t = favorite ? entre(p, 1.02, 1.5) : joint;
      const place = meler(s * .184 * W, favorite ? w / 2 - droite : droite - wd * (3.5 - j), t);
      const bord = !favorite && (j === 0 || j === 3) ? (j ? -1 : 1) * wd * .0081 : 0;
      // De face, puis de trois quarts (le même angle pour les quatre), puis de dos : une seule rotation.
      const biais = 56 - s * 9, tour = favorite ? 0 : biais * entre(p, .1 + j * .09, .56 + j * .09) + (180 - biais) * entre(p, 1.16 + j * .07, 1.62 + j * .07);
      const avance = favorite ? entre(p, .2, .8) * (1 - entre(p, 1.1, 1.5)) : p > 2.4 && p < 6.6 ? doux(1 - Math.abs(p - 3 - j) / .72) : 0;
      const angle = favorite ? meler(s, -2, t) * -9 * (1 - avance * .7) + regard : (s * -9 + regard) * (1 - t);
      x.style.transform = `translateX(${(place + bord * avance).toFixed(1)}px) perspective(1500px) translateZ(${(meler(Z(s), 0, t) + avance * 24).toFixed(1)}px) rotateY(${(angle - tour).toFixed(2)}deg)`;
      x.style.transformOrigin = !favorite && p > 2.2 ? '50% 0' : '';
      x.style.setProperty('--biais', tour > 90 ? '-38deg' : '38deg');
      if (tour > 90) x.style.setProperty('--w', `${wd.toFixed(1)}px`); else x.style.removeProperty('--w');
      x.style.zIndex = avance > .3 ? 2 : 1;
      x.classList.toggle('devant', !favorite && avance > .3);
    });
    barre.style.left = `${W - marge - 4 * wd}px`; barre.style.width = `${4 * wd}px`;
    barre.style.clipPath = `inset(${(1 - entre(p, 1.78, 1.96)) * 100}% 0 0)`;

    // La demande : elle sort du site, puis passe de volet en volet.
    let porte = -1, vole = 0;
    for (let j = 0; j < 4; j++) { const t = (p - (3 + j - .66)) / .36; if (t >= 1) porte = j; else if (t > 0) vole = t; }
    const vers = porte + 1;
    volets.forEach((_, j) => { garnir(j, j === porte && !vole); places[j].classList.toggle('attend', vole > 0 && j === vers); });
    vol.hidden = !vole;
    if (vole) {
      const cadre = studio.getBoundingClientRect(), b = places[vers].getBoundingClientRect(), t = doux(vole);
      let a = porte < 0 ? panneaux[f].getBoundingClientRect() : places[porte].getBoundingClientRect();
      if (porte < 0) a = { left: a.left + a.width * .5 - b.width * .3, top: a.top + a.height * .3, width: b.width * .6 };
      const large = places[vers].offsetWidth, l = meler(a.width, b.width, t);
      const corps = parseFloat(getComputedStyle(places[vers]).fontSize);
      vol.style.width = `${large}px`; vol.style.height = `${5.9 * corps}px`; vol.style.fontSize = `${corps}px`;
      vol.style.transform = `translate(${meler(a.left, b.left, t) - cadre.left}px, ${meler(a.top, b.top, t) - cadre.top - Math.sin(Math.PI * t) * 46}px) scale(${l / large}) rotate(${Math.sin(Math.PI * t) * 3}deg)`;
      statut.textContent = $('em', places[t > .5 || porte < 0 ? vers : porte]).textContent;
    }
  };
  const s = suivre(mesurer, rendre);
  // Au clavier, un bouton du dernier temps amène la page au bon endroit.
  const viser = (e) => { const d = e.target.closest('.dire'); if (d && !d.classList.contains('vu')) scrollTo({ top: recit.offsetTop + +d.dataset.acte * (recit.offsetHeight - studio.offsetHeight) / 7 }); };
  boite.addEventListener('focusin', viser);
  return () => {
    s.arreter(); vol.remove(); barre.remove(); recit.classList.remove('cinq'); studio.classList.remove('defile', 'passe', 'retour'); rang.inert = false;
    panneaux.forEach((x) => { x.style.transform = ''; x.style.zIndex = ''; x.style.transformOrigin = ''; x.classList.remove('devant'); x.style.removeProperty('--biais'); x.style.removeProperty('--w'); $$('.tranche', x).forEach((n) => n.remove()); });
    ranger(); boite.remove(); $$('.dos', rang).forEach((d) => d.remove());
  };
}

let peindreFace = () => {};
function une() {
  histoire.classList.add('une');
  const scene = document.createElement('div');
  scene.className = 'scene';
  scene.innerHTML = '<img class="plateau" src="assets/img/studio-tel.webp" alt="" width="780" height="1560"><div class="dires"></div><div class="pivot" aria-hidden="true"><div class="face"><img alt=""></div><span class="tranche"></span><span class="tranche"></span></div>';
  $('.dires', scene).append(...dires);
  const pivot = $('.pivot', scene), site = $('img', pivot);
  volets.forEach((v, j) => { const d = document.createElement('div'); d.className = 'face'; d.style.transform = `rotateY(${(j + 1) * 180}deg) translateZ(4px)`; d.append(v); pivot.append(d); });
  const faces = $$('.face', pivot);
  peindreFace = (i = favori < 0 ? 4 : favori) => { site.src = $('img', panneaux[i]).getAttribute('src'); };
  peindreFace();
  histoire.append(scene);
  // Quelle face pour quel temps : le site, puis Demandes deux temps de suite, Devis, Relances, Signés.
  const FACE = [0, 0, 1, 1, 2, 3, 4, 4];
  const mesurer = () => 1 + borner(-histoire.getBoundingClientRect().top / ((histoire.offsetHeight - scene.offsetHeight) / 6), 0, 6);
  const rendre = (p) => {
    const n = Math.floor(p), q = paliers(p, .56) - n, f = meler(FACE[n], FACE[Math.min(7, n + 1)], q);
    // Au dernier temps, le panneau recule : il laisse la place aux deux boutons.
    pivot.style.transform = `translateX(-50%) scale(${1 - .24 * entre(p, 6.1, 6.6)}) perspective(1100px) rotateY(${(-180 * f + 10 * Math.cos(Math.PI * f)).toFixed(2)}deg)`;
    pivot.style.setProperty('--biais', Math.cos(Math.PI * f) < 0 ? '-34deg' : '34deg');
    faces.forEach((x, i) => { x.style.visibility = Math.abs(i - f) < .75 ? 'visible' : 'hidden'; });
    dire(Math.round(p));
    volets.forEach((_, j) => garnir(j, p > 2.62 + j));
  };
  const s = suivre(mesurer, rendre);
  return () => { s.arreter(); peindreFace = () => {}; ranger(); scene.remove(); histoire.classList.remove('une'); };
}
function ranger() {
  histoire.prepend(repere);
  origine.forEach((m, n) => m.after(n));
  dires.forEach((d) => d.classList.remove('vu'));
  volets.forEach((_, j) => garnir(j, true));
  acteVu = -1;
}

let defaire = () => {};
function installer() {
  defaire();
  if (!grand.matches && actif >= 0) choisir(-1, false);
  panneaux.forEach((p, n) => {
    if (grand.matches) { p.setAttribute('role', 'button'); p.setAttribute('aria-label', `Choisir ${SITES[n][0]}`); } else { p.removeAttribute('role'); p.setAttribute('aria-label', `Ouvrir le site de ${SITES[n][0]}`); }
  });
  defaire = calme.matches || bas.matches ? () => {} : grand.matches ? cinq() : une();
}
installer();
// De retour d'un des cinq sites : on le retrouve au premier plan.
try {
  const i = +(sessionStorage.getItem('vu') ?? -1);
  sessionStorage.removeItem('vu');
  if (i >= 0 && !location.hash) {
    retenir(i);
    if (grand.matches) choisir(i, false);
    else {
      rang.scrollTo({ left: cases[i].offsetLeft - cases[0].offsetLeft, behavior: 'instant' });
      proche = i; marquer(i); peindreFace();
      if (scrollY === 0) rang.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }
} catch {}
if (location.hash === '#cockpit') repere.scrollIntoView({ behavior: 'instant' });
grand.addEventListener('change', installer);
calme.addEventListener('change', installer);
bas.addEventListener('change', installer);

/* ---------- La page projet et le montage ---------- */
const etroit = matchMedia('(max-width: 1023px)');
if (!calme.matches) {
  const ecran = $('#ecran'), page = $('img', ecran), REPERES = [0, .223, .585, .73, .73];
  ecran.parentNode.classList.add('suivi-auto');
  ecran.removeAttribute('tabindex'); ecran.removeAttribute('role'); ecran.removeAttribute('aria-label');
  suivre(surListe([...$('#questions').children], () => (etroit.matches ? .68 : .28)), (p) => {
    const q = paliers(borner(p, 0, 3.99), .4), n = Math.floor(q), y = meler(REPERES[n], REPERES[n + 1], q - n);
    page.style.transform = `translateY(${-Math.min(y * page.offsetHeight, page.offsetHeight - ecran.clientHeight)}px)`;
  });

  const piece = $('.piece'), couche = (n) => $(`.couche.${n}`);
  const [fond, photo, phrase, enseigne, tel] = ['fond', 'photo', 'phrase', 'enseigne', 'tel'].map(couche);
  const poser = (el, a, z, ouvert, k) => { el.style.opacity = borner(a * 1.6); el.style.transform = `translate3d(${(1 - a) * 16 * k}%, ${(1 - a) * -8 * k}%, ${(z * ouvert + (1 - a) * 320) * k}px)`; };
  suivre(surListe([...$('#pas').children], () => (etroit.matches ? .7 : .5)), (p) => {
    const k = etroit.matches ? .45 : 1, fin = entre(p, 2.9, 3.3), ouvert = 1 - fin;
    piece.style.setProperty('--o', ouvert);
    piece.style.transform = `perspective(1700px) rotateX(3deg) rotateY(${meler(meler(12, 25, entre(p, -.3, .5)), 12, fin) * (etroit.matches ? .72 : 1)}deg)`;
    poser(phrase, entre(p, -.35, .1), 0, ouvert, k);
    poser(photo, entre(p, .6, 1.1), 16, ouvert, k);
    fond.style.opacity = entre(p, 1.6, 1.95);
    poser(enseigne, entre(p, 1.65, 2.1), 26, ouvert, k);
    poser(tel, entre(p, 2.6, 3), 26, ouvert, k);
    phrase.classList.toggle('brut', p < 1.78);
  });
}

// Le rendez-vous
let offre = '';
$$('[data-offre]').forEach((a) => a.addEventListener('click', () => {
  offre = a.dataset.offre;
  const r = $('#rappel');
  r.textContent = `Vous voulez parler ${offre === 'La Vitrine' ? 'de La Vitrine' : `du ${offre.slice(3)}`}.`; r.hidden = false;
}));
monterFormulaire($('#formulaire'), () => [offre && `Offre : ${offre}.`, favori >= 0 && `Le site que j'ai choisi : ${SITES[favori][0]}.`].filter(Boolean).join('\n'));
// Le panneau vide : le nom et le numéro s'y écrivent à mesure qu'on remplit le formulaire.
const vierge = $('#vierge'), nom = $('.nom', vierge), numero = $('.numero', vierge);
const ecrire = () => {
  const f = $('#formulaire').elements, n = f.entreprise?.value.trim() || f.nom?.value.trim() || '';
  nom.textContent = (n || 'Votre nom ici').slice(0, 60); vierge.classList.toggle('ecrit', !!n);
  numero.textContent = f.tel?.value.trim().slice(0, 18) || '';
  let t = 27;
  do nom.style.fontSize = `${t -= 1}cqw`; while (t > 7 && (nom.scrollWidth > nom.clientWidth + 1 || nom.offsetHeight > vierge.clientHeight * .7));
};
$('#formulaire').addEventListener('input', ecrire);
document.fonts.ready.then(ecrire);
if (CONTACT.prenom) {
  const s = $('#signature');
  s.innerHTML = '<p><strong></strong><br><span></span></p>';
  $('strong', s).textContent = CONTACT.prenom;
  $('span', s).textContent = [CONTACT.ville, CONTACT.telephone].filter(Boolean).join(', ');
  s.hidden = false;
}
document.fonts.ready.then(reveiller);
