/* Graphiques : moteur Desk Key. Copie du calcul de trading/mt5/DeskUS_Key.mq5 (1.18), sans affichage ni ordre.
   Entrées : bougies [heure, ouverture, haut, bas, clôture] terminées. Rien de ce qui suit « now » n'est utilisé.
   Les règles sont des paramètres : sans changement, le résultat est celui de Desk Key ; sinon c'est une variante. */
(() => {
  'use strict';
  const H = 3600, D = 86400, T = 0, O = 1, HI = 2, LO = 3, C = 4;
  /* Règles d'un profil. Heures en minutes après l'ouverture de la séance (9:30 à New York, 8:30 quand elle est avancée) :
     deb = début des entrées, cass = dernière cassure acceptée, finE = fin des entrées, sort = sortie.
     adv : séance avancée d'une heure, 1 = toute l'année, 2 = seulement pendant l'heure d'été américaine, 0 = jamais. */
  const NY = { lr: false, fvg: false, marge: 2, cassMin: 0, judasMin: 0, tend: 'h4', adv: 2, deb: 30, cass: 90, finE: 90, sort: 210, part: 50, tp: 3, second: false, feu: false, unite: 'pts' };
  const PROF = {
    US100: { ...NY, sym: 'US100.cash', nom: 'US100', fvg: true, marge: 3, cassMin: .05, adv: 1, feu: true },
    SP500: { ...NY, sym: 'US500.cash', nom: 'SP500', marge: 2, judasMin: 20, tend: 'h4d1', feu: true },
    XAUUSD: { ...NY, sym: 'XAUUSD', nom: 'Or', marge: 1, tend: 'h4ouh1', finE: 150, second: true, unite: '$' },
    UK100: { ...NY, sym: 'UK100.cash', nom: 'FTSE', marge: 3, judasMin: 20, tend: 'h1eth4', adv: 1, tp: 2 },
    UK100M: { ...NY, sym: 'UK100.cash', nom: 'FTSE matin', lr: true, marge: 0, tend: 'h4pas', tp: 0, buf: .015, nette: .1, liqMin: 1, spread: 1, coef: .8 }
  };
  const profiles = sym => Object.keys(PROF).filter(k => PROF[k].sym === sym);

  /* ---------- Heures ---------- */
  const utc = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi) / 1000, ymd = t => { const x = new Date(t * 1000); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate(), x.getUTCDay()]; };
  const nthSun = (y, m, n, h) => { const a = utc(y, m, 1); return a + ((7 - new Date(a * 1000).getUTCDay()) % 7 + 7 * (n - 1)) * D + h * H; };
  const lastSun = (y, m) => { const a = utc(y, m + 1, 1) - D; return a - new Date(a * 1000).getUTCDay() * D + H; };
  const usSummer = t => { const [y] = ymd(t); return t >= nthSun(y, 3, 2, 7) && t < nthSun(y, 11, 1, 6); };
  const euSummer = t => { const [y] = ymd(t); return t >= lastSun(y, 3) && t < lastSun(y, 10); };
  const nyToUtc = (y, m, d, h, mi = 0) => utc(y, m, d, h, mi) + (usSummer(utc(y, m, d, 12)) ? 4 : 5) * H;
  const parisToUtc = (y, m, d, h, mi = 0) => utc(y, m, d, h, mi) - (euSummer(utc(y, m, d, 12)) ? 2 : 1) * H;
  const nyLocal = t => t - (usSummer(t) ? 4 : 5) * H, parisLocal = t => t + (euSummer(t) ? 2 : 1) * H;
  const off = new Map(), srvOff = t => { const k = Math.floor(t / D); let v = off.get(k); if (v === undefined) off.set(k, v = (usSummer(k * D + 12 * H) ? 3 : 2) * H); return v; };   // serveur FTMO = New York + 7 h
  const hm = t => new Date(parisLocal(t) * 1000).toISOString().slice(11, 16);
  const dateOf = t => new Date(t * 1000).toISOString().slice(0, 10);
  // Jour de séance d'une heure : jour de New York (de Paris pour le FTSE matin)
  const dayOf = (R, t) => dateOf(R.lr ? parisLocal(t) : nyLocal(t));
  function hours(R, date) {
    const [y, m, d] = date.split('-').map(Number);
    if (R.lr) { const p = (h, mi) => parisToUtc(y, m, d, h, mi), t930 = p(8, 0), t11 = p(12, 0); return { t800: p(0, 0), tR: p(6, 0), t930, t925: p(7, 55), t950: t930, t10: t930, t11, t12: t11, tF: t11, t13: p(17, 30) }; }
    const adv = R.adv === 1 || (R.adv === 2 && usSummer(utc(y, m, d, 12))) ? H : 0, o = nyToUtc(y, m, d, 9, 30) - adv, a = n => o + n * 60;
    return { t800: o - 5400, tR: o, t930: o, t925: o - 300, t950: a(R.judasMin), t10: a(R.deb), t11: a(R.cass), tF: a(R.finE), t12: a(150), t13: a(R.sort) };
  }

  /* ---------- Outils ---------- */
  const lb = (b, t) => { let a = 0, z = b.length; while (a < z) { const m = (a + z) >> 1; if (b[m][T] < t) a = m + 1; else z = m; } return a; };
  const r2 = v => { const s = v < 0 ? -1 : 1; return s * Math.round(Math.abs(v) * 100 + 1e-7) / 100; };
  const fr = (v, n = 1) => v.toFixed(n).replace('.', ',');
  function group(b, secs, server) {   // bougies regroupées ; server : alignées sur l'heure du serveur FTMO, comme dans MT5
    const out = []; let k0 = null;
    for (const x of b) {
      const o = server ? srvOff(x[T]) : 0, k = Math.floor((x[T] + o) / secs);
      if (k !== k0) { out.push([k * secs - o, x[O], x[HI], x[LO], x[C]]); k0 = k; }
      else { const c = out[out.length - 1]; if (x[HI] > c[HI]) c[HI] = x[HI]; if (x[LO] < c[LO]) c[LO] = x[LO]; c[C] = x[C]; }
    }
    return out;
  }
  const piv = (b, k, top) => top ? b[k][HI] > b[k - 1][HI] && b[k][HI] > b[k - 2][HI] && b[k][HI] >= b[k + 1][HI] && b[k][HI] >= b[k + 2][HI]
    : b[k][LO] < b[k - 1][LO] && b[k][LO] < b[k - 2][LO] && b[k][LO] <= b[k + 1][LO] && b[k][LO] <= b[k + 2][LO];

  /* ---------- Tendance et sens du jour ---------- */
  function trend(a, secs, end) {   // 60 dernières bougies finies avant « end »
    const j = lb(a, end - secs + 1); let b = a.slice(Math.max(0, j - 60), j); const n = b.length;
    if (n < 30) return 0;
    let e20 = b[0][C], e50 = e20; for (let i = 1; i < n; i++) { const c = b[i][C]; e20 = c * (2 / 21) + e20 * (1 - 2 / 21); e50 = c * (2 / 51) + e50 * (1 - 2 / 51); }
    const x = b[n - 1][C]; let h1 = 0, h0 = 0, l1 = 0, l0 = 0, nh = 0, nl = 0, st = 0;
    for (let i = 2; i < n - 2; i++) { if (piv(b, i, true)) { h0 = h1; h1 = b[i][HI]; nh++; } if (piv(b, i, false)) { l0 = l1; l1 = b[i][LO]; nl++; } }
    if (nh >= 2 && nl >= 2) { const hh = h1 > h0, hl = l1 > l0; if (hh && hl) st = 1; else if (!hh && !hl) st = -1; }
    if (nh >= 1 && x > h1) st = Math.max(st, 1);
    if (nl >= 1 && x < l1) st = Math.min(st, -1);
    const s = st + (x > e50 ? .5 : -.5) + (e20 > e50 ? .5 : -.5);
    return s >= 1 ? 1 : s <= -1 ? -1 : 0;
  }
  // Daily : prix d'avant séance contre la moyenne des 10 dernières clôtures, et cette moyenne contre celle d'il y a 5 jours
  function daily(R, c, h1, px) {
    const cl = []; let last = '';
    for (const b of h1) {
      if (b[T] >= c.t930) break; const day = dateOf(b[T]); if (day === last) continue; last = day;
      const [y, m, d, w] = ymd(b[T]); if (!w || w === 6) continue;
      const adv = R.adv === 1 || (R.adv === 2 && usSummer(utc(y, m, d, 12))) ? H : 0, o = nyToUtc(y, m, d, 9, 30) - adv, z = nyToUtc(y, m, d, 16) - adv; if (o >= c.t930) continue;
      const a = lb(h1, Math.floor(o / H) * H), e = lb(h1, z) - 1; if (a >= h1.length || h1[a][T] !== Math.floor(o / H) * H || e < 0) continue;   // jour sans séance
      cl.push(h1[e][C]);
    }
    const n = cl.length; if (n < 15 || !(px > 0)) return [0, n];
    const avg = (i, j) => cl.slice(i, j).reduce((s, v) => s + v, 0) / 10, a = avg(n - 10, n), b = avg(n - 15, n - 5);
    return [px > a && a > b ? 1 : px < a && a < b ? -1 : 0, n];
  }
  function direction(R, x) {   // [sens, raison]
    const { h4, h1, d1, nc } = x;
    switch (R.tend) {
      case 'aucun': return [0, ''];
      case 'h1': return h1 ? [h1, ''] : [0, 'H1 sans tendance'];
      case 'h4d1': return nc < 15 ? [0, 'historique Daily insuffisant'] : !h4 ? [0, 'H4 sans tendance'] : d1 !== h4 ? [0, 'H4 et Daily pas d\'accord'] : [h4, ''];
      case 'h1eth4': return !h4 ? [0, 'H4 sans tendance'] : h1 !== h4 ? [0, 'H1 et H4 pas d\'accord'] : [h4, ''];
      case 'h4ouh1': return h4 && h1 && h4 !== h1 ? [0, 'H4 et H1 en conflit'] : h4 || h1 ? [h4 || h1, ''] : [0, 'H4 et H1 sans tendance'];
      default: return h4 ? [h4, ''] : [0, 'H4 sans tendance'];
    }
  }

  /* ---------- Résultat simulé : le stop est regardé avant l'objectif ---------- */
  function sim(b, k, d, e, sl, tp, r, c, now) {
    const risk = Math.abs(e - sl), end = c.t13; let last = e;
    if (d > 0 ? b[k][LO] <= sl : b[k][HI] >= sl) return { r: -1, t: b[k][T], fini: true };
    return after(b, k, d, e, sl, tp, r, risk, end, last, now);
  }
  function after(b, k, d, e, sl, tp, r, risk, end, last, now) {
    let j = k + 1;
    for (; j < b.length && b[j][T] < end; j++) {
      if (d > 0 ? b[j][LO] <= sl : b[j][HI] >= sl) return { r: -1, t: b[j][T], fini: true };
      if (d > 0 ? b[j][HI] >= tp : b[j][LO] <= tp) return { r, t: b[j][T], fini: true };
      last = b[j][C];
    }
    return { r: r2((last - e) * d / risk), t: end, fini: now >= end };
  }

  /* ---------- Second trade de l'or ---------- */
  function second(b, k, d, e1, sl1, far1, R, c, now, s) {
    const risk1 = Math.abs(e1 - sl1), tp1 = e1 + d * R.tp * risk1, up = d > 0, z = s.s2 = { etat: 'impulsion', info: '', tpR: R.tp, tp: tp1 }, stop = t => { z.etat = 'annule'; z.info = t; };
    let ph = 0, xi = k, ext = far1, PL = 0, SH = 0, leg = 0, e2 = 0, sl2 = 0;
    const set = () => { z.e = e2; z.rr = Math.abs(e2 - sl2) > 0 ? r2((tp1 - e2) * d / Math.abs(e2 - sl2)) : 0; };
    for (let j = k + 1; j < b.length && b[j][T] < c.t13; j++) {
      const q = b[j], fav = up ? q[HI] : q[LO], adv = up ? q[LO] : q[HI];
      if (up ? adv <= sl1 : adv >= sl1) return stop('trade 1 au stop avant le second trade');
      if (up ? fav >= tp1 : fav <= tp1) return stop('trade 1 au TP avant le second trade');
      if (ph === 0) { if (up ? fav > far1 : fav < far1) { ph = 1; ext = fav; xi = j; z.etat = 'repli'; } continue; }
      if (ph < 3) {
        if (up ? fav > ext : fav < ext) { ext = fav; xi = j; }
        if (ph === 1) {
          const p = j - 2;
          if (p - 2 > xi - 1 && p > k + 2 && p >= 2 && piv(b, p, !up)) {
            const a = up ? b[p][LO] : b[p][HI];
            if (up ? a > sl1 : a < sl1) { let sh = a; for (let i = xi; i <= p; i++) { const f = up ? b[i][HI] : b[i][LO]; if (up ? f > sh : f < sh) sh = f; } PL = a; SH = sh; ph = 2; z.etat = 'cassure'; z.pl = PL; z.sh = SH; }
          }
          continue;
        }
        if (up ? adv < PL : adv > PL) { ph = 1; z.etat = 'repli'; continue; }   // repli plus profond : nouveau creux
        if (up ? q[C] > SH : q[C] < SH) { leg = ext; e2 = PL + (leg - PL) * .5; sl2 = PL - d * R.marge; ph = 3; z.etat = 'pret'; z.t0 = q[T]; z.sl = sl2; z.pl = PL; z.sh = SH; set(); }
        continue;
      }
      if (q[T] >= c.t12) return stop('second trade : pas de remplissage avant ' + hm(c.t12));
      if (up ? adv <= e2 : adv >= e2) {
        const risk2 = Math.abs(e2 - sl2); if (risk2 <= 0) return stop('');
        const tr = (tp1 - e2) * d / risk2, a = tr > 0 ? sim(b, j, d, e2, sl2, e2 + d * tr * risk2, tr, c, now) : { r: 0, t: q[T], fini: true };
        z.etat = 'rempli'; z.fill = q[T]; z.rr = r2(tr); z.r = r2(a.r);
        // trade 1 avec son stop remonté au stop du second trade
        const st = up ? Math.max(sl1, sl2) : Math.min(sl1, sl2); let last = q[C], px = null, x1 = 0;
        if (up ? adv <= sl2 : adv >= sl2) { px = st; x1 = q[T]; }
        for (let i = j + 1; px === null && i < b.length && b[i][T] < c.t13; i++) { const y = b[i]; if (up ? y[LO] <= st : y[HI] >= st) { px = st; x1 = y[T]; } else if (up ? y[HI] >= tp1 : y[LO] <= tp1) { px = tp1; x1 = y[T]; } else last = y[C]; }
        const f1 = px !== null || now >= c.t13; z.t1 = r2(((px === null ? last : px) - e1) * d / risk1); z.fini = f1 && a.fini;
        s.out.s2 = a.fini ? a.t : 0; s.out.t1 = px !== null ? x1 : f1 ? c.t13 : 0; return;
      }
      if (up ? fav > leg : fav < leg) { leg = fav; e2 = PL + (leg - PL) * .5; set(); }
    }
    if (now >= c.t12) stop(z.etat === 'pret' ? 'second trade : pas de remplissage avant ' + hm(c.t12) : 'pas de second trade (pas de continuation avant ' + hm(c.t12) + ')');
  }

  /* ---------- Setup de la journée ---------- */
  const TPS = [2, 2.5, 3];
  const levels = (s, d, e, sl, R) => { const risk = Math.abs(e - sl); s.entry = e; s.sl = sl; s.risk = risk; s.tp = {}; [...new Set([...TPS, ...(R.tp > 0 ? [R.tp] : [])])].forEach(x => { s.tp[x] = e + d * x * risk; }); };
  function scan(b, c, now, R, s, d) {
    s.dir = d; const top = d < 0, better = (v, w) => top ? v > w : v < w, side = x => top ? x[HI] : x[LO], opp = x => top ? x[LO] : x[HI];
    const L = top ? s.pre.hi : s.pre.lo, i0 = lb(b, c.t930), seen = m => { if (!s.refus.length || s.refus[s.refus.length - 1].k !== m.k) s.refus.push(m); };
    s.etat = 'judas'; s.L = L; let ext = top ? -Infinity : Infinity, xi = -1, swept = false;
    for (let i = i0; i < b.length && b[i][T] < c.t11; i++) {
      const q = b[i]; if (better(side(q), ext)) { ext = side(q); xi = i; }
      if (better(ext, L) && !swept) { swept = true; s.judas = { t: q[T] }; }
      if (!swept) continue;
      s.etat = 'cassure'; s.judas.ext = ext; s.judas.text = b[xi][T];
      if (i <= xi) continue;
      let sw = 0, si = -1; for (let k = xi - 2; k >= Math.max(2, i0 - 60); k--) if (k + 2 < b.length && piv(b, k, !top)) { sw = opp(b[k]); si = k; break; }
      if (si < 0) { sw = top ? Infinity : -Infinity; for (let k = i0; k <= xi; k++) sw = top ? Math.min(sw, b[k][LO]) : Math.max(sw, b[k][HI]); si = i0; }
      s.sw = { p: sw, t: b[si][T] };
      if (!(top ? q[C] < sw : q[C] > sw)) continue;
      if (R.judasMin > 0 && b[xi][T] < c.t930 + R.judasMin * 60) { s.info = 'cassure refusée : extrême du Judas à ' + hm(b[xi][T]) + ' Paris, trop tôt'; seen({ k: 'tot' + xi, t: q[T], p: q[C], x: 'Cassure refusée : Judas formé à ' + hm(b[xi][T]) + ', avant ' + hm(c.t930 + R.judasMin * 60) }); continue; }
      let g = -1; for (let k = xi + 1; k <= i && k + 1 < b.length; k++) if (top ? b[k - 1][LO] > b[k + 1][HI] : b[k - 1][HI] < b[k + 1][LO]) { g = k + 1; break; }
      if (R.fvg && g < 0) { s.info = 'cassure sans FVG M1 (en attente)'; seen({ k: 'fvg' + xi, t: q[T], p: q[C], x: 'Cassure sans FVG : pas encore valable' }); continue; }
      const last = R.fvg ? Math.max(i, g) : i; let far = opp(b[xi]), ft = b[xi][T];
      for (let k = xi; k <= last; k++) if (better(far, opp(b[k]))) { far = opp(b[k]); ft = b[k][T]; }
      const part = R.part / 100, sl = ext - d * R.marge, brk = (q[C] - sw) * d; let e = far + (ext - far) * part; const min = R.cassMin * Math.abs(e - sl);
      if (R.cassMin > 0 && brk < min) { s.info = 'cassure refusée : +' + fr(brk) + ' pts, il faut ' + fr(min) + ' pts'; seen({ k: 'net' + xi, t: q[T], p: q[C], x: 'Cassure trop courte : +' + fr(brk) + ' ' + R.unite + ', il faut ' + fr(min) }); continue; }
      s.etat = 'pret'; s.info = ''; s.mss = { t: q[T], niveau: sw, pts: brk, min, fvg: g >= 0 };
      if (g >= 0) { const a = b[g - 2], z = b[g]; s.fvg = { t0: a[T], t1: z[T], hi: top ? a[LO] : z[LO], lo: top ? z[HI] : a[HI] }; }
      const put = () => { s.far = far; s.farT = ft; levels(s, d, e, sl, R); };
      for (let k = last + 1; k < b.length && b[k][T] < c.tF; k++) {
        const x = b[k];
        if (top ? x[HI] >= e : x[LO] <= e) {
          put(); s.fill = x[T]; if (x[T] < c.t10) { s.etat = 'ignore'; s.fini = true; return; }
          s.etat = 'rempli'; s.res = {}; s.out = {}; let ok = true; for (const n in s.tp) { const y = sim(b, k, d, e, sl, s.tp[n], +n, c, now); s.res[n] = y.r; s.out[n] = y.fini ? y.t : 0; ok = ok && y.fini; }
          s.fini = ok; if (R.second && !(top ? x[HI] >= sl : x[LO] <= sl)) second(b, k, d, e, sl, far, R, c, now, s);
          return;
        }
        if (better(far, opp(x))) { far = opp(x); ft = x[T]; e = far + (ext - far) * part; }
      }
      put(); if (now >= c.tF) { s.etat = 'expire'; s.fini = true; } return;
    }
    if (now >= c.t11) { s.etat = 'pas_de_setup'; s.fini = true; }
  }

  /* ---------- FTSE matin : range asiatique, prise d'un côté, cassure, entrée à la clôture ---------- */
  function scanLR(b, c, now, R, s) {
    if (now < c.t930) return; const iA = lb(b, c.tR) - 1, buf = iA >= 0 ? b[iA][C] * R.buf / 100 : 0, i0 = lb(b, c.t930), P = { '-1': null, 1: null }; s.etat = 'judas';
    for (let i = i0; i < b.length && b[i][T] < c.tF; i++) {
      const q = b[i];
      for (const d of [-1, 1]) { const v = d < 0 ? q[HI] : q[LO], L = d < 0 ? s.pre.hi : s.pre.lo, z = P[d]; if (d < 0 ? v > L : v < L) { if (!z) P[d] = { ext: v, i, t: q[T] }; else if (d < 0 ? v > z.ext : v < z.ext) { z.ext = v; z.i = i; } } }
      const u = P[-1], w = P[1]; if (u || w) { s.etat = 'cassure'; const z = u && (!w || u.t <= w.t) ? u : w; s.dir = z === u ? -1 : 1; s.L = z === u ? s.pre.hi : s.pre.lo; s.judas = { t: z.t, ext: z.ext, text: b[z.i][T] }; }
      for (const d of [-1, 1]) {
        const z = P[d]; if (!z || i <= z.i) continue;
        let k = z.i - 2; const low = Math.max(2, i0 - 30); for (; k >= low; k--) if (piv(b, k, d > 0)) break; if (k < low) continue;
        const pv = d < 0 ? b[k][LO] : b[k][HI]; if (d === s.dir) s.sw = { p: pv, t: b[k][T] };
        if (!(d < 0 ? q[C] < pv : q[C] > pv)) continue;
        const tgt = d < 0 ? s.pre.lo : s.pre.hi, e = q[C], sl = z.ext - d * buf, risk = Math.abs(e - sl);
        if ((tgt - e) * d <= 0) { P[d] = null; s.refus.push({ t: q[T], p: q[C], x: 'Cassure déjà au-delà de l\'objectif : côté abandonné' }); continue; }
        if (risk < 3 * R.spread) continue;
        let far = d < 0 ? Infinity : -Infinity, ft = 0; for (let m = z.i; m <= i; m++) { const v = d < 0 ? b[m][LO] : b[m][HI]; if (d < 0 ? v < far : v > far) { far = v; ft = b[m][T]; } }
        const leg = Math.abs(far - z.ext), net = leg > 0 ? (e - pv) * d / leg : 0, tr = (tgt - e) * d / risk;
        s.dir = d; s.sw = { p: pv, t: b[k][T] }; s.L = d < 0 ? s.pre.hi : s.pre.lo; s.judas = { t: z.t, ext: z.ext, text: b[z.i][T] }; s.far = far; s.farT = ft;
        const why = R.tend !== 'aucun' && s.h4 === -d ? 'H4 contre le trade' : net < R.nette ? 'cassure trop molle : +' + fr((e - pv) * d) + ' pts, il faut ' + fr(R.nette * leg) + ' (' + Math.round(R.nette * 100) + ' % de la jambe)' : tr < R.liqMin ? 'liquidité externe à ' + fr(tr) + 'R seulement (il faut ' + fr(R.liqMin, 0) + 'R)' : '';
        s.essai = { t: q[T], e };
        if (why) { s.etat = 'pas_de_trade'; s.raison = why; s.info = 'pas de trade : ' + why; s.fini = true; return; }
        s.mss = { t: q[T], niveau: pv, pts: (e - pv) * d, min: R.nette * leg, fvg: false }; levels(s, d, e, sl, R); s.tp.liq = tgt; s.lr = { tgtR: r2(tr), nette: net, leg }; s.fill = q[T] + 60;
        s.res = {}; s.out = {}; let ok = true; for (const n in s.tp) { const y = after(b, i, d, e, sl, s.tp[n], n === 'liq' ? r2(tr) : +n, risk, c.t13, e, now); s.res[n] = y.r; s.out[n] = y.fini ? y.t : 0; ok = ok && y.fini; }
        s.fini = ok; s.etat = now < s.fill + 180 ? 'pret' : 'rempli'; return;
      }
    }
    if (now >= c.tF) { s.etat = 'pas_de_setup'; s.fini = true; s.dir = 0; if (s.judas) s.info = 'pas de cassure valide avant ' + hm(c.tF) + ' Paris'; }
  }

  /* Journée d'un profil. h1 : bougies 1 h d'au moins 35 jours avant ; m1 : bougies 1 min de la séance ; now : heure jouée.
     Renvoie null quand il n'y a pas de séance ce jour-là, sinon un résultat de la même forme que la table desk_setups. */
  function day(profile, date, h1, m1, now, rules) {
    const R = { ...PROF[profile], ...rules }, c = hours(R, date), w = new Date(date + 'T12:00Z').getUTCDay(); if (!w || w === 6) return null;
    const b = m1.length && m1[m1.length - 1][T] + 60 > now ? m1.slice(0, lb(m1, now - 59)) : m1, s = { profile, date, sym: R.sym, dir: 0, h4: 0, h1: 0, d1: 0, raison: '', etat: 'avant', info: '', fini: false, fin: c.tF, T: c, R, refus: [] };
    if (R.lr) s.mode = 'lr';
    if (now >= c.t930 + 300) { const a = lb(b, c.t930); if (a >= b.length || (R.lr ? b[a][T] >= c.t930 + 300 : b[a][T] !== c.t930)) return null; }
    let hi = -Infinity, lo = Infinity, n = 0; for (let i = lb(b, c.t800); i < b.length && b[i][T] < c.tR; i++) { hi = Math.max(hi, b[i][HI]); lo = Math.min(lo, b[i][LO]); n++; }
    if (hi >= lo) s.pre = { hi, lo, t0: c.t800, t1: c.tR };
    const past = b.length && b[0][T] < c.t925 || now >= c.t925;   // sens calculé 5 minutes avant l'ouverture ; avant, il est provisoire
    const at = Math.min(c.t925, now); s.sure = now >= c.t925; const fin = h1.length && h1[h1.length - 1][T] + H > at ? h1.slice(0, lb(h1, at - H + 1)) : h1;
    s.h4 = trend(group(fin, 14400, true), 14400, at);
    if (R.lr) { if (now < c.tR) return s; if (n < 180 || !(hi > lo)) { s.etat = 'pas_de_setup'; s.fini = true; s.info = 'range asiatique incomplet (' + n + ' bougies)'; delete s.pre; return s; } scanLR(b, c, now, R, s); return s; }
    s.h1 = trend(fin, H, at); const iB = lb(b, at) - 1, [d1, nc] = daily(R, c, fin, iB >= 0 ? b[iB][C] : past && fin.length ? fin[fin.length - 1][C] : 0); s.d1 = d1;
    [s.dir, s.raison] = direction(R, { h4: s.h4, h1: s.h1, d1, nc });
    if (now < c.t930 || !s.pre) return s;
    if (R.tend === 'aucun') {   // sans filtre : les deux sens sont suivis, la première cassure valable l'emporte
      const two = [1, -1].map(d => { const x = { ...s, refus: [] }; scan(b, c, now, R, x, d); return x; }), k = x => x.mss ? x.mss.t : x.judas ? 1e11 + x.judas.t : 1e12;
      return k(two[0]) <= k(two[1]) ? two[0] : two[1];
    }
    if (!s.dir) { s.etat = 'pas_de_trade'; s.info = s.raison; s.fini = true; return s; }
    scan(b, c, now, R, s, s.dir); return s;
  }
  const api = { PROF, profiles, day, hours, group, trend, lb, hm, dayOf, dateOf, usSummer, euSummer, nyLocal, parisLocal, nyToUtc, parisToUtc, srvOff };
  if (typeof GR !== 'undefined') GR.dk = api; else module.exports = api;
})();
