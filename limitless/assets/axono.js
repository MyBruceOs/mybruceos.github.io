// Le bassin du client, dessiné à ses cotes en perspective axonométrique. Du SVG, sans bibliothèque.
import { metres } from './trace.js';

export const REVETEMENTS = {
  sable: { nom: 'Sable', fond: '#e9dcbc', eau: '#6fc3bf', pastille: '#7fcac5' },
  gris: { nom: 'Gris ardoise', fond: '#6d7880', eau: '#2f7390', pastille: '#437f97' },
  vert: { nom: 'Vert de Bali', fond: '#6e937c', eau: '#2f8a76', pastille: '#4a9580' },
};
const PROF = 1.5, C = Math.cos(Math.PI / 6), S = .5;
const teinter = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k))).join(' ')})`;

export function dessinerBassin({ L, l, volet, ferme = .3, revetement }) {
  const R = REVETEMENTS[revetement], pr = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z];
  const pts = (...a) => a.map((p) => pr(...p).map((n) => n.toFixed(3)).join(' ')).join('L');
  const poly = (fill, a, plus = '') => `<path d="M${pts(...a)}Z" fill="${fill}" ${plus}/>`;
  const trait = (a, b, st, w = .02, plus = '') => `<path d="M${pts(a, b)}" stroke="${st}" stroke-width="${w}" fill="none" ${plus}/>`;
  const plat = (x0, y0, x1, y1, z = 0) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  const P = 1.7; // largeur de la plage
  let s = poly('#cfcabf', plat(-P, -P, L + P, l + P, -.12)) + poly('#f1eee7', plat(-P, -P, L + P, l + P));
  for (let x = -P + .85; x < L + P; x += .85) s += trait([x, -P, 0], [x, l + P, 0], '#dcd7cb', .018);
  for (let y = -P + .85; y < l + P; y += .85) s += trait([-P, y, 0], [L + P, y, 0], '#dcd7cb', .018);
  s += poly('#fff', plat(-.33, -.33, L + .33, l + .33), 'stroke="#bdb7a9" stroke-width=".025"');

  // L'intérieur, découpé par l'ouverture : fond, parois visibles, marches, eau
  let d = poly(R.fond, plat(0, 0, L, l, -PROF)) + poly(teinter(R.fond, .82), [[0, 0, 0], [0, l, 0], [0, l, -PROF], [0, 0, -PROF]]) + poly(teinter(R.fond, .93), [[0, 0, 0], [L, 0, 0], [L, 0, -PROF], [0, 0, -PROF]]);
  for (let i = 3; i >= 1; i--) {
    const x = i * .34, z = -i * .33;
    d += poly(teinter(R.fond, 1.06), plat(0, 0, x, l, z)) + poly(teinter(R.fond, .74), [[x, 0, z], [x, l, z], [x, l, z - .33], [x, 0, z - .33]]);
  }
  d += poly('url(#eau)', plat(0, 0, L, l, -.14));
  const n = Math.round(L * l / 2.6);
  for (let i = 0; i < n; i++) {
    const x = ((i * 7.31) % 1 + (i * .618) % 1) % 1 * (L - 1.1) + .2, y = (i * .7548) % 1 * (l - .5) + .25;
    d += trait([x, y, -.14], [x + .5 + (i % 3) * .2, y, -.14], '#fff', .035, 'stroke-opacity=".5" stroke-linecap="round"');
  }
  d += poly('#0b2a33', [[0, 0, 0], [L, 0, 0], [L, .5, -.14], [.5, .5, -.14], [.5, l, -.14], [0, l, 0]], 'fill-opacity=".14"');
  if (volet) {
    const x0 = L - Math.max(.55, L * ferme);
    d += poly('#f4f3ef', plat(x0, 0, L, l, -.08));
    for (let x = x0; x < L; x += .16) d += trait([x, 0, -.08], [x, l, -.08], '#c4c1b7', .02);
    d += trait([x0, 0, -.08], [x0, l, -.08], '#8f8c82', .05);
  }
  const [ex, ey] = pr(0, l / 2, -.14), [fx, fy] = pr(L, l / 2, -.14);
  s += `<linearGradient id="eau" gradientUnits="userSpaceOnUse" x1="${ex}" y1="${ey}" x2="${fx}" y2="${fy}"><stop stop-color="${R.pastille}" stop-opacity=".42"/><stop offset=".45" stop-color="${R.eau}" stop-opacity=".72"/><stop offset="1" stop-color="${teinter(R.eau, .8)}" stop-opacity=".86"/></linearGradient>`;
  s += `<clipPath id="ouverture"><path d="M${pts(...plat(0, 0, L, l))}Z"/></clipPath><g clip-path="url(#ouverture)">${d}</g><path d="M${pts(...plat(0, 0, L, l))}Z" fill="none" stroke="#8f8a7c" stroke-width=".025"/>`;

  // Les cotes : même taille à l'écran quel que soit le bassin
  const t0 = ((L + l + 4 * P + 1.1) * C + 1) * .042;
  const cote = (a, b, t, dx) => {
    const [x1, y1] = pr(...a), [x2, y2] = pr(...b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return `${trait(a, b, '#d3211a', .045)}<circle cx="${x1}" cy="${y1}" r=".09" fill="#d3211a"/><circle cx="${x2}" cy="${y2}" r=".09" fill="#d3211a"/><text x="${mx + dx * (.5 + t0 * .9)}" y="${my + .1 + t0}" text-anchor="middle" font-size="${t0.toFixed(2)}" font-weight="800" fill="#1a1a1a">${t}</text>`;
  };
  s += cote([0, l + P + .55, 0], [L, l + P + .55, 0], `${metres(L)}\u00a0m`, -.75) + cote([L + P + .55, 0, 0], [L + P + .55, l, 0], `${metres(l)}\u00a0m`, .75);

  const g = pr(-P, l + P + .55), dr = pr(L + P + .55, -P), h = pr(-P, -P), b = pr(L + P + .55, l + P + .55);
  const vb = [g[0] - .5, h[1] - .3, dr[0] - g[0] + 1, b[1] - h[1] + .6];
  return `<svg viewBox="${vb.map((v) => v.toFixed(2)).join(' ')}" role="img" aria-label="Votre bassin de ${metres(L)} × ${metres(l)} m, dessiné à ses cotes" font-family="Overpass, Arial, sans-serif">${s}</svg>`;
}
