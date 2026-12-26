/* Graphiques : indicateur Desk Key, en lecture seule. Montre ce que Desk Key cherche, analyse et aurait pris.
   La vraie Desk Key : ce que MT5 a enregistré fait foi (lu dans la base) ; dkengine.js retrouve les étapes que MT5
   n'enregistre pas. Une variante : dkengine.js seul, avec d'autres règles. Rien n'est envoyé ni écrit nulle part. */
(() => {
  'use strict';
  const { S, rpc, emit, data, dk } = GR, { PROF, hm } = dk, CANDLE = 'candle_pane', DAY = 86400;
  const DK = { rows: new Map(), since: 0, at: 0, busy: false, err: false, ver: 0 };
  const TP_REF = { UK100: '2', UK100M: 'liq' };   // objectif propre au profil, 3R pour les autres
  const fmtR = r => (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' R', virg = v => String(v).replace('.', ',');
  const NOM = { UK100: 'FTSE', UK100M: 'FTSE matin', XAUUSD: 'Or', XAUUSD3: 'Or 5R' }, nom = p => NOM[p] || p;

  // Or 5R (Desk Key 1.21, « Or 3R » en 1.20, second graphique de l'or ; objectif de chaque jour : celui envoyé par MT5) : pas recalculé ici, seulement ce que MT5 a enregistré
  const XP = { XAUUSD3: { sym: 'XAUUSD', o3: true, tend: 'h1', tp: 5, part: 50, unite: '$' } };
  const hours = (R, date) => {
    if (!R.o3) return dk.hours(R, date); const [y, m, d] = date.split('-').map(Number), o = dk.nyToUtc(y, m, d, 8, 30), r = DK.rows.get('XAUUSD3' + date), z = dk.nyToUtc(y, m, d, 12), court = r && r.fin === z;   // férié américain : tout finit plus tôt
    const tF = court ? z : dk.nyToUtc(y, m, d, 14); return { t800: o - 21600, tR: o, t930: o, t925: o - 300, t950: o, t10: o, t11: tF, t12: tF, tF, t13: court ? dk.nyToUtc(y, m, d, 12, 45) : Math.min(dk.parisToUtc(y, m, d, 22), dk.nyToUtc(y, m, d, 16, 40)) };
  };

  /* ==================== Réglages ==================== */
  const DEF = {
    c: '#e4a24a', full: 'one',
    s: { pre: true, hor: true, judas: true, sw: true, mss: true, fvg: true, fibo: true, trade: true, s2: true, refus: true, autres: true, raison: true, feu: true, txt: true },
    st: { pre: { c: '#8b94a3', w: 1, d: 1 }, hor: { c: '#787b86', w: 1, d: 2 }, judas: { c: '#ff6b4a' }, sw: { c: '#d9a400', w: 2, d: 0 }, fvg: { c: '#4c8dff' }, fibo: { c: '#9370db', w: 1, d: 2 }, entry: { c: '#ff9800', w: 2, d: 0 }, gain: { c: '#26a69a' }, perte: { c: '#ef5350' } }
  };
  // Règles modifiables d'une variante : [clé, nom, choix ou bornes, règle du FTSE matin ?]. « auto » = comme Desk Key.
  const YN = [[true, 'Oui'], [false, 'Non']], TEND = [['h4', 'H4'], ['h4d1', 'H4 et Daily d’accord'], ['h4ouh1', 'H4 ou H1, sans conflit'], ['h1eth4', 'H4 et H1 d’accord'], ['h1', 'H1 seul'], ['aucun', 'Aucun : les deux sens']];
  const RULES = [
    ['tend', 'Filtre de tendance', TEND, true], ['tp', 'Objectif (en R)', { min: .5, max: 20, step: .5 }, true],
    ['judasMin', 'Judas valable après (min)', { min: 0, max: 180, step: 5, h: true }], ['deb', 'Début des entrées (min)', { min: 0, max: 300, step: 5, h: true }],
    ['cass', 'Dernière cassure acceptée (min)', { min: 5, max: 390, step: 5, h: true }], ['finE', 'Fin des entrées (min)', { min: 5, max: 390, step: 5, h: true }], ['sort', 'Sortie (min)', { min: 30, max: 390, step: 5, h: true }],
    ['fvg', 'FVG obligatoire', YN], ['cassMin', 'Cassure minimale (% du risque)', { min: 0, max: 100, step: 1, k: 100 }], ['marge', 'Marge du stop (points, $ pour l’or)', { min: 0, max: 200, step: .5 }],
    ['part', 'Niveau d’entrée (% du Fibo)', { min: 5, max: 95, step: 1 }], ['second', 'Second trade', YN], ['adv', 'Séance avancée d’une heure', [[1, 'Toute l’année'], [2, 'Heure d’été américaine'], [0, 'Jamais']]]
  ];
  DEF.r = Object.fromEntries(RULES.map(r => [r[0], 'auto']));
  function fix(o) {
    const z = GR.tools.clean(DEF, { ...o, r: {} }); if (!['one', 'all', 'none'].includes(z.full)) z.full = 'one';
    RULES.forEach(([k, , q]) => { const v = o.r && o.r[k]; if (Array.isArray(q) ? q.some(x => x[0] === v) : Number.isFinite(v) && v >= q.min / (q.k || 1) && v <= q.max / (q.k || 1)) z.r[k] = v; }); return z;
  }
  const isVar = c => c.id !== 'dk';
  const rules = c => { const r = {}; if (isVar(c)) for (const k in c.o.r) if (c.o.r[k] !== 'auto') r[k] = c.o.r[k]; return r; };
  const ruleOf = (p, c) => { const r = rules(c), R = PROF[p] || XP[p]; if (R.o3) return R; if (!R.lr) return { ...R, ...r }; return { ...R, ...(r.tend ? { tend: r.tend === 'aucun' ? 'aucun' : R.tend } : {}), ...(r.tp ? { tp: r.tp } : {}) }; };
  function short(c) {   // ce qui change, en quelques mots
    const r = rules(c), L = { tend: v => TEND.find(x => x[0] === v)[1].split(' :')[0].replace('Aucun', 'sans tendance'), tp: v => virg(v) + 'R', judasMin: v => 'Judas +' + v, deb: v => 'début +' + v, cass: v => 'cassure +' + v, finE: v => 'fin +' + v, sort: v => 'sortie +' + v, fvg: v => v ? 'FVG' : 'sans FVG', cassMin: v => 'cassure ' + virg(+(v * 100).toFixed(1)) + ' %', marge: v => 'marge ' + virg(v), part: v => 'entrée ' + virg(v) + ' %', second: v => v ? '2e trade' : 'sans 2e trade', adv: v => ['heure normale', 'avancée', 'avancée l’été'][v] };
    return Object.keys(r).map(k => L[k](r[k]));
  }
  const title = c => { if (!isVar(c)) return 'Desk Key'; const l = short(c); return 'Variante · ' + (l.length ? l.slice(0, 3).join(', ') + (l.length > 3 ? '…' : '') : 'comme Desk Key'); };

  /* ==================== Positions ==================== */
  // Une ligne de la base, ou un jour calculé -> 0, 1 ou 2 positions (second trade de l'or). now : heure jouée.
  function deskTrades(d, now = Date.now() / 1000) {
    const out = [], x = d.out || {}, side = d.dir > 0 ? 'Achat' : 'Vente';
    if (d.profile === 'XAUPB' || !d.entry || !d.tp) return out;                 // robot or en test : à part
    const red = !!(d.feu && d.feu.c === 'rouge' && d.feu.on !== false);         // feu rouge : Desk Key ne prend pas, affiché avec un point rouge
    const ref = d.ref || TP_REF[d.profile] || (d.tp[String(d.tpR)] ? String(d.tpR) : '3');
    const s2 = d.s2 && d.s2.etat === 'rempli' ? d.s2 : null;
    const filled = d.fill && (d.etat === 'rempli' || (d.etat === 'pret' && d.mode === 'lr'));   // FTSE matin : entrée au marché, « pret » reste affiché 3 min
    const open = d.fin > now;                                                    // après la fin des entrées, un ordre n'existe plus
    const waiting = placed => red ? 'non pris' : d.calc ? 'setup prêt' : placed ? 'ordre en attente' : 'setup prêt, sans ordre';
    const add = (o, r, done) => out.push({ ...o, red, run: !done, label: o.name + ' · ' + (o.wait || (done ? fmtR(r) : 'en cours')) + (o.real ? ' · pris' : ''), color: o.wait || !done ? '#e4a24a' : r > 0 ? '#26a69a' : r < 0 ? '#ef5350' : '#d6dae1' });
    if (filled) {
      const end = s2 ? x.t1 || x[ref] : x[ref], r = s2 ? +s2.t1 : +(d.res || {})[ref], done = !!(end || d.fini) && isFinite(r);
      add({ name: side, t: d.fill, end: done ? end || d.fin : 0, e: d.entry, sl: d.sl, tp: d.tp[ref], real: !!d.pris }, r, done);
    } else if (d.etat === 'pret' && !d.fini && (open || d.pris)) add({ name: side, t: d.mss.t, end: 0, e: d.entry, sl: d.sl, tp: d.tp[ref], real: !!d.pris, wait: !d.pris && waiting(d.ordre) }, 0, false);
    if (s2) add({ name: side + ' 2', t: s2.fill, end: s2.fini ? x.s2 || d.fin : 0, e: s2.e, sl: s2.sl, tp: s2.tp, real: !!d.pris2 }, +s2.r, !!s2.fini);
    else if (d.s2 && d.s2.etat === 'pret' && d.s2.e && !d.fini && (open || d.pris2)) add({ name: side + ' 2', t: d.s2.t0, end: 0, e: d.s2.e, sl: d.s2.sl, tp: d.s2.tp, real: !!d.pris2, wait: !d.pris2 && waiting(d.ordre2) }, 0, false);
    return out;
  }

  /* ==================== Un jour ==================== */
  const sims = new Map(), hb = new Map();
  function hbars(sym, a, now) {   // bougies 1 h, lues une fois pour tous les jours affichés
    const g = data.gen(), e = Math.floor(now / 3600) * 3600; let m = hb.get(sym);
    if (!m || m.g !== g || m.e !== e || m.a > a) { m = { g, e, a: m ? Math.min(a, m.a) : a }; Object.assign(m, data.bars(true, sym, 3600, m.a, e)); hb.set(sym, m); }
    return m;
  }
  const oldest = () => (Math.floor(Date.now() / DAY / 1000) - data.HIST_DAYS) * DAY;   // première bougie 1 minute gardée par la page
  // Calcul de la page : { s, wait, old }. Un jour fini n'est calculé qu'une fois.
  function sim(p, date, R, key, now) {
    const T = hours(R, date); if (now < T.t800) return { s: null, T }; if (R.o3) return { s: null, old: true, T }; if (T.t800 < oldest()) return { s: null, old: true, T };
    const id = p + date + key, c = sims.get(id); if (c && c.fin && now >= T.t13 + 60) return c; const k = Math.floor(now / 60) + '|' + data.gen(); if (c && c.k === k) return c;
    const m = data.bars(true, R.sym, 60, T.t800 - 3600, Math.min(now, T.t13 + 7200)), h = hbars(R.sym, T.t930 - 46 * DAY, now); if (m.wait || h.wait) return { s: c ? c.s : null, wait: true, T };
    const s = dk.day(p, date, h.list.slice(dk.lb(h.list, T.t930 - 46 * DAY)), m.list, now, R), z = m.list.length ? m.list[m.list.length - 1][0] : 0;
    if (s) { s.calc = true; s.ref = R.tp > 0 ? String(R.tp) : 'liq'; }
    const r = { k, s, T, fin: now >= T.t13 + 60 && (z >= T.t13 - 120 || now > T.t13 + 3 * DAY) }; if (sims.size > 1500) sims.clear(); sims.set(id, r); return r;
  }
  const same = (a, b, e) => a === b || (a != null && b != null && Math.abs(a - b) <= e);
  function gap(a, b) {   // MT5 (a) et la page (b) : ce qui n'est pas pareil
    const l = [], e = Math.abs(a.entry || (a.pre || {}).hi || 1) * 5e-5, E = { pas_de_trade: 'pas de trade', pas_de_setup: 'pas de setup', expire: 'pas de retour à l’entrée', ignore: 'entrée trop tôt', rempli: 'trade', pret: 'setup prêt', judas: 'attend le Judas', cassure: 'attend la cassure', avant: 'avant la séance' };
    if (a.etat !== b.etat) l.push('MT5 : ' + (E[a.etat] || a.etat) + ' ; ici : ' + (E[b.etat] || b.etat)); else if (a.dir !== b.dir) l.push('sens différent');
    else if (a.entry && !same(a.entry, b.entry, e)) l.push('entrée MT5 ' + virg(a.entry) + ' ; ici ' + virg(+b.entry.toFixed(2))); else if (a.fill && !same(a.fill, b.fill, 60)) l.push('entrée MT5 à ' + hm(a.fill) + ' ; ici à ' + hm(b.fill));
    return l.join(' ');
  }
  const empty = s => /\(0 bougies\)/.test(s.info || '');   // jour férié : le marché n'a pas ouvert
  const ROW = ['dir', 'h4', 'h1', 'd1', 'raison', 'etat', 'info', 'fini', 'fin', 'entry', 'sl', 'tp', 'risk', 'fill', 'res', 'out', 's2', 'mss', 'judas'];
  // Jour complet d'une instance : ligne de MT5 et calcul réunis. Rend { s, T, R, wait, old, diff }.
  function day(vue, c, p, date, now) {
    const R = ruleOf(p, c), v = isVar(c), T0 = hours(R, date), real = v ? null : DK.rows.get(p + date), row = real && (!vue.replay || (now >= T0.t13 + 60 && (R.o3 || T0.t800 < oldest()))) && !(real.etat === 'avant' && now > T0.t930 + 300) && !empty(real) ? real : null;
    const x = sim(p, date, R, v ? JSON.stringify(rules(c)) : '', now), base = { T: T0, R, p, date, wait: !!x.wait, old: !!x.old, row: !!row };
    if (!row) { if (!x.s || empty(x.s)) return { ...base, s: null }; return { ...base, s: real && real.feu ? { ...x.s, feu: real.feu } : x.s }; }   // feu : connu avant la séance
    const s = { ...(x.s || { refus: [] }), ...row, calc: false }; delete s.ref; if (x.s) ROW.forEach(k => { s[k] = row[k]; });
    s.T = T0; s.R = R; if (s.pre) s.pre = { ...s.pre, t0: T0.t800, t1: T0.tR }; if (!s.refus) s.refus = [];
    const diff = x.s && !x.wait && (row.fini || now > T0.t13 + 300) ? gap(row, x.s) : '';
    if (diff || (x.s && row.mss && (!x.s.mss || x.s.mss.t !== row.mss.t))) ['far', 'farT', 'fvg', 'sw'].forEach(k => delete s[k]);   // les étapes calculées ne vont pas avec ce trade
    if (!s.far && s.entry && s.judas && !R.lr && !R.o3) s.far = (s.entry - s.judas.ext * R.part / 100) / (1 - R.part / 100);   // le 100 % se déduit de l'entrée
    return { ...base, s, diff };
  }
  const wd = d => new Date(d + 'T12:00Z').getUTCDay(), shift = (d, n) => { do d = dk.dateOf(Date.parse(d + 'T12:00Z') / 1000 + n * DAY); while (wd(d) === 0 || wd(d) === 6); return d; };
  // Dernière séance commencée à l'heure jouée (pré-marché compris)
  function lastDay(vue, c, p, now) {
    const R = ruleOf(p, c); let d = dk.dayOf(R, now); if (wd(d) === 0 || wd(d) === 6 || now < hours(R, d).t800) d = shift(d, -1);
    for (let i = 0; i < 8; i++) { const x = day(vue, c, p, d, now); if (x.s || x.wait) return d; d = shift(d, -1); } return dk.dayOf(R, now);
  }
  const chosen = (vue, c, p, now) => { const d = vue.dkDay; return d && now >= hours(ruleOf(p, c), d).t800 ? d : lastDay(vue, c, p, now); };

  /* ==================== Ce qui est affiché ==================== */
  const profs = vue => vue.ft ? dk.profiles(vue.ticker) : [], seenXP = p => DK.rows.size && [...DK.rows.keys()].some(k => k.startsWith(p + '2')), xp = vue => vue.ft ? Object.keys(XP).filter(p => XP[p].sym === vue.ticker && seenXP(p)) : [], every = (vue, c) => isVar(c) ? profs(vue) : [...profs(vue), ...xp(vue)], insts = () => GR.ind.list().filter(c => c.k === 'dk').map(c => GR.ind.cfg(c.id));
  let later = 0;
  function scene(vue, c) {   // jours visibles d'une instance ; le calcul est étalé pour ne jamais bloquer la page
    const L = vue.list(), n = L.length, now = vue.clock(); if (!n || !S.key) return [];
    const a = vue.timeAt(Math.max(0, Math.min(n - 1, Math.floor(vue.iAt(0))))) - DAY / 2, b = Math.min(now, vue.timeAt(Math.max(0, Math.min(n - 1, Math.ceil(vue.iAt(vue.w()))))) + vue.step), t0 = performance.now(), out = [];
    const sig = [vue.sym, Math.floor(a / 3600), Math.floor(b / 60), Math.floor(now / 60), data.gen(), DK.ver, vue.dkDay, !!vue.replay, c.id, JSON.stringify(c.o.r)].join('|'), M = vue.dkMemo || (vue.dkMemo = {}); if (M[c.id] && M[c.id].sig === sig) return M[c.id].out;
    let cut = false; if (b > a) for (const p of every(vue, c)) {
      const R = ruleOf(p, c), pick = chosen(vue, c, p, now); let d = dk.dayOf(R, b), stop = dk.dayOf(R, a); if (wd(d) === 0 || wd(d) === 6) d = shift(d, -1);
      for (let k = 0; d >= stop && k < 800; k++, d = shift(d, -1)) {
        if (performance.now() - t0 > 14) { cut = true; break; }
        const T = hours(R, d); if (T.t800 > b || ((R.o3 || T.t800 < oldest()) && (isVar(c) || !DK.rows.has(p + d)))) continue;
        const x = day(vue, c, p, d, now); if (x.s) out.push({ ...x, pick: d === pick, trades: deskTrades(x.s, now) });
      }
    }
    if (cut) { if (!later) later = setTimeout(() => { later = 0; GR.vues.forEach(v => v.paint()); }, 16); return M[c.id] ? M[c.id].out : out; }
    M[c.id] = { sig, out }; if (GR.vue === vue) emit('desk-day', vue); return out;
  }

  /* ---------- Peinture ---------- */
  const alpha = (c, a) => GR.tools.alpha(c, a), dash = d => d === 1 ? [5, 4] : d === 2 ? [2, 3] : [];
  // Largeur de la séance à l'écran : trop étroite, on garde le résumé ; étroite, on garde les traits sans les petits textes
  const wide = (x, vue) => vue.x(x.T.t13) - vue.x(x.T.tR - (x.R.lr ? 0 : 5400));
  const detail = (c, x, vue) => (c.o.full === 'all' || (c.o.full === 'one' && x.pick)) && wide(x, vue) > 80;
  function geo(vue, x) {   // heures -> pixels ; une position en cours va jusqu'à la dernière bougie
    const L = vue.list(), z = L[L.length - 1].timestamp / 1000 + vue.step - 1, s = x.s, T = x.T, X = t => vue.x(Math.min(t, 4e9)), left = t => vue.xi(vue.idx(t) - .5);
    return { X, left, Y: v => vue.y(v), z, end: t => Math.min(t, Math.max(z, T.t930)), now: Math.min(z, T.t13), s, T };
  }
  const shows = (c, t) => (/ 2$/.test(t.name) ? c.o.s.s2 : c.o.s.trade) && (!t.red || c.o.s.feu);
  function boxes(ctx, vue, c, x, g, spots) {
    x.trades.forEach(o => {
      if (!shows(c, o)) return;
      const a = g.X(o.t), w = Math.max(10, g.X(o.end || g.z) - a), e = g.Y(o.e); if (a > vue.w() || a + w < 0) return;
      [[o.tp, c.o.st.gain.c], [o.sl, c.o.st.perte.c]].forEach(([v, k]) => { const y = g.Y(v); ctx.fillStyle = alpha(k, o.wait ? .07 : .18); ctx.strokeStyle = alpha(k, .6); ctx.lineWidth = 1; ctx.setLineDash(o.wait ? [4, 3] : []); ctx.fillRect(a, Math.min(e, y), w, Math.abs(y - e)); ctx.strokeRect(a + .5, Math.min(e, y) + .5, w, Math.abs(y - e)); });
      ctx.setLineDash([]); ctx.strokeStyle = c.o.st.entry.c; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a, e); ctx.lineTo(a + w, e); ctx.stroke();
      spots.push({ x0: a, x1: a + w, y0: Math.min(g.Y(o.tp), g.Y(o.sl)), y1: Math.max(g.Y(o.tp), g.Y(o.sl)), date: x.date });
    });
  }
  // Un élément identique est déjà tracé par une instance affichée avant celle-ci
  function twice(vue, c, x, k) {
    const sig = z => JSON.stringify([z.p, z.date, k === 'hor' ? marks(z) : z.s[k]]), me = sig(x);
    for (const q of insts()) { if (q.id === c.id) return false; if (!q.hide && q.o.s[k] && scene(vue, q).some(z => z.date === x.date && z.s && detail(q, z, vue) && sig(z) === me)) return true; } return false;
  }
  function back(ctx, vue, c, B) {
    const spots = [], k = 'dkSpots', o = c.o, st = o.st; vue[k] = vue[k] || {}; vue[k][c.id] = spots; if (!vue.list().length) return;
    const seg = (s, x0, x1, y, w) => { if (!(x1 > x0) || x1 < 0 || x0 > B.width || !(y > -5 && y < B.height + 5)) return; ctx.strokeStyle = s.c; ctx.lineWidth = w || s.w; ctx.setLineDash(dash(s.d)); const q = Math.round(y) + (ctx.lineWidth % 2 ? .5 : 0); ctx.beginPath(); ctx.moveTo(Math.max(-5, x0), q); ctx.lineTo(Math.min(B.width + 5, x1), q); ctx.stroke(); ctx.setLineDash([]); };
    scene(vue, c).forEach(x => {
      const g = geo(vue, x), s = x.s, T = x.T, full = detail(c, x, vue);
      if (full) {
        const xe = g.X(T.t13);
        if (o.s.hor && !twice(vue, c, x, 'hor')) { ctx.strokeStyle = st.hor.c; ctx.lineWidth = st.hor.w; ctx.setLineDash(dash(st.hor.d)); marks(x).forEach(([t]) => { const q = Math.round(g.left(t)) + .5; if (q < 0 || q > B.width) return; ctx.beginPath(); ctx.moveTo(q, 0); ctx.lineTo(q, B.height); ctx.stroke(); }); ctx.setLineDash([]); }
        if (o.s.pre && s.pre && !twice(vue, c, x, 'pre')) { const a = g.left(s.pre.t0), b = g.left(Math.min(s.pre.t1, g.z)), y = g.Y(s.pre.hi); ctx.fillStyle = alpha(st.pre.c, .1); ctx.fillRect(a, y, Math.max(1, b - a), g.Y(s.pre.lo) - y); seg(st.pre, a, xe, y); seg(st.pre, a, xe, g.Y(s.pre.lo)); }
        if (o.s.fvg && s.fvg && !twice(vue, c, x, 'fvg')) { const y = g.Y(s.fvg.hi); ctx.fillStyle = alpha(st.fvg.c, .28); ctx.fillRect(g.X(s.fvg.t0), y, Math.max(6, g.X(g.end(s.fill || Math.max(s.fvg.t1, T.tF))) - g.X(s.fvg.t0)), Math.max(2, g.Y(s.fvg.lo) - y)); }
        if (o.s.fibo && s.far && s.judas && s.mss) { const a = g.X(s.judas.text); seg(st.fibo, a, xe, g.Y(s.judas.ext)); seg(st.fibo, a, xe, g.Y(s.far)); }
        if (o.s.sw && s.sw) seg(st.sw, g.X(s.sw.t), Math.max(g.X(s.sw.t) + 8, g.X(s.mss ? s.mss.t : g.end(T.tF))), g.Y(s.sw.p));
        if (o.s.trade && s.entry && !(s.fill && s.etat === 'rempli')) { const a = g.X(s.mss.t), b = g.X(g.end(T.tF)) + 6; seg(st.entry, a, b, g.Y(s.entry)); seg({ ...st.entry, c: st.perte.c }, a, b, g.Y(s.sl)); }
        if (o.s.s2 && s.s2 && s.s2.e && s.s2.t0 && s.s2.etat !== 'rempli') seg({ ...st.entry, d: 1, w: 1 }, g.X(s.s2.t0), g.X(g.end(T.t12)) + 6, g.Y(s.s2.e));
      }
      if (full || o.s.autres) boxes(ctx, vue, c, x, g, spots);
    });
  }
  // Repères horaires de la séance
  const marks = x => { const T = x.T, R = x.R, l = R.o3 ? [[T.t930, 'Début entrées'], [T.tF, 'Fin entrées'], [T.t13, 'Sortie']] : R.lr ? [[T.tR, 'Fin Asie'], [T.t930, 'Début entrées'], [T.tF, 'Fin entrées'], [T.t13, 'Sortie']] : [[T.t930, 'Ouverture'], ...(R.judasMin > 0 && T.t950 !== T.t10 ? [[T.t950, 'Judas valable']] : []), [T.t10, 'Début entrées'], [T.tF, 'Fin entrées'], [T.t13, 'Sortie']]; return l.filter((m, i) => i === l.length - 1 || m[0] !== l[i + 1][0]).sort((a, b) => a[0] - b[0]); };
  function front(ctx, vue, c) {
    if (!vue.list().length) return; const o = c.o, st = o.st, th = GR.draw.theme(), W = vue.w(), H = vue.h(CANDLE), used = vue.labs || (vue.labs = []), spots = (vue.dkSpots || {})[c.id] || []; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const put = (str, x, y, col, q = {}) => {   // texte lisible sur les bougies ; deux textes ne se couvrent jamais
      ctx.font = (q.b ? '600 ' : '') + (q.fs || 11) + 'px ' + GR.draw.FONT; const w = ctx.measureText(str).width + (q.dot ? 13 : 0), h = (q.fs || 11) + 4; if (q.right) x -= w; if (q.mid) x -= w / 2; if (q.in) x = Math.max(4, Math.min(W - w - 4, x)); if (x + w < 0 || x > W || y < -4 || y > H + 4 || (q.cut && x + w > W)) return null;
      const ox = x, oy = y; if (used.some(u => u.str === str && Math.abs(u.ox - x) < 3 && Math.abs(u.oy - y) < 3)) return null;   // déjà écrit par une autre variante
      for (let k = 0; k < (q.move ? 3 : 1); k++) { const r = { x0: x - 2, x1: x + w + 2, y0: y - h / 2, y1: y + h / 2, str, ox, oy }; if (!used.some(u => u.x0 < r.x1 && u.x1 > r.x0 && u.y0 < r.y1 && u.y1 > r.y0)) { used.push(r); if (q.panel) { ctx.fillStyle = th.panel; ctx.fillRect(r.x0 - 1, r.y0 - 1, r.x1 - r.x0 + 2, h + 2); } else { ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = th.bg; ctx.globalAlpha = .85; ctx.strokeText(str, x + (q.dot ? 13 : 0), y); ctx.globalAlpha = 1; } if (q.dot) { ctx.beginPath(); ctx.arc(x + 5, y, 4.5, 0, 7); ctx.fillStyle = '#ff2d3d'; ctx.fill(); } ctx.fillStyle = col; ctx.fillText(str, x + (q.dot ? 13 : 0), y); return r; } y += q.move * h; }
      return null;
    };
    const L = scene(vue, c), tagv = isVar(c) ? 'Variante · ' : '';
    L.forEach(x => {   // d'abord les résultats, puis l'analyse
      const g = geo(vue, x), full = detail(c, x, vue); if (!full && !o.s.autres) return;
      x.trades.forEach(t => { if (!shows(c, t)) return; const y = Math.min(g.Y(t.sl), g.Y(t.tp)) - 10, r = put(tagv + t.label, g.X(t.t), y, isVar(c) ? c.o.c : t.color === '#d6dae1' ? th.fg : t.color, { panel: true, dot: t.red, move: -1, b: x.pick && full }); if (r) spots.push({ ...r, date: x.date }); });
    });
    L.forEach(x => {
      const g = geo(vue, x), s = x.s, T = x.T, up = s.dir > 0, full = detail(c, x, vue), P = v => vue.f.price(v), txt = o.s.txt;
      if (!full) { if (o.s.autres && o.s.raison && !x.trades.length && s.pre && vue.x(T.t930 + DAY) - vue.x(T.t930) > 150) { const r = put(tagv + why(s, T), g.left(T.t930), g.Y(s.dir > 0 ? s.pre.lo : s.pre.hi) + (s.dir > 0 ? 10 : -10), isVar(c) ? o.c : '#8b94a3', { move: s.dir > 0 ? 1 : -1, fs: 10.5, panel: true }); if (r) spots.push({ ...r, date: x.date }); } return; }
      const xe = g.X(T.t13), lr = x.R.lr;
      if (o.s.judas && s.judas) { const a = g.X(s.judas.text || s.judas.t), y = g.Y(s.judas.ext == null ? s.L : s.judas.ext), k = up ? 1 : -1; ctx.fillStyle = st.judas.c; ctx.beginPath(); ctx.moveTo(a, y + 4 * k); ctx.lineTo(a - 5, y + 12 * k); ctx.lineTo(a + 5, y + 12 * k); ctx.fill(); if (txt) put(lr ? 'Prise de liquidité' : 'Judas', a, y + 20 * k, st.judas.c, { mid: true, move: k, b: true }); }
      if (o.s.mss && s.mss) { const a = g.X(s.mss.t), y = g.Y(s.mss.niveau); ctx.beginPath(); ctx.arc(a, y, 4, 0, 7); ctx.fillStyle = st.sw.c; ctx.fill(); ctx.strokeStyle = th.bg; ctx.lineWidth = 1; ctx.stroke(); if (txt) put(lr ? 'Cassure' : 'MSS', a + 7, y + (up ? -10 : 10), st.sw.c, { b: true, move: up ? -1 : 1 }); }
      else if (o.s.sw && s.sw && txt && !s.fini) put('Niveau à casser ' + P(s.sw.p), g.X(s.sw.t), g.Y(s.sw.p) + (up ? -9 : 9), st.sw.c, { move: up ? -1 : 1, in: true });
      if (o.s.refus) (s.refus || []).forEach(r => { if (r.p == null) return; const a = g.X(r.t), y = g.Y(r.p); ctx.strokeStyle = st.perte.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a - 4, y - 4); ctx.lineTo(a + 4, y + 4); ctx.moveTo(a + 4, y - 4); ctx.lineTo(a - 4, y + 4); ctx.stroke(); if (txt) put(r.x.split(' :')[0], a + 8, y, st.perte.c, { move: up ? -1 : 1, fs: 10.5 }); });
      if (!txt) return; const big = wide(x, vue) > 230;
      if (o.s.raison && !x.trades.length && (s.fini || s.etat === 'pas_de_trade')) put(tagv + why(s, T), g.left(T.t930) + 6, s.pre ? g.Y(up ? s.pre.lo : s.pre.hi) + (up ? 12 : -12) : 40, o.c, { b: true, move: up ? 1 : -1, in: true, panel: true });
      if (!big) return;
      if (o.s.pre && s.pre) { const n = lr ? ' Asie ' : ' pré-marché ', a = g.left(Math.min(s.pre.t1, g.z)) - 4; put('Haut' + n + P(s.pre.hi), a, g.Y(s.pre.hi) - 8, st.pre.c, { move: -1, right: true }); put('Bas' + n + P(s.pre.lo), a, g.Y(s.pre.lo) + 8, st.pre.c, { move: 1, right: true }); }
      if (o.s.trade && s.entry) { const f = s.fill && s.etat === 'rempli', b = (f ? Math.max(g.X((x.trades[0] || {}).end || g.z), g.X(s.fill) + 10) : g.X(g.end(T.tF)) + 6) + 5, tp = x.trades[0] ? x.trades[0].tp : s.tp[s.ref || TP_REF[x.p] || '3']; put((lr ? 'Entrée ' : 'Entrée ' + virg(x.R.part) + ' %  ') + P(s.entry), b, g.Y(s.entry), st.entry.c, { move: up ? 1 : -1 }); put('Stop ' + P(s.sl), b, g.Y(s.sl), st.perte.c, { move: up ? 1 : -1 }); if (f && tp) put('Objectif ' + P(tp), b, g.Y(tp), st.gain.c, { move: up ? -1 : 1 }); }
      if (o.s.fibo && s.far && s.judas && s.mss) { put('Fibo 0 %', xe - 4, g.Y(s.judas.ext) + (up ? 8 : -8), st.fibo.c, { right: true, fs: 10.5 }); put('Fibo 100 %', xe - 4, g.Y(s.far) + (up ? -8 : 8), st.fibo.c, { right: true, fs: 10.5 }); }
      if (o.s.fvg && s.fvg) put('FVG', g.X(s.fvg.t0) + 3, (g.Y(s.fvg.hi) + g.Y(s.fvg.lo)) / 2, st.fvg.c, { fs: 10 });
      if (o.s.hor) marks(x).forEach(([t, n]) => put(hm(t) + ' ' + n, g.left(t) + 4, H - 9, st.hor.c, { move: -1, fs: 10.5, cut: true }));
    });
  }
  // Pourquoi il n'y a pas de trade, en quelques mots
  function why(s, T) {
    if (s.etat === 'pas_de_trade') return 'Pas de trade : ' + s.raison; if (s.etat === 'expire') return 'Pas de retour à l’entrée avant ' + hm(T.tF); if (s.etat === 'ignore') return 'Entrée touchée avant ' + hm(T.t10) + ' : ignorée';
    if (s.etat === 'pas_de_setup') return s.info ? s.info[0].toUpperCase() + s.info.slice(1) : s.judas ? 'Judas sans cassure valable' : s.mode === 'lr' ? 'Pas de prise de liquidité' : 'Pas de Judas';
    return { avant: 'Séance pas commencée', judas: 'Attend le Judas', cassure: 'Attend la cassure', pret: 'Attend le retour à l’entrée' }[s.etat] || '';
  }

  /* ==================== Étapes, en français, pour le panneau ==================== */
  const fl = v => v > 0 ? 'haussier' : v < 0 ? 'baissier' : 'neutre';
  function steps(x, now, P) {
    if (x.R.o3) return stepsO3(x, now, P);
    const s = x.s, T = x.T, R = x.R, up = s.dir > 0, l = [], add = (st, t, txt) => l.push({ st, t: t || 0, txt }), done = s.fini || now > T.t13, lr = !!R.lr, tf = R.tend, u = R.unite, pts = v => virg(+(+v).toFixed(1)) + ' ' + u;
    const seen = [['H4', s.h4], ...(!lr && tf !== 'h4' ? [['H1', s.h1]] : []), ...(tf === 'h4d1' ? [['Daily', s.d1]] : [])].map(([n, v]) => n + ' ' + fl(v)).join(', ');
    if (lr) add(s.h4 ? 'ok' : 'info', 0, seen + (tf === 'aucun' ? ' (filtre désactivé)' : s.h4 ? ' : pas de ' + (s.h4 > 0 ? 'vente' : 'achat') : ' : les deux sens possibles'));
    else if (tf === 'aucun') add('info', 0, 'Pas de filtre de tendance : les deux sens (' + seen + ')');
    else if (s.etat === 'pas_de_trade') add('no', T.t925, seen + '. Pas de trade : ' + s.raison);
    else if (now < T.t930 && s.sure === false) add('wait', 0, seen + (s.dir ? ' : ' + (up ? 'achats' : 'ventes') + ' seulement' : ' : ' + s.raison) + ' (provisoire, fixé à ' + hm(T.t925) + ')');
    else add('ok', T.t925, seen + ' : ' + (up ? 'achats' : 'ventes') + ' seulement');
    const zone = lr ? 'Range asiatique' : 'Pré-marché';
    if (s.pre) add(now >= T.tR ? 'ok' : 'wait', T.tR, zone + ' : haut ' + P(s.pre.hi) + ', bas ' + P(s.pre.lo) + (now < T.tR ? ' (en cours)' : '')); else if (!s.fini) add('wait', 0, zone + ' : de ' + hm(T.t800) + ' à ' + hm(T.tR));
    if (s.etat === 'pas_de_trade' && !lr) return l; const side = up ? 'bas' : 'haut', loin = up ? 'plus bas' : 'plus haut', lim = lr ? T.tF : T.t11;
    if (s.judas) add('ok', s.judas.t, (lr ? 'Prise de liquidité : ' : 'Judas : ') + side + (lr ? ' du range' : ' du pré-marché') + ' pris' + (s.judas.ext != null ? ', ' + loin + ' ' + P(s.judas.ext) + (s.judas.text ? ' à ' + hm(s.judas.text) : '') : ''));
    else if (done) { add('no', lim, lr ? 'Aucun côté du range pris' : 'Pas de Judas : le ' + side + ' n’a pas été pris'); return l; }
    else { add('wait', 0, lr ? 'Attend une prise du haut ou du bas du range, à partir de ' + hm(T.t930) : tf === 'aucun' ? 'Attend une prise du haut ou du bas du pré-marché' : s.pre ? 'Attend une prise du ' + side + ' du pré-marché (' + P(up ? s.pre.lo : s.pre.hi) + ')' + (now < T.t930 ? ' à partir de ' + hm(T.t930) : ' avant ' + hm(lim)) : 'Judas : à partir de ' + hm(T.t930)); return l; }
    (s.refus || []).forEach(r => add('no', r.t, r.x));
    if (lr && s.etat === 'pas_de_trade') { add('no', s.essai && s.essai.t, 'Pas de trade : ' + s.raison); return l; }
    if (s.mss) add('ok', s.mss.t, (lr ? 'Cassure nette ' : 'Cassure (MSS) : clôture ') + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(s.mss.niveau) + ' (+' + pts(s.mss.pts) + ')' + (!lr && s.mss.fvg ? ', avec FVG' : ''));
    else if (done) { add('no', lim, 'Pas de cassure valable avant ' + hm(lim)); return l; }
    else { add('wait', 0, s.sw ? 'Attend une clôture M1 ' + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(s.sw.p) + (R.fvg ? ', avec FVG' : '') + ', avant ' + hm(lim) : 'Attend la cassure'); return l; }
    const plan = ' · stop ' + P(s.sl) + ' (' + pts(s.risk) + ')', tr = deskTrades({ ...s, feu: null }, now), t1 = tr[0];
    if (s.fill && (s.etat === 'rempli' || lr)) add('ok', s.fill, 'Entrée ' + (lr ? 'à la clôture ' : '') + P(s.entry) + plan);
    else if (s.etat === 'ignore') { add('no', s.fill, 'Entrée ' + P(s.entry) + ' touchée avant ' + hm(T.t10) + ' : ignorée'); return l; }
    else if (s.etat === 'expire' || done) { add('no', T.tF, 'Pas de retour à ' + P(s.entry) + ' avant ' + hm(T.tF)); return l; }
    else { add('wait', 0, 'Attend un retour à ' + P(s.entry) + ' (' + virg(R.part) + ' %) avant ' + hm(T.tF) + plan); return l; }
    if (t1) { const r = t1.label.split(' · ')[1], end = t1.end; add(t1.run ? 'wait' : t1.color === '#26a69a' ? 'gain' : t1.color === '#ef5350' ? 'perte' : 'ok', end, t1.run ? 'En cours : objectif ' + P(t1.tp) + ', sortie au plus tard à ' + hm(T.t13) : (end >= T.t13 - 1 ? 'Sortie à l’heure limite : ' : t1.color === '#26a69a' && Math.abs(t1.e - t1.tp) > 0 && !(s.s2 && s.s2.etat === 'rempli') ? 'Objectif ' + P(t1.tp) + ' touché : ' : s.s2 && s.s2.etat === 'rempli' ? 'Premier trade : ' : 'Stop touché : ') + r); }
    if (R.second && s.s2) { const z = s.s2; if (z.etat === 'rempli') { const t2 = tr[1]; add('ok', z.fill, 'Second trade : entrée ' + P(z.e) + ' · stop ' + P(z.sl)); if (t2) add(t2.run ? 'wait' : t2.color === '#26a69a' ? 'gain' : t2.color === '#ef5350' ? 'perte' : 'ok', t2.end, 'Second trade : ' + (t2.run ? 'en cours' : t2.label.split(' · ')[1])); } else if (z.etat === 'annule') { if (z.info) add('info', 0, z.info[0].toUpperCase() + z.info.slice(1)); } else add('wait', 0, 'Second trade : ' + ({ impulsion: 'attend un nouvel extrême', repli: 'attend un repli', cassure: 'attend la cassure de ' + P(z.sh || 0), pret: 'attend un retour à ' + P(z.e || 0) }[z.etat] || z.etat)); }
    return l;
  }
  function stepsO3(x, now, P) {
    const s = x.s, T = x.T, up = s.dir > 0, l = [], add = (st, t, txt) => l.push({ st, t: t || 0, txt }), done = s.fini || now > T.t13, t = deskTrades({ ...s, feu: null }, now)[0];
    add(s.h1 ? 'ok' : 'info', 0, 'H1 (120 bougies) ' + (s.h1 ? fl(s.h1) + ' : ' + (s.h1 > 0 ? 'achats' : 'ventes') + ' seulement' : 'sans tendance nette'));
    if (s.judas) add('ok', s.judas.t, 'Prise de liquidité' + (s.liq ? ' ' + P(s.liq.px) : '') + ', ' + (up ? 'plus bas ' : 'plus haut ') + P(s.judas.ext));
    if (s.mss) add('ok', s.mss.t, 'Cassure de ' + P(s.mss.niveau) + (s.mss.fvg ? ', avec déséquilibre' : ''));
    if (s.fill && s.etat === 'rempli') add('ok', s.fill, 'Retour à 50 % : entrée ' + P(s.entry) + ' · stop ' + P(s.sl)); else if (!done && s.etat === 'pret') add('wait', 0, 'Attend un retour à ' + P(s.entry) + ' · stop ' + P(s.sl));
    if (t && s.fill) add(t.run ? 'wait' : t.color === '#26a69a' ? 'gain' : t.color === '#ef5350' ? 'perte' : 'ok', t.end, t.run ? 'En cours : objectif ' + P(t.tp) : t.label.split(' · ')[1]);
    else if (s.info) add(done ? 'no' : 'info', 0, s.info[0].toUpperCase() + s.info.slice(1)); else if (!done && s.etat !== 'pret') add('wait', 0, s.judas ? 'Attend la cassure' : 'Attend une prise de liquidité'); return l;
  }
  const badge = (x, now) => {   // [couleur, texte] de l'état
    const s = x.s, t = deskTrades(s, now)[0]; if (t) return [t.red ? 'red' : t.run ? 'wait' : t.color === '#26a69a' ? 'gain' : t.color === '#ef5350' ? 'perte' : 'ok', (t.red ? '🔴 ' : '') + t.label];
    if (s.fini || now > x.T.t13) return ['no', { pas_de_trade: 'Pas de trade', expire: 'Pas d’entrée', ignore: 'Entrée ignorée' }[s.etat] || 'Pas de setup']; return ['wait', why(s, x.T)];
  };
  function model(vue) {   // contenu du panneau
    const now = vue.clock(), L = profs(vue), P = v => vue.f.price(v), on = insts().filter(c => !c.hide), m = { sym: vue.sym, ok: L.length > 0, key: !!S.key, off: !on.some(c => !isVar(c)), days: [], cards: [] }; if (!m.ok || !m.key || !vue.list().length) return m;
    on.forEach(c => every(vue, c).forEach(p => { const d = chosen(vue, c, p, now), x = day(vue, c, p, d, now), b = x.s ? badge(x, now) : null; m.days.push(d);
      m.cards.push({ id: c.id, v: isVar(c), c: c.o.c, name: title(c), p, date: d, wait: x.wait && !x.s, badge: b, steps: x.s ? steps(x, now, P) : [], diff: x.diff || '', feu: x.s && x.s.feu ? { red: x.s.feu.c === 'rouge' && x.s.feu.on !== false, s: x.s.feu.s, n: x.s.feu.n } : null, calc: !!x.s && !x.row && !isVar(c) && !vue.replay, row: x.row && x.old && !x.R.o3, none: !x.s && !x.wait, old: x.old, o3: !!x.R.o3, pris: !!(x.s && x.s.pris) }); }));
    m.day = m.days.slice().sort().pop() || dk.dateOf(now); m.auto = !vue.dkDay; m.far = L.every(p => far(vue, hours(PROF[p], m.day))); m.last = m.day >= lastDay(vue, on[0] || insts()[0] || GR.ind.make('dk', { id: 'dk' }), L[0], now); return m;
  }
  const far = (vue, T) => vue.step < 3600 && T.t13 < oldest();   // pas de bougies aussi loin dans cette unité
  function go(vue, n) {   // séance d'avant ou d'après
    const now = vue.clock(), c = insts().find(x => !x.hide) || insts()[0], L = profs(vue); if (!L.length || !c) return; const last = lastDay(vue, c, L[0], now); let d = chosen(vue, c, L[0], now);
    if (n === 0) d = last; else for (let i = 0; i < 12; i++) { d = shift(d, n); if (d >= last) { d = last; break; } const x = day(vue, c, L[0], d, now); if (x.s || x.wait) break; if (i === 11) return; }
    pick(vue, d === last ? null : d, true);
  }
  function pick(vue, d, see) {
    vue.dkDay = d; vue.paint(); emit('desk-day', vue); if (!see) return; const p = profs(vue)[0], c = insts()[0]; if (!p || !c) return; const T = hours(ruleOf(p, c), d || lastDay(vue, c, p, vue.clock())), a = vue.x(T.t930), b = vue.x(T.t13); if (!far(vue, T) && (a < 0 || b > vue.w())) vue.goTo((T.t930 + Math.min(T.t13, vue.clock())) / 2);
  }
  const hit = (vue, x, y) => { let r = null; const S0 = vue.dkSpots || {}; for (const k in S0) for (const s of S0[k]) if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) r = s; return r; };
  function bind(vue) {   // un clic sur le trade ou la raison d'un jour montre son analyse
    let d = null; const at = e => { const el = vue.chart && vue.dom(CANDLE); if (!el || !el.contains(e.target)) return null; const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    vue.host.addEventListener('pointerdown', e => { d = e.isPrimary && e.button === 0 && !GR.draw.G.tool && !GR.replay.state.pick ? { x: e.clientX, y: e.clientY, p: at(e) } : null; }, { capture: true, signal: vue.off.signal });
    vue.host.addEventListener('pointerup', e => { const q = d; d = null; if (!q || !q.p || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 5) return; const s = hit(vue, q.p.x, q.p.y); if (!s || GR.draw.find(vue, CANDLE, q.p.x, q.p.y)) return; setTimeout(() => pick(vue, s.date), 0); }, { capture: true, signal: vue.off.signal });
  }

  /* ==================== Lecture de la base ==================== */
  const mine = () => GR.ind.list().find(c => c.id === 'dk'), active = () => { const c = mine(); return !!c && !c.hide; };
  function draw(vue) {   // compte des positions pour le bouton, comme avant
    const bars = vue.list(); if (!vue.chart || !vue.ft || !bars.length) return;
    const first = bars[0].timestamp / 1000, last = bars[bars.length - 1].timestamp / 1000 + vue.step - 1, k = [DK.ver, first, last, active(), !!vue.replay, vue.sym].join(); if (k === vue.deskSig) return; vue.deskSig = k;
    const l = !active() || vue.replay ? [] : [...DK.rows.values()].filter(d => d.sym === vue.ticker).flatMap(d => deskTrades(d)).filter(o => (o.end || last) >= first && o.t <= last), red = l.filter(o => o.red).length;
    if (vue.deskRed !== red || vue.deskN !== l.length - red) { vue.deskRed = red; vue.deskN = l.length - red; emit('desk', vue); }
  }
  async function poll() {
    if (!active() || !S.key || DK.busy || GR.since(DK.at) < 10000 || (document.hidden && GR.since(DK.at) < 60000)) return;
    DK.busy = true; DK.at = Date.now();
    const key = S.key;
    try {
      const d = await rpc('desk_setups_since', { p_key: key, p_since: DK.since, p_days: 200 });
      if (key !== S.key) return;
      (d.rows || []).forEach(x => DK.rows.set(x.profile + x.date, { ...x.data, profile: x.profile }));
      if ((d.rows || []).length) { DK.ver++; GR.vues.forEach(v => { draw(v); v.paint(); }); emit('desk-day', GR.vue); }
      DK.since = d.now || 0;
      if (DK.err) { DK.err = false; emit('desk', GR.vue); }
    } catch (e) { DK.err = true; emit('desk', GR.vue); }
    finally { DK.busy = false; }
  }
  GR.on('quotes', () => { if (GR.vues.some(v => v.ft)) poll(); });
  GR.on('bars', () => { if (insts().some(c => !c.hide)) GR.vues.forEach(v => { if (profs(v).length) v.paint(); }); emit('desk-day', GR.vue); });
  GR.on('inds', () => { GR.vues.forEach(v => { v.dkMemo = null; draw(v); }); emit('desk', GR.vue); emit('desk-day', GR.vue); poll(); });
  GR.on('replay', () => GR.vues.forEach(v => { v.dkDay = null; v.dkMemo = null; }));
  GR.on('view', v => { if (v.dkSym !== v.sym) { v.dkSym = v.sym; v.dkDay = null; v.dkMemo = null; v.dkSpots = null; } });

  /* ==================== Indicateur ==================== */
  const ck = (k, l) => ({ t: 'check', l, k: 's.' + k }), ln = (k, l) => ({ t: 'line', l, k: 'st.' + k + '.' }), co = (k, l) => ({ t: 'color', l, k: 'st.' + k + '.c' });
  GR.ind.register('dk', {
    n: 'Desk Key', full: 'Desk Key : analyse et positions', own: true, main: true, def: DEF, fix, title, back, front, tint: c => c.o.c, only: vue => profs(vue).length > 0,
    note: (vue, c) => { const L = scene(vue, c); if (!isVar(c)) return ''; const n = L.flatMap(x => x.trades).filter(t => !t.wait).length; return n ? `<span class="mut">${n} trade${n > 1 ? 's' : ''} à l’écran</span>` : ''; },
    born(c, l) { if (c.id === 'dk') return; const free = ['#b06bff', '#00bcd4', '#e91e63', '#8bc34a', '#ff7043'].find(x => !l.some(y => y.k === 'dk' && y.o.c === x)); c.o.c = free || '#b06bff'; },
    tabs: [
      { name: 'Afficher', fields: [
        { t: 'select', l: 'Analyse complète', k: 'full', o: [['one', 'Sur un jour (celui cliqué)'], ['all', 'Sur tous les jours'], ['none', 'Jamais']] },
        ck('pre', 'Haut et bas du pré-marché (range asiatique)'), ck('judas', 'Judas, prise de liquidité'), ck('sw', 'Niveau à casser'), ck('mss', 'Cassure (MSS)'), ck('refus', 'Cassures refusées'), ck('fvg', 'FVG'), ck('fibo', 'Fibonacci 0 et 100 %'), ck('trade', 'Entrée, stop, objectif et résultat'), ck('s2', 'Second trade (or)'), ck('hor', 'Horaires de la séance'), ck('raison', 'Raison quand il n’y a pas de trade'), ck('autres', 'Résumé des autres jours'), ck('feu', 'Trades refusés par le feu rouge'), ck('txt', 'Textes')] },
      { name: 'Règles', rules: true },
      { name: 'Style', fields: [{ t: 'color', l: 'Couleur de l’indicateur', k: 'c' }, ln('pre', 'Pré-marché'), co('judas', 'Judas'), ln('sw', 'Niveau à casser et MSS'), co('fvg', 'FVG'), ln('fibo', 'Fibonacci'), ln('entry', 'Entrée'), co('gain', 'Gain'), co('perte', 'Perte et refus'), ln('hor', 'Horaires')] }]
  });
  GR.desk = { draw, poll, bind, hit, trades: deskTrades, state: DK, model, go, pick, steps, day, scene, insts, isVar, rules, ruleOf, profs, short, title, RULES, nom, active,
    toggle() { const c = mine(); if (c) GR.ind.change('dk', x => { x.hide = !x.hide; }); else GR.ind.add('dk'); },
    reset() { DK.rows.clear(); DK.since = 0; DK.at = 0; DK.ver++; sims.clear(); hb.clear(); GR.vues.forEach(v => { v.dkMemo = null; }); } };
})();
