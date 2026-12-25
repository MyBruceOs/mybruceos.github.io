/* Graphiques : les prix. « FTMO » (ton MT5, via le pont Desk US) et « Direct » (Binance, flux continu).
   Une seule lecture par seconde, quel que soit le nombre de graphiques. */
(() => {
  'use strict';
  const { S, ls, emit, rpc } = GR;
  const BN_REST = 'https://data-api.binance.vision/api/v3/klines', BN_WS = 'wss://data-stream.binance.vision/ws/';

  // src : série envoyée par le pont, d'où l'unité est tirée ou construite
  const TF = {
    '1m': { s: 60, src: '@M1', p: { type: 'minute', span: 1 }, n: '1 minute' },
    '3m': { s: 180, src: '@M1', p: { type: 'minute', span: 3 }, n: '3 minutes' },
    '5m': { s: 300, src: '@M5', p: { type: 'minute', span: 5 }, n: '5 minutes' },
    '15m': { s: 900, src: '', p: { type: 'minute', span: 15 }, n: '15 minutes' },
    '30m': { s: 1800, src: '', p: { type: 'minute', span: 30 }, n: '30 minutes' },
    '1h': { s: 3600, src: '@H1', p: { type: 'hour', span: 1 }, n: '1 heure' },
    '2h': { s: 7200, src: '@H1', p: { type: 'hour', span: 2 }, n: '2 heures' },
    '4h': { s: 14400, src: '@H1', p: { type: 'hour', span: 4 }, n: '4 heures' },
    '1d': { s: 86400, src: '@D1', p: { type: 'day', span: 1 }, n: '1 jour' },
    '1w': { s: 604800, src: '@D1', p: { type: 'week', span: 1 }, n: '1 semaine' }
  };
  const NAMES = { 'US100.cash': 'US100', 'US500.cash': 'SP500', 'US30.cash': 'US30', XAUUSD: 'Or (XAUUSD)', 'DXY.cash': 'Dollar (DXY)', 'USOIL.cash': 'Pétrole', 'GER40.cash': 'DAX', 'UK100.cash': 'FTSE' };
  const DIRECT = [['PAXGUSDT', 'Or (jeton PAXG)', 2], ['BTCUSDT', 'Bitcoin', 2], ['ETHUSDT', 'Ethereum', 2]];
  const isFt = sym => sym.startsWith('ft:'), ticker = sym => sym.slice(3);
  const name = sym => isFt(sym) ? NAMES[ticker(sym)] || ticker(sym) : (DIRECT.find(d => d[0] === ticker(sym)) || [])[1] || ticker(sym);

  /* ---------- Heure du serveur FTMO (New York + 7 h) ---------- */
  const nyFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' });
  const offCache = new Map();
  function srvOffset(t) {   // par heure : le dimanche du changement d'heure n'a pas un seul décalage
    const h = Math.floor(t / 3600);
    if (!offCache.has(h)) {
      const part = nyFmt.formatToParts(new Date(h * 3600000)).find(p => p.type === 'timeZoneName').value;
      offCache.set(h, (parseInt(part.replace('GMT', ''), 10) + 7) * 3600);
    }
    return offCache.get(h);
  }
  // Début de la bougie qui contient t. FTMO : 2h, 4h, jour et semaine calés sur minuit du serveur.
  const WEEK = 604800, MON = 345600;   // le 1er lundi après 1970
  function barStart(t, tf, ft) {
    const s = TF[tf].s;
    if (s <= 3600) return Math.floor(t / s) * s;
    const o = ft ? srvOffset(t) : 0, x = t + o;
    return (s === WEEK ? Math.floor((x - MON) / WEEK) * WEEK + MON : Math.floor(x / s) * s) - o;
  }

  /* ---------- FTMO ---------- */
  const FT = { bars: {}, barsAt: 0, quotes: ls.get('gr.quotes', {}), account: ls.get('gr.account', null), readAt: 0, age: Infinity, busy: false, error: '' };
  const group = (list, tf) => {   // [t, o, h, l, c] -> bougies de l'unité
    const out = [];
    for (const b of list) {
      const ts = barStart(b[0], tf, true) * 1000, c = out[out.length - 1];
      if (c && c.timestamp === ts) { c.high = Math.max(c.high, b[2]); c.low = Math.min(c.low, b[3]); c.close = b[4]; }
      else out.push({ timestamp: ts, open: b[1], high: b[2], low: b[3], close: b[4] });
    }
    return out;
  };
  function ftCandles(sym, tf) {
    const raw = FT.bars[sym + TF[tf].src] || [], out = group(raw, tf);
    if (raw.length && out[0].timestamp !== raw[0][0] * 1000) out.shift();   // première bougie incomplète : l'historique la fournit entière
    return out;
  }

  /* Historique enregistré par le pont, chargé en remontant dans le temps et gardé en mémoire.
     Moins d'une heure : bougies M1, 30 jours. À partir d'une heure : bougies 1h ou jour regroupées par la base, environ 3 ans. */
  const HIST_DAYS = 30, SHORT = 2 * 86400, LONG = 9 * WEEK, LONG0 = MON - 43200;   // tranches longues : coupées le dimanche midi, jamais dans une semaine
  const cache = new Map();
  let gen = 0;   // change à chaque tranche reçue
  function chunk(sym, step, i) {
    const k = sym + step + ':' + i, c = cache.get(k), nowS = Date.now() / 1000;
    const from = step === 60 ? i * SHORT : LONG0 + i * LONG, to = from + (step === 60 ? SHORT : LONG);
    if (c && (c.at > to * 1000 + 3 * 864e5 || Date.now() - c.at < 36e5)) return c.p;
    const p = (step === 60 ? rpc('desk_hist_read', { p_key: S.key, p_sym: sym, p_from: from, p_before: to }).then(r => r.flat())
      : rpc('desk_hist_agg', { p_key: S.key, p_sym: sym, p_step: step, p_from: from, p_before: to }))
      .then(l => { const by = new Map(); l.forEach(b => by.set(b[0], b)); const bars = [...by.values()].sort((a, b) => a[0] - b[0]); const e = cache.get(k); if (e && e.p === p) e.bars = bars; gen++; return bars; });
    cache.set(k, { at: from > nowS ? 0 : Date.now(), p, bars: null });
    p.catch(() => setTimeout(() => { if ((cache.get(k) || {}).p === p) cache.delete(k); }, 2500));   // pas de rafale de demandes si la base ne répond pas
    return p;
  }
  async function ftHistory(sym, tf, before) {
    const long = TF[tf].s >= 3600, step = !long ? 60 : TF[tf].s >= 86400 ? 86400 : 3600;
    const size = long ? LONG : SHORT, base = long ? LONG0 : 0, many = { '1m': 1, '3m': 2, '5m': 3, '15m': 5, '30m': 5, '1h': 1, '2h': 1, '4h': 2 }[tf] || 3;
    const limit = long ? before / 1000 - 5 * 366 * 86400 : Math.floor(Date.now() / 86400000 - HIST_DAYS) * 86400;
    for (let end = before / 1000, last = end, empty = 0; end > limit;) {
      const top = Math.floor((end - 1 - base) / size), ids = [];
      for (let i = top; i > top - many && base + (i + 1) * size > limit; i--) ids.unshift(i);
      let bars = (await Promise.all(ids.map(i => chunk(sym, step, i)))).flat().filter(b => b[0] < last && b[0] >= limit);
      const low = base + ids[0] * size;
      // plus de 6 jours sans bougie (au-delà d'un long week-end férié) : données manquantes, on ne colle pas deux périodes éloignées
      let hole = false;
      for (let i = bars.length - 1, next = last; i >= 0; next = bars[i--][0]) if (next - bars[i][0] > (step === 86400 ? 8 : 6) * 86400) { bars = bars.slice(i + 1); hole = true; break; }
      if (!bars.length) { if (hole || (long && ++empty > 1)) break; end = low; continue; }   // rien sur ces jours-là : on remonte encore
      const list = group(bars, tf).filter(c => c.timestamp < before);
      if (list.length) return { list, more: !hole && low > limit };
      end = low;
    }
    return { list: [], more: false };
  }
  // Bougies 1 minute entre deux dates, si on les a (null = en cours de chargement ou absentes).
  function m1(sym, from, to, ready) {
    const live = FT.bars[sym + '@M1'] || [], l0 = live.length ? live[0][0] : Infinity;
    if (from >= l0) return live.filter(b => b[0] >= from && b[0] < to);
    if (!S.key || from < Date.now() / 1000 - (HIST_DAYS + 1) * 86400) return null;
    let out = [], wait = false;
    for (let i = Math.floor((from - 86400) / SHORT); i * SHORT < Math.min(to, l0); i++) {
      const c = cache.get(sym + 60 + ':' + i);
      if (c && c.bars) out = out.concat(c.bars.filter(b => b[0] >= from && b[0] < to && b[0] < l0)); else { wait = true; chunk(sym, 60, i).then(ready, () => {}); }
    }
    return wait ? null : out.concat(live.filter(b => b[0] < to));
  }

  // Ajoute le dernier prix reçu à la bougie en cours.
  function applyQuote(list, q, tf) {
    if (!q || !list.length || !(q.bid > 0) || !q.t) return;
    const last = list[list.length - 1], ts = barStart(q.t, tf, true) * 1000;
    if (ts < last.timestamp) return;
    if (ts === last.timestamp) { last.close = q.bid; last.high = Math.max(last.high, q.bid); last.low = Math.min(last.low, q.bid); return; }
    list.push({ timestamp: ts, open: q.bid, high: q.bid, low: q.bid, close: q.bid });
  }

  let always = () => false;   // vrai si des alertes doivent être surveillées page cachée
  async function ftPoll() {
    if (!S.key || FT.busy || (document.hidden && !always() && Date.now() - FT.readAt < 20000)) return;
    FT.busy = true;
    try {
      // les bougies ne sont retéléchargées que lorsqu'elles changent (quota de transfert)
      const key = S.key, d = await rpc('desk_read', { p_key: key, p_trades: false, p_bars_after: FT.barsAt });
      if (key !== S.key) return;
      FT.readAt = Date.now(); FT.error = '';
      FT.age = d.updated_at ? d.now - d.updated_at : Infinity;
      FT.quotes = d.quotes || {};
      if (d.account) FT.account = d.account;
      const fresh = !!d.bars;
      if (fresh) { FT.bars = d.bars; FT.barsAt = d.bars_updated_at; ls.set('gr.quotes', FT.quotes); if (FT.account) ls.set('gr.account', FT.account); }
      emit('quotes', fresh);
    } catch (e) { FT.error = e.message; emit('quotes-error', e.message); }
    finally { FT.busy = false; }
  }
  setInterval(ftPoll, 1000);   // une lecture par seconde (pont MT5 : InpSeconds = 1)

  // Prix FTMO reçu : met à jour le graphique abonné. feed : { sym, tf, list(), push(c), reload() }
  function ftUpdate(feed, fresh) {
    const { sym, tf } = feed, shown = feed.list();
    if (!shown.length) return;
    const lastShown = shown[shown.length - 1].timestamp;
    let next;
    if (fresh) {
      next = ftCandles(sym, tf);
      if (next.length && next[0].timestamp > lastShown) return feed.reload();   // longue veille : trou entre les deux séries, on recharge tout
      // corrige sur place les bougies récentes déjà affichées
      const by = new Map(next.map(c => [c.timestamp, c]));
      for (let i = Math.max(0, shown.length - 5); i < shown.length; i++) { const c = by.get(shown[i].timestamp); if (c) Object.assign(shown[i], c); }
      next = next.filter(c => c.timestamp >= lastShown);
      if (!next.length) next = [{ ...shown[shown.length - 1] }];
    } else next = [{ ...shown[shown.length - 1] }];
    applyQuote(next, FT.quotes[sym], tf);
    next.forEach(c => feed.push(c));
  }

  /* ---------- Direct (Binance) ---------- */
  const bn = k => ({ timestamp: +k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] });
  async function bnHistory(sym, tf, end) {
    const r = await fetch(`${BN_REST}?symbol=${sym}&interval=${tf}&limit=1000` + (end ? '&endTime=' + (end - 1) : ''));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).map(bn);
  }
  // Flux continu ; après une coupure, rattrape les bougies manquées avant de reprendre. Rend la fonction d'arrêt.
  function bnStream(feed) {
    const { sym, tf } = feed;
    let ws = null, timer = 0, off = false;
    const open = () => {
      ws = new WebSocket(BN_WS + sym.toLowerCase() + '@kline_' + tf);
      ws.onmessage = ev => {
        const k = JSON.parse(ev.data).k; if (!k || off) return;
        feed.push({ timestamp: k.t, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }); feed.status('live', 'En direct');
      };
      ws.onclose = () => { if (off) return; feed.status('late', 'Flux coupé, reconnexion…'); timer = setTimeout(resume, 2000); };
    };
    const resume = async () => {
      try {
        const list = await bnHistory(sym, tf);
        if (off) return;
        const shown = feed.list(), last = shown.length ? shown[shown.length - 1].timestamp : 0;
        if (list.length && list[0].timestamp > last) return feed.reload();
        list.filter(x => x.timestamp >= last).forEach(feed.push);
        open();
      } catch (e) { if (!off) timer = setTimeout(resume, 5000); }
    };
    open();
    return () => { off = true; clearTimeout(timer); if (ws) { ws.onclose = ws.onmessage = null; ws.close(); } };
  }

  GR.data = { TF, NAMES, DIRECT, isFt, ticker, name, srvOffset, barStart, group, FT, ftCandles, ftHistory, applyQuote, ftUpdate, ftPoll, m1, bnHistory, bnStream, gen: () => gen + ':' + FT.barsAt,
    watchAlways(fn) { always = fn; },
    symbols: () => [...new Set([...Object.keys(NAMES).slice(0, 2), ...Object.keys(FT.quotes)])].map(s => 'ft:' + s).concat(DIRECT.map(d => 'bn:' + d[0])),
    digits: sym => isFt(sym) ? (FT.quotes[ticker(sym)] || {}).dg ?? 2 : (DIRECT.find(d => d[0] === ticker(sym)) || [])[2] ?? 2,
    reset() { FT.barsAt = 0; cache.clear(); } };
})();
