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
const e10 = () => e.bassin.L * e.bassin.l <= 10; // jusqu'à 10 m², rien à déclarer en mairie
const calme = matchMedia('(prefers-reduced-motion: reduce)'), large = matchMedia('(min-width: 1001px)');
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
const neuf = () => { e.prix = null; e.jour = 0; e.signe = false; $('#suite').hidden = true; };

/* Le tri : trois règles, toujours expliquées */
function tri() {
  const S = e.bassin.L * e.bassin.l;
  const r = [
    S >= 18 && S <= 50 ? [1, `${surface(e.bassin)} m², dans vos chantiers habituels`] : [0, `${surface(e.bassin)} m², en dehors de vos chantiers habituels`],
    e.acces === 'oui' ? [1, 'Une pelle passe jusqu\'au jardin'] : [0, 'Accès étroit : photo demandée au client'],
    e.quand === 'ete' ? [1, 'Pour cet été : une place reste en avril'] : [1, 'Pour l\'an prochain : vous avez le temps de le recevoir'],
  ];
  const urgent = r.every((x) => x[0]) && e.quand === 'ete';
  return { r, quand: urgent ? 'À rappeler aujourd\'hui' : r[1][0] ? 'À rappeler demain' : 'Une photo manque, elle est demandée' };
}

/* Côté client */
const client = [
  () => `
    <h2 tabindex="-1">Tracez votre bassin.</h2>
    <div class="plan" id="plan">${e.touche ? '' : '<span class="indice" aria-hidden="true">Tirez un coin</span>'}</div>
    <div class="mesure"><p class="cotes" id="cotes" aria-live="polite"></p><p class="fourchette" id="fourchette" aria-live="polite"></p></div>
    <div class="choix">
      ${choix('volet', 'Un volet roulant ?', [['oui', 'Oui'], ['non', 'Non']], e.volet ? 'oui' : 'non')}
      ${choix('acces', 'Une pelle passe ?', [['oui', 'Oui'], ['non', 'Non']], e.acces)}
      ${choix('quand', 'Quand ?', [['ete', 'Cet été'], ['suivant', 'L\'an prochain']], e.quand)}
    </div>
    <div class="agir"><button class="bouton" type="button" data-aller="1">Envoyer ma demande</button></div>`,
  () => `
    <h2 tabindex="-1">Bien reçu.</h2>
    ${message(`${gabarit(e.bassin.L, e.bassin.l)}<span>${cotes()}${e.volet ? ', avec volet' : ''}</span>`, `Bonjour, votre tracé est arrivé : ${cotes()}${e.volet ? ', avec volet' : ''}.`, tri().quand.startsWith('À rappeler auj') ? 'Julie vous appelle aujourd\'hui, avant 18 h.' : 'Julie vous appelle demain, avant 18 h.', e.acces === 'non' ? 'D\'ici là, pouvez-vous nous envoyer une photo du passage vers le jardin ?' : 'D\'ici là, si vous avez une photo du jardin, répondez à ce message.')}
    <p class="petit doux">Parti tout seul, deux minutes après la demande.</p>
    ${versCote('entreprise', 'Revenir dans le cockpit')}`,
  () => `
    <h2 tabindex="-1">Le devis arrive.</h2>
    ${message('Merci pour l\'appel. On en parle ce soir à deux.', 'Merci pour cet échange. Votre devis part demain.', 'Il arrivera avec une page à votre nom, pour voir votre bassin et relire tout ce qu\'on s\'est dit.')}
    <p class="petit doux">Votre client sait quoi attendre, et quand.</p>
    ${versCote('entreprise', 'Revenir dans le cockpit')}`,
  () => pageProjet(),
  () => signature(),
];

// Le fil de messages : d'abord ce que le client a envoyé, puis les réponses.
const message = (envoi, ...p) => `<div class="sms"><p class="moi">${envoi}</p>${p.map((x, i) => `<p style="--i:${i}">${x}</p>`).join('')}</div>`;
// Sur téléphone, un seul côté est à l'écran : ce bouton mène à l'autre.
const versCote = (cote, t) => `<div class="agir seul"><button class="bouton" type="button" data-cote="${cote}">${t}</button></div>`;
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
        <details open><summary>Et si le bassin a un problème dans cinq ans ?</summary><p>La garantie décennale couvre les dommages qui touchent la solidité du bassin ou le rendent inutilisable. Notre attestation est jointe au devis.</p></details>
        <details><summary>Qui vient si la pompe s'arrête en août ?</summary><p>Nous, au <a href="tel:+33465712084">04 65 71 20 84</a>, samedi compris.</p></details>
        <details><summary>Vous n'êtes pas les moins chers. Pourquoi ?</summary><p>Notre prix comprend l'évacuation des terres et la mise en service. Vérifiez que ces deux lignes figurent dans les autres devis.</p></details>
        <details><summary>Et la sécurité des enfants ?</summary><p>La loi demande une barrière, une alarme, une couverture ou un abri. ${e.volet ? 'Votre volet est une couverture : il compte s\'il est conforme à la norme, et le nôtre l\'est.' : 'Vous n\'avez pas pris de volet. On choisit ensemble l\'un des trois autres avant les travaux.'}</p></details>
      </div>

      <div class="montant"><p>Votre devis<strong>${euros(total())} TTC</strong></p>
      <button class="bouton" type="button" data-aller="4">Lire et signer le devis</button></div>
    </div>`;
}

function signature() {
  if (e.signe) return `
    <h2 tabindex="-1">C'est signé.</h2>
    ${message(`<span>Devis accepté, ${euros(total())}</span>`, `Merci ! Votre bassin de ${cotes()} est au planning.`, `${e10() ? 'Pas de déclaration à faire. On vous propose une date cette semaine.' : 'La déclaration en mairie part demain.'} Vous recevez la facture d'acompte dans la journée.`)}
    <p class="petit doux">Le même jour, sans que personne n'ait eu à y penser.</p>
    ${versCote('entreprise', 'Revenir dans le cockpit')}`;
  return `
    <h2 tabindex="-1">Votre devis</h2>
    <table class="devis"><tbody>${lignes().map(([n], i) => `<tr><td>${n}</td><td>${euros(montants()[i])}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Total HT</td><td>${euros(totalHT())}</td></tr><tr><td>TVA 20\u00a0%</td><td>${euros(total() - totalHT())}</td></tr></tfoot></table>
    <form id="signer" class="signer agir">
      <p class="somme"><span>Total TTC</span><strong>${euros(total())}</strong></p>
      <label class="coche"><input type="checkbox" required> <span>J'ai lu et j'accepte. C'est une démo, rien n'est signé.</span></label>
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

const suivi = () => [
  [0, 'Le devis part, avec la page projet.'],
  [1, 'La page est ouverte à 21 h 14.'],
  [3, e10() ? 'Un message part : comment se passe le chantier.' : 'Un message part : comment se passe la mairie.'],
  [6, 'La page est rouverte, un dimanche soir.'],
  [7, 'Appelez-le ce matin : il a relu la page hier soir.', 1],
  [10, 'Un message part : il peut visiter le chantier de 9 × 4 m.'],
  [14, 'Un dernier message lui demande un oui ou un non.'],
];

const entreprise = [
  () => `<h2 tabindex="-1">Un mardi, 10 h 40</h2><p>Vous êtes sur un chantier. Trois demandes sont déjà triées.</p>${liste(false)}${versCote('client', 'Faire la demande d\'un client')}`,
  () => `<h2 tabindex="-1">Une demande de plus, déjà triée</h2>${liste(true)}<div class="agir"><button class="bouton" type="button" data-aller="2">Préparer le devis</button></div>`,
  () => {
    const l = lignes(), m = montants();
    return `<h2 tabindex="-1">Le devis est prêt. Relisez-le.</h2>
      <p>Les quantités viennent du tracé, les prix hors taxes de votre tarif. Tout se corrige.</p>
      <div class="chiffrage">${l.map(([n], i) => `<label><span>${n}</span><input inputmode="numeric" enterkeyhint="done" data-ligne="${i}" value="${m[i].toLocaleString('fr-FR').replace(/\s/g, ' ')}" aria-label="${n}, en euros hors taxes"></label>`).join('')}</div>
      <div class="parts" id="parts" aria-hidden="true"></div>
      <div class="agir"><p class="somme"><span>Total TTC</span><strong id="somme" aria-live="polite">${euros(total())}</strong></p>
      <button class="bouton" type="button" data-aller="3">Envoyer avec la page projet</button></div>`;
  },
  () => `<h2 tabindex="-1">Le devis est parti. Et après ?</h2>
      <div class="jour"><label for="jour">Avancez dans le temps : <output id="jour-dit">jour ${e.jour}</output></label><input type="range" id="jour" min="0" max="14" step="1" value="${e.jour}"></div>
      <ol class="suivi">${suivi().map(([j, t, a]) => `<li data-jour="${j}" class="${a ? 'appel' : ''}"><span>Jour ${j}</span><p>${t}</p></li>`).join('')}</ol>
      <div class="agir"><button class="bouton seul" type="button" data-cote="client">Voir ce que votre client reçoit</button><button class="bouton second" type="button" data-aller="4">Passer à la signature</button></div>`,
  () => {
    if (!e.signe) return '<h2 tabindex="-1">En attente de sa signature</h2><p>Rien à faire de votre côté. Vous serez prévenu dès qu\'il accepte, ou s\'il dit non.</p>'
      + `<div class="attend">${gabarit(e.bassin.L, e.bassin.l)}<div><h3>Famille Modèle, ${cotes()}</h3><p>Page projet relue deux fois, la dernière un dimanche soir</p></div><strong>${euros(total())}</strong></div>
      <h3>Déjà signés</h3>
      <ul class="demandes">${SIGNES.map(([a, b, c, g]) => `<li>${g}<p class="quand">${b}</p><h3>${a}</h3><p>${c}</p></li>`).join('')}</ul>${versCote('client', 'Lire et signer à sa place')}`;
    const { L, l } = e.bassin, rev = Math.ceil((L * l + 2 * (L + l) * 1.5) * 1.1);
    const avance = e10() ? 5 : 0, n = 11 - avance, revetement = REVETEMENTS[e.revetement].nom;
    const plan = [['Déclaration en mairie', 0, 4], ['Terrassement', 5, 1], ['Structure et étanchéité', 6, 3], ['Filtration et margelles', 9, 1], ['Mise en eau', 10, 1]].slice(avance ? 1 : 0).map(([t, d, s]) => [t, d - avance, s]);
    return `<h2 tabindex="-1">Signé. Le chantier s'enclenche.</h2>
      <h3>Au planning, sur ${avance ? 'six' : 'onze'} semaines</h3>
      <div class="planning" style="--n:${n}"><p class="semaines" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<span>${i + 1}</span>`).join('')}</p>
        <ul>${plan.map(([t, d, s], i) => `<li><span>${t}</span><i style="--d:${d};--s:${s};--i:${i}"></i><b>${s}\u00a0semaine${s > 1 ? 's' : ''}</b></li>`).join('')}</ul></div>
      <div class="ensuite">
        <div><h3>À commander</h3>
        <ul class="commande"><li><b>${rev} m²</b><span>Revêtement ${revetement[0].toLowerCase() + revetement.slice(1)}</span></li><li><b>${Math.ceil(2 * (L + l) / .5) + 4}</b><span>Margelles de 50 cm</span></li><li><b>${Math.round(L * l * 1.4)} m³</b><span>Eau, à prévoir avec le client</span></li></ul></div>
        <div><h3>À encaisser</h3>
        <div class="acompte"><p>Acompte de 30 %, facture envoyée</p><strong>${euros(total() * .3)} TTC</strong></div></div>
      </div>
      <p class="petit doux">Planning, stock et factures font partie du Sur-mesure.</p>
      <div class="agir"><a class="bouton" href="#suite">Et pour votre entreprise ?</a></div>`;
  },
];

/* Affichage */
function rendre(focus) {
  const c = $('#client'), en = $('#entreprise'), scene = $('#scene');
  scene.dataset.etape = e.etape; scene.toggleAttribute('data-signe', e.signe && e.etape === 4);
  c.dataset.etape = e.etape;
  c.innerHTML = `<p class="logo"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M2.5 2.5h25v25h-25z" fill="none" stroke="currentColor" stroke-width="5"/></svg>Piscines Témoin</p>${client[e.etape]()}`;
  en.innerHTML = `<div class="bureau"><div class="barre"><b>Votre cockpit</b><ul>${['Demandes', 'Devis', 'Relances', 'Signés'].map((x, i) => `<li${i === Math.max(0, e.etape - 1) ? ' class="ici"' : ''}>${x}</li>`).join('')}</ul></div>${entreprise[e.etape]()}</div>`;
  $('#etapes').innerHTML = ETAPES.map((x, i) => `<li${i < e.etape || (e.signe && e.etape === 4) ? ' class="faite"' : ''}><button type="button" data-aller="${i}" ${i === e.etape ? 'aria-current="step"' : ''}>${x.nom}</button></li>`).join('');
  typo(c); typo(en);
  montrer(e.cote);
  $('#suite').hidden = !e.signe;
  c.scrollTop = 0; en.scrollTop = 0;
  if (e.etape === 0) brancherTrace();
  if (e.etape === 2) parts();
  if (e.etape === 3) { brancherVolume(); avancer(); }
  if (focus) { cadrer(); $(`#${e.cote} h2`).focus({ preventScroll: true }); }
}
function montrer(cote) {
  e.cote = cote; $('#plateau').dataset.actif = cote;
  document.querySelectorAll('.bascule button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cote === cote));
}
// On ne défile que si la scène dépasse de l'écran.
function cadrer() {
  const r = $(large.matches ? '#client' : '#etapes').getBoundingClientRect();
  if (r.top >= 0 && (large.matches ? r.bottom <= innerHeight : r.top < innerHeight * .25)) return;
  scrollTo({ top: scrollY + r.top - (large.matches ? Math.max(12, (innerHeight - r.height) / 2) : 12), behavior: calme.matches ? 'instant' : 'smooth' });
}
// La demande passe du téléphone au cockpit, le devis fait le chemin inverse.
function voler(d, vers, classe, contenu) {
  if (calme.matches || !large.matches || !vers) return;
  const a = vers.getBoundingClientRect(), v = document.createElement('div');
  v.className = `vole ${classe}`; v.setAttribute('aria-hidden', 'true'); v.innerHTML = contenu;
  v.style.cssText = `left:${a.left + scrollX}px;top:${a.top + scrollY}px;width:${a.width}px;height:${Math.min(a.height, 260)}px`;
  document.body.append(v);
  vers.style.visibility = 'hidden';
  const dx = d.left - a.left, dy = d.top - a.top, s = Math.min(1, d.width / a.width);
  v.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: `translate(${dx * .45}px, ${dy * .45 - 60}px) scale(${(1 + s) / 2}) rotate(${dx < 0 ? 3 : -3}deg)`, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.5, 0, .15, 1)' })
    .finished.catch(() => {}).then(() => { vers.style.visibility = ''; v.remove(); });
}
const hauts = () => ['#etapes', '#entreprise'].map((s) => $(s).getBoundingClientRect().top);
function envoyer(i, bouton) {
  const d = bouton.getBoundingClientRect(), avant = e.etape, h = hauts();
  aller(i);
  // Le titre s'efface après la première étape : le cockpit monte prendre sa place.
  const h2 = hauts();
  if (avant === 0 && i === 1) voler(d, $('.neuve'), 'noir', $('.neuve').innerHTML);
  if (avant === 2 && i === 3) voler(d, $('#volume'), 'dessin', $('#volume').innerHTML);
  if (large.matches && !calme.matches) ['#etapes', '#entreprise'].forEach((s, k) => { if (Math.abs(h[k] - h2[k]) > 2) $(s).animate([{ transform: `translateY(${h[k] - h2[k]}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.6, 0, .1, 1)' }); });
}
function aller(i, hash = true) {
  // Sur téléphone, le devis envoyé laisse d'abord voir les relances ; #rassurer ouvre toujours la page du client.
  e.cote = e.etape === 2 && i === 3 && hash && !large.matches ? 'entreprise' : ETAPES[i].cote;
  e.etape = i;
  if (hash && location.hash !== `#${ETAPES[i].id}`) history.pushState(null, '', `#${ETAPES[i].id}`);
  rendre(true);
}

function estimer() {
  const t = lignes().reduce((a, x) => a + x[1], 0) * 1.2;
  $('#cotes').textContent = `${cotes()}, soit ${surface(e.bassin)} m²`;
  $('#fourchette').innerHTML = `De ${euros(Math.floor(t * .92 / 1000) * 1000).slice(0, -2)} à ${euros(Math.ceil(t * 1.08 / 1000) * 1000)} <small>TTC</small>`;
}
function brancherTrace() {
  creerTrace($('#plan'), { bassin: e.bassin, bombe: '255, 255, 255', sol: '#c41d16', carreau: '#d83d36', eau: '#8fdbe0', change: (b) => {
    if (b.L !== e.bassin.L || b.l !== e.bassin.l) { neuf(); e.touche = true; $('.indice')?.classList.add('parti'); }
    e.bassin = { ...b }; estimer();
  } });
}
// Chaque ligne du devis, à sa place dans le total
function parts() {
  const m = montants(), b = $('#parts');
  if (b.children.length !== m.length) b.innerHTML = '<i></i>'.repeat(m.length);
  m.forEach((p, i) => { b.children[i].style.flexGrow = Math.max(1, p); });
}
const viser = (t) => {
  const l = t.closest?.('.chiffrage label'), n = l ? [...l.parentNode.children].indexOf(l) : -1;
  document.querySelectorAll('#parts i').forEach((x, i) => x.classList.toggle('vise', i === n));
};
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
  if (c) { montrer(c.dataset.cote); if (!c.closest('.bascule')) { cadrer(); $(`#${e.cote} h2`).focus({ preventScroll: true }); } }
});
document.addEventListener('pointerover', (x) => viser(x.target));
document.addEventListener('focusin', (x) => { viser(x.target); if (x.target.dataset.ligne) requestAnimationFrame(() => x.target.select()); });
document.addEventListener('keydown', (x) => { if (x.key === 'Enter' && x.target.dataset?.ligne) x.target.blur(); });
document.addEventListener('input', (x) => {
  const t = x.target;
  if (t.id === 'jour') { e.jour = +t.value; avancer(); }
  if (t.id === 'ferme') { e.ferme = +t.value; brancherVolume(); }
  if (t.dataset.ligne) {
    const prix = [...montants()]; neuf(); e.prix = prix; // un prix corrigé, c'est un nouveau devis : il repart à signer
    e.prix[+t.dataset.ligne] = Math.min(999999, +t.value.replace(/[.,]\d{1,2}\s*€?\s*$/, '').replace(/\D/g, '') || 0); // sans les centimes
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
addEventListener('hashchange', () => { const i = location.hash ? ETAPES.findIndex((x) => `#${x.id}` === location.hash) : 0; if (i >= 0 && i !== e.etape) aller(i, false); });

// Recharger la page, ou y revenir, garde le devis tel qu'il était
const CLE = 'limitless-demo';
addEventListener('pagehide', () => { try { sessionStorage.setItem(CLE, JSON.stringify({ ...e, etape: 0, cote: 'client' })); } catch { /* tant pis */ } });
if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') try {
  const g = JSON.parse(sessionStorage.getItem(CLE));
  if (g && g.bassin.L === e.bassin.L && g.bassin.l === e.bassin.l) Object.assign(e, g);
} catch { /* rien de gardé */ }
const depart = ETAPES.findIndex((x) => `#${x.id}` === location.hash);
if (depart > 0) { e.etape = depart; e.cote = ETAPES[depart].cote; }
rendre(false);
