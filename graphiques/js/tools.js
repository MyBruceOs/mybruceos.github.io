/* Graphiques : les outils de dessin, décrits par des données. Chaque outil sait seulement se peindre (draw) ;
   le même code sert à savoir ce qui est sous la souris (voir draw.js). Fenêtre et barre de réglages : listes « st ».
   e : { d dessin, s style, P points en pixels (x, y, t, v, i), w, h, vue, sel, hov, f formats } */
(() => {
  'use strict';
  const GREY = '#787b86', BLUE = '#2f6bff', GREEN = '#089981', RED = '#f23645';
  const alpha = (c, a) => {   // même couleur, autre opacité
    let r, g, b;
    if (c[0] === '#') { const h = c.length === 4 ? c.replace(/[0-9a-f]/gi, '$&$&') : c; r = parseInt(h.slice(1, 3), 16); g = parseInt(h.slice(3, 5), 16); b = parseInt(h.slice(5, 7), 16); }
    else [r, g, b] = (c.match(/[\d.]+/g) || [120, 120, 120]).map(Number);
    return `rgba(${r},${g},${b},${a})`;
  };
  const LINE = { c: BLUE, w: 2, d: 0 }, TXT = { tc: BLUE, fs: 14, b: false, it: false };
  const OFF = { pr: false, pc: false, tk: false, ba: false, du: false, an: false };

  /* ---------- Champs des fenêtres de réglages ---------- */
  const F = {
    line: (l, k = '', on) => ({ t: 'line', l, k, on }),                 // couleur + épaisseur + style (préfixe k)
    col: (l, k, on) => ({ t: 'color', l, k, on }), chk: (l, k) => ({ t: 'check', l, k }),
    sel: (l, k, o) => ({ t: 'select', l, k, o }), num: (l, k, o = {}) => ({ t: 'num', l, k, ...o }), lv: (l, k = 'lv') => ({ t: 'levels', l, k })
  };
  const HA = [['left', 'Gauche'], ['center', 'Centre'], ['right', 'Droite']], VA = [['top', 'Haut'], ['middle', 'Milieu'], ['bottom', 'Bas']];
  const EXT = [F.chk('Prolonger à gauche', 'extL'), F.chk('Prolonger à droite', 'extR')];
  const STATS = [F.chk('Écart de prix', 'sx.pr'), F.chk('Écart en %', 'sx.pc'), F.chk('Écart en ticks', 'sx.tk'), F.chk('Nombre de bougies', 'sx.ba'), F.chk('Durée', 'sx.du'), F.chk('Angle', 'sx.an'),
    F.sel('Place des statistiques', 'sp', [['left', 'Début'], ['center', 'Milieu'], ['right', 'Fin']])];
  const TRENDST = [F.line('Ligne'), F.chk('Point du milieu', 'mid'), ...EXT, F.sel('Début', 'arL', [[false, 'Normal'], [true, 'Flèche']]), F.sel('Fin', 'arR', [[false, 'Normal'], [true, 'Flèche']]), F.chk('Étiquettes de prix', 'pl'), { t: 'sep', l: 'Statistiques' }, ...STATS];
  const FIBC = { 0: GREY, 0.236: RED, 0.382: '#ff9800', 0.5: '#4caf50', 0.618: GREEN, 0.786: '#00bcd4', 1: GREY, 1.272: '#ff9800', 1.414: RED, 1.618: BLUE, 2: GREEN, 2.272: '#ff9800', 2.414: '#4caf50', 2.618: RED, 3: '#00bcd4', 3.272: GREY, 3.414: BLUE, 3.618: '#9c27b0', 4: RED, 4.236: '#e91e63', 4.272: '#9c27b0', 4.414: '#ff9800', 4.618: '#4caf50', 4.764: GREEN };
  const FIBON = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236];
  const lvls = (list, on) => list.map(l => [l, FIBC[l] || GREY, on.includes(l) ? 1 : 0]);
  const FIBALL = Object.keys(FIBC).map(Number).sort((a, b) => a - b);

  /* ---------- Morceaux communs ---------- */
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const boxOf = P => { const x = P.map(p => p.x), y = P.map(p => p.y); return { x: Math.min(...x), y: Math.min(...y), X: Math.max(...x), Y: Math.max(...y) }; };
  // Texte posé le long d'un segment, toujours lisible à l'endroit.
  function lineText(g, e, a, b) {
    const s = e.s, str = e.d.txt; if (!str) return;
    let p = a, q = b; if (q.x < p.x || (q.x === p.x && q.y > p.y)) { p = b; q = a; }
    const r = Math.atan2(q.y - p.y, q.x - p.x), k = s.ha === 'left' ? 0 : s.ha === 'right' ? 1 : .5;
    g.text(str, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: s.ha || 'center', va: s.va === 'bottom' ? 'top' : s.va === 'middle' ? 'middle' : 'bottom', gap: 4 + s.w / 2, rot: r, bg: s.va === 'middle' ? 'bg' : 0 });
  }
  function statLines(e, a, b, x) {
    const v = b.v - a.v, out = [], one = [], two = [];
    if (x.pr) one.push(e.f.diff(v)); if (x.pc && a.v) one.push((one.length ? '(' : '') + e.f.pct(v / Math.abs(a.v) * 100) + (one.length ? ')' : '')); if (x.tk) one.push(e.f.int(Math.round(v / e.f.tick)) + ' ticks');
    if (x.ba) two.push(e.f.int(b.i - a.i) + ' bougies'); if (x.du) two.push(e.f.dur(b.t - a.t));
    if (one.length) out.push(one.join(' ')); if (two.length) out.push(two.join(', '));
    if (x.an) out.push(Math.round(-Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI) + '°');
    return out;
  }
  function trend(g, e) {
    const [a, b] = e.P, s = e.s;
    g.line(a, b, s, s.extL, s.extR);
    if (s.arL) g.head(b, a, s); if (s.arR) g.head(a, b, s);
    if (s.mid) { const m = mid(a, b); g.ring(m, 3, s.c); }
    if (s.pl) e.P.forEach((p, i) => { const o = e.P[1 - i]; if (o) g.text(e.f.price(p.v), p.x + (p.x < o.x ? -8 : 8), p.y, { c: '#fff', fs: 12, al: p.x < o.x ? 'right' : 'left', va: 'middle', bg: s.c, pad: 4 }); });
    lineText(g, e, a, b);
    const l = statLines(e, a, b, s.sx || OFF);
    if (l.length) { const at = s.sp === 'left' ? a : s.sp === 'center' ? mid(a, b) : b; g.text(l.join('\n'), at.x + 14, at.y + (b.y > a.y ? 14 : -14), { c: 'fg', fs: 12, al: 'left', va: b.y > a.y ? 'top' : 'bottom', bg: 'panel', bc: alpha(s.c, .6), pad: 7 }); }
  }
  const zig = (g, P, s) => { for (let i = 1; i < P.length; i++) g.line(P[i - 1], P[i], s); };
  function names(g, e, list) {   // lettres des figures, au-dessus des sommets et sous les creux
    const s = e.s;
    e.P.forEach((p, i) => {
      if (!list[i]) return;
      const o = e.P[i + 1] || e.P[i - 1], up = !o || p.y <= o.y;
      g.text(list[i], p.x, p.y + (up ? -7 : 7), { c: '#fff', fs: 12, al: 'center', va: up ? 'bottom' : 'top', bg: s.c, pad: 3, b: true });
    });
  }
  const ratio = (g, e, a, b, val) => {
    g.line(a, b, { c: e.s.c, w: 1, d: 2 });
    if (isFinite(val)) { const m = mid(a, b); g.text(e.f.fix(val, 3), m.x, m.y, { c: '#fff', fs: 11, al: 'center', va: 'middle', bg: e.s.c, pad: 3 }); }
  };
  const leg = (a, b) => Math.abs(b.v - a.v);
  const area = (g, e, x, y, X, Y) => { if (e.s.bg) g.rect(x, y, X - x, Y - y, { fill: e.s.fc }); };
  // Flèches de mesure et étiquette (écarts de prix et de dates)
  function range(g, e, dv, dt) {
    const [a, b] = e.P, s = e.s, x = Math.min(a.x, b.x), X = Math.max(a.x, b.x), m = mid(a, b), up = b.v >= a.v, c = e.d.k === 'mes' ? (up ? BLUE : RED) : s.c;
    g.rect(x, Math.min(a.y, b.y), X - x, Math.abs(b.y - a.y), { fill: e.d.k === 'mes' ? alpha(c, .18) : s.bg ? s.fc : null });
    if (dv) {
      g.line({ x, y: a.y }, { x: X, y: a.y }, { c, w: s.w, d: 0 }); g.line({ x, y: b.y }, { x: X, y: b.y }, { c, w: s.w, d: 0 });
      g.line({ x: m.x, y: a.y }, { x: m.x, y: b.y }, { c, w: s.w, d: 0 }); g.head({ x: m.x, y: a.y }, { x: m.x, y: b.y }, { c, w: s.w });
    }
    if (dt) {
      const y = Math.min(a.y, b.y), Y = Math.max(a.y, b.y);
      g.line({ x: a.x, y }, { x: a.x, y: Y }, { c, w: s.w, d: 0 }); g.line({ x: b.x, y }, { x: b.x, y: Y }, { c, w: s.w, d: 0 });
      g.line({ x: a.x, y: m.y }, { x: b.x, y: m.y }, { c, w: s.w, d: 0 }); g.head({ x: a.x, y: m.y }, { x: b.x, y: m.y }, { c, w: s.w });
    }
    const l = statLines(e, a, b, { pr: dv, pc: dv, tk: dv, ba: dt, du: dt });
    if (e.d.txt) l.push(e.d.txt);
    const below = dv ? !up : true;
    g.text(l.join('\n'), m.x, below ? Math.max(a.y, b.y) + 8 : Math.min(a.y, b.y) - 8, { c: s.tc || '#fff', fs: s.fs || 12, b: s.b, it: s.it, al: 'center', va: below ? 'top' : 'bottom', bg: e.d.k === 'mes' ? c : s.lb || c, pad: 7 });
  }

  /* ---------- Fibonacci ---------- */
  const lvText = (e, l, v) => { const s = e.s, a = s.show === 'pct' ? e.f.num(l * 100, 2) + ' %' : s.show === 'val' ? e.f.num(l, 3) : ''; return a + (s.price ? (a ? '  ' : '') + e.f.price(v) : ''); };
  function levels(g, e, x, X, at) {   // lignes horizontales : at(niveau) = prix
    const s = e.s, on = s.lv.filter(l => l[2]).map(l => { const v = at(l[0]); return { l: l[0], c: s.one ? s.oc : l[1], v, y: e.vue.y(v, e.pane) }; }).filter(o => isFinite(o.y)).sort((a, b) => a.l - b.l);
    const x0 = s.extL ? 0 : x, x1 = s.extR ? e.w : X;
    if (s.bg) for (let i = 1; i < on.length; i++) g.rect(x0, Math.min(on[i - 1].y, on[i].y), x1 - x0, Math.abs(on[i].y - on[i - 1].y), { fill: alpha(on[i].c, s.bo ?? .15) });
    on.forEach(o => {
      g.line({ x: x0, y: o.y }, { x: x1, y: o.y }, { c: o.c, w: s.w, d: s.d });
      const str = lvText(e, o.l, o.v); if (!str) return;
      const L0 = Math.max(x0, 0), R0 = Math.min(x1, e.w), side = s.va === 'middle' && s.ha !== 'center', w = side ? g.size(str, { fs: s.fs }).w + 6 : 0;
      // à hauteur de la ligne : le texte sort de la ligne si la place existe, sinon il se pose dessus avec un fond
      const [tx, al, out] = s.ha === 'center' ? [(L0 + R0) / 2, 'center', false] : s.ha === 'left' ? side && x0 - w > 0 ? [x0 - 6, 'right', true] : [L0 + 4, 'left', false] : side && x1 + w < e.w ? [x1 + 6, 'left', true] : [R0 - 4, 'right', false];
      g.text(str, tx, o.y, { c: o.c, fs: s.fs, al, va: s.va === 'top' ? 'bottom' : s.va === 'bottom' ? 'top' : 'middle', gap: 3, bg: s.va === 'middle' && !out ? 'bg' : 0 });
    });
    return on;
  }
  const FIBST = [F.line('Trait de tendance', 'tl.', 'tl.on'), F.line('Lignes des niveaux', '-', null), F.lv('Niveaux'), { t: 'sep', l: 'Affichage' }, ...EXT, F.chk('Inverser', 'rev'), F.chk('Prix', 'price'),
    F.sel('Niveaux', 'show', [['val', 'Valeurs (0,618)'], ['pct', 'Pourcentages (61,8 %)'], ['', 'Masqués']]), F.sel('Place du texte', 'ha', HA), F.sel('Hauteur du texte', 'va', VA), F.num('Taille du texte', 'fs', { min: 8, max: 40 }),
    F.chk('Fond', 'bg'), { t: 'range', l: 'Opacité du fond', k: 'bo' }, F.col('Une seule couleur', 'oc', 'one'), F.chk('Niveaux calculés sur l’échelle log', 'log')];
  const FIBDEF = { w: 1, d: 0, tl: { on: true, c: GREY, w: 1, d: 1 }, extL: false, extR: false, rev: false, price: true, show: 'val', ha: 'left', va: 'middle', fs: 12, bg: true, bo: .15, one: false, oc: BLUE, log: false };
  // Prix d'un niveau entre deux prix, en linéaire ou en log
  const between = (a, b, l, log) => log && a > 0 && b > 0 ? Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * l) : a + (b - a) * l;

  /* ---------- Position achat / vente ---------- */
  const POS = {
    // Quantité : risque / (distance × valeur d'un point), limitée par le levier, arrondie en dessous au pas du courtier
    calc(d, f) {
      const a = d.a || {}, g = d.g, e = d.p[0].v, dir = d.k === 'long' ? 1 : -1, dist = Math.abs(e - g.sl), gain = Math.abs(g.tp - e);
      const risk = a.rm === 'amt' ? +a.risk : a.bal * a.risk / 100, ppv = a.ppv > 0 ? a.ppv : 0, o = { dir, dist, gain, rr: dist ? gain / dist : 0, risk, ppv };
      if (!(ppv && dist > 0 && risk > 0)) return o;
      let q = risk / (dist * ppv);
      if (a.lev > 0 && a.bal > 0) { const max = a.bal * a.lev / (e * ppv); if (q > max) { q = max; o.levCap = true; } }
      if (a.vstep > 0) {
        q = Math.floor(q / a.vstep + 1e-6) * a.vstep;
        if (a.vmax > 0 && q > a.vmax) { q = a.vmax; o.maxCap = true; }
        if (q < (a.vmin || a.vstep) - 1e-9) { o.small = true; q = 0; }
        q = +q.toFixed(6);
      }
      o.q = q; o.loss = q * dist * ppv; o.win = q * gain * ppv;
      return o;
    },
    /* Suivi dans la largeur de la boîte : entrée non touchée, en cours, objectif ou stop. Une bougie qui touche plusieurs
       niveaux (ou coupée par le bord de la boîte) est relue en 1 minute ; sans ces bougies, le stop compte : « estimé ». */
    track(vue, d) {
      const L = vue.list(), z = L[L.length - 1];
      if (!L.length) return { st: 'no' };
      const key = [vue.sym, vue.tf, L.length, L[0].timestamp, z.high, z.low, z.close, GR.data.gen(), d.k, d.p[0].t, d.p[1].t, d.p[0].v, d.g.tp, d.g.sl].join();
      const m = vue.tracks || (vue.tracks = new Map()), old = m.get(d);
      if (old && old.key === key) return old.r;
      const r = this.follow(vue, d, L); m.set(d, { key, r }); if (m.size > 300) m.clear();
      return r;
    },
    follow(vue, d, L) {
      const t0 = d.p[0].t, t1 = d.p[1].t, e = d.p[0].v, { tp, sl } = d.g, up = d.k === 'long', step = vue.step;
      if (t1 <= L[0].timestamp / 1000) return { st: 'no' };
      let inn = 0, prev = null, est = t0 < L[0].timestamp / 1000 && vue.idx(t0) < 0;
      const lo = b => prev == null ? b[3] : Math.min(b[3], prev), hi = b => prev == null ? b[2] : Math.max(b[2], prev), hit = (b, v) => lo(b) <= v && v <= hi(b);
      const play = (b, rough) => {   // une bougie [t, o, h, l, c] : résultat si l'objectif ou le stop est touché
        const touch = !inn && hit(b, e); prev = b[4];
        if (touch) { inn = Math.max(b[0], t0); if (rough) est = true; }
        if (!inn) return null;
        const s = up ? b[3] <= sl : b[2] >= sl, t = up ? b[2] >= tp : b[3] <= tp;
        return s || t ? { st: s ? 'sl' : 'tp', at: b[0], inn, v: s ? sl : tp, est: est || rough || touch || (s && t) } : null;
      };
      let i = Math.max(0, vue.idx(t0));
      for (; i < L.length; i++) {
        const c = L[i], a = c.timestamp / 1000, z = a + step, b = [a, c.open, c.high, c.low, c.close];
        if (a >= t1) break;
        const n = [e, tp, sl].filter(v => hit(b, v)).length, cut = a < t0 || z > t1;
        const full = vue.ft && step > 60 && n && (cut || n > 1 || !inn) ? GR.data.m1(vue.ticker, a, vue.replay ? Math.min(z, vue.replay.t) : z, c.high, c.low, vue.tick * 1.5, () => vue.redraw()) : null, fine = full && full.filter(x => x[0] >= t0 && x[0] < t1);
        for (const x of fine || [b]) { const r = play(x, !fine && cut && n > 0); if (r) return r; }
      }
      const last = L[Math.max(0, i - 1)];
      return inn ? { st: 'open', inn, at: Math.min(last.timestamp / 1000, t1), v: last.close, live: i >= L.length, est } : { st: 'no' };
    }
  };
  function position(g, e) {
    const [a, b] = e.P, s = e.s, d = e.d, Y = v => e.vue.y(v, e.pane), yt = Y(d.g.tp), ys = Y(d.g.sl), w = Math.max(1, b.x - a.x), up = d.k === 'long';
    const o = POS.calc(d), r = POS.track(e.vue, d), full = e.sel || e.hov || s.always;
    g.rect(a.x, Math.min(yt, a.y), w, Math.abs(yt - a.y), { fill: s.tc });
    g.rect(a.x, Math.min(ys, a.y), w, Math.abs(ys - a.y), { fill: s.sc });
    if (r.inn) {   // chemin parcouru depuis l'entrée
      const x0 = Math.max(a.x, e.vue.x(r.inn)), x1 = Math.min(b.x, e.vue.x(r.at)), y1 = Y(r.v), good = up ? r.v >= d.p[0].v : r.v <= d.p[0].v;
      g.rect(x0, Math.min(a.y, y1), Math.max(1, x1 - x0), Math.abs(y1 - a.y), { fill: good ? s.tc : s.sc });
      g.line({ x: x0, y: a.y }, { x: x1, y: y1 }, { c: s.c, w: 1, d: 1 });
    }
    g.line(a, { x: b.x, y: a.y }, { c: s.c, w: s.w, d: 0 });
    if (!full) return;
    const f = e.f, pct = v => f.pct(v / d.p[0].v * 100, 2), tk = v => f.int(Math.round(v / f.tick)), cur = (d.a && d.a.cur) || '', money = v => f.money(v) + (cur ? ' ' + cur : ''), cx = a.x + w / 2, tcol = alpha(s.tc, 1), scol = alpha(s.sc, 1);
    const qty = o.q == null ? 'quantité indisponible' : o.small ? 'risque trop petit pour ' + f.num(d.a.vmin || d.a.vstep, 2) + ' lot' : f.num(o.q, d.a.vstep ? 2 : 4) + (d.a.vstep ? ' lot' + (o.q >= 2 ? 's' : '') : ' unités') + (o.levCap ? ' (levier max)' : o.maxCap ? ' (max courtier)' : '');
    const R = v => (up ? 1 : -1) * (v - d.p[0].v) / o.dist, st = { no: 'Entrée non touchée', open: r.live ? 'En cours ' + f.sgn(R(r.v || 0), 2) + ' R' : 'Non terminé ' + f.sgn(R(r.v || 0), 2) + ' R', tp: 'Objectif touché +' + f.num(o.rr, 2) + ' R', sl: 'Stop touché −1 R' }[r.st] + (r.est ? ' (estimé)' : '');
    const box = (str, y, va, bg) => g.text(str, cx, y, { c: '#fff', fs: s.fs, al: 'center', va, bg, pad: 5, gap: 5, keep: true });
    if (s.compact) {
      box(`${f.diff(o.gain, 1)}${o.win != null ? '  ' + money(o.win) : ''}`, yt, yt < a.y ? 'bottom' : 'top', tcol); box(`${qty}  ·  ${f.num(o.rr, 2)}`, a.y, 'middle', GREY); box(`${f.diff(o.dist, 1)}${o.loss != null ? '  ' + money(o.loss) : ''}`, ys, ys < a.y ? 'bottom' : 'top', scol);
    } else if (g.w < 520) {   // petit écran : l'essentiel
      box(`Objectif ${f.price(d.g.tp)} (${pct(o.gain)})${o.win != null ? '  ' + money(o.win) : ''}`, yt, yt < a.y ? 'bottom' : 'top', tcol); box(`${qty}  ·  ratio ${f.num(o.rr, 2)}\n${st}`, a.y, 'middle', r.st === 'tp' ? tcol : r.st === 'sl' ? scol : '#5d6270'); box(`Stop ${f.price(d.g.sl)} (${pct(o.dist)})${o.loss != null ? '  ' + money(o.loss) : ''}`, ys, ys < a.y ? 'bottom' : 'top', scol);
    } else {
      box(`Objectif : ${f.price(d.g.tp)}  ·  ${f.diff(o.gain, 1)} (${pct(o.gain)}) ${tk(o.gain)} ticks${o.win != null ? '  ·  gain ' + money(o.win) : ''}`, yt, yt < a.y ? 'bottom' : 'top', tcol);
      box(`${up ? 'Achat' : 'Vente'} à ${f.price(d.p[0].v)}  ·  ${qty}  ·  ratio ${f.num(o.rr, 2)}\n${st}`, a.y, 'middle', r.st === 'tp' ? tcol : r.st === 'sl' ? scol : '#5d6270');
      box(`Stop : ${f.price(d.g.sl)}  ·  ${f.diff(o.dist, 1)} (${pct(o.dist)}) ${tk(o.dist)} ticks${o.loss != null ? '  ·  perte ' + money(o.loss) : ''}`, ys, ys < a.y ? 'bottom' : 'top', scol);
    }
  }
  const posTool = (name, key) => ({
    name, n: 1, key, pos: true, only: true,
    def: { c: GREY, w: 1, tc: 'rgba(8,153,129,.2)', sc: 'rgba(242,54,69,.2)', fs: 12, compact: false, always: false },
    st: [F.line('Ligne d’entrée', '~'), F.col('Couleur de l’objectif', 'tc'), F.col('Couleur du stop', 'sc'), F.num('Taille du texte', 'fs', { min: 8, max: 24 }), F.chk('Affichage compact', 'compact'), F.chk('Toujours afficher les chiffres', 'always')],
    handles: e => { const [a, b] = e.P; return [{ k: 'tp', x: a.x, y: e.vue.y(e.d.g.tp, e.pane), sq: 1 }, { k: 0, x: a.x, y: a.y }, { k: 'sl', x: a.x, y: e.vue.y(e.d.g.sl, e.pane), sq: 1 }, { k: 1, x: b.x, y: a.y, sq: 1 }]; },
    move(d, k, p, vue) {   // l'entrée ne déplace ni l'objectif ni le stop, et ne les croise pas
      const s = d.k === 'long' ? 1 : -1, t = vue.tick, e = d.p[0].v, far = (v, lim) => vue.round(s * (v - lim) >= t ? v : lim + s * t);
      if (k === 'tp') d.g.tp = far(p.v, e); else if (k === 'sl') d.g.sl = vue.round(s * (e - p.v) >= t ? p.v : e - s * t);
      else if (k === 1) { if (vue.idx(p.t) > vue.idx(d.p[0].t)) d.p[1].t = p.t; }
      else {
        let v = p.v; if (s * (d.g.tp - v) < t) v = d.g.tp - s * t; if (s * (v - d.g.sl) < t) v = d.g.sl + s * t;
        d.p[0].v = d.p[1].v = vue.round(v); if (vue.idx(p.t) < vue.idx(d.p[1].t)) d.p[0].t = p.t;
      }
    },
    // Entrée tapée au clavier : au-delà d'un niveau, objectif et stop suivent du même écart. b : niveaux avant la saisie
    entry(d, v, b, vue) { const s = d.k === 'long' ? 1 : -1, t = vue.tick; v = vue.round(v); const far = s * (b.tp - v) < t || s * (v - b.sl) < t ? v - b.v : 0; d.g.tp = vue.round(b.tp + far); d.g.sl = vue.round(b.sl + far); d.p[0].v = d.p[1].v = v; },
    place(d, p, vue) {   // un clic : objectif et stop à 20 % de la hauteur visible, largeur 20 % des bougies visibles
      const s = d.k === 'long' ? 1 : -1, pane = 'candle_pane', h = vue.h(pane), r = Math.abs(vue.vAt(0, pane) - vue.vAt(h, pane)) * .2 || vue.tick * 100;
      const e = vue.round(p.v), dist = Math.max(vue.round(r), vue.tick), n = Math.max(5, Math.round(vue.w() / vue.bs() * .2));
      d.p = [{ t: p.t, v: e }, { t: vue.timeAt(vue.idx(p.t) + n), v: e }]; d.g = { tp: vue.round(e + s * dist), sl: vue.round(e - s * dist) }; d.a = GR.draw.account(vue);
    },
    tags: e => [[e.d.g.tp, alpha(e.s.tc, 1)], [e.d.p[0].v, GREY], [e.d.g.sl, alpha(e.s.sc, 1)]].map(([v, c]) => ({ v, c })), draw: position
  });

  /* ---------- Les outils ---------- */
  const rectHandles = e => {
    const [a, b] = e.P, m = mid(a, b);
    return [{ k: 0, x: a.x, y: a.y }, { k: 1, x: b.x, y: b.y }, { k: 'ab', x: a.x, y: b.y }, { k: 'ba', x: b.x, y: a.y }, { k: 'l', x: a.x, y: m.y, sq: 1 }, { k: 'r', x: b.x, y: m.y, sq: 1 }, { k: 't', x: m.x, y: a.y, sq: 1 }, { k: 'b', x: m.x, y: b.y, sq: 1 }];
  };
  const rectMove = (d, k, p) => {
    const [a, b] = d.p, T = o => { o.t = p.t; }, V = o => { o.v = p.v; };
    ({ 0: () => { T(a); V(a); }, 1: () => { T(b); V(b); }, ab: () => { T(a); V(b); }, ba: () => { T(b); V(a); }, l: () => T(a), r: () => T(b), t: () => V(a), b: () => V(b) })[k]();
  };
  const SHAPE = { c: BLUE, w: 2, d: 0, bg: true, fc: 'rgba(47,107,255,.2)' }, SHAPEST = [F.line('Bordure'), F.col('Fond', 'fc', 'bg')];
  const PAT = { c: '#7e57c2', w: 2, d: 0, bg: true, fc: 'rgba(126,87,194,.2)' };
  const FREE = { free: true, n: 1, handles: e => e.P.length ? [e.P[0], e.P[e.P.length - 1]].map(p => ({ x: p.x, y: p.y })) : [] };   // repères seulement : tirer dessus déplace tout le tracé
  const T = {
    trend: { name: 'Ligne de tendance', n: 2, key: 'Alt+T', tx: 1, def: { ...LINE, ...TXT, ha: 'center', va: 'top', extL: false, extR: false, arL: false, arR: false, mid: false, pl: false, sx: OFF, sp: 'right' }, st: TRENDST, draw: trend },
    ray: { name: 'Demi-droite', n: 2, tx: 1, like: 'trend', def: { extR: true } },
    ext: { name: 'Ligne prolongée', n: 2, tx: 1, like: 'trend', def: { extL: true, extR: true } },
    info: { name: 'Ligne d’information', n: 2, tx: 1, like: 'trend', def: { sx: { pr: true, pc: true, tk: true, ba: true, du: true, an: true } } },
    hline: {
      name: 'Ligne horizontale', n: 1, key: 'Alt+H', tx: 1, def: { ...LINE, ...TXT, ha: 'center', va: 'top', pl: true }, st: [F.line('Ligne'), F.chk('Étiquette de prix', 'pl')],
      draw(g, e) { const y = e.P[0].y; g.line({ x: 0, y }, { x: e.w, y }, e.s); lineText(g, e, { x: 6, y }, { x: e.w - 6, y }); },
      tags: e => e.s.pl || e.sel ? [{ v: e.d.p[0].v, c: e.s.c }] : []
    },
    hray: {
      name: 'Demi-droite horizontale', n: 1, key: 'Alt+J', tx: 1, def: { ...LINE, ...TXT, ha: 'left', va: 'top', pl: true }, st: [F.line('Ligne'), F.chk('Étiquette de prix', 'pl')],
      draw(g, e) { const p = e.P[0]; if (p.x > e.w) return; g.line(p, { x: e.w, y: p.y }, e.s); lineText(g, e, { x: Math.max(p.x, 0) + 4, y: p.y }, { x: e.w - 6, y: p.y }); },
      tags: e => e.s.pl || e.sel ? [{ v: e.d.p[0].v, c: e.s.c }] : []
    },
    vline: {
      name: 'Ligne verticale', n: 1, key: 'Alt+V', tx: 1, def: { ...LINE, ...TXT, va: 'top', ha: 'left', pl: true }, st: [F.line('Ligne'), F.chk('Étiquette d’heure', 'pl')], allPanes: true,
      draw(g, e) { const x = e.P[0].x, s = e.s; g.line({ x, y: 0 }, { x, y: e.h }, s); if (e.d.txt && !e.ghost) g.text(e.d.txt, x + (s.ha === 'right' ? -6 : s.ha === 'center' ? 0 : 6), s.va === 'bottom' ? e.h - 6 : s.va === 'middle' ? e.h / 2 : 30, { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: s.ha, va: s.va === 'bottom' ? 'bottom' : s.va === 'middle' ? 'middle' : 'top' }); },
      tags: () => [], times: e => e.s.pl || e.sel ? [{ t: e.d.p[0].t, c: e.s.c }] : []
    },
    cross: {
      name: 'Croix', n: 1, key: 'Alt+C', def: { ...LINE, pl: true }, st: [F.line('Lignes'), F.chk('Étiquettes', 'pl')],
      draw(g, e) { const p = e.P[0]; g.line({ x: 0, y: p.y }, { x: e.w, y: p.y }, e.s); g.line({ x: p.x, y: 0 }, { x: p.x, y: e.h }, e.s); },
      tags: e => e.s.pl || e.sel ? [{ v: e.d.p[0].v, c: e.s.c }] : [], times: e => e.s.pl || e.sel ? [{ t: e.d.p[0].t, c: e.s.c }] : []
    },
    channel: {
      name: 'Canal parallèle', n: 3, tx: 1, def: { ...LINE, ...TXT, ha: 'center', va: 'top', extL: false, extR: false, bg: true, fc: 'rgba(47,107,255,.15)', mid: { on: true, c: BLUE, w: 1, d: 1 } },
      st: [F.line('Lignes'), F.line('Ligne du milieu', 'mid.', 'mid.on'), F.col('Fond', 'fc', 'bg'), ...EXT],
      off(e) { const [a, b, c] = e.P; if (!c) return 0; return b.x === a.x ? c.y - a.y : c.y - (a.y + (b.y - a.y) * (c.x - a.x) / (b.x - a.x)); },
      draw(g, e) {
        const [a, b] = e.P, s = e.s, o = this.off(e), A = { x: a.x, y: a.y + o }, B = { x: b.x, y: b.y + o };
        if (s.bg && e.P[2]) g.band(a, b, A, B, s.fc, s.extL, s.extR);
        g.line(a, b, s, s.extL, s.extR);
        if (e.P[2]) { g.line(A, B, s, s.extL, s.extR); if (s.mid.on) g.line(mid(a, A), mid(b, B), s.mid, s.extL, s.extR); }
        lineText(g, e, o < 0 ? A : a, o < 0 ? B : b);
      },
      handles(e) { const [a, b] = e.P, o = this.off(e); return [{ k: 0, x: a.x, y: a.y }, { k: 1, x: b.x, y: b.y }, ...(e.P[2] ? [{ k: 'A', x: a.x, y: a.y + o }, { k: 'B', x: b.x, y: b.y + o }, { k: 'm', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, sq: 1 }, { k: 'n', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + o, sq: 1 }] : [])]; },
      // Troisième point ramené au-dessus du premier. gap : écart entre les deux lignes (rapport si l'échelle est logarithmique).
      gap(d, vue, pane, q = d.p[2]) { const [a, b] = d.p, i = vue.idx(a.t), n = vue.idx(b.t) - i, f = n ? (vue.idx(q.t) - i) / n : 0, log = vue.log(pane), at = log ? a.v * Math.pow(b.v / a.v, f) : a.v + (b.v - a.v) * f; return { log, w: log ? q.v / at : q.v - at, at }; },
      norm(d, vue, pane, g = this.gap(d, vue, pane)) { const v = g.log ? d.p[0].v * g.w : d.p[0].v + g.w; d.p[2] = { t: d.p[0].t, v: pane === 'candle_pane' ? vue.round(v) : v }; },
      move(d, k, p, vue) {   // un bout garde la largeur ; un milieu rapproche ou éloigne sa ligne
        const pane = GR.draw.paneOf(vue, d) || 'candle_pane', R = v => pane === 'candle_pane' ? vue.round(v) : v, g = this.gap(d, vue, pane), [a, b] = d.p, put = (q, v) => { if (vue.idx(q.t) !== vue.idx(p.t)) q.t = p.t; q.v = R(v); };
        if (k === 'n' || k === 2) return this.norm(d, vue, pane, this.gap(d, vue, pane, p));
        if (k === 'm') { const h = this.gap(d, vue, pane, p), c = { ...d.p[2] }, mv = v => R(g.log ? v * h.w : v + h.w); a.v = mv(a.v); b.v = mv(b.v); d.p[2] = c; return; }
        if (k === 'A' || k === 'B') put(k === 'A' ? a : b, g.log ? p.v / g.w : p.v - g.w); else put(d.p[k], p.v);
        this.norm(d, vue, pane, g);
      }
    },
    pitch: {
      name: 'Fourche', n: 3, def: { ...LINE, c: RED, bg: true, bo: .12, lv: [[.25, '#ff9800', 0], [.382, '#00bcd4', 0], [.5, GREEN, 1], [.618, GREEN, 0], [.75, '#9c27b0', 0], [1, BLUE, 1]] },
      st: [F.line('Médiane'), F.lv('Niveaux'), F.chk('Fond', 'bg'), { t: 'range', l: 'Opacité du fond', k: 'bo' }],
      draw(g, e) {
        const [a, b, c] = e.P, s = e.s;
        if (!c) return g.line(a, b, s);
        const m = mid(b, c), dx = m.x - a.x, dy = m.y - a.y, at = (k, o) => ({ x: m.x + (o.x - m.x) * k, y: m.y + (o.y - m.y) * k }), go = p => ({ x: p.x + dx, y: p.y + dy }), on = s.lv.filter(l => l[2]).sort((x, y) => x[0] - y[0]);
        let pb = m, pc = m;
        on.forEach(l => { const B = at(l[0], b), C = at(l[0], c); if (s.bg) { g.band(pb, go(pb), B, go(B), alpha(l[1], s.bo), false, true); g.band(pc, go(pc), C, go(C), alpha(l[1], s.bo), false, true); } pb = B; pc = C; });
        on.forEach(l => [b, c].forEach(o => { const p = at(l[0], o); g.line(p, go(p), { c: l[1], w: s.w, d: s.d }, false, true); }));
        g.line(b, c, s); g.line(a, m, s, false, true);
      }
    },
    fib: {
      name: 'Retracement de Fibonacci', n: 2, key: 'Alt+F', def: { ...FIBDEF, lv: lvls(FIBALL, FIBON) }, st: FIBST,
      // premier clic = 100 %, second = 0 % ; « Inverser » échange les deux
      draw(g, e) { const [a, b] = e.P, s = e.s; if (s.tl.on) g.line(a, b, s.tl); const [z, u] = s.rev ? [a.v, b.v] : [b.v, a.v]; levels(g, e, Math.min(a.x, b.x), Math.max(a.x, b.x), l => between(z, u, l, s.log)); }
    },
    fibext: {
      name: 'Extension de Fibonacci (3 points)', n: 3, def: { ...FIBDEF, lv: lvls(FIBALL, FIBON) }, st: FIBST,
      draw(g, e) {
        const [a, b, c] = e.P, s = e.s; if (s.tl.on) { g.line(a, b, s.tl); if (c) g.line(b, c, s.tl); } if (!c) return;
        const [p, q] = s.rev ? [b.v, a.v] : [a.v, b.v];
        levels(g, e, Math.min(b.x, c.x), Math.max(b.x, c.x), l => s.log && p > 0 && q > 0 && c.v > 0 ? c.v * Math.pow(q / p, l) : c.v + (q - p) * l);
      }
    },
    fibfan: {
      name: 'Éventail de Fibonacci', n: 2, def: { w: 1, d: 0, one: false, oc: BLUE, bg: true, bo: .12, px: true, tm: true, lv: [[0, GREY, 1], [.25, '#ff9800', 1], [.382, '#00bcd4', 1], [.5, '#4caf50', 1], [.618, GREEN, 1], [.75, BLUE, 1], [1, GREY, 1]] },
      st: [F.line('Lignes', '-'), F.lv('Niveaux'), F.col('Une seule couleur', 'oc', 'one'), F.chk('Niveaux de prix', 'px'), F.chk('Niveaux de temps', 'tm'), F.chk('Fond', 'bg'), { t: 'range', l: 'Opacité du fond', k: 'bo' }],
      draw(g, e) {
        const [a, b] = e.P, s = e.s, on = s.lv.filter(l => l[2]).map(l => [l[0], s.one ? s.oc : l[1]]).sort((x, y) => x[0] - y[0]);
        const fan = at => { let prev = null; on.forEach(l => { const p = at(1 - l[0]); if (s.bg && prev) g.band(a, prev, a, p, alpha(l[1], s.bo), false, true); prev = p; g.line(a, p, { c: l[1], w: s.w, d: s.d }, false, true); g.text(e.f.num(l[0], 3), p.x + (b.x > a.x ? 5 : -5), p.y, { c: l[1], fs: 11, al: b.x > a.x ? 'left' : 'right', va: 'middle' }); }); };
        if (s.px) fan(k => ({ x: b.x, y: a.y + (b.y - a.y) * k })); if (s.tm) fan(k => ({ x: a.x + (b.x - a.x) * k, y: b.y }));
      }
    },
    fibtime: {
      name: 'Zones de temps Fibonacci', n: 2, def: { w: 1, d: 0, one: false, oc: BLUE, tl: { on: true, c: GREY, w: 1, d: 1 }, lv: [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89].map((l, i) => [l, i ? BLUE : GREY, 1]) },
      st: [F.line('Trait de tendance', 'tl.', 'tl.on'), F.line('Lignes', '-'), F.lv('Niveaux'), F.col('Une seule couleur', 'oc', 'one')],
      draw(g, e) {
        const [a, b] = e.P, s = e.s; if (s.tl.on) g.line(a, b, s.tl);
        s.lv.forEach(l => { if (!l[2]) return; l = [l[0], s.one ? s.oc : l[1]]; const x = a.x + (b.x - a.x) * l[0]; if (x < -40 || x > e.w + 40) return; g.line({ x, y: 0 }, { x, y: e.h }, { c: l[1], w: s.w, d: s.d }); g.text(e.f.num(l[0], 3), x + 4, e.h - 6, { c: l[1], fs: 11, al: 'left', va: 'bottom' }); });
      }
    },
    abcd: {
      name: 'Figure ABCD', n: 4, def: { ...PAT, c: GREEN }, st: [F.line('Lignes')],
      draw(g, e) { const [a, b, c, d] = e.P; if (c) ratio(g, e, a, c, leg(b, c) / leg(a, b)); if (d) ratio(g, e, b, d, leg(c, d) / leg(b, c)); zig(g, e.P, e.s); names(g, e, 'ABCD'); }
    },
    xabcd: {
      name: 'Figure XABCD', n: 5, def: PAT, st: [F.line('Lignes'), F.col('Fond', 'fc', 'bg')],
      draw(g, e) {
        const [x, a, b, c, d] = e.P, s = e.s;
        if (s.bg && b) g.poly([x, a, b], { fill: s.fc }); if (s.bg && d) g.poly([b, c, d], { fill: s.fc });
        if (b) ratio(g, e, x, b, leg(a, b) / leg(x, a)); if (c) ratio(g, e, a, c, leg(b, c) / leg(a, b)); if (d) { ratio(g, e, b, d, leg(c, d) / leg(b, c)); ratio(g, e, x, d, leg(a, d) / leg(x, a)); }
        zig(g, e.P, s); names(g, e, 'XABCD');
      }
    },
    hs: {
      name: 'Épaule-tête-épaule', n: 7, def: { ...PAT, c: GREEN, fc: 'rgba(8,153,129,.15)' }, st: [F.line('Lignes'), F.col('Fond', 'fc', 'bg')],
      draw(g, e) {
        const P = e.P, s = e.s;
        if (P[4]) {
          const a = P[2], b = P[4], at = x => a.y + (b.y - a.y) * (x - a.x) / ((b.x - a.x) || 1), cut = (p, q) => { const f = p.y - at(p.x), h = q.y - at(q.x), k = f === h ? 0 : f / (f - h); return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }; };
          const l = cut(P[0], P[1]), r = P[6] ? cut(P[5], P[6]) : b;
          if (s.bg) { g.poly([l, P[1], a], { fill: s.fc }); g.poly([a, P[3], b], { fill: s.fc }); if (P[6]) g.poly([b, P[5], r], { fill: s.fc }); }
          g.line(l, r, { c: s.c, w: 1, d: 1 });
        }
        zig(g, P, s); names(g, e, ['', 'Épaule gauche', '', 'Tête', '', 'Épaule droite', '']);
      }
    },
    ell5: { name: 'Elliott, impulsion (12345)', n: 6, def: { ...LINE, c: '#3d85c6' }, st: [F.line('Lignes')], draw(g, e) { zig(g, e.P, e.s); names(g, e, '012345'); } },
    ell3: { name: 'Elliott, correction (ABC)', n: 4, def: { ...LINE, c: '#3d85c6' }, st: [F.line('Lignes')], draw(g, e) { zig(g, e.P, e.s); names(g, e, '0ABC'); } },
    long: posTool('Position achat', ''), short: posTool('Position vente', ''),
    prange: { name: 'Écart de prix', n: 2, tx: 1, def: { c: BLUE, w: 1, bg: true, fc: 'rgba(47,107,255,.15)', lb: BLUE, tc: '#ffffff', fs: 12, b: false, it: false }, st: [F.line('Lignes', '~'), F.col('Fond', 'fc', 'bg'), F.col('Fond du texte', 'lb')], handles: rectHandles, move: rectMove, draw(g, e) { range(g, e, true, false); } },
    drange: { name: 'Écart de dates', n: 2, like: 'prange', tx: 1, draw(g, e) { range(g, e, false, true); } },
    dprange: { name: 'Écart de dates et de prix', n: 2, like: 'prange', tx: 1, draw(g, e) { range(g, e, true, true); } },
    rect: {
      name: 'Rectangle', n: 2, key: 'Alt+Maj+R', tx: 1, def: { ...SHAPE, ...TXT, ha: 'center', va: 'middle', extL: false, extR: false, mid: { on: false, c: BLUE, w: 1, d: 1 } }, st: [...SHAPEST, F.line('Ligne du milieu', 'mid.', 'mid.on'), ...EXT], handles: rectHandles, move: rectMove, square: true,
      draw(g, e) {
        const s = e.s, b = boxOf(e.P), x = s.extL ? 0 : b.x, X = s.extR ? e.w : b.X; area(g, e, x, b.y, X, b.Y);
        [[{ x, y: b.y }, { x: X, y: b.y }], [{ x, y: b.Y }, { x: X, y: b.Y }], ...(s.extL ? [] : [[{ x, y: b.y }, { x, y: b.Y }]]), ...(s.extR ? [] : [[{ x: X, y: b.y }, { x: X, y: b.Y }]])].forEach(l => g.line(l[0], l[1], s));
        if (s.mid && s.mid.on) g.line({ x, y: (b.y + b.Y) / 2 }, { x: X, y: (b.y + b.Y) / 2 }, s.mid);
        if (e.d.txt) g.text(e.d.txt, s.ha === 'left' ? b.x + 6 : s.ha === 'right' ? b.X - 6 : (b.x + b.X) / 2, s.va === 'top' ? b.y : s.va === 'bottom' ? b.Y : (b.y + b.Y) / 2, { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: s.ha, va: s.va, gap: s.va === 'middle' ? 0 : 5 });
      }
    },
    circle: { name: 'Cercle', n: 2, tx: 1, def: { ...SHAPE, ...TXT }, st: SHAPEST, draw(g, e) { const [a, b] = e.P, r = Math.hypot(b.x - a.x, b.y - a.y), s = e.s; g.oval(a.x, a.y, r, r, { ...s, fill: s.bg ? s.fc : null }); if (e.d.txt) g.text(e.d.txt, a.x, a.y, { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: 'center', va: 'middle' }); } },
    ellipse: { name: 'Ellipse', n: 2, tx: 1, square: true, def: { ...SHAPE, ...TXT }, st: SHAPEST, handles: rectHandles, move: rectMove, draw(g, e) { const b = boxOf(e.P), s = e.s, x = (b.x + b.X) / 2, y = (b.y + b.Y) / 2; g.oval(x, y, (b.X - b.x) / 2, (b.Y - b.y) / 2, { ...s, fill: s.bg ? s.fc : null }); if (e.d.txt) g.text(e.d.txt, x, y, { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: 'center', va: 'middle' }); } },
    arrow: { name: 'Flèche', n: 2, tx: 1, like: 'trend', def: { arR: true } },
    tri: { name: 'Triangle', n: 3, def: SHAPE, st: SHAPEST, draw(g, e) { const s = e.s; if (e.P.length < 3) return zig(g, e.P, s); g.poly(e.P, { ...s, fill: s.bg ? s.fc : null }); } },
    path: {
      name: 'Tracé libre par points', n: Infinity, def: { ...LINE, arR: true, arL: false, bg: false, fc: 'rgba(47,107,255,.15)' }, st: [F.line('Ligne'), F.col('Fond', 'fc', 'bg'), F.sel('Début', 'arL', [[false, 'Normal'], [true, 'Flèche']]), F.sel('Fin', 'arR', [[false, 'Normal'], [true, 'Flèche']])],
      draw(g, e) { const P = e.P, s = e.s, n = P.length; if (s.bg && n > 2) g.poly(P, { fill: s.fc }); zig(g, P, s); if (e.d.closed && n > 2) g.line(P[n - 1], P[0], s); else if (n > 1) { if (s.arR) g.head(P[n - 2], P[n - 1], s); if (s.arL) g.head(P[1], P[0], s); } }
    },
    brush: { name: 'Pinceau', ...FREE, def: { c: '#00bcd4', w: 2, d: 0, bg: false, fc: 'rgba(0,188,212,.2)' }, st: [F.line('Trait'), F.col('Fond', 'fc', 'bg')], draw(g, e) { g.curve(e.P, { ...e.s, fill: e.s.bg ? e.s.fc : null }); } },
    hl: { name: 'Surligneur', ...FREE, def: { c: 'rgba(255,193,7,.3)', w: 16, d: 0 }, st: [F.col('Couleur', 'c'), F.num('Épaisseur', 'w', { min: 4, max: 60 })], draw(g, e) { g.curve(e.P, { c: e.s.c, w: e.s.w, d: 0 }); } },
    text: {
      name: 'Texte', n: 1, txt: true, def: { ...TXT, bg: false, fc: 'rgba(47,107,255,.2)', bd: false, c: BLUE }, st: [F.col('Fond', 'fc', 'bg'), F.col('Bordure', 'c', 'bd')], tx: 2, only: true,
      draw(g, e) { const p = e.P[0], s = e.s; if (e.edit) return; g.text(e.d.txt || 'Texte', p.x, p.y, { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: 'left', va: 'top', bg: s.bg ? s.fc : 0, bc: s.bd ? s.c : 0, pad: 5, hit: 1 }); }
    },
    note: {
      name: 'Note', n: 1, txt: true, def: { ...TXT, tc: '#ffffff', c: BLUE, fc: '#2a2e39' }, st: [F.col('Repère', 'c'), F.col('Fond', 'fc')], tx: 2, only: true,
      draw(g, e) {
        const p = e.P[0], s = e.s; g.pin(p, s.c);
        if ((e.sel || e.hov) && !e.edit && e.d.txt) g.text(e.d.txt, p.x, p.y - 30, { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: 'center', va: 'bottom', bg: s.fc, pad: 8 });
      }
    },
    callout: {
      name: 'Bulle', n: 2, txt: true, def: { ...TXT, tc: '#ffffff', c: BLUE, fc: 'rgba(47,107,255,.75)' }, st: [F.col('Fond', 'fc'), F.col('Bordure', 'c')], tx: 2,
      draw(g, e) {
        const [a, b] = e.P, s = e.s, o = { c: s.tc, fs: s.fs, b: s.b, it: s.it, al: 'left', va: 'middle', pad: 8 }, str = e.edit ? ' ' : e.d.txt || 'Texte', m = g.size(str, o);
        const x = b.x, y = b.y - m.h / 2, cx = x + m.w / 2, side = a.x < x ? x : a.x > x + m.w ? x + m.w : null;
        const base = side != null ? [{ x: side, y: b.y - 6 }, { x: side, y: b.y + 6 }] : [{ x: cx - 8, y: a.y < b.y ? y : y + m.h }, { x: cx + 8, y: a.y < b.y ? y : y + m.h }];
        g.poly([a, ...base], { fill: s.fc, c: s.c, w: 1, d: 0, solid: 1 }); g.text(str, x, b.y, { ...o, bg: s.fc, bc: s.c, hit: 1 });
      }
    },
    plabel: {
      name: 'Étiquette de prix', n: 1, def: { tc: '#ffffff', fs: 14, c: BLUE, b: false, it: false }, st: [F.col('Texte', 'tc'), F.col('Fond', 'c'), F.num('Taille', 'fs', { min: 8, max: 60 })], only: true,
      draw(g, e) { const p = e.P[0], s = e.s; g.poly([p, { x: p.x + 6, y: p.y - 16 }, { x: p.x + 20, y: p.y - 16 }], { fill: s.c, solid: 1 }); g.text(e.f.price(e.d.p[0].v), p.x + 4, p.y - 14, { c: s.tc, fs: s.fs, al: 'left', va: 'bottom', bg: s.c, pad: 6, hit: 1 }); }
    },
    emoji: { name: 'Émoji', n: 1, def: { em: '🚀', fs: 40 }, st: [{ t: 'emoji', l: 'Émoji', k: 'em' }, F.num('Taille', 'fs', { min: 12, max: 200 })], only: true, draw(g, e) { const p = e.P[0]; g.text(e.s.em, p.x, p.y, { c: '#fff', fs: e.s.fs, al: 'center', va: 'middle', hit: 1 }); } },
    mes: { name: 'Mesurer', n: 2, hidden: true, def: { w: 1, fs: 12 }, st: [], draw(g, e) { range(g, e, true, true); } }
  };
  for (const k in T) {
    const t = T[k]; t.k = k;
    if (t.like) T[k] = { ...T[t.like], key: undefined, ...t, def: { ...T[t.like].def, ...(t.def || {}) } };
  }

  const GROUPS = [
    ['lines', 'Lignes', ['trend', 'ray', 'info', 'ext', 'hline', 'hray', 'vline', 'cross', 'channel', 'pitch']],
    ['fib', 'Fibonacci', ['fib', 'fibext', 'fibfan', 'fibtime']],
    ['pat', 'Figures', ['xabcd', 'abcd', 'hs', 'ell5', 'ell3']],
    ['mes', 'Position et mesures', ['long', 'short', 'prange', 'drange', 'dprange']],
    ['shapes', 'Formes', ['brush', 'hl', 'rect', 'circle', 'ellipse', 'tri', 'path', 'arrow']],
    ['text', 'Texte', ['text', 'note', 'callout', 'plabel', 'emoji']]
  ];

  /* ---------- Contrôle d'un dessin reçu (autre appareil, version future, ligne abîmée) ---------- */
  const okColor = c => typeof c === 'string' && c.length < 40 && /^(#[0-9a-f]{3,8}|rgba?\([\d.,\s%]+\))$/i.test(c);
  function clean(def, s) {   // garde le type prévu pour chaque réglage, sinon la valeur d'origine
    const out = {};
    for (const k in def) {
      const a = def[k], b = s && typeof s === 'object' ? s[k] : undefined;
      if (k === 'lv') out.lv = Array.isArray(b) ? b.filter(l => Array.isArray(l) && Number.isFinite(l[0]) && okColor(l[1])).slice(0, 40).map(l => [l[0], l[1], l[2] ? 1 : 0]) : a;
      else if (a && typeof a === 'object') out[k] = clean(a, b);
      else if (typeof a === 'string' && okColor(a)) out[k] = okColor(b) ? b : a;
      else out[k] = typeof b === typeof a && (typeof a !== 'number' || Number.isFinite(b)) && (typeof a !== 'string' || b.length < 40) ? b : a;
    }
    if (Number.isFinite(out.w)) out.w = Math.min(60, Math.max(.5, out.w)); if (Number.isFinite(out.fs)) out.fs = Math.min(200, Math.max(6, out.fs));
    return out;
  }
  const valid = d => {
    const t = d && T[d.k]; if (!t || typeof d.sym !== 'string' || !Array.isArray(d.p) || !d.p.length || !d.p.every(p => p && Number.isFinite(p.t) && Number.isFinite(p.v))) return false;
    if (t.pos) return d.p.length === 2 && !!d.g && Number.isFinite(d.g.tp) && Number.isFinite(d.g.sl) && (d.k === 'long' ? 1 : -1) * (d.g.tp - d.p[0].v) > 0 && (d.k === 'long' ? 1 : -1) * (d.p[0].v - d.g.sl) > 0;
    return t.free || t.n === Infinity ? d.p.length >= 2 : d.p.length === t.n;
  };
  const style = d => clean(T[d.k].def, d.s);
  // Style de départ : le dernier utilisé pour cet outil, sinon celui d'origine
  const start = k => clean(T[k].def, GR.conf('def.' + k, null));

  GR.tools = { T, GROUPS, POS, alpha, okColor, valid, style, start, clean, GREY, BLUE, GREEN, RED };
})();
