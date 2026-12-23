// Les feuilles qui flottent : cinq devis presque identiques, et la page projet.
// Entreprises et montants inventés.

const L = 420, H = 594;
const ENCRE = '#0a3037', GRIS = '#5d7478', ROSE = '#ff4d7a';
const TITRE = 'Anybody, Arial, sans-serif', TEXTE = 'Commissioner, Arial, sans-serif';

const DEVIS = [
  { nom: 'Entreprise A', total: '43 200 €', lignes: ['Terrassement', 'Structure béton', 'Étanchéité', 'Filtration', 'Margelles'], mise: 0 },
  { nom: 'Entreprise B', total: '41 900 €', lignes: ['Terrassement', 'Coque polyester', 'Filtration', 'Pose', 'Margelles'], mise: 1 },
  { nom: 'Entreprise C', total: '44 650 €', lignes: ['Implantation', 'Terrassement', 'Bassin 8 × 4 m', 'Local technique', 'Mise en eau'], mise: 2 },
  { nom: 'Entreprise D', total: '42 400 €', lignes: ['Préparation', 'Terrassement', 'Structure', 'Liner', 'Filtration'], mise: 1 },
  { nom: 'Votre devis', total: '43 800 €', lignes: ['Terrassement', 'Structure béton', 'Revêtement', 'Filtration', 'Margelles'], mise: 0 },
];

function police(c, taille, graisse, famille, largeur) {
  c.font = `${graisse} ${taille}px ${famille}`;
  if ('fontStretch' in c) c.fontStretch = largeur || 'normal';
}

function feuille(c, x) {
  c.save();
  c.translate(x, 0);
  c.fillStyle = '#fbfcfa';
  c.fillRect(0, 0, L, H);
}

function devis(c, x, d, cercle) {
  feuille(c, x);
  const g = d.mise === 1 ? 250 : 38;
  c.fillStyle = d.mise === 2 ? '#dfe7e5' : '#fbfcfa';
  c.fillRect(0, 0, L, 92);
  c.fillStyle = ENCRE;
  police(c, 24, 600, TITRE, 'expanded');
  c.fillText('Devis', d.mise === 1 ? 38 : 38, 62);
  police(c, 15, 500, TEXTE);
  c.textAlign = 'right';
  c.fillText(d.nom, L - 38, 62);
  c.textAlign = 'left';
  c.fillStyle = GRIS;
  police(c, 13, 400, TEXTE);
  c.fillText('Piscine enterrée 8 × 4 m', 38, 122);
  c.fillText('Valable 30 jours', d.mise === 1 ? g : 250, 122);
  c.strokeStyle = '#a9bab9';
  c.lineWidth = 1;
  d.lignes.forEach((l, i) => {
    const y = 178 + i * 46;
    c.fillStyle = ENCRE;
    police(c, 15, 400, TEXTE);
    c.fillText(l, 38, y);
    c.fillStyle = '#c3d0ce';
    c.fillRect(38, y + 9, 120 + ((i * 53 + d.mise * 31) % 80), 5);
    c.fillStyle = '#8fa3a3';
    c.fillRect(L - 38 - 62, y - 9, 62, 7);
    c.beginPath(); c.moveTo(38, y + 24.5); c.lineTo(L - 38, y + 24.5); c.stroke();
  });
  c.fillStyle = ENCRE;
  police(c, 15, 500, TEXTE);
  c.fillText('Total TTC', 200, 466);
  police(c, 25, 650, TEXTE);
  c.textAlign = 'right';
  c.fillText(d.total, L - 38, 468);
  c.textAlign = 'left';
  c.fillStyle = GRIS;
  police(c, 12, 400, TEXTE);
  c.fillText('Bon pour accord, date et signature', 38, 536);
  c.strokeRect(38.5, 546.5, 150, 1);
  if (cercle) {
    c.strokeStyle = ROSE;
    c.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      c.lineWidth = 5 - k * 1.6;
      c.beginPath();
      c.ellipse(L - 95 + k * 3, 460 - k * 2, 84 + k * 4, 31 - k * 2, -.05 + k * .05, .5 + k * .3, 6.5 + k * .1);
      c.stroke();
    }
  }
  c.restore();
}

export function dessinerDevis() {
  const t = document.createElement('canvas');
  t.width = L * 5; t.height = H * 2;
  const c = t.getContext('2d');
  DEVIS.forEach((d, i) => devis(c, i * L, d, false));
  c.translate(0, H);
  DEVIS.forEach((d, i) => devis(c, i * L, d, true));
  return t;
}

// La même feuille, une fois devenue page projet.
export function dessinerPage() {
  const t = document.createElement('canvas');
  t.width = L * 2; t.height = H * 2;
  const c = t.getContext('2d');
  c.scale(2, 2);
  feuille(c, 0);
  c.fillStyle = ENCRE;
  police(c, 23, 600, TITRE, 'expanded');
  c.fillText('Votre piscine,', 32, 56);
  c.fillText('à Saint-Exemple', 32, 83);

  // Le bassin, vu de dessus, dans la pelouse.
  c.fillStyle = '#7c9b4f';
  c.fillRect(32, 104, L - 64, 188);
  c.fillStyle = '#90ad60';
  for (let i = 0; i < 6; i++) c.fillRect(32 + i * 60, 104, 30, 188);
  c.fillStyle = '#e3e6df';
  c.fillRect(92, 136, 236, 124);
  c.fillStyle = '#1f7f86';
  c.fillRect(102, 146, 216, 104);
  c.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(120 + i * 23, 168 + ((i * 37) % 60), 17, 3, .1, 0, 7); c.fill(); }
  c.strokeStyle = ROSE; c.lineWidth = 3; c.lineCap = 'round';
  c.strokeRect(97, 141, 226, 114);
  c.fillStyle = '#fff';
  police(c, 15, 600, TEXTE);
  c.fillText('8 m', 198, 240);
  c.save(); c.translate(120, 206); c.rotate(-Math.PI / 2); c.fillText('4 m', 0, 0); c.restore();

  c.fillStyle = ENCRE;
  police(c, 16, 650, TEXTE);
  c.fillText('Trois chantiers près de chez vous', 32, 326);
  ['#2b8d92', '#145a63', '#6fbab5'].forEach((k, i) => {
    const x = 32 + i * 121;
    c.fillStyle = ['#8ba45b', '#b9b09c', '#7c9b4f'][i];
    c.fillRect(x, 340, 113, 70);
    c.fillStyle = '#eef0ea'; c.fillRect(x + 20, 354, 73, 42);
    c.fillStyle = k; c.fillRect(x + 25, 359, 63, 32);
  });
  police(c, 16, 650, TEXTE);
  c.fillStyle = ENCRE;
  c.fillText('En mairie, on s’occupe de tout', 32, 446);
  c.strokeStyle = '#1f7f86'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(40, 470); c.lineTo(L - 40, 470); c.stroke();
  ['Dossier', 'Dépôt', 'Accord', 'Travaux'].forEach((l, i) => {
    const x = 40 + i * ((L - 80) / 3);
    c.fillStyle = i < 1 ? ROSE : '#1f7f86';
    c.beginPath(); c.arc(x, 470, 7, 0, 7); c.fill();
    c.fillStyle = ENCRE; police(c, 13, 500, TEXTE);
    c.textAlign = i === 0 ? 'left' : i === 3 ? 'right' : 'center';
    c.fillText(l, i === 0 ? 32 : i === 3 ? L - 32 : x, 496);
  });
  c.textAlign = 'left';
  c.fillStyle = ROSE;
  c.beginPath(); c.roundRect(32, 524, 190, 42, 21); c.fill();
  c.fillStyle = ENCRE; police(c, 15, 650, TEXTE);
  c.fillText('Voir mon devis', 72, 550);
  c.restore();
  return t;
}
