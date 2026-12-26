/* Graphiques : supports et résistances H4 et H1, tracés tout seuls.
   Un niveau = un sommet ou un creux plus marqué que ses 6 voisins de chaque côté. Il n'existe qu'une fois ces 6 bougies
   finies : rien n'est deviné, en relecture non plus. Cassé par une clôture H1, il change de rôle ; retraversé, il disparaît. */
(() => {
  'use strict';
  const { data, emit } = GR, DAY = 86400, H = 3600;
  const DEF = {
    h4: { on: true, c: '#f23645', w: 2, d: 0 }, h1: { on: true, c: '#2f6bff', w: 2, d: 0 },
    mode: 'lines', strong: false, lab: 'strong', d4: 60, d1: 20, n4: 6, n1: 6, z: .3, g: .6, keep: false, dup: true
  };

  /* ---------- Calcul (bougies [heure, o, h, l, c] terminées) ---------- */
  function pivots(b, n, secs) {
    const out = [];
    for (let p = n; p < b.length - n; p++) {
      let top = true, low = true; const h = b[p][2], l = b[p][3];
      for (let k = p - n; k <= p + n && (top || low); k++) { if (k === p) continue; if (k < p ? b[k][2] >= h : b[k][2] > h) top = false; if (k < p ? b[k][3] <= l : b[k][3] < l) low = false; }
      const cf = b[p + n][0] + secs; if (top) out.push({ p: h, s: 1, t: b[p][0], cf }); if (low) out.push({ p: l, s: -1, t: b[p][0], cf });
    }
    return out;
  }
  const lb = (b, t) => { let a = 0, z = b.length; while (a < z) { const m = (a + z) >> 1; if (b[m][0] < t) a = m + 1; else z = m; } return a; };
  // h1 : bougies 1 h finies ; four(liste) : les mêmes regroupées en 4 h ; now : heure jouée
  function compute(h1, four, o, now) {
    const n = h1.length; if (n < 40) return { a: 0, list: [] };
    let a = 0; for (let i = n - 14; i < n; i++) a += (h1[i][2] - h1[i][3]) / 14; const W = o.z * a;
    const alive = q => {   // vrai si le niveau tient encore : une cassure en clôture H1 change son rôle, la suivante l'efface
      let side = q.s, cut = 0; for (let i = lb(h1, q.cf); i < n; i++) { const c = h1[i][4]; if (side > 0 ? c > q.p + W : c < q.p - W) { side = -side; if (++cut === 2) return false; } } return true;
    };
    const make = (b, k, secs, days, tf) => {
      const l = pivots(b, k, secs).filter(q => q.cf <= now && now - q.t <= days * DAY && (o.keep || alive(q))).sort((x, y) => x.p - y.p), out = [];
      l.forEach(q => { const g = out[out.length - 1]; if (g && q.p - g[g.length - 1].p <= o.g * a) g.push(q); else out.push([q]); });   // au même prix : un seul niveau, touché plusieurs fois
      return out.map(g => ({ tf, v: g.reduce((s, q) => s + q.p, 0) / g.length, n: g.length, t: Math.min(...g.map(q => q.t)) }));
    };
    const A = o.h4.on ? make(four(h1).filter(x => x[0] + 4 * H <= now), o.n4, 4 * H, o.d4, 'H4') : [];
    let B = o.h1.on ? make(h1, o.n1, H, o.d1, 'H1') : []; if (o.dup) B = B.filter(x => !A.some(y => Math.abs(x.v - y.v) <= W));
    return { a, w: W, list: A.concat(B).filter(x => !o.strong || x.n > 1) };
  }
  const group4 = ft => b => { const out = []; for (const x of b) { const t = data.barStart(x[0], '4h', ft), c = out[out.length - 1]; if (c && c[0] === t) { c[2] = Math.max(c[2], x[2]); c[3] = Math.min(c[3], x[3]); c[4] = x[4]; } else out.push([t, x[1], x[2], x[3], x[4]]); } return out; };

  /* ---------- Un calcul par actif, réglages et heure finie ---------- */
  const memo = new Map();
  function get(vue, o) {
    const now = Math.floor(vue.clock() / H) * H, k = vue.sym + now + JSON.stringify([o.h4.on, o.h1.on, o.strong, o.d4, o.d1, o.n4, o.n1, o.z, o.g, o.keep, o.dup]), g = data.gen(); let m = memo.get(k);
    if (m && (m.g === g || (m.ok && GR.since(m.at) < 20000))) return m;   // les bougies finies ne changent plus : une relecture de temps en temps suffit
    const days = Math.max(o.h4.on ? o.d4 : 0, o.h1.on ? o.d1 : 0) + 4, r = data.bars(vue.ft, vue.ticker, H, now - days * DAY, now);
    m = { g, at: Date.now(), ok: !r.wait, wait: r.wait, ...(r.wait ? { a: 0, list: [] } : compute(r.list, group4(vue.ft), o, now)) };
    if (memo.size > 60) memo.clear(); memo.set(k, m); return m;
  }
  // Rien n'est demandé tant que le graphique n'a pas ses propres bougies
  const ready = vue => vue.list().length > 0 && (vue.ft ? !!GR.S.key : true);

  /* ---------- Dessin ---------- */
  function back(ctx, vue, c, B) {
    if (!ready(vue)) return; const o = c.o, m = get(vue, o), z = m.w;
    const l = [...m.list].sort((x, y) => (x.tf < y.tf ? -1 : 1) || x.n - y.n);
    l.forEach(x => {
      const s = o[x.tf.toLowerCase()], y = vue.y(x.v), x0 = Math.max(0, vue.x(x.t)), big = x.n > 1; if (!(x0 < B.width)) return;
      if (o.mode !== 'lines') { const a = vue.y(x.v + z), b = vue.y(x.v - z); if (b > 0 && a < B.height) { ctx.fillStyle = GR.tools.alpha(s.c, big ? .2 : .09); ctx.fillRect(x0, a, B.width - x0, Math.max(1, b - a)); } }
      if (o.mode === 'zones' || y < -4 || y > B.height + 4) return;
      const w = big ? s.w : Math.max(.75, s.w / 2); ctx.globalAlpha = big ? .95 : .5; ctx.strokeStyle = s.c; ctx.lineWidth = w; ctx.setLineDash(s.d === 1 ? [6, 4] : s.d === 2 ? [2, 3] : []);
      const q = w <= 1 ? Math.round(y) + .5 : Math.round(y); ctx.beginPath(); ctx.moveTo(x0, q); ctx.lineTo(B.width, q); ctx.stroke(); ctx.globalAlpha = 1;
    });
  }
  function front(ctx, vue, c) {
    const o = c.o; if (o.lab === 'none' || !ready(vue)) return; const m = get(vue, o), W = vue.w(), H0 = vue.h('candle_pane'), used = [], th = GR.draw.theme(); ctx.font = '10.5px ' + GR.draw.FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    [...m.list].filter(x => x.n > 1 || o.lab === 'all').sort((x, y) => y.n - x.n || (x.tf > y.tf ? -1 : 1)).forEach(x => {
      const y = vue.y(x.v) - (o.mode === 'zones' ? 0 : 8); if (y < 8 || y > H0 - 6 || vue.x(x.t) > W - 40 || used.some(u => Math.abs(u - y) < 13)) return; used.push(y);
      const str = x.tf + (x.n > 1 ? ' ×' + x.n : '') + '  ' + vue.f.price(vue.round(x.v)); const tw = ctx.measureText(str).width; ctx.fillStyle = th.panel; ctx.fillRect(W - 9 - tw, y - 6.5, tw + 6, 13); if (vue.labs) vue.labs.push({ x0: W - 9 - tw, x1: W, y0: y - 7, y1: y + 7 }); ctx.globalAlpha = x.n > 1 ? 1 : .75; ctx.fillStyle = o[x.tf.toLowerCase()].c; ctx.fillText(str, W - 6, y); ctx.globalAlpha = 1;
    });
  }
  GR.on('bars', () => GR.vues.forEach(v => { if (GR.ind.list().some(c => c.k === 'sr' && !c.hide)) v.paint(); }));

  const R = (l, k, x) => ({ t: 'num', l, k, ...x });
  GR.ind.register('sr', {
    n: 'S/R', full: 'Supports et résistances H4 / H1', own: true, main: true, early: true, def: DEF, back, front,
    fix(o) { const z = GR.tools.clean(DEF, o), lim = (k, a, b) => { if (!(z[k] >= a && z[k] <= b)) z[k] = DEF[k]; }; lim('d4', 1, 200); lim('d1', 1, 200); lim('n4', 2, 30); lim('n1', 2, 30); lim('z', 0, 3); lim('g', 0, 3); return z; },
    title: c => 'S/R ' + ([c.o.h4.on && 'H4', c.o.h1.on && 'H1'].filter(Boolean).join(' / ') || '(vide)'),
    note(vue, c) { if (!ready(vue)) return ''; const m = get(vue, c.o); return m.wait ? '<span class="mut">chargement…</span>' : ''; },
    tabs: [
      { name: 'Afficher', fields: [
        { t: 'line', l: 'Niveaux H4', k: 'h4.', on: 'h4.on' }, { t: 'line', l: 'Niveaux H1', k: 'h1.', on: 'h1.on' },
        { t: 'select', l: 'Tracer', k: 'mode', o: [['lines', 'Des lignes'], ['zones', 'Des zones'], ['both', 'Lignes et zones']] },
        { t: 'check', l: 'Niveaux forts seulement (touchés plusieurs fois)', k: 'strong' },
        { t: 'select', l: 'Étiquettes', k: 'lab', o: [['strong', 'Niveaux forts'], ['all', 'Tous les niveaux'], ['none', 'Aucune']] },
        { t: 'check', l: 'Ne pas répéter en H1 un niveau déjà en H4', k: 'dup' }] },
      { name: 'Calcul', fields: [
        R('Jours regardés en H4', 'd4', { min: 1, max: 200, step: 1, int: true }), R('Jours regardés en H1', 'd1', { min: 1, max: 200, step: 1, int: true }),
        R('Bougies de chaque côté, H4', 'n4', { min: 2, max: 30, step: 1, int: true }), R('Bougies de chaque côté, H1', 'n1', { min: 2, max: 30, step: 1, int: true }),
        R('Demi-largeur d’une zone (× ATR H1)', 'z', { min: 0, max: 3, step: .05 }), R('Écart pour un même niveau (× ATR H1)', 'g', { min: 0, max: 3, step: .1 }),
        { t: 'check', l: 'Garder les niveaux déjà retraversés', k: 'keep' },
        { t: 'note', l: 'Un niveau apparaît quand ses bougies suivantes sont finies. Cassé par une clôture H1, il change de rôle ; retraversé, il disparaît. Trait épais : touché plusieurs fois.' }] }]
  });
  GR.levels = { compute, pivots, get, group4, DEF };
})();
