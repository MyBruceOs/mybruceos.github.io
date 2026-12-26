/* Graphiques : indicateur Desk Key, en lecture seule. Montre ce que Desk Key cherche, analyse, refuse et prend.
   La vraie Desk Key : ce que MT5 a enregistré fait foi (lu dans la base) ; dkengine.js retrouve les étapes que MT5
   n'enregistre pas. Une variante : dkengine.js seul, avec d'autres règles. Rien n'est envoyé ni écrit nulle part. */
(() => {
  'use strict';
  const { S, rpc, emit, data, dk } = GR, { PROF, hm, hours } = dk, CANDLE = 'candle_pane', DAY = 86400, GRIS = '#8b94a3';
  // rows : lignes MT5 du compte principal ; other : trades pris sur les autres comptes ; trades : positions fermées, par numéro
  const DK = { rows: new Map(), other: new Map(), trades: new Map(), acc: new Map(), main: '', since: 0, at: 0, tSince: 0, tAt: 0, busy: false, tBusy: false, err: false, ver: 0 };
  const TP_REF = { UK100: '2', UK100M: 'liq' };   // objectif propre au profil, 3R pour les autres (5R pour Or 5R)
  const virg = v => String(v).replace('.', ','), nb = (v, n = 2) => virg(+(+v).toFixed(n)), maj = t => t ? t[0].toUpperCase() + t.slice(1) : '';
  const fmtR = r => (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' R';
  const argent = v => { const c = (data.FT.account || {}).cur || 'USD'; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('fr-FR') + ' ' + (c === 'USD' ? '$' : c === 'EUR' ? '€' : c); };
  const NOM = { UK100: 'FTSE après-midi', UK100M: 'FTSE matin', XAUUSD: 'Or (Judas)', XAUUSD3: 'Or 5R' }, nom = p => NOM[p] || p;
  const COURT = { UK100: 'Après-midi', UK100M: 'Matin', XAUUSD: 'Or (Judas)', XAUUSD3: 'Or 5R' };   // sélecteur et étiquettes, quand un actif a deux stratégies

  /* ==================== Réglages ==================== */
  const DEF = {
    c: '#e4a24a', full: 'screen',
    p: Object.fromEntries(Object.keys(PROF).map(p => [p, true])), pc: { UK100: '#2b8ae0', UK100M: '#d9508f', XAUUSD: '#2b8ae0', XAUUSD3: '#d9508f' },
    s: { pre: true, hor: true, judas: true, sw: true, mss: true, fvg: true, fibo: true, trade: true, s2: true, refus: true, rf: true, reel: true, autres: true, raison: true, feu: true, txt: true },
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
  function fix(o) {   // « one » et « all » : réglages d'avant, remplacés par « séances à l'écran »
    const z = GR.tools.clean(DEF, { ...o, r: {} }); if (!['screen', 'pick', 'none'].includes(z.full)) z.full = 'screen';
    RULES.forEach(([k, , q]) => { const v = o.r && o.r[k]; if (Array.isArray(q) ? q.some(x => x[0] === v) : Number.isFinite(v) && v >= q.min / (q.k || 1) && v <= q.max / (q.k || 1)) z.r[k] = v; }); return z;
  }
  const isVar = c => c.id !== 'dk';
  const rules = c => { const r = {}; if (isVar(c)) for (const k in c.o.r) if (c.o.r[k] !== 'auto') r[k] = c.o.r[k]; return r; };
  const ruleOf = (p, c) => { const r = rules(c), R = PROF[p]; if (R.o3) return R; if (!R.lr) return { ...R, ...r }; return { ...R, ...(r.tend ? { tend: r.tend === 'aucun' ? 'aucun' : R.tend } : {}), ...(r.tp ? { tp: r.tp } : {}) }; };
  function short(c) {   // ce qui change, en quelques mots
    const r = rules(c), L = { tend: v => TEND.find(x => x[0] === v)[1].split(' :')[0].replace('Aucun', 'sans tendance'), tp: v => virg(v) + 'R', judasMin: v => 'Judas +' + v, deb: v => 'début +' + v, cass: v => 'cassure +' + v, finE: v => 'fin +' + v, sort: v => 'sortie +' + v, fvg: v => v ? 'FVG' : 'sans FVG', cassMin: v => 'cassure ' + virg(+(v * 100).toFixed(1)) + ' %', marge: v => 'marge ' + virg(v), part: v => 'entrée ' + virg(v) + ' %', second: v => v ? '2e trade' : 'sans 2e trade', adv: v => ['heure normale', 'avancée', 'avancée l’été'][v] };
    return Object.keys(r).map(k => L[k](r[k]));
  }
  const title = c => { if (!isVar(c)) return 'Desk Key'; const l = short(c); return 'Variante · ' + (l.length ? l.slice(0, 3).join(', ') + (l.length > 3 ? '…' : '') : 'comme Desk Key'); };

  /* ---------- Stratégies de l'actif : toutes, puis celles qui sont choisies ---------- */
  const profs = vue => vue.ft ? dk.profiles(vue.ticker) : [], every = (vue, c) => profs(vue).filter(p => c.o.p[p] && !(isVar(c) && PROF[p].o3));
  const insts = () => GR.ind.list().filter(c => c.k === 'dk').map(c => GR.ind.cfg(c.id)), mine = () => GR.ind.list().find(c => c.id === 'dk'), active = () => { const c = mine(); return !!c && !c.hide; };
  const lead = vue => { const l = insts(), c = l.find(x => !x.hide && every(vue, x).length) || l.find(x => !x.hide) || l[0]; return c || GR.ind.make('dk', { id: 'dk' }); };   // instance de référence du panneau
  const tint = (c, p) => isVar(c) ? c.o.c : c.o.pc[p] || c.o.c, duo = vue => profs(vue).length > 1;
  function choice(vue) {   // sélecteur : null si l'actif n'a qu'une stratégie
    const l = profs(vue), c = mine() || insts()[0]; if (l.length < 2 || !c) return null; const on = l.filter(p => c.o.p[p]);
    return { cur: on.length === l.length ? 'all' : on.length === 1 ? on[0] : 'none', items: [['all', 'Les deux', ''], ...l.map(p => [p, COURT[p] || nom(p), tint(c, p)])] };
  }
  const choose = (vue, k) => { const l = profs(vue); GR.ind.save(GR.copy(GR.ind.list()).map(c => { if (c.k === 'dk') l.forEach(p => { c.o.p[p] = k === 'all' || k === p; }); return c; })); };

  /* ==================== Positions ==================== */
  const rouge = d => !!(d.feu && d.feu.c === 'rouge' && d.feu.on !== false);   // feu rouge : Desk Key ne prend pas, affiché avec un point rouge
  const refOf = d => d.ref || TP_REF[d.profile] || (d.tp[String(d.tpR)] ? String(d.tpR) : d.profile === 'XAUUSD3' && d.tp['5'] ? '5' : '3');
  // Une ligne de la base, ou un jour calculé -> 0, 1 ou 2 positions (second trade de l'or). now : heure jouée.
  function deskTrades(d, now = Date.now() / 1000) {
    const out = [], x = d.out || {}, side = d.dir > 0 ? 'Achat' : 'Vente';
    if (d.profile === 'XAUPB' || !d.entry || !d.tp) return out;                 // robot or en test : à part
    const red = rouge(d), ref = refOf(d), s2 = d.s2 && d.s2.etat === 'rempli' ? d.s2 : null;
    const filled = d.fill && (d.etat === 'rempli' || (d.etat === 'pret' && d.mode === 'lr'));   // FTSE matin : entrée au marché, « pret » reste affiché 3 min
    const open = d.fin > now;                                                    // après la fin des entrées, un ordre n'existe plus
    const waiting = placed => red ? 'non pris' : d.calc ? 'setup prêt' : placed ? 'ordre en attente' : 'setup prêt, sans ordre';
    const add = (o, r, done) => out.push({ ...o, ref, r: done ? r : null, red, run: !done, label: o.name + ' · ' + (o.wait || (done ? fmtR(r) : 'en cours')) + (o.real ? ' · pris' : ''), color: o.wait || !done ? '#e4a24a' : r > 0 ? '#26a69a' : r < 0 ? '#ef5350' : '#d6dae1' });
    if (filled) {
      const end = s2 ? x.t1 || x[ref] : x[ref], r = s2 ? +s2.t1 : +(d.res || {})[ref], done = !!(end || d.fini) && isFinite(r);
      add({ name: side, t: d.fill, end: done ? end || d.fin : 0, e: d.entry, sl: d.sl, tp: d.tp[ref], real: !!d.pris }, r, done);
    } else if (d.etat === 'pret' && !d.fini && (open || d.pris)) add({ name: side, t: d.mss.t, end: 0, e: d.entry, sl: d.sl, tp: d.tp[ref], real: !!d.pris, wait: !d.pris && waiting(d.ordre) }, 0, false);
    if (s2) add({ name: side + ' 2', t: s2.fill, end: s2.fini ? x.s2 || d.fin : 0, e: s2.e, sl: s2.sl, tp: s2.tp, real: !!d.pris2 }, +s2.r, !!s2.fini);
    else if (d.s2 && d.s2.etat === 'pret' && d.s2.e && !d.fini && (open || d.pris2)) add({ name: side + ' 2', t: d.s2.t0, end: 0, e: d.s2.e, sl: d.s2.sl, tp: d.s2.tp, real: !!d.pris2, wait: !d.pris2 && waiting(d.ordre2) }, 0, false);
    return out;
  }
  // Trades vraiment pris ce jour-là, tous comptes : vraie entrée, vraie sortie, résultat comme dans le Journal
  function taken(p, date, now, replay) {
    const k = p + date, main = DK.rows.get(k), out = [], put = (d, acc) => ['pris', 'pris2'].forEach(n => {
      const q = d && d[n]; if (!q || out.some(o => o.id === String(q.id))) return; const t = DK.trades.get(String(q.id)); if (t ? t.to > now : replay) return;
      const fin = !!t && t.tc <= now, e = t ? +t.pi : +q.px, sl = t && t.sl > 0 ? +t.sl : n === 'pris' ? d.sl : (d.s2 || {}).sl, dir = t ? t.dir : d.dir, risk = Math.abs(e - sl);
      out.push({ id: String(q.id), acc: String(acc || ''), two: n === 'pris2', dir, vol: q.vol || (t && t.vol), t: t ? t.to : d.fill || 0, e, sl, end: fin ? t.tc : 0, px: fin ? +t.px : null, r: fin && risk > 0 ? (t.px - e) * dir / risk : null, net: fin ? +t.net : null });
    });
    put(main, main && main.acc || DK.main); (DK.other.get(k) || []).forEach(o => put(o.d, o.acc)); return out;
  }
  // Setup refusé : ce qu'il aurait donné
  function shadow(rf, now) {
    if (!rf || !rf.entry || !rf.mss) return null; const ref = refOf(rf), f = !!rf.fill, r = f && rf.res ? +rf.res[ref] : null, done = f && !!(rf.out || {})[ref];
    return { name: rf.dir > 0 ? 'Achat' : 'Vente', f, t: f ? rf.fill : rf.mss.t, end: done ? rf.out[ref] : f ? 0 : rf.T.tF, e: rf.entry, sl: rf.sl, tp: rf.tp[ref], ref, r: done ? r : null, run: f ? !done : now < rf.T.tF };
  }

  /* ==================== Un jour ==================== */
  const sims = new Map(), hb = new Map(), oldest = () => data.HIST0;   // première bougie 1 minute de la base
  function hbars(sym, t, now) {   // bougies 1 h autour d'une séance, 46 jours avant compris ; lues par mois et gardées
    const W = 30 * DAY, i = Math.floor(t / W), k = sym + i, e = Math.min((i + 1) * W + DAY, Math.floor(now / 3600) * 3600), g = data.gen(); let m = hb.get(k);
    if (!m || m.e !== e || (m.g !== g && (m.wait || !m.old))) { m = { g, e, old: Date.now() / 1000 - e > 4 * DAY, ...data.bars(true, sym, 3600, i * W - 46 * DAY, e) }; if (hb.size > 60) hb.clear(); hb.set(k, m); }
    return m;
  }
  // Calcul de la page : { s, rf, wait, old }. rf : le setup refusé, avec ses niveaux. Un jour fini n'est calculé qu'une fois.
  function sim(p, date, R, key, now) {
    const T = hours(R, date); if (now < T.t800) return { s: null, T }; if (T.t800 < oldest()) return { s: null, old: true, T };
    const id = p + date + key, c = sims.get(id); if (c && c.fin && now >= T.t13 + 60) return c; const k = Math.floor(now / 60) + '|' + data.gen(); if (c && c.k === k) return c;
    const m = data.bars(true, R.sym, 60, R.o3 ? T.t930 - 6 * DAY : T.t800 - 3600, Math.min(now, T.t13 + 7200)), h = hbars(R.sym, T.t930, now); if (m.wait || h.wait) return { s: c ? c.s : null, rf: c ? c.rf : null, wait: true, T };
    const H = h.list.slice(dk.lb(h.list, T.t930 - 46 * DAY), dk.lb(h.list, now - 3599)), s = dk.day(p, date, H, m.list, now, R), z = m.list.length ? m.list[m.list.length - 1][0] : 0, rf = s && !empty(s) ? dk.refused(s, H, m.list, now, R) : null;
    [s, rf].forEach(x => { if (x) { x.calc = true; x.ref = R.tp > 0 ? String(R.tp) : 'liq'; } });
    const r = { k, s, rf, T, fin: now >= T.t13 + 60 && (z >= T.t13 - 120 || now > T.t13 + 3 * DAY) }; if (sims.size > 1500) sims.clear(); sims.set(id, r); return r;
  }
  const same = (a, b, e) => a === b || (a != null && b != null && Math.abs(a - b) <= e);
  function gap(a, b) {   // MT5 (a) et la page (b) : ce qui n'est pas pareil
    const l = [], e = Math.abs(a.entry || (a.pre || {}).hi || 1) * 5e-5, E = { pas_de_trade: 'pas de trade', pas_de_setup: 'pas de setup', expire: 'pas de retour à l’entrée', ignore: 'entrée trop tôt', rempli: 'trade', pret: 'setup prêt', judas: 'attend le Judas', cassure: 'attend la cassure', avant: 'avant la séance' };
    if (a.etat !== b.etat) l.push('MT5 : ' + (E[a.etat] || a.etat) + ' ; ici : ' + (E[b.etat] || b.etat)); else if (a.dir !== b.dir && a.etat !== 'pas_de_setup') l.push('sens différent');
    else if (a.entry && !same(a.entry, b.entry, e)) l.push('entrée MT5 ' + virg(a.entry) + ' ; ici ' + virg(+b.entry.toFixed(2))); else if (a.fill && !same(a.fill, b.fill, 60)) l.push('entrée MT5 à ' + hm(a.fill) + ' ; ici à ' + hm(b.fill));
    else if (a.mode === 'o3' && a.etat === 'pas_de_trade' && a.info !== b.info) l.push('MT5 : ' + a.info + ' ; ici : ' + (b.info || 'autre setup'));
    return l.join(' ');
  }
  const empty = s => !!s.vide || /\(0 bougies\)|^pas de bougies/.test(s.info || '');   // jour férié : le marché n'a pas ouvert
  const ROW = ['dir', 'h4', 'h1', 'd1', 'raison', 'etat', 'info', 'fini', 'fin', 'entry', 'sl', 'tp', 'risk', 'fill', 'res', 'out', 's2', 'mss', 'judas', 'lr', 'liq'];
  // Jour complet d'une instance : ligne de MT5 et calcul réunis. Rend { s, rf, real, T, R, wait, old, diff }. lite : sans calcul.
  function day(vue, c, p, date, now, lite) {
    const R = ruleOf(p, c), v = isVar(c), T = hours(R, date), mt5 = v ? null : DK.rows.get(p + date), row = mt5 && (!vue.replay || now >= T.t13 + 60) && !(mt5.etat === 'avant' && now > T.t930 + 300) && !empty(mt5) ? mt5 : null;
    const x = lite ? { s: null } : sim(p, date, R, v ? JSON.stringify(rules(c)) : '', now), real = v ? [] : taken(p, date, now, !!vue.replay), base = { T, R, p, date, wait: !!x.wait, old: !!x.old, row: !!row, real, rf: null };
    const mark = s => { const z = { ...s }; delete z.pris; delete z.pris2; real.forEach(r => { z[r.two ? 'pris2' : 'pris'] = r; }); return z; };
    if (!row) return !x.s || empty(x.s) ? { ...base, s: null } : { ...base, s: mark(mt5 && mt5.feu ? { ...x.s, feu: mt5.feu } : x.s), rf: x.rf };   // feu : connu avant la séance
    const s = mark({ ...(x.s || { refus: [] }), ...row, calc: false }); delete s.ref; if (x.s) ROW.forEach(k => { s[k] = row[k]; });
    s.T = T; s.R = R; if (s.pre) s.pre = { ...s.pre, t0: T.t800, t1: T.tR }; if (!s.refus) s.refus = [];
    const diff = x.s && !x.wait && (row.fini || now > T.t13 + 300) ? gap(row, x.s) : '', off = diff || (x.s && row.mss && (!x.s.mss || x.s.mss.t !== row.mss.t));
    if (off) ['far', 'farT', 'fvg', 'sw', 'retour', 'pourquoi', 'refuse'].forEach(k => delete s[k]);   // les étapes calculées ne vont pas avec ce trade
    if (R.o3 && x.s) { if (!row.t5) s.t5 = x.s.t5; s.o3 = off || !x.s.o3 ? row.o3 : { ...x.s.o3, ...row.o3 }; if (!row.liq && !off) s.liq = x.s.liq; }
    if (!s.far && s.entry && s.judas && !R.lr && !R.o3) s.far = (s.entry - s.judas.ext * R.part / 100) / (1 - R.part / 100);   // le 100 % se déduit de l'entrée
    return { ...base, s, diff, rf: off ? null : x.rf || null };
  }
  const wd = d => new Date(d + 'T12:00Z').getUTCDay(), shift = (d, n) => { do d = dk.dateOf(Date.parse(d + 'T12:00Z') / 1000 + n * DAY); while (wd(d) === 0 || wd(d) === 6); return d; };
  // Dernière séance commencée à l'heure jouée (pré-marché compris)
  function lastDay(vue, c, p, now) {
    const R = ruleOf(p, c); let d = dk.dayOf(R, now); if (wd(d) === 0 || wd(d) === 6 || now < hours(R, d).t800) d = shift(d, -1);
    for (let i = 0; i < 8; i++) { const x = day(vue, c, p, d, now); if (x.s || x.wait) return d; d = shift(d, -1); } return dk.dayOf(R, now);
  }
  // Séance regardée : celle choisie (clic, flèche, liste), sinon celle du milieu de l'écran, sinon la dernière
  const chosen = (vue, c, p, now) => { const d = vue.dkDay || vue.dkAuto; return d && now >= hours(ruleOf(p, c), d).t800 ? d : lastDay(vue, c, p, now); };
  function middle(vue) {   // null quand la dernière bougie est à l'écran
    const n = vue.list().length, b = vue.iAt(vue.w()); if (!n || (!vue.past && b >= n - 1)) return null;
    const t = vue.timeAt((Math.max(0, vue.iAt(0)) + Math.min(n - 1, b)) / 2), c = lead(vue), p = every(vue, c)[0] || profs(vue)[0], R = ruleOf(p, c), d0 = dk.dayOf(R, t); let best = null, far = Infinity;
    [wd(d0) % 6 ? d0 : null, shift(d0, -1), shift(d0, 1)].forEach(d => { if (!d) return; const T = hours(R, d), q = t < T.t930 ? T.t930 - t : t > T.t13 ? t - T.t13 : 0; if (q < far) { far = q; best = d; } }); return best;
  }
  function refocus(vue) {
    if (!vue.chart || !profs(vue).length || !vue.list().length) return; let ch = false;
    if (vue.dkDay && !vue.goal && performance.now() > (vue.dkHold || 0)) { const c = lead(vue), T = every(vue, c).concat(profs(vue)[0]).map(p => hours(ruleOf(p, c), vue.dkDay)), a = Math.min(...T.map(t => vue.x(t.t930))), b = Math.max(...T.map(t => vue.x(t.t13))); if (b < 0 || a > vue.w()) { vue.dkDay = null; ch = true; } }   // la séance choisie a quitté l'écran
    const d = middle(vue); if (d !== (vue.dkAuto || null)) { vue.dkAuto = d; ch = ch || !vue.dkDay; } if (ch) { vue.paint(); emit('desk-day', vue); }
  }

  /* ==================== Ce qui est affiché ==================== */
  let later = 0;
  function scene(vue, c) {   // jours visibles d'une instance ; le calcul est étalé pour ne jamais bloquer la page
    const L = vue.list(), n = L.length, now = vue.clock(); if (!n || !S.key) return [];
    const a = vue.timeAt(Math.max(0, Math.min(n - 1, Math.floor(vue.iAt(0))))) - DAY / 2, b = Math.min(now, vue.timeAt(Math.max(0, Math.min(n - 1, Math.ceil(vue.iAt(vue.w()))))) + vue.step), t0 = performance.now(), out = [], thin = vue.bs() / vue.step;
    const sig = [vue.sym, Math.floor(a / 3600), Math.floor(b / 60), Math.floor(now / 60), data.gen(), DK.ver, vue.dkDay, vue.dkAuto, thin, !!vue.replay, c.id, JSON.stringify([c.o.r, c.o.p])].join('|'), M = vue.dkMemo || (vue.dkMemo = {}); if (M[c.id] && M[c.id].sig === sig) return M[c.id].out;
    let cut = false; if (b > a) for (const p of every(vue, c)) {
      const R = ruleOf(p, c), pick = chosen(vue, c, p, now); let d = dk.dayOf(R, b), stop = dk.dayOf(R, a); if (wd(d) === 0 || wd(d) === 6) d = shift(d, -1);
      for (let k = 0; d >= stop && k < 800; k++, d = shift(d, -1)) {
        if (performance.now() - t0 > 14) { cut = true; break; }
        const T = hours(R, d); if (T.t800 > b) continue;
        const lite = T.t800 < oldest() || (T.t800 < now - 30 * DAY && (T.t13 - T.t930) * thin < 14);   // séance ancienne et minuscule à l'écran : seulement ce que MT5 a enregistré
        if (lite && (isVar(c) || !DK.rows.has(p + d))) continue;
        const x = day(vue, c, p, d, now, lite); if (x.s) out.push({ ...x, pick: d === pick, trades: deskTrades(x.s, now), ghost: shadow(x.rf, now) });
      }
    }
    if (cut) { if (!later) later = setTimeout(() => { later = 0; GR.vues.forEach(v => v.paint()); }, 16); return M[c.id] ? M[c.id].out : out; }
    M[c.id] = { sig, out }; if (GR.vue === vue) emit('desk-day', vue); return out;
  }

  /* ---------- Peinture ---------- */
  const alpha = (c, a) => GR.tools.alpha(c, a), dash = d => d === 1 ? [5, 4] : d === 2 ? [2, 3] : [];
  // Largeur de la séance à l'écran : trop étroite, on garde le résumé ; étroite, on garde les traits sans les petits textes
  const wide = (x, vue) => vue.x(x.T.t13) - vue.x(x.T.tR - (x.R.lr ? 0 : 5400));
  const detail = (c, x, vue) => c.o.full === 'screen' ? wide(x, vue) > 100 : c.o.full === 'pick' && x.pick && wide(x, vue) > 80;
  const greyed = (c, x) => !!(x.rf && x.ghost && c.o.s.rf && !x.trades.length);   // setup refusé, dessiné en gris
  function geo(vue, x) {   // heures -> pixels ; une position en cours va jusqu'à la dernière bougie
    const L = vue.list(), z = L[L.length - 1].timestamp / 1000 + vue.step - 1, s = x.s, T = x.T, X = t => vue.x(Math.min(t, 4e9)), left = t => vue.xi(vue.idx(t) - .5);
    return { X, left, Y: v => vue.y(v), z, end: t => Math.min(t, Math.max(z, T.t930)), now: Math.min(z, T.t13), s, T };
  }
  const shows = (c, t) => (/ 2$/.test(t.name) ? c.o.s.s2 : c.o.s.trade) && (!t.red || c.o.s.feu);
  // Couleurs d'une séance : gris pour un setup refusé ; couleur de la stratégie pour le pré-marché et les horaires quand l'actif en a deux
  function styles(vue, c, x) {
    const st = c.o.st, two = duo(vue) && !isVar(c), own = k => two && st[k].c === DEF.st[k].c ? { ...st[k], c: tint(c, x.p) } : st[k], G = greyed(c, x), g = k => G ? { ...st[k], c: GRIS, w: 1, d: 2 } : st[k];
    return { G, pre: own('pre'), hor: own('hor'), judas: st.judas, sw: g('sw'), fvg: g('fvg'), fibo: g('fibo'), entry: g('entry'), gain: G ? { c: GRIS } : st.gain, perte: G ? { c: GRIS } : st.perte };
  }
  const tail = (g, x, q) => { const t = x.trades[0], T = x.T; return t ? t.end || g.z : q.fill && x.ghost ? x.ghost.end || g.z : g.end(T.tF); };   // où s'arrêtent les lignes de niveau
  function boxes(ctx, vue, c, x, g, spots) {
    x.trades.forEach(o => {
      if (!shows(c, o)) return;
      const a = g.X(o.t), w = Math.max(10, g.X(o.end || g.z) - a), e = g.Y(o.e); if (a > vue.w() || a + w < 0) return;
      [[o.tp, c.o.st.gain.c], [o.sl, c.o.st.perte.c]].forEach(([v, k]) => { const y = g.Y(v); ctx.fillStyle = alpha(k, o.wait ? .07 : .18); ctx.strokeStyle = alpha(k, .6); ctx.lineWidth = 1; ctx.setLineDash(o.wait ? [4, 3] : []); ctx.fillRect(a, Math.min(e, y), w, Math.abs(y - e)); ctx.strokeRect(a + .5, Math.min(e, y) + .5, w, Math.abs(y - e)); });
      ctx.setLineDash([]); ctx.strokeStyle = c.o.st.entry.c; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a, e); ctx.lineTo(a + w, e); ctx.stroke();
      if (x.R.o3 && o.ref !== '3' && (x.s.tp || {})['3']) { const y = Math.round(g.Y(x.s.tp['3'])) + .5; ctx.setLineDash([2, 3]); ctx.strokeStyle = c.o.st.gain.c; ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(a + w, y); ctx.stroke(); ctx.setLineDash([]); }   // repère 3R de l'alerte
      spots.push({ x0: a, x1: a + w, y0: Math.min(g.Y(o.tp), g.Y(o.sl)), y1: Math.max(g.Y(o.tp), g.Y(o.sl)), date: x.date, p: x.p });
    });
  }
  // Un élément identique est déjà tracé par une instance affichée avant celle-ci
  function twice(vue, c, x, k) {
    const sig = z => JSON.stringify([z.p, z.date, k === 'hor' ? marks(z) : (greyed(c, z) ? z.rf : z.s)[k]]), me = sig(x);
    for (const q of insts()) { if (q.id === c.id) return false; if (!q.hide && q.o.s[k] && scene(vue, q).some(z => z.date === x.date && z.s && detail(q, z, vue) && sig(z) === me)) return true; } return false;
  }
  function back(ctx, vue, c, B) {
    const spots = [], k = 'dkSpots', o = c.o; vue[k] = vue[k] || {}; vue[k][c.id] = spots; if (!vue.list().length) return;
    const seg = (s, x0, x1, y, w) => { if (!(x1 > x0) || x1 < 0 || x0 > B.width || !(y > -5 && y < B.height + 5)) return; ctx.strokeStyle = s.c; ctx.lineWidth = w || s.w; ctx.setLineDash(dash(s.d)); const q = Math.round(y) + (ctx.lineWidth % 2 ? .5 : 0); ctx.beginPath(); ctx.moveTo(Math.max(-5, x0), q); ctx.lineTo(Math.min(B.width + 5, x1), q); ctx.stroke(); ctx.setLineDash([]); };
    scene(vue, c).forEach(x => {
      const g = geo(vue, x), s = x.s, T = x.T, full = detail(c, x, vue);
      if (full) {
        const xe = g.X(T.t13), st = styles(vue, c, x), q = st.G ? x.rf : s, pre = s.pre || q.pre, xf = Math.max(g.X(tail(g, x, q)), q.mss ? g.X(q.mss.t) + 12 : 0) + 6;
        if (o.s.hor && !twice(vue, c, x, 'hor')) { ctx.strokeStyle = alpha(st.hor.c, .75); ctx.lineWidth = st.hor.w; ctx.setLineDash(dash(st.hor.d)); marks(x).forEach(([t]) => { const u = Math.round(g.left(t)) + .5; if (u < 0 || u > B.width) return; ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u, B.height); ctx.stroke(); }); ctx.setLineDash([]); }
        if (o.s.pre && pre && !twice(vue, c, x, 'pre')) { const a = g.left(pre.t0), b = g.left(Math.min(pre.t1, g.z)), y = g.Y(pre.hi), y1 = g.Y(pre.lo); ctx.fillStyle = alpha(st.pre.c, .1); ctx.fillRect(a, y, Math.max(1, b - a), y1 - y); seg(st.pre, a, xe, y); seg(st.pre, a, xe, y1); spots.push({ x0: a, x1: b, y0: y, y1, date: x.date, p: x.p }); }
        if (o.s.judas && q.liq && q.judas) { const a = g.X(q.liq.t), y = g.Y(q.liq.px); seg({ ...st.judas, w: 1, d: 1 }, a, Math.max(a + 6, g.X(q.judas.t)), y); ctx.fillStyle = st.judas.c; ctx.beginPath(); ctx.arc(a, y, 2.5, 0, 7); ctx.fill(); }
        if (o.s.fvg && q.fvg && !twice(vue, c, x, 'fvg')) { const y = g.Y(q.fvg.hi); ctx.fillStyle = alpha(st.fvg.c, .28); ctx.fillRect(g.X(q.fvg.t0), y, Math.max(6, g.X(g.end(q.fill || Math.max(q.fvg.t1, T.tF))) - g.X(q.fvg.t0)), Math.max(2, g.Y(q.fvg.lo) - y)); }
        if (o.s.fibo && q.far && q.judas && q.mss) {
          const a = g.X(q.judas.text || q.judas.t), y0 = g.Y(q.judas.ext), y1 = g.Y(q.far), f = q.farT || q.mss.t; seg(st.fibo, a, xf, y0); seg(st.fibo, a, xf, y1); if (!x.R.lr) seg(st.fibo, a, xf, g.Y(q.entry));
          ctx.strokeStyle = st.fibo.c; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(a, y0); ctx.lineTo(g.X(f), y1); ctx.stroke(); ctx.setLineDash([]);   // la jambe mesurée
        }
        if (o.s.sw && q.sw) seg(st.sw, g.X(q.sw.t), Math.max(g.X(q.sw.t) + 8, g.X(q.mss ? q.mss.t : g.end(T.tF))), g.Y(q.sw.p));
        if (o.s.trade && !st.G && s.entry && s.mss && !x.trades.some(t => !t.wait)) { const a = g.X(s.mss.t); seg(st.entry, a, xf, g.Y(s.entry)); seg({ ...st.entry, c: st.perte.c }, a, xf, g.Y(s.sl)); }
        if (st.G && o.s.trade) { const z = x.ghost, a = g.X(z.t), b = Math.max(a + 10, g.X(z.end || g.z)), e = g.Y(z.e), top = Math.min(g.Y(z.tp), g.Y(z.sl)), h = Math.abs(g.Y(z.tp) - g.Y(z.sl)); ctx.fillStyle = alpha(GRIS, .1); ctx.fillRect(a, top, b - a, h); ctx.strokeStyle = GRIS; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.strokeRect(a + .5, top + .5, b - a, h); ctx.beginPath(); ctx.moveTo(a, e); ctx.lineTo(b, e); ctx.stroke(); ctx.setLineDash([]); spots.push({ x0: a, x1: b, y0: top, y1: top + h, date: x.date, p: x.p }); }
        if (o.s.s2 && s.s2 && s.s2.e && s.s2.t0 && s.s2.etat !== 'rempli') seg({ ...st.entry, d: 1, w: 1 }, g.X(s.s2.t0), g.X(g.end(T.t12)) + 6, g.Y(s.s2.e));
      }
      if (full || o.s.autres) boxes(ctx, vue, c, x, g, spots);
    });
  }
  // Repères horaires de la séance
  const marks = x => { const T = x.T, R = x.R, l = R.o3 ? [[T.t930, 'Début entrées'], [T.tF, 'Fin entrées'], [T.t13, 'Sortie']] : R.lr ? [[T.tR, 'Fin Asie'], [T.t930, 'Début entrées'], [T.tF, 'Fin entrées'], [T.t13, 'Sortie']] : [[T.t930, 'Ouverture'], ...(R.judasMin > 0 && T.t950 !== T.t10 ? [[T.t950, 'Judas valable']] : []), [T.t10, 'Début entrées'], [T.tF, 'Fin entrées'], [T.t13, 'Sortie']]; return l.filter((m, i) => i === l.length - 1 || m[0] !== l[i + 1][0]).sort((a, b) => a[0] - b[0]); };
  function front(ctx, vue, c) {
    if (!vue.list().length) return; const o = c.o, th = GR.draw.theme(), W = vue.w(), H = vue.h(CANDLE), used = vue.labs || (vue.labs = []), spots = (vue.dkSpots || {})[c.id] || []; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const put = (str, x, y, col, q = {}) => {   // texte lisible sur les bougies ; deux textes ne se couvrent jamais. chip : carré de la stratégie, dot : feu rouge
      const pad = (q.chip ? 13 : 0) + (q.dot ? 13 : 0); ctx.font = (q.b ? '600 ' : '') + (q.fs || 11) + 'px ' + GR.draw.FONT; const w = ctx.measureText(str).width + pad, h = (q.fs || 11) + 4; if (q.right) x -= w; if (q.mid) x -= w / 2; if (q.in) x = Math.max(4, Math.min(W - w - 4, x)); if (x + w < 0 || x > W || y < -4 || y > H + 4 || (q.cut && (x < 0 || x + w > W))) return null;
      const ox = x, oy = y; if (used.some(u => u.str === str && Math.abs(u.ox - x) < 3 && Math.abs(u.oy - y) < 3)) return null;   // déjà écrit par une autre variante
      const n = q.move ? q.tries || 3 : 1; for (let k = 0; k < (q.both ? 2 * n : n); k++) {   // both : si la place manque d'un côté, l'autre
        if (k) y = oy + (k < n ? k : n - k - 1) * q.move * h;
        const r = { x0: x - 2, x1: x + w + 2, y0: y - h / 2, y1: y + h / 2, str, ox, oy }; if ((q.both && (y < 6 || y > H - 8)) || used.some(u => u.x0 < r.x1 && u.x1 > r.x0 && u.y0 < r.y1 && u.y1 > r.y0)) continue;
        used.push(r); if (q.panel) { ctx.fillStyle = th.panel; ctx.fillRect(r.x0 - 1, r.y0 - 1, r.x1 - r.x0 + 2, h + 2); } else { ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = th.bg; ctx.globalAlpha = .85; ctx.strokeText(str, x + pad, y); ctx.globalAlpha = 1; }
        let i = x; if (q.chip) { ctx.fillStyle = q.chip; ctx.fillRect(i, y - 4.5, 9, 9); i += 13; } if (q.dot) { ctx.beginPath(); ctx.arc(i + 5, y, 4.5, 0, 7); ctx.fillStyle = '#ff2d3d'; ctx.fill(); }
        ctx.fillStyle = col; ctx.fillText(str, x + pad, y); return r;
      }
      return null;
    };
    const L = scene(vue, c), tagv = isVar(c) ? 'Variante · ' : '', two = duo(vue), tag = x => tagv + (two ? (COURT[x.p] || nom(x.p)) + ' · ' : ''), chip = x => two && !isVar(c) ? tint(c, x.p) : null, P = v => vue.f.price(v);
    const base = (x, up) => { const q = x.s.pre || (x.rf && x.rf.pre), j = x.s.judas || (x.rf && x.rf.judas); if (q) return up ? q.lo : q.hi; if (j && j.ext != null) return j.ext; const b = vue.list()[Math.max(0, Math.min(vue.list().length - 1, vue.idx(x.T.t930)))]; return up ? b.low : b.high; };   // hauteur des raisons
    L.forEach(x => {   // d'abord les résultats, puis l'analyse
      const g = geo(vue, x), full = detail(c, x, vue); if (!full && !o.s.autres) return;
      x.trades.forEach(t => { if (!shows(c, t)) return; const y = Math.min(g.Y(t.sl), g.Y(t.tp)) - 10, r = put(tag(x) + t.label, g.X(t.t), y, isVar(c) ? c.o.c : t.color === '#d6dae1' ? th.fg : t.color, { panel: true, dot: t.red, chip: chip(x), move: -1, both: true, tries: 4, b: x.pick && full }); if (r) spots.push({ ...r, date: x.date, p: x.p }); });
      if (o.s.reel) x.real.forEach(t => {   // trade réel : entrée, sortie, résultat du compte
        if (!t.t) return; const a = g.X(t.t), e = g.Y(t.e), b = t.end ? g.X(t.end) : g.X(g.z), y = t.end ? g.Y(t.px) : e; if (b < -20 || a > W + 20) return; const k = t.dir > 0 ? 1 : -1, small = !full && b - a < 6;
        ctx.strokeStyle = th.bg; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a, e); ctx.lineTo(b, y); ctx.stroke(); ctx.strokeStyle = th.fg; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(a, e); ctx.lineTo(b, y); ctx.stroke(); ctx.setLineDash([]);
        const f = small ? 3.5 : 6; ctx.fillStyle = th.fg; ctx.strokeStyle = th.bg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a, e - f * k); ctx.lineTo(a - f, e + f * .8 * k); ctx.lineTo(a + f, e + f * .8 * k); ctx.closePath(); ctx.stroke(); ctx.fill();
        if (t.end) { ctx.beginPath(); ctx.moveTo(b, y - f); ctx.lineTo(b + f, y); ctx.lineTo(b, y + f); ctx.lineTo(b - f, y); ctx.closePath(); ctx.stroke(); ctx.fill(); }
        const txt = 'Pris' + (t.two ? ' (2e trade)' : '') + ' : ' + (t.end ? (t.r == null ? '' : fmtR(t.r) + ', ') + argent(t.net) : 'en cours'), r = put(txt, b + 9, y, t.end ? t.net > 0 ? c.o.st.gain.c : c.o.st.perte.c : th.fg, { panel: true, b: true, move: k > 0 ? 1 : -1, both: true, tries: 6 }); if (r) spots.push({ ...r, date: x.date, p: x.p }); spots.push({ x0: a - 8, x1: a + 8, y0: e - 8, y1: e + 8, date: x.date, p: x.p });
      });
    });
    L.forEach(x => {
      const g = geo(vue, x), s = x.s, T = x.T, full = detail(c, x, vue), txt = o.s.txt, G = greyed(c, x), q = G ? x.rf : s, up = q.dir > 0, no = !x.trades.length, note = (G ? 'Refusé : ' + x.rf.why : why(s, T)).replace('Refusé : Cassure refusée : ', 'Refusé : ').split(/, il faut| \(il faut/)[0], vis = Math.min(W, g.X(T.t13)) - Math.max(0, g.left(T.t930));
      if (!full) { if (o.s.autres && o.s.raison && no && note && vue.x(T.t930 + DAY) - vue.x(T.t930) > 150) { const r = put(tag(x) + note, g.left(T.t930), g.Y(base(x, up)) + (up ? 10 : -10), isVar(c) ? o.c : GRIS, { move: up ? 1 : -1, fs: 10.5, panel: true, chip: chip(x) }); if (r) spots.push({ ...r, date: x.date, p: x.p }); } return; }
      const st = styles(vue, c, x), lr = x.R.lr, o3 = x.R.o3, sig = (n, a, y, col, z) => { if (txt) put(n, a, y, col, z); }, big = wide(x, vue) > 230;
      if (o.s.judas && q.judas) { const a = g.X(q.judas.text || q.judas.t), y = g.Y(q.judas.ext == null ? q.L : q.judas.ext), k = up ? 1 : -1; ctx.fillStyle = st.judas.c; ctx.beginPath(); ctx.moveTo(a, y + 4 * k); ctx.lineTo(a - 5, y + 12 * k); ctx.lineTo(a + 5, y + 12 * k); ctx.fill(); sig(lr || o3 ? 'Prise de liquidité' : 'Judas', a, y + 20 * k, st.judas.c, { mid: true, move: k, b: true }); if (big && q.liq) sig((up ? 'Creux ' : 'Sommet ') + P(q.liq.px), g.X(q.liq.t), g.Y(q.liq.px) + 9 * k, st.judas.c, { move: k, fs: 10.5 }); }
      if (o.s.mss && q.mss) { const a = g.X(q.mss.t), y = g.Y(q.mss.niveau); ctx.beginPath(); ctx.arc(a, y, 4, 0, 7); ctx.fillStyle = st.sw.c; ctx.fill(); ctx.strokeStyle = th.bg; ctx.lineWidth = 1; ctx.stroke(); sig(lr ? 'Cassure' : 'MSS', a + 7, y + (up ? -10 : 10), st.sw.c, { b: true, move: up ? -1 : 1 }); }
      else if (o.s.sw && q.sw && !s.fini) sig('Niveau à casser ' + P(q.sw.p), g.X(q.sw.t), g.Y(q.sw.p) + (up ? -9 : 9), st.sw.c, { move: up ? -1 : 1, in: true });
      if (o3 && o.s.mss && q.retour) { const a = g.X(q.retour.t), y = g.Y(q.retour.p), k = up ? 1 : -1; ctx.strokeStyle = st.sw.c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a, y + 3 * k); ctx.lineTo(a - 4, y + 9 * k); ctx.lineTo(a + 4, y + 9 * k); ctx.closePath(); ctx.stroke(); if (big) sig('Retour en deux temps', a, y + 17 * k, st.sw.c, { mid: true, move: k, fs: 10.5 }); }
      if (o.s.refus) (s.refus || []).forEach(r => { if (r.p == null) return; const a = g.X(r.t), y = g.Y(r.p); ctx.strokeStyle = o.st.perte.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a - 4, y - 4); ctx.lineTo(a + 4, y + 4); ctx.moveTo(a + 4, y - 4); ctx.lineTo(a - 4, y + 4); ctx.stroke(); sig(r.x.split(' :')[0], a + 8, y, o.st.perte.c, { move: up ? -1 : 1, fs: 10.5 }); });
      if (!txt) return;
      if (o.s.raison && no && vis > 110 && (s.fini || s.etat === 'pas_de_trade') && note) { const z = G && x.ghost, r = put(tag(x) + note, z ? g.X(z.t) : g.left(T.t930) + 6, z ? Math.min(g.Y(z.tp), g.Y(z.sl)) - 10 : g.Y(base(x, up)) + (up ? 12 : -12), chip(x) ? th.fg : o.c, { b: true, move: z || !up ? -1 : 1, both: true, tries: 8, in: true, panel: true, chip: chip(x) }); if (r) spots.push({ ...r, date: x.date, p: x.p }); }
      if (!big) return; const pre = s.pre || q.pre, xf = Math.max(g.X(tail(g, x, q)), q.mss ? g.X(q.mss.t) + 12 : 0) + 6;
      if (o.s.pre && pre) { const n = lr ? ' Asie ' : ' pré-marché ', a = g.left(Math.min(pre.t1, g.z)) - 4; put('Haut' + n + P(pre.hi), a, g.Y(pre.hi) - 8, st.pre.c, { move: -1, right: true }); put('Bas' + n + P(pre.lo), a, g.Y(pre.lo) + 8, st.pre.c, { move: 1, right: true }); }
      const fib = !lr && o.s.fibo && q.far, bord = xf + 140 > W && g.X(q.mss ? q.mss.t : 0) < W - 150, lev = (n, v, col) => { if (v != null) put(n + P(v), bord ? Math.min(xf, W) - 8 : xf + 5, g.Y(v) - (bord ? 8 : 0), col, { move: v > q.entry ? -1 : 1, both: true, tries: 4, cut: true, right: bord }); };
      if (q.entry && q.mss && (o.s.trade || fib)) { const t = x.trades[0], tp = G ? x.ghost.tp : t ? t.tp : q.tp[refOf(q)], ref = G ? x.ghost.ref : t ? t.ref : refOf(q); lev('Entrée ' + (lr ? '' : virg(x.R.part) + ' %  '), q.entry, st.entry.c); if (o.s.trade) { lev('Stop ', q.sl, st.perte.c); if (tp && (t || G)) lev('Objectif ' + (ref === 'liq' ? '' : virg(ref) + 'R  '), tp, st.gain.c); if (o3 && ref !== '3' && t && !t.wait) lev('3R (alerte)  ', q.tp['3'], st.gain.c); } }
      if (o.s.fibo && q.far && q.judas && q.mss) { lev(lr ? 'Jambe, extrême ' : 'Fibo 0 %  ', q.judas.ext, st.fibo.c); lev(lr ? 'Jambe, bout ' : 'Fibo 100 %  ', q.far, st.fibo.c); }
      if (o.s.fvg && q.fvg) put('FVG', g.X(q.fvg.t0) + 3, (g.Y(q.fvg.hi) + g.Y(q.fvg.lo)) / 2, st.fvg.c, { fs: 10 });
      if (o.s.hor) marks(x).forEach(([t, n]) => put(hm(t) + ' ' + n, g.left(t) + 4, H - 9, st.hor.c, { move: -1, fs: 10.5, cut: true }));
    });
  }
  // Pourquoi il n'y a pas de trade, en quelques mots
  function why(s, T) {
    const o3 = s.mode === 'o3';
    if (s.etat === 'pas_de_trade') return o3 ? maj(s.info || s.raison) : 'Pas de trade : ' + s.raison; if (s.etat === 'expire') return 'Pas de retour à l’entrée avant ' + hm(T.tF); if (s.etat === 'ignore') return 'Entrée touchée avant ' + hm(T.t10) + ' : ignorée';
    if (s.etat === 'pas_de_setup') return s.info ? maj(s.info) : s.judas ? 'Judas sans cassure valable' : s.mode === 'lr' ? 'Pas de prise de liquidité' : 'Pas de Judas';
    return { avant: 'Séance pas commencée', judas: s.mode ? 'Attend une prise de liquidité' : 'Attend le Judas', cassure: 'Attend la cassure', pret: 'Attend le retour à l’entrée' }[s.etat] || '';
  }

  /* ==================== Liste de contrôle du panneau : condition, valeur trouvée, valeur exigée ==================== */
  const fl = v => v > 0 ? 'haussier' : v < 0 ? 'baissier' : 'neutre', sens = d => d > 0 ? 'achats' : 'ventes', ECOLE = { h4: 'H4 en tendance', h4d1: 'H4 et Daily dans le même sens', h4ouh1: 'H4 ou H1, sans conflit', h1eth4: 'H4 et H1 dans le même sens', h1: 'H1 en tendance', aucun: 'aucun filtre' };
  function steps(x, now, P) {
    const s = x.s, T = x.T, R = x.R, l = [], done = s.fini || now > T.t13, lr = !!R.lr, o3 = !!R.o3, rf = x.rf && x.ghost !== null && (x.ghost || shadow(x.rf, now)) ? x.rf : null, pts = (v, n = 2) => nb(v, n) + ' ' + R.unite;
    const add = (st, n, v = '', r = '', t = 0) => { l.push({ st, n, v, r, t: t || 0 }); return st !== 'no'; };
    const cond = (ok, ...a) => add(ok ? 'ok' : 'no', ...a), H = t => hm(t);
    // Niveaux et suite d'un setup. ghost : refusé, on dit ce qu'il aurait donné
    const niveaux = (q, ghost) => {
      const up = q.dir > 0, z = ghost ? shadow(q, now) : null, tr = ghost ? null : deskTrades({ ...q, feu: null }, now), t1 = tr && tr[0], ref = z ? z.ref : t1 ? t1.ref : refOf(q), tp = z ? z.tp : t1 ? t1.tp : q.tp[ref];
      if (q.far && q.judas) add('info', lr ? 'Jambe mesurée' : 'Fibonacci', lr ? P(q.judas.ext) + ' → ' + P(q.far) + ' (' + pts(Math.abs(q.far - q.judas.ext)) + ')' : '0 % ' + P(q.judas.ext) + ' · ' + virg(R.part) + ' % ' + P(q.entry) + ' · 100 % ' + P(q.far), lr ? '' : 'entrée à ' + virg(R.part) + ' %');
      const req = lr ? 'à la clôture de la cassure' : 'retour entre ' + H(T.t10) + ' et ' + H(T.tF), fait = q.fill && (q.etat === 'rempli' || lr || ghost);
      let go = true;
      if (q.etat === 'ignore') { add('no', 'Entrée', P(q.entry) + ' touchée trop tôt', req, q.fill); go = false; }
      else if (fait) add(ghost ? 'info' : 'ok', 'Entrée', P(q.entry), req, q.fill);
      else if (q.etat === 'expire' || done) { add('no', 'Entrée', P(q.entry) + ' pas touchée', req, T.tF); go = false; }
      else { add('wait', 'Entrée', 'attend un retour à ' + P(q.entry), req); go = false; }
      add('info', 'Stop', P(q.sl) + ' (' + pts(q.risk) + ')', lr ? 'extrême de la prise, plus une marge' : 'extrême ' + (o3 ? 'de la prise ' : 'du Judas ') + (up ? '− ' : '+ ') + pts(R.marge));
      if (o3) cond(R.frais / q.risk <= R.fraisMax, 'Frais', nb(R.frais / q.risk * 100, 1) + ' % du risque', nb(R.fraisMax * 100) + ' % au plus');
      if (tp) add('info', 'Objectif', P(tp), ref === 'liq' ? 'autre côté du range' : virg(ref) + 'R');
      if (o3 && ref !== '3' && q.tp['3'] && fait) { const hit = +(q.res || {})['3'] === 3; add(hit ? 'ok' : 'info', 'Repère 3R', P(q.tp['3']) + (hit ? ' touché' : done ? ' pas touché' : ''), 'alerte seulement', hit ? (q.out || {})['3'] : 0); }
      if (!go) return;
      if (ghost) { if (z.f) add('info', 'Aurait donné', z.r == null ? 'en cours' : fmtR(z.r), 'sortie à ' + H(T.t13) + ' au plus tard', z.end); return; }
      if (t1) { const g2 = q.s2 && q.s2.etat === 'rempli', out = t1.end >= T.t13 - 1 ? 'sortie à l’heure limite' : g2 ? 'premier trade' : t1.r > 0 ? 'objectif touché' : 'stop touché'; add(t1.run ? 'wait' : t1.r > 0 ? 'gain' : t1.r < 0 ? 'perte' : 'ok', 'Résultat de la règle', t1.run ? 'en cours' : fmtR(t1.r) + ', ' + out, 'sortie à ' + H(T.t13) + ' au plus tard', t1.end); }
      if (R.second && q.s2) { const z2 = q.s2, t2 = tr[1]; if (z2.etat === 'rempli') { add('ok', 'Second trade', 'entrée ' + P(z2.e) + ', stop ' + P(z2.sl), 'repli puis nouvelle cassure', z2.fill); if (t2) add(t2.run ? 'wait' : t2.r > 0 ? 'gain' : t2.r < 0 ? 'perte' : 'ok', 'Résultat du second', t2.run ? 'en cours' : fmtR(t2.r), '', t2.end); } else if (z2.etat === 'annule') { if (z2.info) add('info', 'Second trade', z2.info); } else add('wait', 'Second trade', { impulsion: 'attend un nouvel extrême', repli: 'attend un repli', cassure: 'attend la cassure de ' + P(z2.sh || 0), pret: 'attend un retour à ' + P(z2.e || 0) }[z2.etat] || z2.etat); }
    };
    if (o3) return listeO3(x, rf, { add, cond, niveaux, done, now, P, H, pts, l });
    if (lr) return listeLR(x, rf, { add, cond, niveaux, done, now, P, H, pts, l });
    /* ---------- US100, SP500, FTSE après-midi, or (Judas) ---------- */
    const tf = R.tend, seen = [['H4', s.h4], ...(tf !== 'h4' ? [['H1', s.h1]] : []), ...(tf === 'h4d1' ? [['Daily', s.d1]] : [])].map(([n, v]) => n + ' ' + fl(v)).join(', '), refusT = s.etat === 'pas_de_trade';
    if (tf === 'aucun') add('info', 'Tendance', seen, 'aucun filtre : les deux sens'); else if (refusT) add('no', 'Tendance', seen, ECOLE[tf], T.t925);
    else if (now < T.t930 && s.sure === false) add('wait', 'Tendance', seen + ' (provisoire)', ECOLE[tf] + ', fixé à ' + H(T.t925)); else add('ok', 'Tendance', seen + ' : ' + sens(s.dir) + ' seulement', ECOLE[tf], T.t925);
    const pre = s.pre || (rf && rf.pre), heures = H(T.t800) + ' → ' + H(T.tR); if (pre) add(now >= T.tR ? 'ok' : 'wait', 'Pré-marché', 'haut ' + P(pre.hi) + ', bas ' + P(pre.lo) + (now < T.tR ? ' (en cours)' : ''), heures); else if (!s.fini) add('wait', 'Pré-marché', '', heures);
    const judas = q => { const up = q.dir > 0, j = q.judas; add('ok', 'Judas', (up ? 'bas' : 'haut') + ' pris' + (j.ext != null ? ', extrême ' + P(j.ext) + (j.text ? ' à ' + H(j.text) : '') : ''), (up ? 'bas' : 'haut') + ' du pré-marché avant ' + H(T.t11), j.t); if (R.judasMin > 0 && j.text && !(q === s && !done && !s.mss && j.text < T.t930 + R.judasMin * 60)) cond(j.text >= T.t930 + R.judasMin * 60, 'Heure du Judas', 'extrême à ' + H(j.text), 'à partir de ' + H(T.t930 + R.judasMin * 60), j.text); };
    const mss = (q, ghost) => {
      const up = q.dir > 0, m = q.mss, min = R.cassMin * q.risk; add(ghost ? 'info' : 'ok', 'Cassure (MSS)', 'clôture ' + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(m.niveau), 'clôture M1 avant ' + H(T.t11), m.t);
      if (R.cassMin > 0) cond(m.pts >= min - .006, 'Force de la cassure', '+' + pts(m.pts), pts(min) + ' (' + nb(R.cassMin * 100) + ' % du risque)'); else add('info', 'Force de la cassure', '+' + pts(m.pts), 'pas de minimum');
      if (R.fvg) cond(m.fvg, 'FVG M1', m.fvg ? 'oui' : 'non', 'obligatoire'); else add('info', 'FVG M1', m.fvg ? 'oui' : 'non', 'pas exigé');
    };
    const suite = () => { if (!rf) return l; add('sep', 'Sans ce refus'); if (refusT && rf.judas) judas(rf); if (s.etat !== 'ignore') mss(rf, true); niveaux(rf, true); return l; };
    if (refusT) return suite(); const up = s.dir > 0, cote = up ? 'bas' : 'haut';
    if (!s.judas) { if (done) add('no', 'Judas', 'le ' + cote + ' n’a pas été pris', cote + ' du pré-marché avant ' + H(T.t11), T.t11); else add('wait', 'Judas', tf === 'aucun' ? 'attend une prise du haut ou du bas' : pre ? 'attend une prise du ' + cote + ' (' + P(up ? pre.lo : pre.hi) + ')' : '', (now < T.t930 ? 'à partir de ' + H(T.t930) + ', ' : '') + 'avant ' + H(T.t11)); return l; }
    judas(s); (s.refus || []).slice(-4).forEach(r => { const i = r.x.indexOf(' : '); add('no', i > 0 ? r.x.slice(0, i) : r.x, i > 0 ? r.x.slice(i + 3) : '', '', r.t); });
    if (!s.mss) { if (done) add('no', 'Cassure (MSS)', 'aucune valable', 'clôture M1' + (s.sw ? ' au-delà de ' + P(s.sw.p) : '') + ' avant ' + H(T.t11), T.t11); else add('wait', 'Cassure (MSS)', s.sw ? 'attend une clôture ' + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(s.sw.p) : 'attend un niveau à casser', (R.fvg ? 'avec FVG, ' : '') + 'avant ' + H(T.t11)); return suite(); }
    mss(s); niveaux(s); if (s.etat === 'ignore') suite();
    if (s.feu) add(rouge(s) ? 'no' : 'ok', 'Feu', (rouge(s) ? 'rouge' : s.feu.c === 'vert' ? 'vert' : String(s.feu.c)) + ', ' + fmtR(s.feu.s), 'bilan des ' + s.feu.n + ' derniers setups'); return l;
  }
  function listeLR(x, rf, { add, cond, niveaux, done, P, H, pts, l }) {   // FTSE matin
    const s = x.s, T = x.T, R = x.R, q = rf || s, up = q.dir > 0, pre = s.pre || q.pre, aucun = R.tend === 'aucun', k = q.lr;
    if (pre) add(done || T.tR < x.s.fin && s.etat !== 'avant' ? 'ok' : 'wait', 'Range asiatique', 'haut ' + P(pre.hi) + ', bas ' + P(pre.lo), H(T.t800) + ' → ' + H(T.tR)); else add(done ? 'no' : 'wait', 'Range asiatique', done ? s.info : '', H(T.t800) + ' → ' + H(T.tR));
    if (!pre && done) return l;
    if (!q.judas) { add('info', 'Tendance', 'H4 ' + fl(s.h4), aucun ? 'aucun filtre' : 'pas contre le trade'); add(done ? 'no' : 'wait', 'Prise de liquidité', done ? 'aucun côté pris' : 'attend une prise du haut ou du bas', 'un côté du range, de ' + H(T.t930) + ' à ' + H(T.tF), done ? T.tF : 0); return l; }
    add('ok', 'Prise de liquidité', (up ? 'bas' : 'haut') + ' pris, extrême ' + P(q.judas.ext) + ' à ' + H(q.judas.text), 'un côté du range, de ' + H(T.t930) + ' à ' + H(T.tF), q.judas.t);
    if (aucun) add('info', 'Tendance', 'H4 ' + fl(s.h4), 'aucun filtre'); else cond(s.h4 !== -q.dir, 'Tendance', 'H4 ' + fl(s.h4) + ' pour ' + (up ? 'un achat' : 'une vente'), 'H4 pas contre le trade');
    (s.refus || []).slice(-3).forEach(r => add('no', 'Cassure refusée', r.x.split(' : ')[0].replace(/^Cassure /, ''), '', r.t));
    if (!q.mss) { if (s.etat === 'pas_de_trade') add('no', 'Refus', s.raison); else add(done ? 'no' : 'wait', 'Cassure', done ? 'aucune valable' : q.sw ? 'attend une clôture ' + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(q.sw.p) : 'attend un niveau à casser', 'clôture M1 avant ' + H(T.tF), done ? T.tF : 0); return l; }
    add('ok', 'Cassure', 'clôture ' + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(q.mss.niveau), 'clôture M1 avant ' + H(T.tF), q.mss.t);
    if (k) { cond(k.nette >= R.nette - .0005, 'Force de la cassure', '+' + pts(q.mss.pts) + ' (' + nb(k.nette * 100, 1) + ' % de la jambe)', nb(R.nette * 100) + ' %, soit ' + pts(R.nette * k.leg)); cond(k.tgtR >= R.liqMin - .005, 'Liquidité en face', 'à ' + nb(k.tgtR) + 'R', nb(R.liqMin) + 'R au moins'); }
    niveaux(q, !!rf); return l;
  }
  function listeO3(x, rf, { add, cond, niveaux, done, now, P, H, pts, l }) {   // Or 5R
    const s = x.s, T = x.T, R = x.R, q = rf || s, up = q.dir > 0, z = q.o3 || {}, ann = dk.news(x.date), t5 = z.t5 != null && q.mss ? z.t5 * q.dir : s.t5, f = v => nb(Math.abs(v)), req = nb(R.t5) + ' au moins, dans le sens du trade';
    cond(!ann, 'Annonces', ann ? 'jour de ' + ann : 'aucune', 'pas de CPI, d’emploi US (NFP) ni de Fed'); if (ann && !rf) return l; if (ann) add('sep', 'Sans ce refus');
    const pente = 'H1 ' + (t5 > 0 ? 'haussière' : 'baissière') + ', force ' + f(t5);
    if (t5 == null || !isFinite(t5) || (!t5 && !x.old && x.wait)) add('info', 'Tendance', 'H1 ' + fl(s.h1), req); else if (q.mss) cond(t5 * q.dir >= R.t5 - .005, 'Tendance', pente, req); else add(Math.abs(t5) >= R.t5 ? 'ok' : done ? 'no' : 'wait', 'Tendance', pente, req);
    const h12 = 'niveau de 15 min à 12 h'; if (!q.judas) { add(done ? 'no' : 'wait', 'Prise de liquidité', done ? s.info || 'aucune utilisable' : 'attend une prise', h12); return l; }
    add('ok', 'Prise de liquidité', (up ? 'creux' : 'sommet') + (q.liq ? ' ' + P(q.liq.px) + ' de ' + H(q.liq.t) : '') + ' pris, extrême ' + P(q.judas.ext) + ' à ' + H(q.judas.text || q.judas.t), h12, q.judas.t);
    if (!q.mss) { add(done ? 'no' : 'wait', 'Cassure', done ? s.info : q.sw ? 'attend une clôture ' + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(q.sw.p) : 'attend', 'dans les 3 h'); return l; }
    add('ok', 'Cassure', 'clôture ' + (up ? 'au-dessus' : 'en dessous') + ' de ' + P(q.mss.niveau), 'dans les 3 h', q.mss.t);
    if (z.fv != null) cond(z.fv >= R.fv - .0005, 'Déséquilibre', nb(z.fv, 3) + ' ATR', nb(R.fv) + ' ATR au moins'); else cond(q.mss.fvg, 'Déséquilibre', q.mss.fvg ? 'oui' : 'non', nb(R.fv) + ' ATR au moins');
    if (z.ind != null) { const att = !done && !q.fill && !z.ind; add(z.ind ? 'ok' : att ? 'wait' : 'no', 'Retour', z.ind ? 'en deux temps' : att ? 'pas encore en deux temps' : 'direct', 'en deux temps', z.ind && q.retour ? q.retour.t : 0); }
    niveaux(q, !!rf); return l;
  }

  // Règles des deux stratégies à part, en clair (les quatre autres se lisent avec RULES)
  function fiche(p, now) {
    const R = PROF[p], T = hours(R, dk.dayOf(R, now)), H = hm; if (!R.o3 && !R.lr) return null;
    return R.lr ? [['Range asiatique', H(T.t800) + ' → ' + H(T.tR)], ['Entrées', H(T.t930) + ' → ' + H(T.tF)], ['Liquidité', 'haut ou bas du range pris'], ['Tendance', 'H4 pas contre le trade'], ['Cassure minimale', nb(R.nette * 100) + ' % de la jambe'], ['Liquidité en face', nb(R.liqMin) + 'R au moins'], ['Entrée', 'à la clôture de la cassure'], ['Stop', 'extrême + ' + nb(R.buf) + ' % du prix'], ['Objectif', 'autre côté du range'], ['Sortie', H(T.t13)]]
      : [['Entrées', H(T.t930) + ' → ' + H(T.tF)], ['Tendance H1', 'force de ' + nb(R.t5) + ' au moins', '120 bougies'], ['Liquidité', 'sommet ou creux de 15 min à 12 h'], ['Cassure', 'dans les 3 h'], ['Déséquilibre', nb(R.fv) + ' ATR au moins'], ['Retour', 'en deux temps'], ['Entrée', nb(R.part) + ' % du Fibo'], ['Stop', 'extrême ± ' + nb(R.marge) + ' $'], ['Frais', nb(R.fraisMax * 100) + ' % du risque au plus'], ['Objectif', nb(R.tp) + 'R', 'alerte à 3R'], ['Jours exclus', 'CPI, emploi US, Fed'], ['Sortie', H(T.t13)]];
  }

  /* ---------- Verdict : pris, pas pris, et pourquoi ---------- */
  const compte = a => a ? 'compte ' + a + (a === DK.main ? ' (principal)' : '') : '';
  function verdict(x, now, c, replay, P) {   // [couleur, titre, lignes]
    const s = x.s, T = x.T, v = isVar(c), l = deskTrades(s, now), t = l[0], red = rouge(s), done = s.fini || now > T.t13, z = shadow(x.rf, now), bilan = s.feu ? fmtR(s.feu.s) + ' sur ses ' + s.feu.n + ' derniers setups' : '', regle = t && !t.wait ? 'La règle donnait ' + (t.r == null ? 'un trade encore en cours' : fmtR(t.r)) + '.' : '';
    if (x.real.length) {
      const o = x.real.map(r => (r.two ? 'Second trade : ' : '') + (r.dir > 0 ? 'Achat' : 'Vente') + (r.vol ? ' de ' + virg(r.vol) + ' lot' + (r.vol >= 2 ? 's' : '') : '') + ' à ' + P(r.e) + (r.t ? ' (' + hm(r.t) + ')' : '') + (r.end ? ', sorti à ' + P(r.px) + ' (' + hm(r.end) + ') : ' + (r.r == null ? '' : fmtR(r.r) + ', ') + argent(r.net) : ', en cours') + '.'), net = x.real.reduce((a, r) => a + (r.net || 0), 0), run = x.real.some(r => !r.end), cp = [...new Set(x.real.map(r => compte(r.acc)).filter(Boolean))].join(', '), r0 = x.real[0];
      if (cp) o.push(maj(cp) + '.'); if (red) o.push('Feu rouge ce jour-là : ' + bilan + '.');
      if (s.etat === 'expire') o.push(r0.t > T.tF ? 'Ordre rempli ' + (r0.t - T.tF < 60 ? Math.round(r0.t - T.tF) + ' s' : Math.round((r0.t - T.tF) / 60) + ' min') + ' après la fin des entrées (' + hm(T.tF) + ') : la règle compte « pas de retour à l’entrée ».' : 'La règle compte « pas de retour à l’entrée » : ses bougies n’ont pas touché le niveau.'); else if (regle) o.push(regle);
      return [run ? 'wait' : net > 0 ? 'gain' : 'perte', red ? 'Pris malgré le feu rouge' : 'Pris', o];
    }
    if (t) {
      if (red && t.wait) return ['red', 'Setup prêt, feu rouge', ['Desk Key n’entre pas quand le bilan est mauvais : ' + bilan + '.']];
      if (red) return ['red', 'Non pris : feu rouge', ['Desk Key n’entre pas quand le bilan est mauvais : ' + bilan + '.', regle].filter(Boolean)];
      if (t.wait) return ['wait', maj(t.wait), ['Attend un retour à ' + P(t.e) + ' avant ' + hm(T.tF) + '.']];
      const k = t.run ? 'wait' : t.r > 0 ? 'gain' : t.r < 0 ? 'perte' : 'ok'; if (v) return [k, 'Trade de la variante', []]; if (replay) return [k, 'Trade de la règle', []];
      if (s.live) return [k, 'Valable, mais pas pris', ['Aucun ordre rempli sur tes comptes. MT5 n’enregistre pas la raison.', s.auto === false ? 'AUTO était éteint au dernier envoi du jour.' : '', s.ordre ? 'Un ordre était placé.' : '', regle].filter(Boolean)];
      return [k, 'Valable selon la règle', [x.row ? 'Séance recalculée par MT5 après coup : Desk Key ne la suivait pas en direct.' : 'Calcul de la page : MT5 n’a rien enregistré ce jour-là.']];
    }
    const eut = !z ? '' : z.f ? z.r == null ? '' : 'Il aurait donné ' + fmtR(z.r) + '.' : z.run ? '' : 'Son entrée n’aurait pas été touchée avant ' + hm(T.tF) + '.';
    if (x.rf && z) return ['no', 'Refusé par la règle', [maj(x.rf.why) + '.', eut].filter(Boolean)]; if (!done && s.etat !== 'pas_de_trade') return ['wait', why(s, T), []];
    if (s.etat === 'expire') return ['no', 'Pas d’entrée', ['Le prix n’est pas revenu à ' + P(s.entry) + ' avant ' + hm(T.tF) + '.', red ? 'Feu rouge : l’ordre n’aurait pas été placé (' + bilan + ').' : ''].filter(Boolean)];
    return ['no', s.etat === 'pas_de_trade' || s.etat === 'ignore' ? 'Refusé par la règle' : 'Pas de setup', [why(s, T).replace(/^Pas de trade : (.)/, (m, a) => a.toUpperCase()) + '.']];
  }
  const badge = (x, now) => {   // [couleur, texte] de l'état
    const s = x.s, t = deskTrades(s, now)[0], r = x.real.filter(q => q.end); if (r.length) { const n = r.reduce((a, q) => a + (q.r || 0), 0); return [n > 0 ? 'gain' : 'perte', 'Pris · ' + fmtR(n)]; }
    if (t) return [t.red ? 'red' : t.run ? 'wait' : t.r > 0 ? 'gain' : t.r < 0 ? 'perte' : 'ok', (t.red ? '🔴 ' : '') + t.label];
    if (s.fini || now > x.T.t13) return ['no', x.rf ? 'Refusé' : { pas_de_trade: 'Refusé', expire: 'Pas d’entrée', ignore: 'Refusé' }[s.etat] || 'Pas de setup']; return ['wait', 'En attente'];
  };
  const far = (vue, T) => vue.step < 3600 && T.t13 < oldest();   // pas de bougies aussi loin dans cette unité
  function model(vue) {   // contenu du panneau
    const now = vue.clock(), L = profs(vue), P = v => vue.f.price(v), on = insts().filter(c => !c.hide), m = { sym: vue.sym, ok: L.length > 0, key: !!S.key, off: !on.some(c => !isVar(c)), choix: choice(vue), days: [], cards: [], ver: DK.ver }; if (!m.ok || !m.key || !vue.list().length) return m;
    on.forEach(c => every(vue, c).forEach(p => {
      const d = chosen(vue, c, p, now), x = day(vue, c, p, d, now), s = x.s; if (s) x.ghost = shadow(x.rf, now); m.days.push(d);
      m.cards.push({ id: c.id, v: isVar(c), c: tint(c, p), name: title(c), p, date: d, wait: x.wait && !s, badge: s ? badge(x, now) : null, verdict: s ? verdict(x, now, c, !!vue.replay, P) : null, steps: s ? steps(x, now, P) : [], diff: x.diff || '', calc: !!s && !x.row && !isVar(c) && !vue.replay && now > x.T.t13 + 300, none: !s && !x.wait, old: x.old });
    }));
    const c = lead(vue), p = every(vue, c)[0] || L[0]; m.day = m.days.slice().sort().pop() || chosen(vue, c, p, now); m.far = far(vue, hours(PROF[p], m.day)); m.last = m.day >= lastDay(vue, c, p, now); m.pin = !!vue.dkDay; return m;
  }
  /* ---------- Liste des séances, à partir de ce que MT5 a enregistré ---------- */
  const TRI = [['all', 'Toutes'], ['trade', 'Avec trade'], ['pris', 'Pris'], ['refus', 'Refusées']];
  function sessions(vue, tri) {
    const c = mine() || lead(vue), on = every(vue, { ...c, id: 'dk' }), now = vue.clock(), out = [];
    DK.rows.forEach(d => {
      const p = d.profile; if (!on.includes(p) || !(wd(d.date) % 6) || empty(d)) return; const T = hours(PROF[p], d.date); if (now < T.t930 || (vue.replay && now < T.t13 + 60)) return;
      const real = taken(p, d.date, now, !!vue.replay), t = deskTrades({ ...d, pris: null }, now).find(q => !q.wait), net = real.reduce((a, r) => a + (r.r || 0), 0), refus = d.etat === 'pas_de_trade' || d.etat === 'ignore' || (d.etat === 'pas_de_setup' && /refus|sans FVG|valable avant/.test(d.info || ''));
      const k = real.length ? 'pris' : t ? 'trade' : refus ? 'refus' : 'rien'; if (tri === 'pris' ? k !== 'pris' : tri === 'trade' ? k !== 'pris' && k !== 'trade' : tri === 'refus' ? k !== 'refus' : false) return;
      const txt = real.length ? 'Pris : ' + (real.some(r => !r.end) ? 'en cours' : fmtR(net)) + (rouge(d) ? ' 🔴' : '') : t ? t.label + (t.red ? ' 🔴' : '') : d.etat === 'expire' ? 'Entrée pas touchée' : why(d, T).replace(/^(?:Pas de trade|Cassure refusée) : (.)/, (m, a) => a.toUpperCase());
      out.push({ p, date: d.date, k, txt, cls: real.length ? net > 0 ? 'gain' : net < 0 ? 'perte' : '' : t && t.r != null ? t.r > 0 ? 'gain' : t.r < 0 ? 'perte' : '' : '' });
    });
    return out.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : profs(vue).indexOf(a.p) - profs(vue).indexOf(b.p));
  }
  function go(vue, n) {   // séance d'avant ou d'après
    const now = vue.clock(), c = lead(vue), p = every(vue, c)[0] || profs(vue)[0]; if (!p) return; const last = lastDay(vue, c, p, now); let d = chosen(vue, c, p, now);
    if (n === 0) d = last; else for (let i = 0; i < 12; i++) { d = shift(d, n); if (d >= last) { d = last; break; } const x = day(vue, c, p, d, now); if (x.s || x.wait) break; if (i === 11) return; }
    pick(vue, d === last ? null : d, true, p);
  }
  function pick(vue, d, see, p) {   // see : amener la séance à l'écran ; 2 = passer en 5 minutes si elle y serait illisible
    vue.dkDay = d; vue.dkHold = performance.now() + 2500; vue.paint(); emit('desk-day', vue); if (!see) return; const c = lead(vue), q = p || every(vue, c)[0] || profs(vue)[0]; if (!q) return;
    const now = vue.clock(), T = hours(ruleOf(q, c), d || lastDay(vue, c, q, now)), a = vue.x(T.t930), b = vue.x(T.t13), mid = (T.t930 + Math.min(T.t13, now)) / 2; if (far(vue, T)) return;
    if (see === 2 && !vue.replay && (T.t13 - T.t930) / vue.step * vue.bs() < 100 && vue.step > 300) vue.setTf('5m', { at: mid }); else if (a < 0 || b > vue.w()) vue.goTo(mid);
  }
  const hit = (vue, x, y) => { let r = null; const S0 = vue.dkSpots || {}; for (const k in S0) for (const s of S0[k]) if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) r = s; return r; };
  function bind(vue) {   // un clic sur le trade, le pré-marché ou la raison d'un jour montre son analyse
    let d = null; const at = e => { const el = vue.chart && vue.dom(CANDLE); if (!el || !el.contains(e.target)) return null; const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    vue.host.addEventListener('pointerdown', e => { d = e.isPrimary && e.button === 0 && !GR.draw.G.tool && !GR.replay.state.pick ? { x: e.clientX, y: e.clientY, p: at(e) } : null; }, { capture: true, signal: vue.off.signal });
    vue.host.addEventListener('pointerup', e => { const q = d; d = null; if (!q || !q.p || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 5) return; const s = hit(vue, q.p.x, q.p.y); if (!s || GR.draw.find(vue, CANDLE, q.p.x, q.p.y)) return; setTimeout(() => pick(vue, s.date), 0); }, { capture: true, signal: vue.off.signal });
  }

  /* ==================== Lecture de la base ==================== */
  function draw(vue) {   // compte des positions pour le bouton
    const bars = vue.list(); if (!vue.chart || !vue.ft || !bars.length) return;
    const first = bars[0].timestamp / 1000, last = bars[bars.length - 1].timestamp / 1000 + vue.step - 1, c = mine(), on = c ? every(vue, c) : [], k = [DK.ver, first, last, active(), on, !!vue.replay, vue.sym].join(); if (k === vue.deskSig) return; vue.deskSig = k;
    const l = !active() || vue.replay ? [] : [...DK.rows.values()].filter(d => on.includes(d.profile)).flatMap(d => deskTrades(d)).filter(o => (o.end || last) >= first && o.t <= last), red = l.filter(o => o.red).length;
    if (vue.deskRed !== red || vue.deskN !== l.length - red) { vue.deskRed = red; vue.deskN = l.length - red; emit('desk', vue); }
  }
  const fresh = () => { DK.ver++; GR.vues.forEach(v => { draw(v); v.paint(); }); emit('desk-day', GR.vue); };
  async function poll() {
    if (!active() || !S.key || DK.busy || GR.since(DK.at) < 10000 || (document.hidden && GR.since(DK.at) < 60000)) return pollTrades();
    DK.busy = true; DK.at = Date.now();
    const key = S.key;
    try {
      const d = await rpc('desk_setups_since', { p_key: key, p_since: DK.since, p_days: 200 });
      if (key !== S.key) return;
      (d.rows || []).forEach(x => DK.rows.set(x.profile + x.date, { ...x.data, profile: x.profile, date: x.date }));
      DK.main = String(d.login || DK.main || ''); DK.since = d.now || 0; if ((d.rows || []).length) fresh();
      if (DK.err) { DK.err = false; emit('desk', GR.vue); }
    } catch (e) { DK.err = true; emit('desk', GR.vue); }
    finally { DK.busy = false; }
    pollTrades();
  }
  // Positions fermées de tous les comptes, une fois par minute, et setups pris sur les autres comptes
  async function pollTrades() {
    if (!active() || !S.key || !DK.since || DK.tBusy || document.hidden || GR.since(DK.tAt) < 60000) return; DK.tBusy = true; DK.tAt = Date.now(); const key = S.key;
    try {
      const d = await rpc('desk_trades_since', { p_key: key, p_since: DK.tSince }); if (key !== S.key) return; let ch = 0;
      (d.trades || []).forEach(({ data: t }) => { if (!t || !t.id) return; ch++; DK.trades.set(String(t.id), t); }); const now = d.now || Date.now() / 1000, span = new Map();
      DK.trades.forEach(t => { const a = String(t.acc || ''); if (!a || a === DK.main) return; const s = span.get(a) || [Infinity, 0]; span.set(a, [Math.min(s[0], t.to), Math.max(s[1], t.tc)]); });
      for (const [a, [t0, t1]] of span) {   // un compte qui ne trade plus n'est lu qu'une fois
        if (DK.acc.has(a) && t1 < now - 10 * DAY) continue; const r = await rpc('desk_setups_since', { p_key: key, p_login: a, p_since: DK.acc.get(a) || 0, p_days: Math.min(2000, Math.ceil((now - t0) / DAY) + 3) }); if (key !== S.key) return;
        (r.rows || []).forEach(x => { if (!x.data || !(x.data.pris || x.data.pris2)) return; const k = x.profile + x.date; DK.other.set(k, [...(DK.other.get(k) || []).filter(o => o.acc !== a), { acc: a, d: x.data }]); ch++; }); DK.acc.set(a, r.now || now);
      }
      DK.tSince = d.now || 0; if (ch) fresh();
    } catch (e) { /* nouvel essai à la minute suivante */ }
    finally { DK.tBusy = false; }
  }
  GR.on('quotes', () => { if (GR.vues.some(v => v.ft)) poll(); });
  GR.on('bars', () => { if (insts().some(c => !c.hide)) GR.vues.forEach(v => { if (profs(v).length) v.paint(); }); emit('desk-day', GR.vue); });
  GR.on('range', v => refocus(v || GR.vue));
  GR.on('inds', () => { GR.vues.forEach(v => { v.dkMemo = null; draw(v); }); emit('desk', GR.vue); emit('desk-day', GR.vue); poll(); });
  GR.on('replay', () => GR.vues.forEach(v => { v.dkDay = v.dkAuto = null; v.dkMemo = null; }));
  GR.on('view', v => { if (v.dkSym !== v.sym) { v.dkSym = v.sym; v.dkDay = v.dkAuto = null; v.dkMemo = null; v.dkSpots = null; } });

  /* ==================== Indicateur ==================== */
  const ck = (k, l, main) => ({ t: 'check', l, k: 's.' + k, main }), ln = (k, l) => ({ t: 'line', l, k: 'st.' + k + '.' }), co = (k, l) => ({ t: 'color', l, k: 'st.' + k + '.c' });
  GR.ind.register('dk', {
    n: 'Desk Key', full: 'Desk Key : analyse et positions', own: true, main: true, def: DEF, fix, title, back, front, tint: c => c.o.c, only: vue => profs(vue).length > 0,
    note: (vue, c) => { const L = scene(vue, c); if (!isVar(c)) return ''; const n = L.flatMap(x => x.trades).filter(t => !t.wait).length; return n ? `<span class="mut">${n} trade${n > 1 ? 's' : ''} à l’écran</span>` : ''; },
    born(c, l) { if (c.id === 'dk') return; const free = ['#b06bff', '#00bcd4', '#e91e63', '#8bc34a', '#ff7043'].find(x => !l.some(y => y.k === 'dk' && y.o.c === x)); c.o.c = free || '#b06bff'; },
    // main : réglage de la vraie Desk Key seulement, absent des variantes
    tabs: [
      { name: 'Stratégies', fields: [{ t: 'note', l: 'Coche les stratégies à voir. Sur le FTSE et l’or, le choix se fait aussi avec le bouton à côté de « Desk Key ».' }, ...['US100', 'SP500', 'UK100', 'UK100M', 'XAUUSD', 'XAUUSD3'].map(p => ({ t: DEF.pc[p] ? 'color' : 'check', l: nom(p), k: DEF.pc[p] ? 'pc.' + p : 'p.' + p, on: DEF.pc[p] ? 'p.' + p : undefined, main: !!PROF[p].o3 }))] },
      { name: 'Afficher', fields: [
        { t: 'select', l: 'Analyse complète', k: 'full', o: [['screen', 'Sur les séances à l’écran'], ['pick', 'Sur la séance choisie'], ['none', 'Jamais']] },
        ck('pre', 'Contexte : pré-marché, range asiatique'), ck('judas', 'Liquidité : Judas, prise de liquidité'), ck('sw', 'Niveau à casser'), ck('mss', 'Cassure (MSS)'), ck('fvg', 'FVG, déséquilibre'), ck('fibo', 'Fibonacci : 0, 50, 100 % et la jambe'), ck('trade', 'Trade : entrée, stop, objectif, résultat'), ck('s2', 'Second trade (or)'), ck('reel', 'Trades vraiment pris sur tes comptes', true), ck('rf', 'Setups refusés, en gris'), ck('refus', 'Cassures refusées'), ck('raison', 'Raison quand il n’y a pas de trade'), ck('feu', 'Trades non pris, feu rouge'), ck('hor', 'Horaires de la séance'), ck('autres', 'Résumé des séances trop étroites'), ck('txt', 'Textes')] },
      { name: 'Règles', rules: true },
      { name: 'Style', fields: [{ t: 'color', l: 'Couleur de l’indicateur', k: 'c' }, ln('pre', 'Pré-marché'), co('judas', 'Judas, liquidité'), ln('sw', 'Niveau à casser et MSS'), co('fvg', 'FVG'), ln('fibo', 'Fibonacci'), ln('entry', 'Entrée'), co('gain', 'Gain'), co('perte', 'Perte et refus'), ln('hor', 'Horaires')] }]
  });
  GR.desk = { draw, poll, bind, hit, trades: deskTrades, state: DK, model, go, pick, steps, verdict, day, scene, insts, isVar, rules, ruleOf, profs, every, short, title, RULES, nom, COURT, fiche, active, choice, choose, sessions, TRI, taken, shadow,
    toggle() { const c = mine(); if (c) GR.ind.change('dk', x => { x.hide = !x.hide; }); else GR.ind.add('dk'); },
    reset() { [DK.rows, DK.other, DK.trades, DK.acc, sims, hb].forEach(m => m.clear()); DK.main = ''; DK.since = DK.tSince = 0; DK.at = DK.tAt = 0; DK.ver++; GR.vues.forEach(v => { v.dkMemo = null; }); } };
})();
