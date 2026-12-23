// Le calcul du diagnostic, à part pour pouvoir le vérifier seul.

export const SYSTEME_PREMIERE_ANNEE = 2900 + 99 * 12; // tarif fondateur, hors taxes

export function calculer({ devis, signes, montant, marge, heures }) {
  const nonSignes = devis - signes;
  const heuresPerdues = nonSignes * heures;
  const margeChantier = montant * marge / 100;
  const chantiers = margeChantier > 0 ? Math.ceil(SYSTEME_PREMIERE_ANNEE / margeChantier) : Infinity;
  const taux = devis ? signes / devis : 0;
  let avis = 'oui';
  if (nonSignes === 0) avis = 'tout-signe';
  else if (devis < 10) avis = 'peu-de-devis';
  else if (taux >= .7) avis = 'signe-deja';
  else if (chantiers > Math.max(1, nonSignes * .15)) avis = 'trop-cher';
  return { nonSignes, heuresPerdues, semaines: heuresPerdues / 35, margeChantier, chantiers, taux, avis };
}
