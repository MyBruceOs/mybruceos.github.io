// Le studio : cinq sites debout. On en choisit un, le fond papier change et il s'approche.
import { monterFormulaire } from './formulaire.js';
import { CONTACT } from './config.js';
import { typo } from './typo.js';

const $ = (s, d = document) => d.querySelector(s);
const SITES = [
  ['Spécimen', '--sauge'], ['Exemple & Fils', '--ciel'], ['Type 84', '--orange'], ['Échantillon', '--mauve'], ['Piscines Témoin', '--jaune'],
];
const studio = $('#studio'), rang = $('#rang'), papiers = $('#papiers');
const cases = [...rang.children], panneaux = cases.map((c) => $('.panneau', c));
const grand = matchMedia('(min-width: 960px) and (min-height: 600px)');
const calme = matchMedia('(prefers-reduced-motion: reduce)');
let actif = -1, favori = -1;

function derouler(teinte) {
  const p = document.createElement('div');
  p.className = 'papier';
  p.style.setProperty('--teinte', `var(${teinte})`);
  papiers.append(p);
  const ranger = () => { while (papiers.firstChild !== p && papiers.contains(p)) papiers.firstChild.remove(); };
  if (calme.matches) ranger(); else p.addEventListener('animationend', ranger, { once: true });
}

function retenir(i) {
  favori = i;
  document.documentElement.style.setProperty('--papier', `var(${SITES[i][1]})`);
  $('#constat').textContent = `Vous avez choisi ${SITES[i][0]} sans lire son devis`;
  typo($('#constat').parentNode);
}

function choisir(i, viser = true) {
  if (i === actif) return;
  const avant = actif;
  actif = i;
  rang.classList.remove('entree');
  if (i < 0) delete studio.dataset.actif; else studio.dataset.actif = i;
  let r = 0;
  cases.forEach((c, n) => {
    c.classList.toggle('actif', n === i);
    const p = panneaux[n], img = $('img', p);
    if (n !== i) p.style.setProperty('--r', r++);
    // Le premier clic choisit, le second ouvre le site.
    if (n === i) { p.removeAttribute('role'); p.setAttribute('aria-label', `Ouvrir le site de ${SITES[n][0]}`); } else { p.setAttribute('role', 'button'); p.setAttribute('aria-label', `Choisir ${SITES[n][0]}`); }
    const vitre = $('.vitre', p);
    p.style.setProperty('--descente', `${-Math.max(0, Math.min(img.offsetHeight - vitre.offsetHeight, vitre.offsetHeight * 1.1))}px`);
  });
  derouler(i < 0 ? '--gris' : SITES[i][1]);
  if (i >= 0) {
    retenir(i);
    $('#annonce-choix').textContent = `${SITES[i][0]} est au premier plan.`;
    if (viser) $('h2', cases[i]).focus({ preventScroll: true });
  } else if (viser && avant >= 0) panneaux[avant].focus({ preventScroll: true });
}

function installer() {
  if (grand.matches) {
    panneaux.forEach((p, n) => { if (n !== actif) { p.setAttribute('role', 'button'); p.setAttribute('aria-label', `Choisir ${SITES[n][0]}`); } });
  } else {
    if (actif >= 0) choisir(-1, false);
    panneaux.forEach((p, n) => { p.removeAttribute('role'); p.setAttribute('aria-label', `Ouvrir le site de ${SITES[n][0]}`); });
  }
}
installer();
$('li:last-child .panneau', rang).addEventListener('animationend', () => rang.classList.remove('entree'), { once: true });
grand.addEventListener('change', installer);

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

// La vue suit un peu la souris, comme quand on se déplace devant les panneaux.
if (!calme.matches && matchMedia('(hover: hover)').matches) {
  studio.addEventListener('pointermove', (e) => { if (grand.matches) rang.style.setProperty('--vue', `${(e.clientX / innerWidth - .5) * 7}deg`); }, { passive: true });
}

// Sur téléphone : cinq vignettes pour voir l'ensemble et sauter à un site.
const vignettes = document.createElement('div');
vignettes.className = 'vignettes cadre';
vignettes.innerHTML = panneaux.map((p, n) => `<button type="button" aria-label="Voir ${SITES[n][0]}"><img src="${$('source', p).getAttribute('srcset')}" alt="" width="560" height="900"></button>`).join('');
rang.before(vignettes);
const marquer = (i) => [...vignettes.children].forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
marquer(0);
vignettes.addEventListener('click', (e) => {
  const i = [...vignettes.children].indexOf(e.target.closest('button'));
  if (i < 0) return;
  rang.scrollTo({ left: cases[i].offsetLeft - cases[0].offsetLeft, behavior: calme.matches ? 'auto' : 'smooth' });
  retenir(i);
});

// Sur téléphone, le papier change avec le site qu'on a sous le pouce.
let proche = 0, attente = 0;
rang.addEventListener('scroll', () => {
  if (grand.matches) return;
  clearTimeout(attente);
  attente = setTimeout(() => {
    const b = rang.getBoundingClientRect().left;
    const d = cases.map((c) => Math.abs(c.getBoundingClientRect().left - b - 20));
    const i = rang.scrollLeft + rang.clientWidth > rang.scrollWidth - 8 ? 4 : d.indexOf(Math.min(...d));
    if (i !== proche || favori < 0) { proche = i; derouler(SITES[i][1]); document.documentElement.style.setProperty('--papier', `var(${SITES[i][1]})`); favori = i; marquer(i); }
  }, 90);
}, { passive: true });

// Le montage : chaque étape lue pose une couche du site.
const montage = $('#montage');
const etapes = [...$('#pas').children], etroit = matchMedia('(max-width: 959px)');
function monter() {
  const ligne = innerHeight * (etroit.matches ? .82 : .62);
  const n = Math.max(1, etapes.filter((li) => $('h3', li).getBoundingClientRect().top < ligne).length);
  if (montage.dataset.pas !== String(n)) montage.dataset.pas = n;
}
monter();
addEventListener('scroll', monter, { passive: true });
addEventListener('resize', monter);

// Le rendez-vous
monterFormulaire($('#formulaire'), () => (favori >= 0 && grand.matches ? `Le site que j'ai choisi : ${SITES[favori][0]}.` : ''));
if (CONTACT.prenom) {
  const s = $('#signature');
  s.innerHTML = '<p><strong></strong><br><span></span></p>';
  $('strong', s).textContent = CONTACT.prenom;
  $('span', s).textContent = [CONTACT.ville, CONTACT.telephone].filter(Boolean).join(', ');
  s.hidden = false;
}
