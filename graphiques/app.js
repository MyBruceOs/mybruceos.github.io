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
      if (out.length && agg[0].timestamp !== out[0].timestamp) agg.shift();   // première bougie incomplète : l'historique la fournit entière
      out = agg;
    }
    return out;
  }

  // Historique M1 enregistré par le pont (une ligne par journée), 30 jours, chargé en remontant dans le temps.
  // Les autres unités (sauf 1d) sont construites avec ces mêmes bougies.
  const HIST_DAYS = 30, HIST_PAGE = { '1m': 2, '5m': 5 };
  async function ftHistory(sym, tf, before) {
    const limit = Math.floor(Date.now() / 86400000 - HIST_DAYS) * 86400, days = HIST_PAGE[tf] || 10, step = TF[tf].s;
    for (let end = before / 1000, last = end; end > limit;) {
      const from = Math.max(limit, end - days * 86400);
      const r = await fetch(SB_URL + '/rest/v1/rpc/desk_hist_read', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify({ p_key: S.key, p_sym: sym, p_from: from, p_before: end }) });
      const chunks = await r.json();
      if (!r.ok) throw new Error(chunks.message || 'HTTP ' + r.status);
      const by = new Map();
      chunks.forEach(k => k.forEach(b => { if (b[0] < last) by.set(b[0], b); }));
      let bars = [...by.values()].sort((a, b) => a[0] - b[0]);
      // plus de 6 jours sans bougie (au-delà d'un long week-end férié) : données manquantes, on ne colle pas deux périodes éloignées
      let hole = false;
      for (let i = bars.length - 1, next = last; i >= 0; next = bars[i--][0]) if (next - bars[i][0] > 6 * 86400) { bars = bars.slice(i + 1); hole = true; break; }
      if (!bars.length) { if (hole) break; end = from; continue; }   // rien sur ces jours-là : on remonte encore
      const list = [];
      for (const b of bars) {
        const ts = (step === 14400 ? h4Start(b[0]) : Math.floor(b[0] / step) * step) * 1000, c = list[list.length - 1];
        if (ts >= before) continue;
        if (c && c.timestamp === ts) { c.high = Math.max(c.high, b[2]); c.low = Math.min(c.low, b[3]); c.close = b[4]; }
        else list.push({ timestamp: ts, open: b[1], high: b[2], low: b[3], close: b[4] });
      }
      return { list, more: !hole && bars[0][0] > limit };
    }
    return { list: [], more: false };
  }

  // Ajoute le dernier prix reçu à la bougie en cours.
  function applyQuote(list, q, tf) {
    if (!q || !list.length || !(q.bid > 0) || !q.t) return;
    const last = list[list.length - 1], step = TF[tf].s, t0 = last.timestamp / 1000;
    if (q.t < t0) return;
    if (q.t < t0 + step) { last.close = q.bid; last.high = Math.max(last.high, q.bid); last.low = Math.min(last.low, q.bid); return; }
    const o = srvOffset(q.t);
    const ts = (step >= 14400 ? Math.floor((q.t + o) / step) * step - o : t0 + Math.floor((q.t - t0) / step) * step) * 1000;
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
      if (next.length && next[0].timestamp > lastShown) return chart.resetData();   // longue veille : trou entre les deux séries, on recharge tout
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
  // Reprise après une coupure : rattrape les bougies manquées avant de rouvrir le flux.
  async function bnResume(sym, tf, push, c) {
    try {
      const list = await bnHistory(sym, tf);
      if (c !== chart) return;
      const shown = c.getDataList(), last = shown.length ? shown[shown.length - 1].timestamp : 0;
      if (list.length && list[0].timestamp > last) return c.resetData();
      list.filter(x => x.timestamp >= last).forEach(push);
      bnStream(sym, tf, push);
    } catch (e) { if (c === chart) wsTimer = setTimeout(() => bnResume(sym, tf, push, c), 5000); }
  }
  function bnStream(sym, tf, push) {
    bnStop();
    ws = new WebSocket(BN_WS + sym.toLowerCase() + '@kline_' + tf);
    ws.onmessage = ev => {
      const k = JSON.parse(ev.data).k; if (!k) return;
      const c = { timestamp: k.t, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v };
      push(c); showPrice(c.close, 2); status('live', 'En direct');
    };
    ws.onclose = () => { status('late', 'Flux coupé, reconnexion…'); const c = chart; wsTimer = setTimeout(() => bnResume(sym, tf, push, c), 2000); };
  }

  /* ---------- Dessins ---------- */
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
        figs.push({ type: 'text', ignoreEvent: true, attrs: { x: Math.max(x, 0) + 4, y: y - 2, text: `${(l * 100).toLocaleString('fr-FR')} %  ${(a + (b - a) * l).toFixed(dg)}`, baseline: 'bottom' }, styles: { color, backgroundColor: 'transparent', size: 11 } });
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
  let chart = null, selected = null, pending = null, restored = false, muted = false;
  const drawKey = () => 'gr.draw.' + S.sym;

  // Un point plus ancien que la première bougie chargée est placé par la bibliothèque à l'heure d'horloge :
  // le week-end compterait comme des bougies et une oblique changerait de prix. On le replace donc selon
  // le temps réellement coté (bougies H1, puis jours ouvrés). Les dates d'origine restent dans la sauvegarde.
  const firstBar = () => { const l = chart.getDataList(); return l.length ? l[0].timestamp / 1000 : 0; };
  function weekdayTime(a, b) {   // secondes cotées entre a et b : 23 h par jour, hors samedi et dimanche (heure du serveur)
    let s = 0;
    for (let t = a; t < b;) {
      const o = srvOffset(t), day = Math.floor((t + o) / 86400), end = Math.min(b, (day + 1) * 86400 - o), wd = (day + 4) % 7;
      if (wd !== 0 && wd !== 6) s += (end - t) * 23 / 24;
      t = Math.max(end, t + 1);
    }
    return s;
  }
  function tradedTime(a, first) {
    const h = FT.bars[ticker() + '@H1'] || [], h0 = h.length ? h[0][0] : first;
    let s = a < h0 ? weekdayTime(a, Math.min(h0, first)) : 0;
    for (const x of h) if (x[0] < first && x[0] + 3600 > a) s += Math.min(x[0] + 3600, first) - Math.max(x[0], a);
    return s * (TF[S.tf].s >= 14400 ? 24 / 23 : 1);   // une journée de 23 h fait 6 bougies H4 et 1 bougie D1
  }
  function toShown(ts) {
    const f = firstBar(), t = ts / 1000;
    return !isFt() || !f || !(t < f) ? ts : Math.round(f - tradedTime(t, f)) * 1000;
  }
  function toReal(ts) {   // inverse de toShown, pour un dessin déplacé
    const f = firstBar(), t = ts / 1000;
    if (!isFt() || !f || !(t < f)) return ts;
    let lo = f - (f - t) * 2 - 14 * 86400, hi = f;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tradedTime(m, f) > f - t) lo = m; else hi = m; }
    return Math.round(hi) * 1000;
  }
  function save() {
    if (!restored || muted) return;
    const list = chart.getOverlays({ groupId: 'user' }).filter(o => o.id !== pending)
      .map(o => ({ name: o.name, points: o.points.map((p, i) => {
        const k = o.extendData && o.extendData[i];
        return { timestamp: k && k.shown === p.timestamp ? k.real : toReal(p.timestamp), value: p.value };
      }) }));
    store.set(drawKey(), list);
  }
  // Redessine depuis la sauvegarde, une fois les bougies chargées ou si un autre onglet l'a modifiée.
  function restore() {
    muted = true; selected = null;
    chart.getOverlays({ groupId: 'user' }).filter(o => o.id !== pending).forEach(o => chart.removeOverlay({ id: o.id }));
    store.get(drawKey(), []).forEach(o => {
      const map = o.points.map(p => ({ real: p.timestamp, shown: toShown(p.timestamp) }));
      chart.createOverlay({ ...overlayOpts(o.name, o.points.map((p, i) => ({ timestamp: map[i].shown, value: p.value }))), extendData: map });
    });
    restored = true;
    setTimeout(() => { muted = false; });
  }
  window.addEventListener('storage', e => { if (e.key === drawKey() && restored) restore(); });
  // Point posé sur l'axe des prix (sans date) ou des heures (sans prix).
  function finishDraw(id) {
    const o = chart.getOverlays({ id })[0];
    if (!o) return;
    const l = chart.getDataList(), last = l[l.length - 1].timestamp;
    if (o.name !== 'verticalStraightLine' && o.points.some(p => !Number.isFinite(p.value))) { chart.removeOverlay({ id }); return; }
    if (o.points.some(p => !Number.isFinite(p.timestamp))) chart.overrideOverlay({ id, points: o.points.map(p => Number.isFinite(p.timestamp) ? p : { timestamp: last, value: p.value }) });
    save();
  }
  function pressTool(name) { document.querySelectorAll('#tools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === name)); }
  function overlayOpts(name, points) {
    return {
      name, points, groupId: 'user', mode: 'weak_magnet',
      onDrawEnd: e => { const c = chart, id = e.overlay.id; pending = null; pressTool(''); setTimeout(() => { if (c === chart) finishDraw(id); }); },
      // clic droit : annule un tracé en cours, n'efface jamais un dessin terminé
      onRightClick: e => { if (e.overlay.id === pending) { cancelPending(); pressTool(''); } e.preventDefault(); },
      onPressedMoveEnd: () => { setTimeout(save); },
      onSelected: e => { selected = e.overlay.id; },
      onDeselected: () => { selected = null; },
      onRemoved: e => { const c = chart; if (e.overlay.id === pending) pending = null; setTimeout(() => { if (c === chart) save(); }); }
    };
  }
  function cancelPending() { if (pending) { const id = pending; pending = null; chart.removeOverlay({ id }); } }
  function useTool(name) {
    if (name === 'del') { if (selected) chart.removeOverlay({ id: selected }); selected = null; return; }
    if (name === 'clear') { if (confirm('Effacer tous les dessins de cet actif ?')) { cancelPending(); pressTool(''); chart.removeOverlay({ groupId: 'user' }); save(); } return; }
    cancelPending(); pressTool(restored ? name : '');
    if (!restored) return;   // pas de tracé tant que les bougies ne sont pas là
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
    const filled = d.fill && (d.etat === 'rempli' || (d.etat === 'pret' && d.mode === 'lr'));   // FTSE matin : entrée au marché, « pret » reste affiché 3 min
    const open = d.fin > Date.now() / 1000;                                      // après la fin des entrées, un ordre n'existe plus
    const waiting = placed => red ? 'non pris' : placed ? 'ordre en attente' : 'setup prêt, sans ordre';
    const add = (o, r, done) => out.push({ ...o, red, run: !done, label: o.name + ' · ' + (o.wait || (done ? fmtR(r) : 'en cours')) + (o.real ? ' · pris' : ''), color: o.wait || !done ? '#e4a24a' : r > 0 ? '#26a69a' : r < 0 ? '#ef5350' : '#d6dae1' });
    if (filled) {
      const end = s2 ? x.t1 || x[ref] : x[ref], r = s2 ? +s2.t1 : +(d.res || {})[ref], done = !!(end || d.fini) && isFinite(r);
      add({ name: side, t: d.fill, end: done ? end || d.fin : 0, e: d.entry, sl: d.sl, tp: d.tp[ref], real: !!d.pris }, r, done);
    } else if (d.etat === 'pret' && !d.fini && (open || d.pris)) add({ name: side, t: d.mss.t, end: 0, e: d.entry, sl: d.sl, tp: d.tp[ref], real: !!d.pris, wait: !d.pris && waiting(d.ordre) }, 0, false);
    if (s2) add({ name: side + ' 2', t: s2.fill, end: s2.fini ? x.s2 || d.fin : 0, e: s2.e, sl: s2.sl, tp: s2.tp, real: !!d.pris2 }, +s2.r, !!s2.fini);
    else if (d.s2 && d.s2.etat === 'pret' && d.s2.e && !d.fini && (open || d.pris2)) add({ name: side + ' 2', t: d.s2.t0, end: 0, e: d.s2.e, sl: d.s2.sl, tp: d.s2.tp, real: !!d.pris2, wait: !d.pris2 && waiting(d.ordre2) }, 0, false);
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
      if (DK.err) { DK.err = false; DK.sig = '-'; }
      deskDraw();
    } catch (e) { DK.err = true; $('#desk').textContent = 'Desk Key · erreur'; }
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
    bnStop(); FT.push = null; FT.waiting = null; selected = pending = null; restored = muted = false; pressTool('');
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
    // bougies D1 de FTMO : elles commencent à minuit serveur (23 h la veille à Paris), on affiche la date de séance
    if (ft && tf === '1d') {
      const utc = new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      c.setFormatter({ formatDate: ({ timestamp, template }) => klinecharts.utils.formatDate(utc, timestamp + srvOffset(timestamp / 1000) * 1000, template) });
    }
    c.setSymbol({ ticker: NAMES[sym] || sym, pricePrecision: dg, volumePrecision: 2 });
    c.setPeriod(TF[tf].p);
    c.setDataLoader({
      getBars: async function getBars({ type, timestamp, callback }) {
        try {
          if (ft) {
            if (type === 'forward' && tf !== '1d') {
              const h = await ftHistory(sym, tf, timestamp);
              if (c !== chart) return;
              callback(h.list, { forward: h.more, backward: false });
              if (h.list.length) restore();   // les dessins anciens retrouvent leurs vraies bougies
              return;
            }
            if (type !== 'init') return callback([], false);
            const load = () => {
              const list = ftCandles(sym, tf);
              if (!list.length) return false;
              applyQuote(list, FT.quotes[sym], tf); callback(list, { forward: tf !== '1d', backward: false }); message(''); restore(); return true;
            };
            if (!S.key) { callback([], false); status('late', 'MT5 non connecté'); message('Ouvre les réglages (⚙) et colle ta clé MT5 pour voir tes prix FTMO.'); return; }
            if (!load()) {
              message(FT.readAt ? tf === '1m' ? 'Pas de bougies 1 minute : installe le pont MT5 1.12 et vérifie que ce symbole est dans « InpSymbols ».' : 'Pas encore de bougies pour cet actif : ajoute son symbole dans « InpSymbols » du pont MT5.' : 'En attente de MT5…');
              FT.waiting = () => {
                if (c !== chart) return;
                if ((FT.quotes[sym]?.dg ?? dg) !== dg) return build();   // nombre de décimales connu au premier prix reçu
                if (load()) FT.waiting = null;
              };
            }
          } else {
            if (type === 'backward') return callback([], false);
            const list = await bnHistory(sym, tf, type === 'forward' ? timestamp : 0);
            if (c !== chart) return;
            callback(list, { forward: list.length === 1000, backward: false });
            if (type === 'init') { message(''); restore(); }
          }
        } catch (e) {
          if (c !== chart) return;
          // on réessaie : plus tôt dans l'historique, ou le chargement initial
          if (type === 'forward') { setTimeout(() => { if (c === chart) callback([], { forward: true, backward: false }); }, 3000); return; }
          setTimeout(() => { if (c === chart) getBars({ type, timestamp, callback }); }, 5000);
          status('late', 'Source injoignable'); message('Impossible de charger les prix (' + e.message + '). Nouvel essai…');
        }
      },
      subscribeBar: ({ callback }) => {
        if (ft) FT.push = callback;
        else bnStream(sym, tf, bar => { if (c === chart) callback(bar); });
      },
      unsubscribeBar: () => { if (!ft) bnStop(); else FT.push = null; }
    });
    indicators();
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
  setInterval(() => { if (isFt()) ftPoll(); }, 1000); // une lecture par seconde (pont MT5 : InpSeconds = 1)
})();
