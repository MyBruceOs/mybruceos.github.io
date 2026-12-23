// Demande de rendez-vous. Aucune donnée n'est envoyée par le site :
// la demande part par la messagerie du visiteur, ou se copie.

import { CONTACT } from './config.js';
import { typo } from './typo.js';

const CHAMPS = `
  <div class="duo">
    <div class="champ"><label for="f-nom">Votre nom</label><input id="f-nom" name="nom" autocomplete="name" required></div>
    <div class="champ"><label for="f-entreprise">Votre entreprise</label><input id="f-entreprise" name="entreprise" autocomplete="organization"></div>
  </div>
  <div class="duo">
    <div class="champ"><label for="f-tel">Votre téléphone</label><input id="f-tel" name="tel" type="tel" autocomplete="tel" required aria-describedby="f-erreur"></div>
    <div class="champ"><label for="f-quand">Quand vous appeler</label><select id="f-quand" name="quand"><option>Tôt le matin</option><option>Entre midi et deux</option><option>En fin de journée</option></select></div>
  </div>
  <div class="champ"><label for="f-message">Votre dernier client hésitant, en deux mots (facultatif)</label><textarea id="f-message" name="message" rows="3"></textarea></div>
  <p class="erreur" id="f-erreur" role="alert"></p>
  <button class="bouton" type="submit">Demander un rendez-vous</button>`;

export function monterFormulaire(form, contexte = () => '') {
  form.innerHTML = CHAMPS;
  typo(form);
  if (CONTACT.rendezvous) {
    const a = document.createElement('a');
    a.className = 'bouton second'; a.href = CONTACT.rendezvous; a.textContent = 'Choisir un créneau';
    form.append(a);
  }
  const erreur = form.querySelector('.erreur');
  form.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); erreur.textContent = ''; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    const chiffres = v.tel.replace(/\D/g, '');
    const faux = !v.nom.trim() ? ['nom', 'Indiquez votre nom pour qu\'on sache qui demander.']
      : chiffres.length < 10 || chiffres.length > 15 ? ['tel', 'Ce numéro semble incomplet. Il faut dix chiffres, par exemple 06 12 34 56 78.'] : null;
    if (faux) {
      const champ = form.elements[faux[0]];
      champ.setAttribute('aria-invalid', 'true'); champ.focus();
      erreur.textContent = faux[1];
      typo(erreur);
      return;
    }
    const plus = contexte();
    const texte = [
      'Bonjour,', '',
      'Je voudrais un rendez-vous de vingt minutes.', '',
      `Nom : ${v.nom.trim()}`,
      v.entreprise.trim() && `Entreprise : ${v.entreprise.trim()}`,
      `Téléphone : ${v.tel.trim()}`,
      `À appeler : ${v.quand.toLowerCase()}`,
      v.message.trim() && `\nMon dernier client hésitant : ${v.message.trim()}`,
      plus && `\n${plus}`,
    ].filter((x) => x === '' || x).join('\n');
    pret(form, texte);
  });
}

function pret(form, texte) {
  const mail = CONTACT.email;
  form.innerHTML = `<div class="pret" tabindex="-1">
    <h3>Votre demande est prête.</h3>
    <p class="etat"></p>
    <textarea readonly aria-label="Votre demande"></textarea>
    <div class="actions"><button class="bouton" type="button" data-copier>Copier la demande</button></div>
    <p role="status" class="petit"></p></div>`;
  form.querySelector('textarea').value = texte;
  const etat = form.querySelector('.etat'), actions = form.querySelector('.actions');
  if (mail) {
    etat.textContent = `Envoyez-la depuis votre messagerie, ou copiez-la à l'adresse ${mail}.`;
    const a = document.createElement('a');
    a.className = 'bouton'; a.textContent = 'Ouvrir ma messagerie';
    a.href = `mailto:${mail}?subject=${encodeURIComponent('Rendez-vous de vingt minutes')}&body=${encodeURIComponent(texte)}`;
    actions.prepend(a);
    actions.querySelector('[data-copier]').classList.add('second');
  } else {
    etat.textContent = 'Le site est encore en préparation : elle n\'a pas été envoyée. L\'adresse de contact sera ajoutée au lancement.';
  }
  form.querySelector('[data-copier]').addEventListener('click', async () => {
    const s = form.querySelector('[role=status]');
    try { await navigator.clipboard.writeText(texte); s.textContent = 'Demande copiée.'; }
    catch (e) { form.querySelector('textarea').select(); s.textContent = 'La copie est bloquée ici. Le texte est sélectionné : copiez-le avec Ctrl + C.'; }
  });
  typo(form);
  form.querySelector('.pret').focus({ preventScroll: true });
}
