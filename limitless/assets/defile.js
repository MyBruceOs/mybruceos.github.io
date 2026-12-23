// Le défilement : une seule boucle, un peu d'inertie, et des temps d'arrêt pour lire.
export const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const doux = (x) => { const t = borner(x); return t * t * (3 - 2 * t); };
export const entre = (x, a, b) => doux((x - a) / (b - a));
export const meler = (a, b, t) => a + (b - a) * t;
// Reste posé sur chaque étape, passe vite de l'une à l'autre.
export const paliers = (p, large = .5) => { const n = Math.floor(p); return n + entre(p - n, .5 - large / 2, .5 + large / 2); };

const suivis = new Set();
let image = 0, avant = 0;
function boucle(t) {
  const dt = Math.min(64, t - avant || 16);
  avant = t;
  let encore = false;
  for (const s of suivis) {
    const cible = s.mesurer(), ecart = cible - s.p;
    if (Math.abs(ecart) < .0008 && s.pose) continue;
    s.pose = Math.abs(ecart) < .0008;
    s.p = s.pose || s.direct ? cible : s.p + ecart * (1 - Math.exp(-dt / 95));
    s.direct = false;
    s.rendre(s.p);
    if (!s.pose) encore = true;
  }
  image = encore ? requestAnimationFrame(boucle) : 0;
}
export const reveiller = () => { if (!image) { avant = 0; image = requestAnimationFrame(boucle); } };

// mesurer() rend un avancement en étapes ; rendre(p) dessine.
export function suivre(mesurer, rendre) {
  const s = { mesurer, rendre, p: 0, pose: false, direct: true };
  suivis.add(s);
  reveiller();
  return { arreter: () => suivis.delete(s), rafraichir: () => { s.pose = false; reveiller(); } };
}
addEventListener('scroll', reveiller, { passive: true });
addEventListener('resize', () => { suivis.forEach((s) => { s.pose = false; s.direct = true; }); reveiller(); });

// Avancement le long d'une liste : 1,5 = à mi-chemin entre la 2e et la 3e étape.
export const surListe = (etapes, ligne) => () => {
  const y = innerHeight * ligne(), h = etapes.map((e) => e.getBoundingClientRect().top);
  if (y <= h[0]) return borner((y - h[0]) / innerHeight, -1, 0);
  for (let i = 0; i < h.length - 1; i++) if (y < h[i + 1]) return i + (y - h[i]) / (h[i + 1] - h[i]);
  return h.length - 1 + borner((y - h.at(-1)) / innerHeight);
};
