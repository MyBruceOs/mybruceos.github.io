// Le bassin tracé à la bombe sur le plan du jardin. Coins à tirer, ou flèches du clavier.

const MIN = { L: 4, l: 2 }, MAX = { L: 12, l: 6 };
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const demi = (v) => Math.round(v * 2) / 2;
export const metres = (v) => String(v).replace('.', ',');
export const surface = (b) => metres(Math.round(b.L * b.l * 10) / 10);

const CLE = 'limitless-bassin';
export function lireBassin() {
  try {
    const b = JSON.parse(sessionStorage.getItem(CLE));
    if (b && b.L >= MIN.L && b.L <= MAX.L && b.l >= MIN.l && b.l <= MAX.l) return { L: demi(b.L), l: demi(b.l) };
  } catch (e) { /* stockage indisponible */ }
  return { L: 8, l: 4 };
}
export function garderBassin(b) { try { sessionStorage.setItem(CLE, JSON.stringify({ L: b.L, l: b.l })); } catch (e) { /* tant pis */ } }

let graine = 7;
const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };

export function creerTrace(boite, { bassin, change, place, bombe: teinteBombe = '211, 33, 26', sol = '#e9e9e7', carreau = '#d3d3d0', eau = '#fff' }) {
  const b = { ...bassin };
  const toile = document.createElement('canvas');
  toile.setAttribute('aria-hidden', 'true');
  toile.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  boite.append(toile);
  const socle = document.createElement('canvas');
  let w = 0, h = 0, k = 40, cx = 0, cy = 0, dpr = 1, prevu = 0;

  const coins = [[-1, -1, 'haut gauche'], [1, -1, 'haut droit'], [1, 1, 'bas droit'], [-1, 1, 'bas gauche']].map(([sx, sy, nom]) => {
    const p = document.createElement('button');
    p.type = 'button';
    p.className = 'piquet';
    p.setAttribute('aria-label', `Coin ${nom} du bassin. Flèches gauche et droite pour la longueur, haut et bas pour la largeur.`);
    p.style.cursor = sx * sy > 0 ? 'nwse-resize' : 'nesw-resize';
    p.addEventListener('pointerdown', (e) => {
      e.preventDefault(); p.setPointerCapture(e.pointerId); p.focus({ preventScroll: true });
      p.classList.add('tire');
    });
    p.addEventListener('pointermove', (e) => {
      if (!p.classList.contains('tire')) return;
      const r = boite.getBoundingClientRect();
      regler(demi(Math.abs(e.clientX - r.left - cx) * 2 / k), demi(Math.abs(e.clientY - r.top - cy) * 2 / k));
    });
    const fin = () => p.classList.remove('tire');
    p.addEventListener('pointerup', fin); p.addEventListener('pointercancel', fin);
    p.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-.5, 0], ArrowRight: [.5, 0], ArrowUp: [0, .5], ArrowDown: [0, -.5] }[e.key];
      if (!d) return;
      e.preventDefault();
      regler(b.L + d[0], b.l + d[1]);
    });
    boite.append(p);
    return { p, sx, sy };
  });

  function regler(L, l) {
    L = borne(L, MIN.L, MAX.L); l = borne(l, MIN.l, MAX.l);
    if (L === b.L && l === b.l) return;
    b.L = L; b.l = l;
    garderBassin(b);
    dessiner();
    change && change(b);
  }

  // Trait de bombe : cœur dense, bords en brouillard.
  function bombe(c, x1, y1, x2, y2) {
    const n = Math.hypot(x2 - x1, y2 - y1), ep = Math.max(5, k * .13);
    for (let i = 0; i < n * 3.4; i++) {
      const t = alea(), g = (alea() + alea() + alea() - 1.5) * ep * 1.25;
      const nx = (y2 - y1) / n, ny = -(x2 - x1) / n, s = .8 + alea() * 1.9;
      c.fillStyle = `rgba(${teinteBombe},${.35 + alea() * .5})`;
      c.fillRect(x1 + (x2 - x1) * t + nx * g, y1 + (y2 - y1) * t + ny * g, s, s * 1.5);
    }
  }

  function dessiner() {
    if (prevu) return;
    prevu = requestAnimationFrame(() => {
      prevu = 0;
      graine = 4242;
      const c = toile.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(socle, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const x = b.L * k / 2, y = b.l * k / 2, d = k * .16;
      c.fillStyle = eau;
      c.fillRect(cx - x, cy - y, x * 2, y * 2);
      bombe(c, cx - x - d, cy - y, cx + x + d, cy - y);
      bombe(c, cx - x - d, cy + y, cx + x + d, cy + y);
      bombe(c, cx - x, cy - y - d, cx - x, cy + y + d);
      bombe(c, cx + x, cy - y - d, cx + x, cy + y + d);
      const dehors = b.L * k < 120; // bassin trop petit à l'écran : les cotes passent autour
      c.fillStyle = dehors ? '#fff' : '#1a1a1a';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 ${Math.max(18, Math.min(28, k * .46))}px Overpass, Arial, sans-serif`;
      c.fillText(`${metres(b.L)} m`, cx, dehors ? cy - y - 24 : cy - y + Math.max(k * .48, 26));
      c.save(); c.translate(dehors ? cx - x - 28 : cx - x + Math.max(k * .48, 26), cy); c.rotate(-Math.PI / 2); c.fillText(`${metres(b.l)} m`, 0, 0); c.restore();
      coins.forEach(({ p, sx, sy }) => { p.style.transform = `translate(${cx + sx * x - 24}px, ${cy + sy * y - 24}px)`; });
    });
  }

  function dimensionner() {
    const r = boite.getBoundingClientRect();
    if (!r.width) return;
    w = r.width; h = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    const z = place ? place(w, h) : { x: 0, y: 0, l: w, h };
    k = Math.min((z.l - 48) / MAX.L, (z.h - 42) / MAX.l);
    cx = z.x + z.l / 2; cy = z.y + z.h / 2;
    toile.width = socle.width = Math.round(w * dpr); toile.height = socle.height = Math.round(h * dpr);
    const c = socle.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = sol;
    c.fillRect(0, 0, w, h);
    // Un carreau par mètre.
    c.fillStyle = carreau;
    for (let x = cx % k; x < w; x += k) c.fillRect(Math.round(x), 0, 1, h);
    for (let y = cy % k; y < h; y += k) c.fillRect(0, Math.round(y), w, 1);
    dessiner();
  }

  new ResizeObserver(dimensionner).observe(boite);
  if (document.fonts) document.fonts.load('800 20px Overpass').then(dessiner).catch(() => {});
  change && change(b);
  return { bassin: b, regler };
}
