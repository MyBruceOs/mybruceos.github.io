import { creerTrace, lireBassin, metres, surface } from './trace.js';
import { monterFormulaire } from './formulaire.js';

const racine = document.documentElement;
racine.classList.add('js');
const $ = (s, d = document) => d.querySelector(s);

/* L'eau suit le défilement */
async function eau() {
  if (!racine.classList.contains('vive')) return;
  const { lancerEau } = await import('./eau.js');
  const e = await lancerEau($('#eau'), { perdu: () => racine.classList.remove('vive', 'prete') });
  if (!e) { racine.classList.remove('vive'); return; }

  const actes = [...document.querySelectorAll('.temps')], nuit = $('.contact');
  let reperes = [], fin = 0;
  function mesurer() {
    const y = scrollY, vh = innerHeight;
    reperes = actes.map((s) => { const r = s.getBoundingClientRect(); return [r.top + y, Math.max(r.top + y, r.bottom + y - vh)]; });
    fin = nuit.getBoundingClientRect().top + y - vh * 1.2;
  }
  function suivre() {
    const y = scrollY, vh = innerHeight;
    let t = 0;
    if (y >= fin) t = 4;
    else for (let i = 0; i < reperes.length; i++) {
      const [a, b] = reperes[i];
      if (y >= b) t = i;
      if (i && y < a && y > reperes[i - 1][1]) {
        const f = (y - reperes[i - 1][1]) / (a - reperes[i - 1][1]);
        // L'horizon attend que le texte précédent soit sorti : il ne se lirait pas sur le ciel.
        t = i - 1 + (i === 3 ? Math.max(0, (f - .42) / .58) : f);
      }
      if (y >= a && y <= b) t = i;
    }
    e.aller(t);
    const dernier = reperes[reperes.length - 1];
    e.montrer(y < dernier[1] + vh * 1.02 || y >= fin);
  }
  mesurer(); suivre(); e.demarrer();
  addEventListener('scroll', suivre, { passive: true });
  addEventListener('resize', () => { mesurer(); suivre(); });
  new ResizeObserver(() => { mesurer(); suivre(); }).observe(document.body);
  requestAnimationFrame(() => requestAnimationFrame(() => racine.classList.add('prete')));

  addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'touch') e.toucher(ev.clientX / innerWidth, ev.clientY / innerHeight); }, { passive: true });
  addEventListener('touchmove', (ev) => { const d = ev.touches[0]; e.toucher(d.clientX / innerWidth, d.clientY / innerHeight, .7); }, { passive: true });
  addEventListener('pointerdown', (ev) => e.goutte(ev.clientX / innerWidth, ev.clientY / innerHeight), { passive: true });
  setTimeout(() => e.goutte(.66, .55, 1.2), 900);

  const bouton = $('#mouvement');
  bouton.addEventListener('click', () => {
    const arret = bouton.getAttribute('aria-pressed') !== 'true';
    bouton.setAttribute('aria-pressed', arret);
    bouton.textContent = arret ? 'Reprendre le mouvement' : 'Arrêter le mouvement';
    e.animer(!arret);
  });
}

/* Le local technique */
function circuit() {
  const li = [...document.querySelectorAll('#circuit li')], svg = $('#coupe');
  const vues = { skimmer: [470, 90, 420], prefiltre: [700, 190, 420], filtre: [760, 110, 420], refoulement: [440, 110, 420], coffret: [780, 80, 420] };
  const etroit = matchMedia('(max-width: 980px)'), calme = matchMedia('(prefers-reduced-motion: reduce)');
  let actuel = 'skimmer', boite = null, anim = 0;
  function cadrer(sec) {
    const v = etroit.matches ? [vues[actuel][0], vues[actuel][1], vues[actuel][2], 310] : [0, 40, 1200, 440];
    const de = boite || v, t0 = performance.now();
    cancelAnimationFrame(anim);
    const pas = (t) => {
      const f = sec ? Math.min(1, (t - t0) / 520) : 1, e = 1 - (1 - f) ** 3;
      boite = de.map((x, i) => x + (v[i] - x) * e);
      svg.setAttribute('viewBox', boite.map((x) => x.toFixed(1)).join(' '));
      if (f < 1) anim = requestAnimationFrame(pas);
    };
    pas(t0);
  }
  function choisir(nom, anime = true) {
    actuel = nom;
    li.forEach((x) => { const a = x.dataset.pour === nom; x.classList.toggle('actif', a); $('button', x).setAttribute('aria-pressed', a); });
    svg.querySelectorAll('[data-organe],[data-flux]').forEach((x) => x.classList.toggle('actif', (x.dataset.organe || x.dataset.flux) === nom));
    cadrer(anime && etroit.matches && !calme.matches);
  }
  li.forEach((x) => $('button', x).addEventListener('click', () => choisir(x.dataset.pour)));
  svg.querySelectorAll('[data-organe]').forEach((x) => x.addEventListener('click', () => choisir(x.dataset.organe)));
  etroit.addEventListener('change', () => { boite = null; cadrer(false); });
  choisir('skimmer', false);
}

/* Le tracé sur la pelouse */
function trace() {
  const cotes = $('#cotes');
  creerTrace($('#pelouse'), {
    bassin: lireBassin(),
    place: (w, h) => w > 980 ? { x: 460, y: 40, l: w - 500, h: h - 80 } : { x: 0, y: 10, l: w, h: Math.max(240, h - ($('.consigne').offsetHeight || 380) - 20) },
    change: (b) => { cotes.textContent = `${metres(b.L)} × ${metres(b.l)} m, soit ${surface(b)} m²`; },
  });
}

circuit();
trace();
monterFormulaire($('#formulaire'));
eau().catch(() => racine.classList.remove('vive', 'prete'));
