// Le bassin tracé à la bombe sur la pelouse. Coins à tirer, ou flèches du clavier.

const ROSE = [255, 77, 122];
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

function motif() {
  const t = document.createElement('canvas');
  t.width = t.height = 320;
  const c = t.getContext('2d');
  c.fillStyle = '#5c7a37';
  c.fillRect(0, 0, 320, 320);
  for (let i = 0; i < 9000; i++) {
    const x = alea() * 320, y = alea() * 320, h = 4 + alea() * 8, d = (alea() - .5) * 5;
    c.strokeStyle = `hsla(${78 + alea() * 24},${34 + alea() * 16}%,${22 + alea() * 24}%,.55)`;
    c.lineWidth = 1;
    for (const [ox, oy] of [[0, 0], [x > 300 ? -320 : 0, y > 300 ? -320 : 0]]) {
      c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + d, y + oy - h); c.stroke();
    }
  }
  return t;
}

export function creerTrace(boite, { bassin, centre, change, place }) {
  const b = { ...bassin };
  const toile = document.createElement('canvas');
  toile.setAttribute('aria-hidden', 'true');
  toile.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  boite.append(toile);
  const herbe = motif();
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

  // Trait de bombe : cœur dense, bords en brouillard, brins d'herbe qui passent au travers.
  function bombe(c, x1, y1, x2, y2) {
    const n = Math.hypot(x2 - x1, y2 - y1), ep = Math.max(5, k * .13);
    for (let i = 0; i < n * 3.4; i++) {
      const t = alea(), g = (alea() + alea() + alea() - 1.5) * ep * 1.25;
      const nx = (y2 - y1) / n, ny = -(x2 - x1) / n, s = .8 + alea() * 1.9;
      c.fillStyle = `rgba(${ROSE},${.35 + alea() * .5})`;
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
      c.fillStyle = 'rgba(14,40,18,.13)';
      c.fillRect(cx - x, cy - y, x * 2, y * 2);
      bombe(c, cx - x - d, cy - y, cx + x + d, cy - y);
      bombe(c, cx - x - d, cy + y, cx + x + d, cy + y);
      bombe(c, cx - x, cy - y - d, cx - x, cy + y + d);
      bombe(c, cx + x, cy - y - d, cx + x, cy + y + d);
      c.fillStyle = '#fff';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `650 ${Math.max(19, Math.min(30, k * .5))}px Commissioner, Arial, sans-serif`;
      c.fillText(`${metres(b.L)} m`, cx, cy - y + Math.max(k * .48, 26));
      c.save(); c.translate(cx - x + Math.max(k * .48, 26), cy); c.rotate(-Math.PI / 2); c.fillText(`${metres(b.l)} m`, 0, 0); c.restore();
      coins.forEach(({ p, sx, sy }) => { p.style.transform = `translate(${cx + sx * x - 24}px, ${cy + sy * y - 24}px)`; });
    });
  }

  function dimensionner() {
    const r = boite.getBoundingClientRect();
    if (!r.width) return;
    w = r.width; h = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    const z = place ? place(w, h) : { x: 0, y: 0, l: w, h };
    k = Math.min((z.l - 60) / MAX.L, (z.h - 60) / MAX.l);
    cx = z.x + z.l / 2; cy = z.y + z.h / 2;
    toile.width = socle.width = Math.round(w * dpr); toile.height = socle.height = Math.round(h * dpr);
    const c = socle.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = c.createPattern(herbe, 'repeat');
    c.fillRect(0, 0, w, h);
    // Passages de tondeuse.
    const bande = Math.max(46, k * 1.5);
    for (let i = 0; i * bande < w + h; i += 2) {
      c.fillStyle = 'rgba(190,214,120,.13)';
      c.beginPath(); c.moveTo(i * bande, 0); c.lineTo((i + 1) * bande, 0); c.lineTo((i + 1) * bande - h * .35, h); c.lineTo(i * bande - h * .35, h); c.fill();
    }
    dessiner();
  }

  new ResizeObserver(dimensionner).observe(boite);
  if (document.fonts) document.fonts.load('650 20px Commissioner').then(dessiner).catch(() => {});
  change && change(b);
  return { bassin: b, regler };
}
