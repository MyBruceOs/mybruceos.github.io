/* Graphiques : indicateurs. Formules à nous (celles de la bibliothèque diffèrent parfois), calcul au fil de l'eau :
   à chaque prix reçu, seules les dernières bougies sont recalculées. La liste est un réglage synchronisé (« inds »).
   Un indicateur « à part » (own : niveaux H4 / H1, Desk Key) garde ses réglages dans « o » et se dessine lui-même. */
(() => {
  'use strict';
  const { conf, setConf, copy, uid, ls, emit } = GR;
  const src = (b, s) => s === 'open' ? b.open : s === 'high' ? b.high : s === 'low' ? b.low : s === 'hl2' ? (b.high + b.low) / 2 : s === 'hlc3' ? (b.high + b.low + b.close) / 3 : b.close;
  const ok = Number.isFinite;
  // Moyenne simple d'une valeur f(j) sur n bougies finissant en i
  const mean = (i, n, f) => { let s = 0; for (let j = i - n + 1; j <= i; j++) { const v = f(j); if (!ok(v)) return NaN; s += v; } return s / n; };
  // Moyenne exponentielle : part de la moyenne simple des n premières valeurs, comme TradingView
  const ema = (i, n, v, prev, at) => ok(prev) ? prev + (v - prev) * 2 / (n + 1) : i >= n - 1 ? mean(i, n, at) : NaN;
  const wild = (i, n, v, prev, at) => ok(prev) ? (prev * (n - 1) + v) / n : i >= n - 1 ? mean(i, n, at) : NaN;
  const range = (D, i, n) => { let h = -Infinity, l = Infinity; for (let j = Math.max(0, i - n + 1); j <= i; j++) { h = Math.max(h, D[j].high); l = Math.min(l, D[j].low); } return [h, l]; };
  const tr = (D, i) => i ? Math.max(D[i].high, D[i - 1].close) - Math.min(D[i].low, D[i - 1].close) : D[i].high - D[i].low;
  const L = (c, w = 1, d = 0) => ({ on: true, c, w, d });
  const SRC = ['src', 'Source', 'close', [['close', 'Clôture'], ['open', 'Ouverture'], ['high', 'Plus haut'], ['low', 'Plus bas'], ['hl2', 'Milieu haut / bas'], ['hlc3', 'Moyenne haut, bas, clôture']]];

  /* p : paramètres [clé, nom, défaut, choix ?] ; l : lignes { clé: [nom, style] } ; step(i, bougies, résultats, p) = valeurs de la bougie i */
  const IND = {
    ema: { n: 'EMA', full: 'Moyenne mobile exponentielle (EMA)', main: true, p: [['n', 'Période', 20], SRC], l: { v: ['Ligne', L('#4c8dff', 2)] }, step: (i, D, R, p) => { const at = j => src(D[j], p.src); return { v: ema(i, p.n, at(i), i ? R[i - 1].v : NaN, at) }; } },
    ma: { n: 'MA', full: 'Moyenne mobile simple (MA)', main: true, p: [['n', 'Période', 100], SRC], l: { v: ['Ligne', L('#e4a24a', 2)] }, step: (i, D, R, p) => ({ v: i >= p.n - 1 ? mean(i, p.n, j => src(D[j], p.src)) : NaN }) },
    boll: {
      n: 'BB', full: 'Bandes de Bollinger', main: true, p: [['n', 'Période', 20], ['k', 'Écart-type', 2], SRC], l: { m: ['Milieu', L('#e4a24a')], u: ['Haut', L('#4c8dff')], d: ['Bas', L('#4c8dff')] }, fill: ['u', 'd', 'rgba(47,107,255,.08)'],
      step: (i, D, R, p) => { if (i < p.n - 1) return {}; const f = j => src(D[j], p.src), m = mean(i, p.n, f), s = Math.sqrt(mean(i, p.n, j => (f(j) - m) ** 2)); return { m, u: m + p.k * s, d: m - p.k * s }; }
    },
    sar: {
      n: 'SAR', full: 'SAR parabolique', main: true, p: [['a', 'Départ', .02], ['s', 'Pas', .02], ['x', 'Maximum', .2]], l: { v: ['Points', L('#4c8dff', 2)] }, dots: true,
      step: (i, D, R, p) => {
        if (!i) return { v: NaN };
        const b = D[i], q = D[i - 1], o = D[i - 2] || q;
        let { up, ep, af, v } = R[i - 1];
        if (i === 1) { up = b.close > q.close; ep = up ? b.high : b.low; af = p.a; v = up ? q.low : q.high; }
        v += af * (ep - v);   // le retournement se juge avant de borner par les 2 bougies précédentes, comme ta.sar
        if (up ? b.low < v : b.high > v) { up = !up; v = up ? Math.min(ep, b.low) : Math.max(ep, b.high); ep = up ? b.high : b.low; af = p.a; }
        else if (i > 1 && (up ? b.high > ep : b.low < ep)) { ep = up ? b.high : b.low; af = Math.min(p.x, af + p.s); }
        return { up, ep, af, v: up ? Math.min(v, q.low, o.low) : Math.max(v, q.high, o.high) };
      }
    },
    rsi: {
      n: 'RSI', full: 'RSI (force relative)', p: [['n', 'Période', 14], SRC], dg: 2, l: { v: ['RSI', L('#7e57c2', 2)] }, bands: [70, 30], mid: 50,
      step: (i, D, R, p) => {
        if (!i) return {};
        const q = R[i - 1], ch = j => src(D[j], p.src) - src(D[j - 1], p.src), up = j => Math.max(ch(j), 0), dn = j => Math.max(-ch(j), 0), first = i === p.n;
        const g = first ? mean(i, p.n, up) : ok(q.g) ? (q.g * (p.n - 1) + up(i)) / p.n : NaN, b = first ? mean(i, p.n, dn) : ok(q.b) ? (q.b * (p.n - 1) + dn(i)) / p.n : NaN;
        return { g, b, v: ok(g) ? b === 0 ? 100 : g === 0 ? 0 : 100 - 100 / (1 + g / b) : NaN };
      }
    },
    macd: {
      n: 'MACD', full: 'MACD', p: [['f', 'Rapide', 12], ['s', 'Lente', 26], ['g', 'Signal', 9], SRC], l: { m: ['MACD', L('#4c8dff', 2)], s: ['Signal', L('#ff8a3d', 2)] }, hist: 'h', zero: true,
      step: (i, D, R, p) => {
        const q = i ? R[i - 1] : {}, at = j => src(D[j], p.src), a = ema(i, p.f, at(i), q.a, at), b = ema(i, p.s, at(i), q.b, at), m = a - b, k = Math.max(p.f, p.s) - 1;
        const s = ok(q.s) ? q.s + (m - q.s) * 2 / (p.g + 1) : i >= k + p.g - 1 ? mean(i, p.g, j => j === i ? m : R[j].m) : NaN;
        return { a, b, m, s, h: m - s };
      }
    },
    sto: {
      n: 'Stoch', full: 'Stochastique', p: [['n', 'Période %K', 14], ['k', 'Lissage %K', 1], ['d', 'Lissage %D', 3]], dg: 2, l: { k: ['%K', L('#4c8dff', 2)], d: ['%D', L('#ff8a3d')] }, bands: [80, 20], mid: 50,
      step: (i, D, R, p) => {
        const [h, l] = range(D, i, p.n), r = i >= p.n - 1 ? h === l ? (i ? R[i - 1].r : 50) : (D[i].close - l) / (h - l) * 100 : NaN;
        const k = i >= p.k - 1 ? mean(i, p.k, j => j === i ? r : R[j].r) : NaN, d = i >= p.d - 1 ? mean(i, p.d, j => j === i ? k : R[j].k) : NaN;
        return { r, k, d };
      }
    },
    cci: {
      n: 'CCI', full: 'CCI', p: [['n', 'Période', 20]], dg: 2, l: { v: ['CCI', L('#26a69a', 2)] }, bands: [100, -100], mid: 0,
      step: (i, D, R, p) => { if (i < p.n - 1) return {}; const f = j => src(D[j], 'hlc3'), m = mean(i, p.n, f), e = mean(i, p.n, j => Math.abs(f(j) - m)); return { v: e ? (f(i) - m) / (.015 * e) : 0 }; }
    },
    wr: { n: '%R', full: 'Williams %R', p: [['n', 'Période', 14]], dg: 2, l: { v: ['%R', L('#7e57c2', 2)] }, bands: [-20, -80], mid: -50, step: (i, D, R, p) => { if (i < p.n - 1) return {}; const [h, l] = range(D, i, p.n); return { v: h === l ? (i ? R[i - 1].v : -50) : (D[i].close - h) / (h - l) * 100 }; } },
    atr: { n: 'ATR', full: 'ATR (amplitude moyenne)', p: [['n', 'Période', 14]], l: { v: ['ATR', L('#e05260', 2)] }, step: (i, D, R, p) => ({ v: wild(i, p.n, tr(D, i), i ? R[i - 1].v : NaN, j => tr(D, j)) }) },
    vol: { n: 'Volume', full: 'Volume (Binance seulement)', p: [['n', 'Moyenne', 20]], l: { m: ['Moyenne', { ...L('#4c8dff'), on: false }] }, hist: 'v', zero: true, vol: true, step: (i, D, R, p) => ({ v: D[i].volume, m: i >= p.n - 1 ? mean(i, p.n, j => D[j].volume) : NaN }) }
  };
  const HC = { hu: 'rgba(38,166,154,.9)', hu2: 'rgba(38,166,154,.4)', hd: 'rgba(239,83,80,.9)', hd2: 'rgba(239,83,80,.4)' };

  /* ---------- Liste de l'utilisateur ---------- */
  const make = (k, o = {}) => {
    const t = IND[k], c = { id: uid(), k, p: {}, l: {}, hide: false };
    if (t.own) { delete c.l; c.o = copy(t.def); return Object.assign(c, o); }
    t.p.forEach(([key, , def]) => { c.p[key] = def; }); for (const key in t.l) c.l[key] = { ...t.l[key][1] };
    if (t.fill) c.fill = { on: true, c: t.fill[2] }; if (t.hist && !t.vol) c.h = { ...HC }; if (t.vol) c.h = { hu: 'rgba(38,166,154,.5)', hd: 'rgba(239,83,80,.5)' };
    if (t.bands) c.b = { on: true, c: '#787b86', hi: t.bands[0], lo: t.bands[1], bg: true, fc: 'rgba(126,87,194,.08)' };
    return Object.assign(c, o);
  };
  function first() {   // réglages de la première version, repris sans être enregistrés tant que rien n'est changé
    const on = ls.get('gr.on', { EMA: true, MA: false }), out = [], add = (k, l, cs) => l.forEach((n, i) => { const c = make(k, { id: k + n + '-' + i }); c.p.n = n; c.l.v = { on: true, c: cs[i % 4], w: 1, d: 0 }; c.hide = false; out.push(c); });
    if (on.EMA) add('ema', ls.get('gr.ema', [20, 50, 200]), ['#4c8dff', '#e4a24a', '#c36bd6', '#26a69a']);
    if (on.MA) add('ma', ls.get('gr.ma', [100]), ['#f2f2f2', '#8d99ae', '#ff7a7a', '#9ad1ff']);
    return out;
  }
  let base = null;
  const okCfg = c => { if (!c || !IND[c.k] || typeof c.id !== 'string' || !c.p) return false; if (IND[c.k].own) return !c.off; const d = make(c.k); return IND[c.k].p.every(([k, , v]) => typeof c.p[k] === typeof v && (typeof v !== 'number' || (c.p[k] > 0 && c.p[k] <= 5000))) && Object.keys(d.l).every(k => c.l && c.l[k] && GR.tools.okColor(c.l[k].c)); };
  // La vraie Desk Key (« dk ») est là d'office ; supprimée, elle laisse une marque « off » pour ne pas revenir toute seule.
  const official = () => make('dk', { id: 'dk', hide: !ls.get('gr.desk', true) }), tidy = new WeakMap();
  const fix = c => { if (!IND[c.k].own) return c; let z = tidy.get(c); if (!z) { const t = IND[c.k]; z = { ...c, o: t.fix ? t.fix(c.o || {}) : GR.tools.clean(t.def, c.o) }; tidy.set(c, z); } return z; };
  let seen = null, out = [];
  const list = () => {
    let l = conf('inds', null); if (!Array.isArray(l)) l = base || (base = first()); if (l === seen) return out;
    seen = l; out = l.filter(okCfg).map(fix); if (IND.dk && !l.some(c => c && c.id === 'dk')) out.push(official()); return out;
  };
  const pack = l => IND.dk && !l.some(c => c.id === 'dk') ? [...l, { id: 'dk', k: 'dk', p: {}, off: true }] : l;
  const save = l => setConf('inds', pack(l), { undo: true });
  const add = (k, o) => { const c = k === 'dk' && !list().some(x => x.id === 'dk') ? make(k, { id: 'dk' }) : make(k, o); if (IND[k].born) IND[k].born(c, list()); if (k === 'ema' || k === 'ma') { const used = list().map(x => x.l && x.l.v && x.l.v.c); const free = ['#4c8dff', '#e4a24a', '#c36bd6', '#26a69a', '#ff7a7a', '#9ad1ff'].find(x => !used.includes(x)); if (free) c.l.v.c = free; } save([...copy(list()), c]); return c.id; };
  const change = (id, fn) => save(copy(list()).map(c => c.id === id ? fn(c) || c : c));
  const remove = id => save(copy(list()).filter(c => c.id !== id));
  const title = c => IND[c.k].title ? IND[c.k].title(c) : IND[c.k].n + ' ' + IND[c.k].p.filter(([k]) => typeof c.p[k] === 'number').map(([k]) => String(c.p[k]).replace('.', ',')).join(' ');

  /* ---------- Calcul et dessin dans la bibliothèque ---------- */
  const live = new Map();   // aperçu pendant le réglage : id -> configuration
  const cfg = id => live.get(id) || list().find(c => c.id === id);
  const cache = new WeakMap();   // une série de bougies -> { indicateur: { clé, résultats } }
  function calc(D, id) {
    const c = cfg(id); if (!c || IND[c.k].own) return [];
    const key = c.k + JSON.stringify(c.p); let m = cache.get(D); if (!m) cache.set(D, m = {});
    if (!m[id] || m[id].key !== key) m[id] = { key, R: [] };
    const R = m[id].R; R.length = Math.max(0, Math.min(R.length, D.length) - 8);
    for (let i = R.length; i < D.length; i++) R.push(IND[c.k].step(i, D, R, c.p));
    return R;
  }
  function draw({ ctx, chart, indicator, bounding: B, xAxis, yAxis }) {
    const c = cfg(indicator.id), vue = GR.vues.find(v => v.chart === chart); if (!c || !vue) return true;
    const t = IND[c.k]; if (t.own) { ctx.save(); try { t.back(ctx, vue, c, B); } catch (e) { console.error(e); } ctx.restore(); return true; }
    const R = indicator.result, r = chart.getVisibleRange(), from = Math.max(0, r.from - 1), to = Math.min(R.length, r.to + 1), bs = chart.getBarSpace(), X = i => xAxis.convertToPixel(i), Y = v => yAxis.convertToPixel(v);
    ctx.save();
    try {
      if (c.b && c.b.on) {
        const a = Y(c.b.hi), z = Y(c.b.lo); if (c.b.bg) { ctx.fillStyle = c.b.fc; ctx.fillRect(0, Math.min(a, z), B.width, Math.abs(z - a)); }
        ctx.strokeStyle = c.b.c; ctx.lineWidth = 1; ctx.setLineDash([5, 4]); [a, z, ...(t.mid != null ? [Y(t.mid)] : [])].forEach((y, i) => { ctx.globalAlpha = i === 2 ? .4 : .8; ctx.beginPath(); ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(B.width, Math.round(y) + .5); ctx.stroke(); }); ctx.globalAlpha = 1; ctx.setLineDash([]);
      }
      if (t.fill && c.fill && c.fill.on) {
        const [u, d] = t.fill, up = [], dn = []; for (let i = from; i < to; i++) if (ok(R[i][u])) { up.push([X(i), Y(R[i][u])]); dn.unshift([X(i), Y(R[i][d])]); }
        ctx.beginPath(); up.concat(dn).forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.fillStyle = c.fill.c; ctx.fill();
      }
      if (t.hist) {
        const y0 = Y(0), w = Math.max(1, bs.gapBar), D = chart.getDataList();
        for (let i = from; i < to; i++) {
          const v = R[i][t.hist]; if (!ok(v)) continue; const p = i && ok(R[i - 1][t.hist]) ? R[i - 1][t.hist] : v, y = Y(v);
          ctx.fillStyle = t.vol ? D[i].close >= D[i].open ? c.h.hu : c.h.hd : v >= 0 ? v >= p ? c.h.hu : c.h.hu2 : v <= p ? c.h.hd : c.h.hd2;
          ctx.fillRect(X(i) - Math.floor(w / 2), Math.min(y, y0), w, Math.max(1, Math.abs(y - y0)));
        }
      }
      for (const k in c.l) {
        const s = c.l[k]; if (!s.on) continue; ctx.strokeStyle = ctx.fillStyle = s.c; ctx.lineWidth = s.w; ctx.lineJoin = 'round'; ctx.setLineDash(s.d === 1 ? [4 + 2 * s.w, 3 + s.w] : s.d === 2 ? [s.w, 2 + s.w] : []);
        if (t.dots) { const q = Math.max(1, s.w * .9); for (let i = from; i < to; i++) if (ok(R[i][k])) { ctx.beginPath(); ctx.arc(X(i), Y(R[i][k]), q, 0, 7); ctx.fill(); } continue; }
        ctx.beginPath(); let pen = false; for (let i = from; i < to; i++) { const v = R[i][k]; if (!ok(v)) { pen = false; continue; } if (pen) ctx.lineTo(X(i), Y(v)); else ctx.moveTo(X(i), Y(v)); pen = true; } ctx.stroke();
      }
    } catch (e) { console.error(e); }
    ctx.restore(); return true;
  }
  // zLevel 0 : au-dessus des bougies, sous les dessins
  function register(k, t) {
    IND[k] = t; if (t.own) return klinecharts.registerIndicator({ name: 'g' + k, shortName: t.n, series: 'price', precision: 2, zLevel: -1, calcParams: [], figures: [], calc: () => [], draw });
    const fig = [...Object.keys(t.l), ...(t.hist ? [t.hist] : [])].filter((v, i, a) => a.indexOf(v) === i);
    klinecharts.registerIndicator({ name: 'g' + k, shortName: t.n, series: 'normal', precision: 2, calcParams: [], figures: fig.map(key => ({ key, title: '' })), calc: (D, me) => calc(D, me.id), draw, ...(t.zero ? { minValue: 0, maxValue: 0 } : t.bands ? { minValue: Math.min(...t.bands), maxValue: Math.max(...t.bands) } : {}) });
  }
  Object.entries(IND).forEach(([k, t]) => register(k, t));
  // Textes des indicateurs « à part » : au-dessus des bougies, sous les dessins
  function front(ctx, vue) {   // vue.labs : places déjà prises par un texte (légende comprise)
    vue.labs = (vue.legBox || []).slice(); list().slice().sort((a, b) => !IND[a.k].early - !IND[b.k].early).forEach(c0 => { const c = cfg(c0.id), t = IND[c.k]; if (!t.own || !t.front || c.hide || !shown(c, vue)) return; ctx.save(); try { t.front(ctx, vue, c); } catch (e) { console.error(e); } ctx.restore(); });
  }
  const shown = (c, vue) => { const t = IND[c.k]; return !(t.vol && vue.ft) && (!t.only || t.only(vue)); };   // a un sens sur cet actif

  /* Met le graphique d'accord avec la liste : crée, retire, recalcule. Les volets gardent leur hauteur. */
  function apply(vue) {
    const chart = vue.chart, want = list().filter(c => shown(c, vue)); if (!chart) return;
    const have = new Map(chart.getIndicators().filter(i => i.name !== 'grback').map(i => [i.id, i]));
    have.forEach((i, id) => { if (!want.some(c => c.id === id)) { if (!IND[i.name.slice(1)].main) vue.dropPane(i.paneId); chart.removeIndicator({ id }); const m = cache.get(chart.getDataList()); if (m) delete m[id]; } });
    want.forEach(c0 => {
      const c = cfg(c0.id), t = IND[c.k], pane = t.main ? 'candle_pane' : 'p_' + c.id, sig = JSON.stringify([c.p, c.hide, c.o && 1]), vis = !c.hide;
      const dg = t.dg ?? (t.vol ? 0 : vue.dg);
      if (!have.has(c.id)) { chart.createIndicator({ name: 'g' + c.k, id: c.id, paneId: pane, precision: dg, visible: vis, extendData: sig }, true); if (!t.main) { chart.setPaneOptions({ id: pane, height: ls.get('gr.h.' + c.id, 110), minHeight: 40 }); vue.addPane(pane); } }
      else if (have.get(c.id).extendData !== sig) chart.overrideIndicator({ id: c.id, visible: vis, extendData: sig, calcParams: [sig] });
    });
    // les lignes masquées ou changées de couleur ne demandent qu'un nouveau dessin
    vue.paint(); vue.legend(); vue.reach();
  }
  // Nombre de bougies à charger pour que les moyennes longues soient justes dès le premier affichage
  const SLOW = { ema: 5, macd: 5, rsi: 10, atr: 10 };
  const need = vue => Math.min(6000, Math.max(0, ...list().filter(c => !c.hide && !IND[c.k].own && shown(c, vue)).map(c => Math.max(0, ...Object.values(c.p).filter(v => typeof v === 'number')) * (SLOW[c.k] || 1))));
  GR.on('rows', ids => { if (ids.includes('s:inds')) { GR.vues.forEach(apply); emit('inds'); } });
  GR.ind = { need, register, front, shown, pack, forget: D => cache.delete(D), IND, list, add, change, remove, save, apply, title, make, live, cfg, SRC };
})();
