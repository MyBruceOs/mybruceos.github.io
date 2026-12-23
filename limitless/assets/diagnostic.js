import { calculer, SYSTEME_PREMIERE_ANNEE } from './calcul.js';
import { monterFormulaire } from './formulaire.js';
import { typo } from './typo.js';

const $ = (s, d = document) => d.querySelector(s);
const nombre = (n, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
const euros = (n) => `${nombre(Math.round(n))}\u00a0€`;

const QUESTIONS = [
  { cle: 'devis', titre: 'Combien de devis de piscine envoyez-vous par an ?', unite: 'devis par an', exemple: 40, min: 1, max: 2000 },
  { cle: 'signes', titre: 'Combien sont signés ?', unite: 'signés par an', exemple: 12, min: 0, max: 2000 },
  { cle: 'montant', titre: 'Quel est le montant moyen d\'un chantier, hors taxes ?', unite: '€ HT', exemple: 38000, min: 500, max: 2000000 },
  { cle: 'marge', titre: 'Sur 100 € facturés, combien vous reste-t-il ?', aide: 'Une fois payés le matériel, les équipes et la sous-traitance. Un ordre de grandeur suffit.', unite: '€ sur 100', exemple: 20, min: 1, max: 95 },
  { cle: 'heures', titre: 'Combien d\'heures <span style="white-space:nowrap">passez-vous</span> sur un devis ?', aide: 'Avec la visite, la route et le chiffrage.', unite: 'heures', exemple: 5, min: .5, max: 100, decimal: true },
  { cle: 'apres', titre: 'Qu\'est-ce que votre client reçoit, une fois chez lui ?', options: [
    ['email', 'Le devis, par email'], ['rappel', 'Le devis, puis je le rappelle'], ['chantiers', 'Le devis, et je lui fais voir des chantiers'], ['dossier', 'Un dossier ou une page à son nom']] },
  { cle: 'essai', titre: 'Pour signer plus, <span style="white-space:nowrap">qu\'avez-vous</span> déjà essayé ?', options: [
    ['rien', 'Rien de particulier'], ['rappels', 'Rappeler plus souvent'], ['logiciel', 'Un logiciel'], ['aide', 'Un commercial, ou une agence']] },
];

const r = {};
let i = 0;
const zone = $('#questions'), niveau = $('#niveau');
const TEINTES = ['--sauge', '--sauge', '--ciel', '--ciel', '--mauve', '--orange', '--jaune', '--jaune'];

function remplir(n) {
  niveau.style.height = `${Math.max(4, n / 7 * 94)}%`;
  niveau.style.setProperty('--teinte', `var(${TEINTES[n]})`);
  niveau.style.setProperty('--part', Math.max(.04, n / 7));
}

function poser(focus = true) {
  const q = QUESTIONS[i];
  remplir(i);
  zone.innerHTML = `<form class="question" novalidate>
    <p class="rang">Question ${i + 1} sur 7</p>
    <h2 tabindex="-1" id="q-titre">${q.titre}</h2>
    ${q.aide ? `<p id="q-aide">${q.aide}</p>` : ''}
    ${q.options ? `<div class="options" role="radiogroup" aria-labelledby="q-titre">${q.options.map(([v, t]) => `<label><input type="radio" name="${q.cle}" value="${v}" ${r[q.cle] === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`
      : `<div class="saisie"><input id="q-champ" inputmode="${q.decimal ? 'decimal' : 'numeric'}" autocomplete="off" aria-labelledby="q-titre q-unite" aria-describedby="${q.aide ? 'q-aide ' : ''}q-erreur" placeholder="${nombre(q.exemple)}" value="${r[q.cle] === undefined ? '' : nombre(r[q.cle], 1)}"><span id="q-unite">${q.unite}</span></div>`}
    <p class="erreur" id="q-erreur" role="alert"></p>
    <div class="actions"><button class="bouton" type="submit">${i === 6 ? 'Voir le calcul' : 'Continuer'}</button>${i ? '<button class="bouton second" type="button" data-retour>Revenir</button>' : ''}</div>
  </form>`;
  typo(zone);
  if (focus) ($('#q-champ') || $('.options input:checked') || $('.question h2')).focus({ preventScroll: innerWidth > 800 });
}

function lire() {
  const q = QUESTIONS[i];
  if (q.options) {
    const c = $('.options input:checked');
    return c ? [c.value] : [null, 'Choisissez la réponse la plus proche.'];
  }
  const brut = $('#q-champ').value.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  const v = brut === '' ? NaN : Number(brut);
  if (!Number.isFinite(v)) return [null, `Écrivez un nombre, par exemple ${nombre(q.exemple)}.`];
  if (!q.decimal && !Number.isInteger(v)) return [null, 'Un nombre entier suffit.'];
  if (v < q.min || v > q.max) return [null, `Indiquez un nombre entre ${nombre(q.min, 1)} et ${nombre(q.max)}.`];
  if (q.cle === 'signes' && v > r.devis) return [null, `Vous avez indiqué ${nombre(r.devis)} devis envoyés : le nombre de signés ne peut pas être plus grand.`];
  return [v];
}

const CONSEILS = {
  email: 'Aujourd\'hui, votre client compare des fichiers. Commencez par y joindre deux photos de chantiers proches et une réponse sur la mairie. Ça ne coûte rien, et vous verrez si les réactions changent.',
  rappel: 'Vous rappelez déjà, c\'est le plus dur. Il manque une raison de rappeler : une photo de chantier proche, une réponse sur la mairie, une date de visite.',
  chantiers: 'Montrer des chantiers est ce qui rassure le mieux. La page projet fait la même chose le soir, chez lui, avec la personne qui n\'était pas à la visite.',
  dossier: 'Vous avez déjà l\'essentiel. Regardez plutôt le suivi : savez-vous qui a rouvert son dossier cette semaine ?',
};

function bilan() {
  const c = calculer(r);
  remplir(7);
  const n = c.nonSignes, titres = {
    'tout-signe': 'Vous signez tout. Gardez votre argent',
    'peu-de-devis': 'À ce rythme, le suivi peut se faire à la main',
    'signe-deja': `Vous signez déjà ${nombre(r.signes)} devis sur ${nombre(r.devis)}`,
    'trop-cher': 'Le Système coûterait trop cher pour vous',
    oui: c.chantiers === 1 ? `Un seul oui de plus sur ${nombre(n)} rembourse la première année` : `${nombre(c.chantiers)} oui de plus sur ${nombre(n)} remboursent la première année`,
  };
  const textes = {
    'tout-signe': 'Aucun devis perdu : Le Système ne vous servirait à rien aujourd\'hui.',
    'peu-de-devis': 'Moins de dix devis par an : un carnet et deux rappels bien placés suffisent. La Vitrine peut avoir du sens si les demandes manquent.',
    'signe-deja': 'Votre sujet n\'est sans doute pas la signature. Le temps passé, peut-être : regardez la deuxième ligne.',
    'trop-cher': `Il faudrait ${c.chantiers === Infinity ? 'trop de' : nombre(c.chantiers)} chantiers de plus pour le rembourser, sur ${nombre(n)} devis non signés. C'est trop. On vous le dirait aussi au téléphone.`,
    oui: 'Ce n\'est pas une promesse : c\'est ce qu\'il faut pour que Le Système ne vous coûte rien. À\u00a0vous de juger si c\'est atteignable.',
  };
  zone.innerHTML = `<div class="bilan">
    <h2 tabindex="-1">${titres[c.avis]}</h2>
    <p class="chapo">${textes[c.avis]}</p>
    <ul class="chiffres">
      <li><strong>${nombre(n)} devis</strong><p>sans signature en un an.<small>${nombre(r.devis)} envoyés, moins ${nombre(r.signes)} signés</small></p></li>
      <li><strong>${nombre(c.heuresPerdues)} heures</strong><p>passées dessus, soit ${nombre(c.semaines, 1)} semaine${c.semaines >= 2 ? 's' : ''} de travail.<small>${nombre(n)} devis × ${nombre(r.heures, 1)} h, puis divisé par 35 h</small></p></li>
      <li><strong>${euros(c.margeChantier)}</strong><p>de marge sur un chantier.<small>${euros(r.montant)} × ${nombre(r.marge)} %</small></p></li>
      <li><strong>${euros(SYSTEME_PREMIERE_ANNEE)} HT</strong><p>pour Le Système, la première année.<small>2 900 € + 12 × 99 €, au tarif fondateur</small></p></li>
    </ul>
    <p class="conseil">${CONSEILS[r.apres]}</p>
    <div class="actions"><a class="bouton" href="../demo/#rassurer">Voir une page projet</a><button class="bouton second" type="button" data-refaire>Changer mes réponses</button></div>
    <div class="suite-bilan"><h2>On en parle vingt minutes ?</h2><p>Vos réponses seront jointes à la demande. Vous la relisez avant de l'envoyer.</p></div>
    <form id="formulaire" novalidate></form>
  </div>`;
  const essai = QUESTIONS[6].options.find((x) => x[0] === r.essai)[1], apres = QUESTIONS[5].options.find((x) => x[0] === r.apres)[1];
  monterFormulaire($('#formulaire'), () => `Mes chiffres : ${nombre(r.devis)} devis par an, ${nombre(r.signes)} signés, ${euros(r.montant)} HT en moyenne, ${nombre(r.marge)} € de marge sur 100, ${nombre(r.heures, 1)} h par devis.\nAprès la visite : ${apres.toLowerCase()}.\nDéjà essayé : ${essai.toLowerCase()}.`);
  typo(zone);
  $('.bilan h2').focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: 'instant' });
}

zone.addEventListener('submit', (e) => {
  if (!e.target.classList.contains('question')) return;
  e.preventDefault();
  const [v, faux] = lire();
  if (faux) {
    $('#q-erreur').textContent = faux; typo($('#q-erreur'));
    const c = $('#q-champ'); if (c) { c.setAttribute('aria-invalid', 'true'); c.focus(); }
    return;
  }
  r[QUESTIONS[i].cle] = v;
  if (i === 6) bilan(); else { i++; poser(); }
});
zone.addEventListener('click', (e) => {
  if (e.target.closest('[data-retour]')) { i--; poser(); }
  if (e.target.closest('[data-refaire]')) { i = 0; poser(); scrollTo({ top: 0, behavior: 'instant' }); }
});
poser(false);
