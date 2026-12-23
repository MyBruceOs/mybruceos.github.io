import { creerTrace, lireBassin, metres, surface } from './trace.js';
import { dessinerBassin, REVETEMENTS } from './axono.js';
import { typo } from './typo.js';

document.documentElement.classList.add('js');
const $ = (s, d = document) => d.querySelector(s);
const euros = (n) => `${Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0')}\u00a0€`;

const ETAPES = [
  { id: 'tracer', nom: 'Tracer', cote: 'client' },
  { id: 'recevoir', nom: 'Recevoir', cote: 'entreprise' },
  { id: 'chiffrer', nom: 'Chiffrer', cote: 'entreprise' },
  { id: 'rassurer', nom: 'Rassurer', cote: 'client' },
  { id: 'signer', nom: 'Signer', cote: 'client' },
];

const e = {
  etape: 0, cote: 'client', bassin: lireBassin(), volet: true, acces: 'oui', quand: 'ete',
  revetement: 'sable', ferme: 30, prix: null, jour: 0, signe: false,
};
const PHOTOS = new URL('photos/', import.meta.url);

/* Le devis de l'entreprise inventée */
function lignes() {
  const { L, l } = e.bassin, S = L * l;
  const r = [
    ['Terrassement et évacuation des terres', 3200 + 110 * S],
    ['Structure béton et étanchéité', 6500 + 480 * S],
    ['Filtration et local technique', 5900],
    ['Margelles', 2 * (L + l) * 135],
    ['Mise en service et prise en main', 1400],
  ];
  if (e.volet) r.splice(4, 0, ['Volet roulant', 5200 + 105 * S]);
  if (e.acces === 'non') r.splice(1, 0, ['Accès étroit : mini-pelle et petite benne', 2600]);
  return r.map(([n, p]) => [n, Math.round(p / 10) * 10]);
}
const montants = () => e.prix || lignes().map((x) => x[1]);
const totalHT = () => montants().reduce((a, b) => a + b, 0);
const total = () => totalHT() * 1.2;
const cotes = () => `${metres(e.bassin.L)} × ${metres(e.bassin.l)} m`;
const neuf = () => { e.prix = null; e.jour = 0; e.signe = false; };

/* Le tri : trois règles, toujours expliquées */
function tri() {
  const S = e.bassin.L * e.bassin.l;
  const r = [
    S >= 18 && S <= 50 ? [1, `${surface(e.bassin)} m², dans vos chantiers habituels`] : [0, `${surface(e.bassin)} m², en dehors de vos chantiers habituels`],
    e.acces === 'oui' ? [1, 'Une pelle passe jusqu\'au jardin'] : [0, 'Accès étroit : photo demandée au client'],
    e.quand === 'ete' ? [1, 'Pour cet été : une place reste en avril'] : [1, 'Pour l\'an prochain : vous avez le temps de le recevoir'],
  ];
  const urgent = r.every((x) => x[0]) && e.quand === 'ete';
  return { r, quand: urgent ? 'À rappeler aujourd\'hui' : r[1][0] ? 'À rappeler cette semaine' : 'Une photo manque, elle est demandée' };
}

/* Côté client */
const client = [
  () => `
    <h2 tabindex="-1">Où voulez-vous votre piscine ?</h2>
    <div class="plan" id="plan"></div>
    <p class="cotes" id="cotes" aria-live="polite"></p>
    <div class="choix">
      ${choix('volet', 'Un volet roulant ?', [['oui', 'Oui'], ['non', 'Non']], e.volet ? 'oui' : 'non')}
      ${choix('acces', 'Une pelle peut passer ?', [['oui', 'Oui'], ['non', 'Non, c\'est étroit']], e.acces)}
      ${choix('quand', 'Pour quand ?', [['ete', 'Cet été'], ['suivant', 'L\'an prochain']], e.quand)}
    </div>
    <p class="fourchette" id="fourchette" aria-live="polite"></p>
    <button class="bouton" type="button" data-aller="1">Envoyer ma demande</button>`,
  () => `
    <h2 tabindex="-1">Bien reçu.</h2>
    ${message(`${gabarit(e.bassin.L, e.bassin.l)}<span>${cotes()}${e.volet ? ', avec volet' : ''}</span>`, `Bonjour, votre tracé est arrivé : ${cotes()}${e.volet ? ', avec volet' : ''}.`, tri().quand.startsWith('À rappeler auj') ? 'Julie vous appelle aujourd\'hui avant 18 h.' : 'Julie vous appelle cette semaine, entre 17 h et 19 h.', e.acces === 'non' ? 'D\'ici là, pouvez-vous nous envoyer une photo du passage vers le jardin ?' : 'D\'ici là, si vous avez une photo du jardin, répondez à ce message.')}
    <p class="petit doux">Parti tout seul, deux minutes après la demande.</p>`,
  () => `
    <h2 tabindex="-1">Le devis arrive.</h2>
    ${message('Merci pour l\'appel. On en parle ce soir à deux.', 'Merci pour cet échange. Votre devis part demain.', 'Il arrivera avec une page à votre nom, pour voir votre bassin et relire tout ce qu\'on s\'est dit.')}
    <p class="petit doux">Votre client sait quoi attendre, et quand.</p>`,
  () => pageProjet(),
  () => signature(),
];

// Le fil de messages : d'abord ce que le client a envoyé, puis les réponses.
const message = (envoi, ...p) => `<div class="sms"><p class="moi">${envoi}</p>${p.map((x, i) => `<p style="--i:${i}">${x}</p>`).join('')}</div>`;
const choix = (nom, titre, options, actuel) => `
  <fieldset><legend>${titre}</legend><div class="pilules">${options.map(([v, t]) => `
    <label><input type="radio" name="${nom}" value="${v}" ${v === actuel ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;

function pageProjet() {
  const S = e.bassin.L * e.bassin.l;
  const mairie = S > 10
    ? ['Une déclaration préalable suffit.', `Entre 10 et 100 m², une piscine sans abri haut n'a pas besoin de permis de construire. La vôtre fait ${surface(e.bassin)} m².`]
    : ['Pas de démarche, en principe.', `Jusqu'à 10 m², une piscine n'a rien à déclarer hors secteur protégé. La vôtre fait ${surface(e.bassin)} m².`];
  const chantiers = [
    ['terrasse', '9 × 4 m, plage dallée', 'À 6 km de chez vous, livrée en mai'],
    ['villa-cascade', '8 × 3,5 m, avec cascade', 'À 11 km, livrée en juin'],
    ['maison-bois', '10 × 4 m, plage en pierre', 'À 14 km, livrée en septembre'],
  ];
  return `
    <div class="page-projet">
      <div><h2 tabindex="-1">Votre piscine de ${cotes()}</h2>
      <p>Page préparée par Julie pour la famille Modèle</p></div>
      <div class="volume" id="volume"></div>
      <div class="reglages">
        <fieldset><legend>Le fond, et la couleur de l'eau</legend><div class="pastilles">${Object.entries(REVETEMENTS).map(([k, r]) => `
          <label><input type="radio" name="revetement" value="${k}" ${k === e.revetement ? 'checked' : ''}><i style="background:linear-gradient(135deg, ${r.fond} 50%, ${r.pastille} 50%)"></i><span>${r.nom}</span></label>`).join('')}</div></fieldset>
        ${e.volet ? `<label class="tirer">Tirer le volet <input type="range" id="ferme" min="0" max="100" value="${e.ferme}"></label>` : ''}
      </div>

      <h3>Trois chantiers près de chez vous</h3>
      <ul class="chantiers" tabindex="0" aria-label="Trois chantiers voisins">${chantiers.map(([i, t, d]) => `
        <li><img src="${new URL(`${i}.webp`, PHOTOS)}" alt="" width="720" height="480" loading="lazy"><strong>${t}</strong><span>${d}</span></li>`).join('')}</ul>
      <p class="petit doux">Photos d'illustration. Chez vous, ce sont vos chantiers, avec l'accord des propriétaires.</p>

      <h3>${mairie[0]}</h3>
      <p>${mairie[1]}</p>
      ${S > 10 ? '<ol class="mairie"><li><strong>Dossier</strong>On le prépare, vous signez.</li><li><strong>Dépôt</strong>On le porte en mairie.</li><li><strong>Réponse</strong>Comptez un mois.</li><li><strong>Travaux</strong>Le panneau est posé, on creuse.</li></ol>' : ''}
      <p class="petit doux">Règle générale. Votre commune peut demander plus : <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F31404" rel="noopener">la fiche officielle</a>.</p>

      <h3>Vos questions, nos réponses</h3>
      <div class="faq">
        <details open><summary>Vous n'êtes pas les moins chers. Pourquoi ?</summary><p>Notre prix comprend l'évacuation des terres et la mise en service. Vérifiez que ces deux lignes figurent dans les autres devis.</p></details>
        <details><summary>Et si le bassin a un problème dans cinq ans ?</summary><p>La garantie décennale couvre les dommages qui touchent la solidité du bassin ou le rendent inutilisable. Notre attestation est jointe au devis.</p></details>
        <details><summary>Et la sécurité des enfants ?</summary><p>La loi demande une barrière, une alarme, une couverture ou un abri. ${e.volet ? 'Votre volet est une couverture : il compte s\'il est conforme à la norme, et le nôtre l\'est.' : 'Vous n\'avez pas pris de volet. On choisit ensemble l\'un des trois autres avant les travaux.'}</p></details>
        <details><summary>Qui vient si la pompe s'arrête en août ?</summary><p>Nous. Le numéro du dépannage est en haut de votre dossier, et il répond le samedi.</p></details>
      </div>

      <div class="montant"><p>Votre devis<strong>${euros(total())} TTC</strong></p>
      <button class="bouton" type="button" data-aller="4">Lire et signer le devis</button></div>
    </div>`;
}

function signature() {
  if (e.signe) return `
    <h2 tabindex="-1">C'est signé.</h2>
    ${message(`<span>Devis accepté, ${euros(total())}</span>`, `Merci ! Votre bassin de ${cotes()} est au planning.`, 'La déclaration en mairie part demain. Vous recevez la facture d\'acompte dans la journée.')}
    <p class="petit doux">Le même jour, sans que personne n'ait eu à y penser.</p>`;
  return `
    <h2 tabindex="-1">Votre devis</h2>
    <table class="devis"><tbody>${lignes().map(([n], i) => `<tr><td>${n}</td><td>${euros(montants()[i])}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Total HT</td><td>${euros(totalHT())}</td></tr><tr class="ttc"><td>Total TTC</td><td>${euros(total())}</td></tr></tfoot></table>
    <form id="signer" class="signer">
      <label class="coche"><input type="checkbox" required> <span>J'ai lu le devis et j'accepte. Pour la démo, rien n'est signé pour de vrai.</span></label>
      <button class="bouton" type="submit">Accepter le devis</button>
    </form>`;
}

/* Le cockpit */
const gabarit = (L, l, genre = '') => `<i class="gabarit ${genre}" style="--l:${L};--g:${l}" aria-hidden="true"></i>`;
const SIGNES = [
  ['Piscine 9 × 4 m', '63 400 €', 'Terrassement en mars', gabarit(9, 4)],
  ['Rénovation 7 × 3 m', '21 900 €', 'Nouveau liner en mars', gabarit(7, 3, 'reno')],
  ['Piscine 8 × 3,5 m', '54 700 €', 'Terrassement en mai', gabarit(8, 3.5)],
];
const AUTRES = [
  ['Rénovation, 9 × 4 m', 'À rappeler cette semaine', 'Le liner a quinze ans. Photos reçues.', gabarit(9, 4, 'reno')],
  ['Spa encastré', 'Une réponse est partie', 'Hors de vos chantiers. Orienté vers un confrère.', gabarit(2.4, 2.4, 'spa')],
  ['Piscine 6 × 3 m', 'Une photo manque', 'Elle a été demandée hier, puis ce matin.', gabarit(6, 3)],
];
function liste(nouvelle) {
  const t = tri();
  return `<ul class="demandes">
    ${nouvelle ? `<li class="neuve">${gabarit(e.bassin.L, e.bassin.l)}<p class="quand">${t.quand}</p><h3>Piscine ${cotes()}${e.volet ? ', avec volet' : ''}</h3><ul class="raisons">${t.r.map(([ok, x]) => `<li class="${ok ? 'oui' : 'non'}">${x}</li>`).join('')}</ul></li>` : ''}
    ${AUTRES.map(([a, b, c, g]) => `<li>${g}<p class="quand">${b}</p><h3>${a}</h3><p>${c}</p></li>`).join('')}</ul>`;
}

const SUIVI = [
  [0, 'Le devis part, avec la page projet.'],
  [1, 'La page est ouverte à 21 h 14.'],
  [3, 'Un message part : comment se passe la mairie.'],
  [6, 'La page est rouverte, un dimanche soir.'],
  [7, 'Appelez-le ce matin : il a relu la page hier soir.', 1],
  [10, 'Un message part : il peut visiter le chantier de 9 × 4 m.'],
  [14, 'Un dernier message lui demande un oui ou un non.'],
];

const entreprise = [
  () => `<h2 tabindex="-1">Un mardi, 10 h 40</h2><p>Vous êtes sur un chantier. Trois demandes sont déjà triées.</p>${liste(false)}`,
  () => `<h2 tabindex="-1">Une demande de plus, déjà triée</h2>${liste(true)}<button class="bouton" type="button" data-aller="2">Préparer le devis</button>`,
  () => {
    const l = lignes(), m = montants();
    return `<h2 tabindex="-1">Le devis est prêt. Relisez-le.</h2>
      <p>Les quantités viennent du tracé, les prix de votre tarif. Tout se corrige.</p>
      <div class="chiffrage">${l.map(([n], i) => `<label><span>${n}</span><input inputmode="numeric" data-ligne="${i}" value="${m[i].toLocaleString('fr-FR').replace(/\s/g, ' ')}" aria-label="${n}, en euros hors taxes"></label>`).join('')}</div>
      <div class="parts" id="parts" aria-hidden="true"></div>
      <p class="somme"><span>Total TTC</span><strong id="somme" aria-live="polite">${euros(total())}</strong></p>
      <button class="bouton" type="button" data-aller="3">Envoyer avec la page projet</button>`;
  },
  () => `<h2 tabindex="-1">Le devis est parti. Et après ?</h2>
      <div class="jour"><label for="jour">Avancez dans le temps : <output id="jour-dit">jour ${e.jour}</output></label><input type="range" id="jour" min="0" max="14" step="1" value="${e.jour}"></div>
      <ol class="suivi">${SUIVI.map(([j, t, a]) => `<li data-jour="${j}" class="${a ? 'appel' : ''}"><span>Jour ${j}</span><p>${t}</p></li>`).join('')}</ol>`,
  () => {
    if (!e.signe) return '<h2 tabindex="-1">En attente de sa signature</h2><p>Rien à faire de votre côté. Vous serez prévenu dès qu\'il accepte, ou s\'il dit non.</p>'
      + `<div class="attend">${gabarit(e.bassin.L, e.bassin.l)}<div><h3>Famille Modèle, ${cotes()}</h3><p>Page projet relue deux fois, la dernière un dimanche soir</p></div><strong>${euros(total())}</strong></div>
      <h3>Déjà signés</h3>
      <ul class="demandes">${SIGNES.map(([a, b, c, g]) => `<li>${g}<p class="quand">${b}</p><h3>${a}</h3><p>${c}</p></li>`).join('')}</ul>`;
    const { L, l } = e.bassin, rev = Math.ceil((L * l + 2 * (L + l) * 1.5) * 1.1);
    const plan = [['Déclaration en mairie', 0, 4], ['Terrassement', 5, 1], ['Structure et étanchéité', 6, 3], ['Filtration et margelles', 9, 1], ['Mise en eau', 10, 1]];
    return `<h2 tabindex="-1">Signé. Le chantier s'enclenche.</h2>
      <h3>Au planning</h3>
      <ul class="planning" aria-label="Planning sur onze semaines">${plan.map(([n, d, s]) => `<li><span>${n}</span><i style="--d:${d};--s:${s}"></i><b>${s > 1 ? `${s} semaines` : '1 semaine'}</b></li>`).join('')}</ul>
      <h3>À commander</h3>
      <ul class="commande"><li><b>${rev} m²</b> de revêtement ${REVETEMENTS[e.revetement].nom.toLowerCase()}</li><li><b>${Math.ceil(2 * (L + l) / .5) + 4}</b> margelles de 50 cm</li><li><b>${Math.round(L * l * 1.4)} m³</b> d'eau, à prévoir avec le client</li></ul>
      <h3>À encaisser</h3>
      <p>Facture d'acompte de 30 % envoyée : <b>${euros(total() * .3)} TTC</b>.</p>
      <p class="petit">Planning, stock et factures font partie du Sur-mesure.</p>`;
  },
];

/* Affichage */
function rendre(focus) {
  const c = $('#client'), en = $('#entreprise');
  c.dataset.etape = e.etape;
  c.innerHTML = `<p class="logo"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M0 0h30v30H0z" fill="#d3211a"/><path d="M7 9h16v12H7z" fill="none" stroke="#fff" stroke-width="4"/></svg>Piscines Témoin</p>${client[e.etape]()}`;
  en.innerHTML = `<div class="bureau"><div class="barre"><b>Votre cockpit</b><ul>${['Demandes', 'Devis', 'Relances', 'Signés'].map((x, i) => `<li${i === Math.max(0, e.etape - 1) ? ' class="ici"' : ''}>${x}</li>`).join('')}</ul></div>${entreprise[e.etape]()}</div>`;
  $('#etapes').innerHTML = ETAPES.map((x, i) => `<li><button type="button" data-aller="${i}" ${i === e.etape ? 'aria-current="step"' : ''}>${x.nom}</button></li>`).join('');
  typo(c); typo(en);
  $('#plateau').dataset.actif = e.cote;
  document.querySelectorAll('.bascule button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cote === e.cote));
  $('#suite').hidden = !e.signe;
  c.scrollTop = 0; en.scrollTop = 0;
  if (e.etape === 0) brancherTrace();
  if (e.etape === 2) parts();
  if (e.etape === 3) { brancherVolume(); avancer(); }
  if (focus) {
    const s = $('#scene').getBoundingClientRect().top + scrollY - 12;
    scrollTo({ top: s, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    $(`#${e.cote} h2`).focus({ preventScroll: true });
  }
}
// La demande passe du téléphone au cockpit, le devis fait le chemin inverse.
const calme = matchMedia('(prefers-reduced-motion: reduce)'), large = matchMedia('(min-width: 1001px)');
function voler(d, vers, classe, contenu) {
  if (calme.matches || !large.matches || !vers) return;
  const a = vers.getBoundingClientRect(), v = document.createElement('div');
  v.className = `vole ${classe}`; v.setAttribute('aria-hidden', 'true'); v.innerHTML = contenu;
  v.style.cssText = `left:${a.left + scrollX}px;top:${a.top + scrollY}px;width:${a.width}px;height:${Math.min(a.height, 190)}px`;
  document.body.append(v);
  vers.style.visibility = 'hidden';
  const dx = d.left - a.left, dy = d.top - a.top, s = Math.min(1, d.width / a.width);
  v.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: `translate(${dx * .45}px, ${dy * .45 - 60}px) scale(${(1 + s) / 2}) rotate(${dx < 0 ? 3 : -3}deg)`, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.5, 0, .15, 1)' })
    .finished.catch(() => {}).then(() => { vers.style.visibility = ''; v.remove(); });
}
function envoyer(i, bouton) {
  const d = bouton.getBoundingClientRect(), avant = e.etape;
  aller(i);
  if (avant === 0 && i === 1) voler(d, $('.neuve'), 'noir', $('.neuve').innerHTML);
  if (avant === 2 && i === 3) voler(d, $('#volume'), 'blanc', '<b>Votre devis</b>');
}
function aller(i, hash = true) {
  e.etape = i; e.cote = ETAPES[i].cote;
  if (hash) history.replaceState(null, '', `#${ETAPES[i].id}`);
  rendre(true);
}

function estimer() {
  const t = total();
  $('#cotes').textContent = `${cotes()}, soit ${surface(e.bassin)} m²`;
  $('#fourchette').innerHTML = `Pour un bassin comme celui-ci, comptez <strong>de ${euros(Math.floor(t * .92 / 1000) * 1000)} à ${euros(Math.ceil(t * 1.08 / 1000) * 1000)}</strong>.`;
}
function brancherTrace() {
  creerTrace($('#plan'), { bassin: e.bassin, bombe: '255, 255, 255', sol: '#c41d16', carreau: '#d83d36', eau: '#8fdbe0', change: (b) => { e.bassin = { ...b }; neuf(); estimer(); } });
}
// Chaque ligne du devis, à sa place dans le total
function parts() { $('#parts').innerHTML = montants().map((p) => `<i style="flex-grow:${Math.max(1, p)}"></i>`).join(''); }
function brancherVolume() {
  $('#volume').innerHTML = dessinerBassin({ L: e.bassin.L, l: e.bassin.l, volet: e.volet, ferme: e.ferme / 100, revetement: e.revetement });
}
function avancer() {
  $('#jour-dit').textContent = `jour ${e.jour}`;
  document.querySelectorAll('.suivi li').forEach((x) => {
    const passe = +x.dataset.jour <= e.jour;
    x.classList.toggle('passe', passe);
  });
}

document.addEventListener('click', (x) => {
  const a = x.target.closest('[data-aller]'), c = x.target.closest('[data-cote]');
  if (a) envoyer(+a.dataset.aller, a);
  if (c) { e.cote = c.dataset.cote; $('#plateau').dataset.actif = e.cote; document.querySelectorAll('.bascule button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cote === e.cote)); }
});
document.addEventListener('input', (x) => {
  const t = x.target;
  if (t.id === 'jour') { e.jour = +t.value; avancer(); }
  if (t.id === 'ferme') { e.ferme = +t.value; brancherVolume(); }
  if (t.dataset.ligne) {
    if (!e.prix) e.prix = lignes().map((l) => l[1]);
    e.prix[+t.dataset.ligne] = Math.min(999999, +t.value.replace(/\D/g, '') || 0);
    $('#somme').textContent = euros(total()); parts();
  }
});
document.addEventListener('change', (x) => {
  const t = x.target;
  if (t.name === 'revetement') { e.revetement = t.value; brancherVolume(); }
  if (t.name === 'volet') { e.volet = t.value === 'oui'; neuf(); estimer(); }
  if (t.name === 'acces') { e.acces = t.value; neuf(); estimer(); }
  if (t.name === 'quand') { e.quand = t.value; }
  if (t.dataset.ligne) t.value = (e.prix || montants())[+t.dataset.ligne].toLocaleString('fr-FR').replace(/\s/g, ' ');
});
document.addEventListener('submit', (x) => {
  if (x.target.id !== 'signer') return;
  x.preventDefault();
  e.signe = true; e.cote = 'entreprise';
  rendre(true);
});
addEventListener('hashchange', () => { const i = ETAPES.findIndex((x) => `#${x.id}` === location.hash); if (i >= 0 && i !== e.etape) aller(i, false); });

const depart = ETAPES.findIndex((x) => `#${x.id}` === location.hash);
if (depart > 0) { e.etape = depart; e.cote = ETAPES[depart].cote; }
rendre(false);
if (depart > 0) requestAnimationFrame(() => $('#scene').scrollIntoView({ behavior: 'instant' }));
