/* Desk US · aperçu : la clé Claude de l'agent, posée, changée ou retirée depuis Réglages.
   La clé part une seule fois vers le service « desk-agent », qui l'essaie chez Claude puis la range chiffrée. Elle ne revient jamais :
   la page n'en connaît que les 4 derniers caractères, et n'en garde rien dans le navigateur.
   Chaque clé MT5 a la sienne : une autre personne met la sienne ici, avec son compteur et son plafond. */
(function () {
  'use strict';
  const AP = window.AP, E = AP.d.E, DI = AP.discussion, { f, n } = AP.f, { jourParis, dateFr } = AP.t;
  const e = s => f(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const CONSOLE = 'https://platform.claude.com/settings/keys';
  const REFUS = {
    cle_forme: 'Ce n\'est pas une clé Claude. Elle commence par « sk-ant- » : copie-la en entier, puis colle-la ici.', cle_refusee: 'Claude refuse cette clé. Elle a peut-être été supprimée, ou mal copiée.',
    cle_modele: 'Cette clé marche, mais elle n\'a pas accès au modèle de l\'agent. Ça se règle sur la console Claude.', cle_essai: 'Claude ne répond pas, je n\'ai pas pu essayer ta clé. Recommence dans une minute.',
    cle: 'Ta clé MT5 n\'est pas reconnue. Vérifie-la dans les réglages de ton site.', service: 'Ça n\'a pas abouti. Regarde ta connexion, puis recommence.'
  };
  // le navigateur ne propose pas d'enregistrer ce champ comme un mot de passe : un texte masqué, pas un champ « password »
  const masque = window.CSS && CSS.supports('-webkit-text-security', 'disc') ? 'text' : 'password';
  const noeud = document.createElement('div'); noeud.className = 'cleia';
  noeud.innerHTML = `<h3 id="cle-t" tabindex="-1">L'agent et sa clé</h3><div class="zc"></div><form class="poser" hidden><label for="cle-c">Ta nouvelle clé Claude</label><input id="cle-c" type="${masque}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-1p-ignore data-lpignore="true" maxlength="400" placeholder="sk-ant-…" enterkeyhint="done" aria-describedby="cle-d"><button class="bouton plein" id="cle-ok">Enregistrer</button></form><p class="retour-cle" id="cle-d" role="status"></p><div class="actes"></div>`;
  const [titre, zone, form, dire, actes] = noeud.children, champ = form.children[1], envoi = form.children[2];
  let mode = '', occupe = false, avis = null;   // mode : '' ce qui est posé, 'saisie', 'retrait' ; avis : { ok, t }

  const rang = (a, b, c) => `<li><div class="rang"><b>${e(a)}</b><span class="num">${e(b)}</span><span class="v num">${e(c)}</span></div></li>`;
  const sous = v => { const c = Math.round(v * 100) / 100; return (v > 0 && c < .01 ? 'moins de 0,01' : c.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + ' $'; };
  const posee = I => dateFr(jourParis(Date.parse(I.posee_le) / 1000));
  function texte(I) {
    if (!I) return `<p class="doux">${DI.muet() ? 'Je n\'arrive pas à savoir si l\'agent est branché. Regarde ta connexion.' : 'Je regarde si l\'agent est branché.'}</p>`;
    if (mode === 'retrait') return `<p>Retirer la clé qui finit par ${e(I.fin)} ?</p><p class="note">${I.service ? 'L\'agent reprendra la clé posée dans Supabase.' : 'L\'agent ne répondra plus à tes questions libres. Les réponses toutes prêtes marcheront toujours.'}</p>`;
    if (!I.source) return `<p>Pour répondre à tes propres questions, l'agent a besoin de ta clé Claude.</p><p class="note">Crée une clé sur la console Claude, puis colle-la ici. Une question coûte environ 2 centimes, et l'agent s'arrête à ${e(n(I.max_mois))} par mois.</p><a class="bouton" href="${CONSOLE}" target="_blank" rel="noopener noreferrer">Créer une clé</a>`;
    return `<ul class="liste">${I.source === 'page' ? rang('Clé Claude', 'Posée ici le ' + posee(I), '…' + I.fin) : rang('Clé Claude', 'Posée dans Supabase', 'Branchée')}${rang('Coût ce mois-ci', `L'agent s'arrête à ${n(I.max_mois)}`, sous(I.cout_mois))}</ul>`;
  }
  // chaque morceau n'est redessiné que s'il change : ce que tu colles et ton curseur restent en place
  const met = (z, h) => { if (z.dernier !== h) { z.dernier = h; z.innerHTML = h; } };
  function dessine() {
    const I = DI.info(); if (!I && mode) mode = ''; if (mode === 'retrait' && I.source !== 'page') mode = '';
    const saisie = !!I && mode !== 'retrait' && (!I.source || mode === 'saisie');
    met(zone, texte(I)); form.hidden = !saisie; if (!saisie) champ.value = '';
    envoi.disabled = occupe; envoi.textContent = occupe ? 'J\'essaie ta clé…' : 'Enregistrer'; champ.readOnly = occupe;
    dire.textContent = avis ? f(avis.t) : ''; dire.className = 'retour-cle' + (avis && !avis.ok ? ' alerte' : ''); dire.hidden = !avis;
    met(actes, !I || !I.source ? '' : mode === 'retrait' ? `<button type="button" class="bouton plein" data-c="oui"${occupe ? ' disabled' : ''}>Retirer la clé</button><button type="button" class="bouton" data-c="non">La garder</button>`
      : mode === 'saisie' ? `<a class="bouton" href="${CONSOLE}" target="_blank" rel="noopener noreferrer">Créer une clé</a><button type="button" class="bouton" data-c="non"${occupe ? ' disabled' : ''}>Annuler</button>`
        : `<button type="button" class="bouton" data-c="saisie">${I.source === 'page' ? 'Changer la clé' : 'Mettre une autre clé'}</button>${I.source === 'page' ? '<button type="button" class="bouton" data-c="retrait">Retirer</button>' : ''}`);
    actes.hidden = !actes.dernier;
  }
  async function envoie(corps, bon) {
    occupe = true; avis = null; dessine(); const avant = DI.info() && DI.info().source;
    try { const I = await DI.service(corps); mode = ''; avis = { ok: true, t: bon(I) }; occupe = false; DI.recu(I, true); }
    catch (x) { occupe = false; avis = { ok: false, t: (REFUS[x.motif] || REFUS.service) + (corps.pose && avant && x.motif !== 'cle' ? ' Celle d\'avant est toujours là.' : '') }; if (!REFUS[x.motif]) DI.verifie(true); }   // réseau coupé : je relis l'état réel
    dessine(); if (noeud.isConnected) { if (form.hidden) titre.focus({ preventScroll: true }); else champ.focus({ preventScroll: true }); }
  }
  form.addEventListener('submit', ev => {
    ev.preventDefault(); if (occupe) return; const v = champ.value.replace(/\s+/g, ''); champ.value = ''; if (!v) return champ.focus();
    if (!/^sk-ant-[A-Za-z0-9_-]{20,300}$/.test(v)) { avis = { ok: false, t: REFUS.cle_forme }; dessine(); return champ.focus(); }
    envoie({ pose: v }, () => 'Ta clé marche. L\'agent est branché.');
  });
  champ.addEventListener('input', () => { if (avis) { avis = null; dessine(); } });
  actes.addEventListener('click', ev => {
    const b = ev.target.closest('[data-c]'); if (!b || occupe) return; const c = b.dataset.c;
    if (c === 'oui') return envoie({ retire: true }, I => I.service ? 'C\'est retiré. L\'agent reprend la clé posée dans Supabase.' : 'C\'est retiré.');
    mode = c === 'non' ? '' : c; avis = null; dessine(); if (mode === 'saisie') champ.focus({ preventScroll: true }); else (actes.querySelector(mode === 'retrait' ? '[data-c=non]' : '[data-c]') || titre).focus({ preventScroll: true });
  });
  for (const t of ['click', 'input']) noeud.addEventListener(t, ev => ev.stopPropagation());   // l'écran autour n'a pas à réagir à ces gestes

  AP.cle = {
    monte(z) { if (noeud.parentNode !== z || !noeud.isConnected) { if (!occupe) { mode = ''; avis = null; } champ.value = ''; z.append(noeud); DI.verifie(true); } else DI.verifie(); dessine(); },
    dessine() { if (noeud.isConnected) dessine(); },
    montre() { if (!noeud.isConnected) return; noeud.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); if (DI.info() && DI.info().source && !mode) { mode = 'saisie'; dessine(); } (form.hidden ? titre : champ).focus({ preventScroll: true }); }
  };
})();
