/* Graphiques : plateforme d'analyse personnelle.
   Deux sources : « FTMO » (ton MT5, via le pont Desk US) et « Direct » (Binance, flux continu). */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const store = {
    get(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };

  const SB_URL = 'https://xakrdapoxthvvqpyjuji.supabase.co';
  const SB_KEY = 'sb_publishable_Hzn2bTrae-TflG_HCzLVWg_QYF4l0ec'; // clé publique par conception
  const BN_REST = 'https://data-api.binance.vision/api/v3/klines';
  const BN_WS = 'wss://data-stream.binance.vision/ws/';

  const TF = {
    '1m': { s: 60, p: { type: 'minute', span: 1 } },
    '5m': { s: 300, p: { type: 'minute', span: 5 } },
    '15m': { s: 900, p: { type: 'minute', span: 15 } },
    '1h': { s: 3600, p: { type: 'hour', span: 1 } },
    '4h': { s: 14400, p: { type: 'hour', span: 4 } },
    '1d': { s: 86400, p: { type: 'day', span: 1 } }
  };
  const FT_TFS = ['1m', '5m', '15m', '1h', '4h', '1d'];
  const FT_KEY = { '1m': '@M1', '5m': '@M5', '15m': '', '1h': '@H1', '4h': '@H1', '1d': '@D1' };
  const NAMES = { 'US100.cash': 'US100', 'US500.cash': 'SP500', 'US30.cash': 'US30', XAUUSD: 'Or (XAUUSD)', 'DXY.cash': 'Dollar (DXY)', 'USOIL.cash': 'Pétrole', 'GER40.cash': 'DAX', 'UK100.cash': 'FTSE' };
  const DIRECT = [['PAXGUSDT', 'Or (jeton PAXG)', 2], ['BTCUSDT', 'Bitcoin', 2], ['ETHUSDT', 'Ethereum', 2]];

  const S = {
    sym: store.get('gr.sym', 'ft:US100.cash'),
    tf: store.get('gr.tf', '5m'),
    ema: store.get('gr.ema', [20, 50, 200]),
    ma: store.get('gr.ma', [100]),
    on: store.get('gr.on', { EMA: true, MA: false }),
    desk: store.get('gr.desk', true),
    key: store.get('gr.key', '') || store.get('td.mt5key', '')
  };

  const isFt = () => S.sym.startsWith('ft:');
  const ticker = () => S.sym.slice(3);

  function status(cls, text) { const e = $('#status'); e.className = 'status ' + cls; e.textContent = text; }
  function message(text) { const e = $('#msg'); e.hidden = !text; e.textContent = text || ''; }
  function showPrice(v, dg) { $('#price').textContent = isFinite(v) ? v.toLocaleString('fr-FR', { minimumFractionDigits: dg, maximumFractionDigits: dg }) : ''; document.title = isFinite(v) ? $('#price').textContent + ' · ' + (NAMES[ticker()] || ticker()) : 'Graphiques'; }

  /* ---------- Source FTMO ---------- */
  const FT = { bars: {}, barsAt: 0, quotes: {}, readAt: 0, age: Infinity, busy: false, live: [], push: null, waiting: null };

  // Les bougies H4 et D1 de FTMO sont calées sur minuit du serveur (heure de New York + 7 h).
  const nyFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' });
  const offCache = new Map();
  function srvOffset(t) {
    const day = Math.floor(t / 86400);
    if (!offCache.has(day)) {
      const part = nyFmt.formatToParts(new Date(t * 1000)).find(p => p.type === 'timeZoneName').value;
      offCache.set(day, (parseInt(part.replace('GMT', ''), 10) + 7) * 3600);
    }
    return offCache.get(day);
  }
  const h4Start = t => { const o = srvOffset(t); return Math.floor((t + o) / 14400) * 14400 - o; };

  function ftCandles(sym, tf) {
    const raw = FT.bars[sym + FT_KEY[tf]] || [];
    let out = raw.map(b => ({ timestamp: b[0] * 1000, open: b[1], high: b[2], low: b[3], close: b[4] }));
    if (tf === '4h') {
      const agg = [];
      for (const c of out) {
        const ts = h4Start(c.timestamp / 1000) * 1000;
        const last = agg[agg.length - 1];
        if (last && last.timestamp === ts) { last.high = Math.max(last.high, c.high); last.low = Math.min(last.low, c.low); last.close = c.close; }
        else agg.push({ ...c, timestamp: ts });
      }
      out = agg;
    }
    return out;
  }

  // Ajoute le dernier prix reçu à la bougie en cours.
  function applyQuote(list, q, tf) {
    if (!q || !list.length || !(q.bid > 0) || !q.t) return;
    const last = list[list.length - 1], step = TF[tf].s, t0 = last.timestamp / 1000;
    if (q.t < t0) return;
    if (q.t < t0 + step) { last.close = q.bid; last.high = Math.max(last.high, q.bid); last.low = Math.min(last.low, q.bid); return; }
    const ts = (t0 + Math.floor((q.t - t0) / step) * step) * 1000;
    list.push({ timestamp: ts, open: q.bid, high: q.bid, low: q.bid, close: q.bid });
  }

  async function ftPoll() {
    if (!S.key) return;
    if (FT.busy || (document.hidden && Date.now() - FT.readAt < 20000)) return;
    FT.busy = true;
    try {
      // les bougies ne sont retéléchargées que lorsqu'elles changent (quota de transfert)
      const r = await fetch(SB_URL + '/rest/v1/rpc/desk_read', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify({ p_key: S.key, p_trades: false, p_bars_after: FT.barsAt }) });
      const d = await r.json();
      if (!r.ok) throw new Error(/unknown key/.test(d.message) ? 'clé MT5 inconnue' : d.message || 'HTTP ' + r.status);
      FT.readAt = Date.now();
      FT.age = d.updated_at ? d.now - d.updated_at : Infinity;
      FT.quotes = d.quotes || {};
      const fresh = !!d.bars;
      if (fresh) { FT.bars = d.bars; FT.barsAt = d.bars_updated_at; }
      fillSymbols();
      if (FT.waiting) FT.waiting(); else if (isFt()) ftUpdate(fresh);
      if (isFt()) {
        deskPoll();
        const q = FT.quotes[ticker()];
        showPrice(q ? q.bid : NaN, q ? q.dg : 2);
        if (FT.age > 90) status('late', 'MT5 ne répond plus depuis ' + ago(FT.age));
        else status(FT.age > 10 ? 'late' : 'live', 'FTMO · reçu il y a ' + ago(FT.age));
      }
    } catch (e) { if (isFt()) status('late', 'Erreur : ' + e.message); }
    finally { FT.busy = false; }
  }
  const ago = s => s < 120 ? Math.max(0, Math.round(s)) + ' s' : s < 7200 ? Math.round(s / 60) + ' min' : Math.round(s / 3600) + ' h';

  function ftUpdate(fresh) {
    if (!FT.push) return;
    const sym = ticker(), tf = S.tf, shown = chart.getDataList();
    if (!shown.length) return;
    const lastShown = shown[shown.length - 1].timestamp;
    let next;
    if (fresh) {
      next = ftCandles(sym, tf);
      // corrige sur place les bougies récentes déjà affichées
      const by = new Map(next.map(c => [c.timestamp, c]));
      for (let i = Math.max(0, shown.length - 5); i < shown.length; i++) { const c = by.get(shown[i].timestamp); if (c) Object.assign(shown[i], c); }
      next = next.filter(c => c.timestamp >= lastShown);
      if (!next.length) next = [{ ...shown[shown.length - 1] }];
    } else next = [{ ...shown[shown.length - 1] }];
    applyQuote(next, FT.quotes[sym], tf);
    next.forEach(c => FT.push(c));
  }

  /* ---------- Source directe (Binance) ---------- */
  const bn = k => ({ timestamp: +k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] });
  async function bnHistory(sym, tf, end) {
    const r = await fetch(`${BN_REST}?symbol=${sym}&interval=${tf}&limit=1000` + (end ? '&endTime=' + (end - 1) : ''));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).map(bn);
  }
  let ws = null, wsTimer = 0;
  function bnStop() { clearTimeout(wsTimer); if (ws) { ws.onclose = null; ws.close(); ws = null; } }
  function bnStream(sym, tf, push) {
    bnStop();
    ws = new WebSocket(BN_WS + sym.toLowerCase() + '@kline_' + tf);
    ws.onmessage = ev => {
      const k = JSON.parse(ev.data).k; if (!k) return;
      const c = { timestamp: k.t, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v };
      push(c); showPrice(c.close, 2); status('live', 'En direct');
    };
    ws.onclose = () => { status('late', 'Flux coupé, reconnexion…'); wsTimer = setTimeout(() => bnStream(sym, tf, push), 2000); };
  }

  /* ---------- Dessins ---------- */
  const C = '#4c8dff';
  klinecharts.registerOverlay({
    name: 'zone', totalStep: 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true,
    createPointFigures: ({ coordinates: p }) => p.length < 2 ? [] : [{
      type: 'rect',
      attrs: { x: Math.min(p[0].x, p[1].x), y: Math.min(p[0].y, p[1].y), width: Math.abs(p[1].x - p[0].x), height: Math.abs(p[1].y - p[0].y) },
      styles: { style: 'stroke_fill', color: 'rgba(76,141,255,.14)', borderColor: 'rgba(76,141,255,.7)' }
    }]
  });
  // Fibonacci : 0 % au premier point (origine du mouvement), 100 % au second, 161,8 % = extension.
  const LEVELS = [[0, '#e05260'], [0.382, '#7d8695'], [0.5, '#e4a24a'], [0.618, '#e4a24a'], [1, '#d6dae1'], [1.618, '#26a69a']];
  klinecharts.registerOverlay({
    name: 'fib', totalStep: 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true,
    createPointFigures: ({ chart: ch, coordinates: p, overlay, bounding }) => {
      if (p.length < 2) return [];
      const a = overlay.points[0].value, b = overlay.points[1].value, dg = ch.getSymbol()?.pricePrecision ?? 2;
      const x = Math.min(p[0].x, p[1].x), figs = [{ type: 'line', attrs: { coordinates: [p[0], p[1]] }, styles: { style: 'dashed', color: '#7d8695' } }];
      for (const [l, color] of LEVELS) {
        const y = p[0].y + (p[1].y - p[0].y) * l;
        figs.push({ type: 'line', attrs: { coordinates: [{ x, y }, { x: bounding.width, y }] }, styles: { color } });
        figs.push({ type: 'text', ignoreEvent: true, attrs: { x: x + 4, y: y - 2, text: `${(l * 100).toLocaleString('fr-FR')} %  ${(a + (b - a) * l).toFixed(dg)}`, baseline: 'bottom' }, styles: { color, backgroundColor: 'transparent', size: 11 } });
      }
      return figs;
    }
  });

  const I = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const TOOLS = [
    ['', 'Curseur', I('<path d="M6 3l12 9-6 1-3 6z"/>')],
    ['horizontalStraightLine', 'Support / résistance', I('<path d="M2 12h20"/><circle cx="12" cy="12" r="2"/>')],
    ['zone', 'Zone', I('<rect x="4" y="7" width="16" height="10"/>')],
    ['segment', 'Trendline', I('<path d="M5 19L19 5"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>')],
    ['rayLine', 'Demi-droite', I('<path d="M5 17L22 6"/><circle cx="5" cy="17" r="2"/><circle cx="13" cy="12" r="2"/>')],
    ['parallelStraightLine', 'Canal', I('<path d="M3 16L16 4M8 21L21 9"/>')],
    ['fib', 'Fibonacci', I('<path d="M3 5h18M3 10h18M3 14h18M3 19h18"/>')],
    ['verticalStraightLine', 'Ligne verticale', I('<path d="M12 2v20"/><circle cx="12" cy="12" r="2"/>')],
    ['del', 'Effacer le dessin sélectionné', I('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>')],
    ['clear', 'Tout effacer sur cet actif', I('<path d="M6 6l12 12M18 6L6 18"/>')]
  ];
  let chart = null, selected = null, pending = null;
  const drawKey = () => 'gr.draw.' + S.sym;
  function save() {
    const list = chart.getOverlays({ groupId: 'user' }).filter(o => o.id !== pending)
      .map(o => ({ name: o.name, points: o.points.map(p => ({ timestamp: p.timestamp, value: p.value })) }));
    store.set(drawKey(), list);
  }
  function pressTool(name) { document.querySelectorAll('#tools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === name)); }
  function overlayOpts(name, points) {
    return {
      name, points, groupId: 'user', mode: 'weak_magnet',
      onDrawEnd: () => { pending = null; pressTool(''); setTimeout(save); },
      onPressedMoveEnd: () => { setTimeout(save); },
      onSelected: e => { selected = e.overlay.id; },
      onDeselected: () => { selected = null; },
      onRemoved: e => { const c = chart; if (e.overlay.id === pending) pending = null; setTimeout(() => { if (c === chart) save(); }); }
    };
  }
  function cancelPending() { if (pending) { const id = pending; pending = null; chart.removeOverlay({ id }); } }
  function useTool(name) {
    if (name === 'del') { if (selected) chart.removeOverlay({ id: selected }); selected = null; return; }
    if (name === 'clear') { if (confirm('Effacer tous les dessins de cet actif ?')) { cancelPending(); chart.removeOverlay({ groupId: 'user' }); save(); } return; }
    cancelPending(); pressTool(name);
    if (name) pending = chart.createOverlay(overlayOpts(name));
  }

  /* ---------- Desk Key en lecture seule ----------
     Positions calculées par Desk Key (MT5) et lues dans la base : rien n'est envoyé ni modifié. */
  const DK = { rows: new Map(), since: 0, at: 0, busy: false, sig: '' };
  const TP_REF = { UK100: '2', UK100M: 'liq' };   // objectif propre au profil, 3R pour les autres
  const fmtR = r => (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' R';

  klinecharts.registerOverlay({
    name: 'deskpos', totalStep: 4, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
    createPointFigures: ({ coordinates: p, overlay }) => {
      if (p.length < 3) return [];
      const d = overlay.extendData, x = p[0].x, w = Math.max(10, p[1].x - x), e = p[0].y, sl = p[1].y, tp = p[2].y;
      const box = (y, rgb) => ({ type: 'rect', ignoreEvent: true, attrs: { x, y: Math.min(e, y), width: w, height: Math.abs(y - e) },
        styles: { style: 'stroke_fill', color: `rgba(${rgb},${d.wait ? .07 : .18})`, borderColor: `rgba(${rgb},.6)`, borderStyle: d.wait ? 'dashed' : 'solid' } });
      return [box(tp, '38,166,154'), box(sl, '239,83,80'),
        { type: 'line', ignoreEvent: true, attrs: { coordinates: [{ x, y: e }, { x: x + w, y: e }] }, styles: { color: '#d6dae1' } },
        { type: 'text', ignoreEvent: true, attrs: { x: x + (d.red ? 12 : 0), y: Math.min(sl, tp) - 3, text: d.label, baseline: 'bottom' }, styles: { color: d.color, backgroundColor: 'rgba(15,17,21,.75)', size: 11 } },
        ...(d.red ? [{ type: 'circle', ignoreEvent: true, attrs: { x: x + 5, y: Math.min(sl, tp) - 11, r: 4.5 }, styles: { style: 'fill', color: '#ff2d3d' } }] : [])];
    }
  });

  // Une ligne de la base -> 0, 1 ou 2 positions (second trade de l'or).
  function deskTrades(d) {
    const out = [], x = d.out || {}, side = d.dir > 0 ? 'Achat' : 'Vente';
    if (d.profile === 'XAUPB' || !d.entry || !d.tp) return out;                 // robot or en test : à part
    const red = !!(d.feu && d.feu.c === 'rouge' && d.feu.on !== false);         // feu rouge : Desk Key ne prend pas, affiché avec un point rouge
    const ref = TP_REF[d.profile] || (d.tp[String(d.tpR)] ? String(d.tpR) : '3');
    const s2 = d.s2 && d.s2.etat === 'rempli' ? d.s2 : null;
    const add = (o, r, done) => out.push({ ...o, red, run: !done, label: o.name + ' · ' + (o.wait ? 'ordre en attente' : done ? fmtR(r) : 'en cours') + (o.real ? ' · pris' : ''), color: o.wait || !done ? '#e4a24a' : r > 0 ? '#26a69a' : r < 0 ? '#ef5350' : '#d6dae1' });
    if (d.etat === 'rempli' && d.fill) {
      const end = s2 ? x.t1 || x[ref] : x[ref], r = s2 ? +s2.t1 : +(d.res || {})[ref], done = !!(end || d.fini) && isFinite(r);
      add({ name: side, t: d.fill, end: done ? end || d.fin : 0, e: d.entry, sl: d.sl, tp: d.tp[ref], real: !!d.pris }, r, done);
    } else if (d.etat === 'pret' && !d.fini) add({ name: side, t: d.mss.t, end: 0, e: d.entry, sl: d.sl, tp: d.tp[ref], wait: true }, 0, false);
    if (s2) add({ name: side + ' 2', t: s2.fill, end: s2.fini ? x.s2 || d.fin : 0, e: s2.e, sl: s2.sl, tp: s2.tp, real: !!d.pris2 }, +s2.r, !!s2.fini);
    return out;
  }
  function deskButton(n, red) {
    const b = $('#desk');
    b.hidden = !isFt(); b.setAttribute('aria-pressed', S.desk); b.textContent = 'Desk Key' + (S.desk && n ? ' · ' + n : '') + (S.desk && red ? ' + ' + red + ' 🔴' : '');
    b.title = 'Afficher ou masquer les positions de Desk Key' + (red ? ' (🔴 : non prises, feu rouge)' : '');
  }
  function deskDraw() {
    if (!chart || !isFt()) return;
    const bars = chart.getDataList();
    if (!bars.length) return;
    const first = bars[0].timestamp / 1000, last = bars[bars.length - 1].timestamp / 1000 + TF[S.tf].s - 1;
    const list = !S.desk ? [] : [...DK.rows.values()].filter(d => d.sym === ticker()).flatMap(deskTrades)
      .map(o => ({ ...o, end: o.end || last })).filter(o => o.end >= first && o.t <= last);
    const sig = JSON.stringify(list);
    if (sig === DK.sig) return;
    DK.sig = sig;
    chart.removeOverlay({ groupId: 'desk' });
    list.forEach(o => {
      const a = Math.max(o.t, first) * 1000, b = Math.min(o.end, last) * 1000;
      chart.createOverlay({ name: 'deskpos', groupId: 'desk', lock: true, zLevel: -1, extendData: { label: o.label, color: o.color, wait: !!o.wait, red: o.red },
        points: [{ timestamp: a, value: o.e }, { timestamp: b, value: o.sl }, { timestamp: b, value: o.tp }] });
    });
    const red = list.filter(o => o.red).length;
    deskButton(list.length - red, red);
  }
  async function deskPoll() {
    deskDraw();
    if (!S.desk || !S.key || DK.busy || Date.now() - DK.at < 10000) return;
    DK.busy = true; DK.at = Date.now();
    const key = S.key;
    try {
      const r = await fetch(SB_URL + '/rest/v1/rpc/desk_setups_since', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify({ p_key: key, p_since: DK.since, p_days: 200 }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (key !== S.key) return;
      (d.rows || []).forEach(x => DK.rows.set(x.profile + x.date, { ...x.data, profile: x.profile }));
      DK.since = d.now || 0;
      deskDraw();
    } catch (e) { $('#desk').textContent = 'Desk Key · erreur'; }
    finally { DK.busy = false; }
  }

  /* ---------- Graphique ---------- */
  function indicators() {
    for (const [name, list, colors] of [['EMA', S.ema, ['#4c8dff', '#e4a24a', '#c36bd6', '#26a69a']], ['MA', S.ma, ['#f2f2f2', '#8d99ae', '#ff7a7a', '#9ad1ff']]]) {
      chart.removeIndicator({ name });
      if (S.on[name] && list.length) chart.createIndicator({ name, paneId: 'candle_pane', calcParams: list, styles: { lines: list.map((_, i) => ({ color: colors[i % 4], size: 1 })) } }, true);
    }
  }
  function build() {
    if (chart) { klinecharts.dispose('chart'); chart = null; }
    DK.sig = ''; deskButton(0);
    bnStop(); FT.push = null; FT.waiting = null; selected = pending = null; pressTool('');
    if (isFt() && !FT_TFS.includes(S.tf)) S.tf = '5m';
    const sym = ticker(), tf = S.tf, ft = isFt();
    const dg = ft ? (FT.quotes[sym]?.dg ?? 2) : (DIRECT.find(d => d[0] === sym)?.[2] ?? 2);
    document.querySelectorAll('#tfs button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.tf === tf); b.hidden = ft && !FT_TFS.includes(b.dataset.tf); });
    message(''); showPrice(NaN, dg); status('', 'Chargement…');

    const c = chart = klinecharts.init('chart', { locale: 'en-US', timezone: 'Europe/Paris' });
    c.setStyles('dark');
    c.setStyles({
      grid: { horizontal: { color: '#1c2129' }, vertical: { color: '#1c2129' } },
      candle: { bar: { upColor: '#26a69a', downColor: '#ef5350', upBorderColor: '#26a69a', downBorderColor: '#ef5350', upWickColor: '#26a69a', downWickColor: '#ef5350' },
        tooltip: { title: { template: '{ticker} · {period}' } } }
    });
    c.setSymbol({ ticker: NAMES[sym] || sym, pricePrecision: dg, volumePrecision: 2 });
    c.setPeriod(TF[tf].p);
    c.setDataLoader({
      getBars: async ({ type, timestamp, callback }) => {
        try {
          if (ft) {
            if (type !== 'init') return callback([], false);
            const load = () => {
              const list = ftCandles(sym, tf);
              if (!list.length) return false;
              applyQuote(list, FT.quotes[sym], tf); callback(list, false); message(''); return true;
            };
            if (!S.key) { callback([], false); status('late', 'MT5 non connecté'); message('Ouvre les réglages (⚙) et colle ta clé MT5 pour voir tes prix FTMO.'); return; }
            if (!load()) {
              message(FT.readAt ? tf === '1m' ? 'Pas de bougies 1 minute : installe le pont MT5 1.09 et vérifie que ce symbole est dans « InpSymbols ».' : 'Pas encore de bougies pour cet actif : ajoute son symbole dans « InpSymbols » du pont MT5.' : 'En attente de MT5…');
              FT.waiting = () => { if (c === chart && load()) FT.waiting = null; };
            }
          } else {
            const list = await bnHistory(sym, tf, type === 'forward' ? timestamp : 0);
            if (c !== chart) return;
            if (type === 'init') callback(list, { forward: list.length === 1000, backward: false });
            else callback(list, type === 'forward' ? list.length === 1000 : false);
          }
        } catch (e) {
          if (c !== chart) return;
          callback([], false); status('late', 'Source injoignable'); message('Impossible de charger les prix (' + e.message + ').');
        }
      },
      subscribeBar: ({ callback }) => {
        if (ft) FT.push = callback;
        else bnStream(sym, tf, bar => { if (c === chart) callback(bar); });
      },
      unsubscribeBar: () => { if (!ft) bnStop(); else FT.push = null; }
    });
    indicators();
    store.get(drawKey(), []).forEach(o => c.createOverlay(overlayOpts(o.name, o.points)));
    if (ft) ftPoll();
  }

  /* ---------- Barre du haut ---------- */
  let symList = '';
  function fillSymbols() {
    const ft = [...new Set([...Object.keys(NAMES).slice(0, 2), ...Object.keys(FT.quotes), ...(isFt() ? [ticker()] : [])])];
    const sig = ft.join() + S.sym;
    if (sig === symList) return;
    symList = sig;
    const opt = (v, n) => `<option value="${v}">${n}</option>`;
    $('#sym').innerHTML = '<optgroup label="FTMO (ton MT5)">' + ft.map(s => opt('ft:' + s, NAMES[s] || s.replace(/[<>&"]/g, ''))).join('') +
      '</optgroup><optgroup label="Direct (Binance)">' + DIRECT.map(d => opt('bn:' + d[0], d[1])).join('') + '</optgroup>';
    $('#sym').value = S.sym;
  }
  $('#sym').onchange = e => { S.sym = e.target.value; store.set('gr.sym', S.sym); build(); };
  $('#tfs').innerHTML = Object.keys(TF).map(k => `<button data-tf="${k}">${k}</button>`).join('');
  $('#tfs').onclick = e => { const tf = e.target.dataset.tf; if (tf && tf !== S.tf) { S.tf = tf; store.set('gr.tf', tf); build(); } };
  $('#inds').innerHTML = ['EMA', 'MA'].map(n => `<button data-i="${n}" aria-pressed="${!!S.on[n]}">${n}</button>`).join('');
  $('#inds').onclick = e => { const n = e.target.dataset.i; if (!n) return; S.on[n] = !S.on[n]; e.target.setAttribute('aria-pressed', S.on[n]); store.set('gr.on', S.on); indicators(); };
  $('#desk').onclick = () => { S.desk = !S.desk; store.set('gr.desk', S.desk); DK.sig = '-'; deskButton(0); deskDraw(); deskPoll(); };
  $('#tools').innerHTML = TOOLS.map(([t, label, icon]) => `<button data-t="${t}" title="${label}" aria-label="${label}">${icon}</button>`).join('');
  $('#tools').onclick = e => { const b = e.target.closest('button'); if (b) useTool(b.dataset.t); };
  document.addEventListener('keydown', e => {
    if ($('#dlg').open) return;
    if (e.key === 'Escape') useTool('');
    if (e.key === 'Delete' || e.key === 'Backspace') useTool('del');
  });
  $('#cfg').onclick = () => { $('#ema').value = S.ema.join(', '); $('#ma').value = S.ma.join(', '); $('#key').value = S.key; $('#dlg').returnValue = ''; $('#dlg').showModal(); };
  $('#dlg').onclose = () => {
    if ($('#dlg').returnValue !== 'ok') return;
    const nums = v => v.split(/[^0-9]+/).map(Number).filter(n => n > 0 && n <= 1000).slice(0, 4);
    S.ema = nums($('#ema').value); S.ma = nums($('#ma').value); S.key = $('#key').value.trim();
    store.set('gr.ema', S.ema); store.set('gr.ma', S.ma); store.set('gr.key', S.key);
    FT.barsAt = 0; DK.rows.clear(); DK.since = 0; DK.at = 0; build();
  };
  new ResizeObserver(() => chart && chart.resize()).observe($('#wrap'));

  fillSymbols();
  build();
  setInterval(() => { if (isFt()) ftPoll(); }, 3000); // rythme du pont MT5
})();
