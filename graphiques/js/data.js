/* Graphiques : les prix. « FTMO » (ton MT5, via le pont Desk US) et « Direct » (Binance, flux continu).
   Une seule lecture par seconde, quel que soit le nombre de graphiques. */
(() => {
  'use strict';
  const { S, ls, emit, rpc, since } = GR;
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
  const FT = { bars: {}, barsAt: 0, quotes: ls.get('gr.quotes', {}), account: ls.get('gr.account', null), readAt: 0, age: Infinity, busy: false, error: '', m1End: {} };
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
     Moins d'une heure : bougies M1, depuis le 26/11/2023. À partir d'une heure : bougies 1h ou jour regroupées par la base, environ 3 ans. */
  const HIST0 = Date.UTC(2023, 10, 26) / 1000, KEEP = 160, SHORT = 2 * 86400, LONG = 9 * WEEK, LONG0 = MON - 43200;   // tranches longues : coupées le dimanche midi, jamais dans une semaine
  const cache = new Map();
  let gen = 0;   // change à chaque tranche reçue
  function trim() {   // tranches M1 au-delà du plafond : les moins récemment lues sont oubliées
    if (cache.size <= KEEP) return; const l = [...cache].filter(([k, c]) => c.bars && since(c.used || 0) > 60000).sort((a, b) => a[1].used - b[1].used);
    l.slice(0, cache.size - KEEP).forEach(([k]) => cache.delete(k));
  }
  function chunk(sym, step, i, newer = 0) {   // newer : une lecture plus ancienne que cette heure est refaite
    const k = sym + step + ':' + i, c = cache.get(k), nowS = Date.now() / 1000;
    const from = step === 60 ? i * SHORT : LONG0 + i * LONG, to = from + (step === 60 ? SHORT : LONG);
    if (c) c.used = Date.now();
    if (c && c.at >= newer && (c.at > to * 1000 + 3 * 864e5 || since(c.at) < 36e5)) return c.p;
    const p = (step === 60 ? rpc('desk_hist_read', { p_key: S.key, p_sym: sym, p_from: from, p_before: to }, null, 20000).then(r => r.flat())
      : rpc('desk_hist_agg', { p_key: S.key, p_sym: sym, p_step: step, p_from: from, p_before: to }, null, 20000))
      .then(l => { const by = new Map(); l.forEach(b => by.set(b[0], b)); const bars = [...by.values()].sort((a, b) => a[0] - b[0]); const e = cache.get(k); if (e && e.p === p) { e.bars = bars; e.v = (e.v || 0) + 1; } gen++; return bars; });
    cache.set(k, { at: from > nowS ? 0 : Date.now(), p, bars: c ? c.bars : null, used: Date.now(), v: c ? c.v : 0 }); trim();
    p.catch(() => setTimeout(() => { if ((cache.get(k) || {}).p === p) cache.delete(k); }, 2500));   // pas de rafale de demandes si la base ne répond pas
    return p;
  }
  const MANY = { '1m': 1, '3m': 2, '5m': 3, '15m': 5, '30m': 5, '1h': 1, '2h': 1, '4h': 2 };   // tranches lues d'un coup
  async function ftHistory(sym, tf, before) {
    const long = TF[tf].s >= 3600, step = !long ? 60 : TF[tf].s >= 86400 ? 86400 : 3600;
    const size = long ? LONG : SHORT, base = long ? LONG0 : 0, many = MANY[tf] || 3;
    const limit = long ? before / 1000 - 5 * 366 * 86400 : HIST0;
    for (let end = before / 1000, last = end, empty = 0; end > limit;) {
      const top = Math.floor((end - 1 - base) / size), ids = [];
      for (let i = top; i > top - many && base + (i + 1) * size > limit; i--) ids.unshift(i);
      let bars = (await Promise.all(ids.map(i => chunk(sym, step, i)))).flat().filter(b => b[0] < last && b[0] >= limit);
      const low = base + ids[0] * size;
      // plus de 6 jours sans bougie (au-delà d'un long week-end férié) : données manquantes, on ne colle pas deux périodes éloignées
      let hole = false;
      for (let i = bars.length - 1, next = last; i >= 0; next = bars[i--][0]) if (next - bars[i][0] > (step === 86400 ? 8 : 6) * 86400) { bars = bars.slice(i + 1); hole = true; break; }
      if (!bars.length) { if (hole || (long && ++empty > 1) || (!long && last - low > 9 * 86400)) break; end = low; continue; }   // rien sur ces jours-là : on remonte encore
      const list = group(bars, tf).filter(c => c.timestamp < before);
      if (list.length) return { list, more: !hole && low > limit };
      end = low;
    }
    return { list: [], more: false };
  }
  // Suite d'une période passée, vers la droite (moins d'une heure). live : on a rejoint les bougies en direct
  async function ftNext(sym, tf, after) {
    const s = TF[tf].s, a = after / 1000 + s, now = Date.now() / 1000, many = MANY[tf], cur = ftCandles(sym, tf), l0 = cur.length ? cur[0].timestamp / 1000 : Infinity;
    for (let i = Math.floor((a - 86400) / SHORT); ; i += many) {
      const ids = []; for (let k = i; k < i + many && k * SHORT < now; k++) ids.push(k);
      let bars = (await Promise.all(ids.map(k => chunk(sym, 60, k, (k + 1) * SHORT + 4 * 86400 > now ? Date.now() - 3e5 : 0)))).flat().filter(b => b[0] >= a && b[0] < l0), hole = false;   // les derniers jours grandissent encore dans la base
      for (let k = 0, prev = a; k < bars.length; prev = bars[k++][0]) if (bars[k][0] - prev > 6 * 86400) { bars = bars.slice(0, k); hole = true; break; }
      const end = (i + many) * SHORT, list = group(bars, tf);
      if (!hole && (end >= l0 || end > now)) return { list: list.concat(cur.filter(c => c.timestamp > after && (!list.length || c.timestamp > list[list.length - 1].timestamp))), more: false, live: true };
      if (hole || end - a > 9 * 86400 || list.length) return { list, more: !hole && list.length > 0, live: false };
    }
  }
  // Bougies 1 minute d'une bougie [from, to[, contrôlées : elles doivent redonner son plus haut et son plus bas.
  // null = en cours de chargement, absentes ou incomplètes.
  function m1(sym, from, to, hi, lo, eps, ready) {
    const live = FT.bars[sym + '@M1'] || [], l0 = live.length ? live[0][0] : Infinity, old = [];
    let out = live.filter(b => b[0] >= from && b[0] < to), wait = false;
    if (from < l0) {
      if (!S.key || from < HIST0) return null;
      const end = Math.min(to, l0); let hist = [];
      for (let i = Math.floor((from - 86400) / SHORT); i * SHORT < end; i++) {
        const c = cache.get(sym + 60 + ':' + i);
        if (!c || !c.bars) { wait = true; chunk(sym, 60, i).then(ready, () => {}); continue; }
        hist = hist.concat(c.bars.filter(b => b[0] >= from && b[0] < end));
        c.used = Date.now(); if (since(c.at) > 3e5 && c.at < ((i + 1) * SHORT + 4 * 86400) * 1000) old.push(i);
      }
      out = hist.concat(out);
    }
    if (wait) return null;
    let h = -Infinity, l = Infinity; for (const b of out) { h = Math.max(h, b[2]); l = Math.min(l, b[3]); }
    if (out.length && h >= hi - eps && l <= lo + eps) return out;
    old.forEach(i => chunk(sym, 60, i, Date.now() - 3e5).then(ready, () => {}));   // page ouverte depuis longtemps : la tranche a grandi dans la base
    return null;
  }

  /* Bougies terminées de [a, b[ pour la relecture : [heure, o, h, l, c, durée]. Une heure est donnée minute par minute
     quand ses bougies M1 sont complètes ; sinon en un bloc (« gros »), seulement pour les unités d'une heure et plus. */
  async function fine(sym, a, b, gros) {
    const t1 = Math.min(b, Math.floor(GR.db.now() / 60000) * 60); if (!(t1 > a)) return [];
    const get = async (step, src, size, base, back, from) => {
      const ids = []; for (let i = Math.floor((from - back - base) / size); base + i * size < t1; i++) ids.push(i);
      const by = new Map(); (await Promise.all(ids.map(i => chunk(sym, step, i)))).flat().concat(FT.bars[sym + src] || []).forEach(x => { if (x[0] >= from && x[0] + step <= t1) by.set(x[0], x); });
      return by;
    };
    const lim = HIST0, h0 = Math.ceil(a / 3600) * 3600;
    const [M, H] = await Promise.all([t1 > lim ? get(60, '@M1', SHORT, 0, 86400, Math.max(a, lim)) : new Map(), gros ? get(3600, '@H1', LONG, LONG0, 0, h0) : new Map()]);
    const hours = new Map(); M.forEach(x => { const h = Math.floor(x[0] / 3600) * 3600; if (!hours.has(h)) hours.set(h, []); hours.get(h).push([x[0], x[1], x[2], x[3], x[4], 60]); });
    H.forEach((x, h) => {
      const l = hours.get(h); let hi = -Infinity, lo = Infinity; if (l) l.forEach(y => { hi = Math.max(hi, y[2]); lo = Math.min(lo, y[3]); });
      const e = Math.abs(x[4]) * 2e-5; if (!l || hi < x[2] - e || lo > x[3] + e) hours.set(h, [[x[0], x[1], x[2], x[3], x[4], 3600]]);
    });
    return [...hours.values()].flat().sort((x, y) => x[0] - y[0]);
  }

  /* Bougies 1 minute ou 1 heure terminées de [a, b[, lues sans attendre : { list: [[heure, o, h, l, c]], wait }.
     Ce qui manque est demandé ; l'événement « bars » prévient quand c'est arrivé. FTMO, et Binance en 1 heure seulement. */
  const asked = new WeakSet(), told = p => { if (asked.has(p)) return; asked.add(p); p.then(() => GR.emit('bars'), () => setTimeout(() => GR.emit('bars'), 5000)); };
  const BH = 1000 * 3600, bh = new Map();
  function bars(ft, sym, step, a, b) {
    const by = new Map(), put = x => { if (x[0] >= a && x[0] + step <= b) by.set(x[0], x); }; let wait = false;
    if (!ft) {
      const end = Math.floor(b / 3600) * 3600e3;   // début de l'heure en cours : tout ce qui précède est fini
      for (let i = Math.floor(a / BH); i * BH < b; i++) {
        const k = sym + i; let c = bh.get(k);
        if (!c || (c.at < Math.min(end, (i + 1) * BH * 1000) && !c.busy)) {
          const at = Date.now(), old = c && c.list; bh.set(k, c = { at, busy: true, list: old }); const me = c;
          c.p = bnHistory(sym, '1h', (i + 1) * BH * 1000, 1000, i * BH * 1000 || 1).then(l => { me.list = l.map(z => [z.timestamp / 1000, z.open, z.high, z.low, z.close]); me.busy = false; gen++; }, e => { setTimeout(() => { if (bh.get(k) === me) { if (old) { me.busy = false; me.at = 0; } else bh.delete(k); } }, 4000); throw e; });
        }
        if (c.busy) told(c.p); if (c.list) c.list.forEach(put); else wait = true;
      }
    } else if (S.key) {
      const m = step === 60, live = FT.bars[sym + (m ? '@M1' : '@H1')] || [], l0 = live.length ? live[0][0] : Infinity, size = m ? SHORT : LONG, base = m ? 0 : LONG0;
      if (m) a = Math.max(a, HIST0);
      if (a < l0) for (let i = Math.floor((a - (m ? 86400 : 0) - base) / size); base + i * size < Math.min(b, l0); i++) { const p = chunk(sym, step, i), c = cache.get(sym + step + ':' + i); told(p); if (c && c.bars) c.bars.forEach(put); else wait = true; }
      live.forEach(put);
    } else wait = true;
    return { list: [...by.values()].sort((x, y) => x[0] - y[0]), wait };
  }

  // Ajoute le dernier prix reçu à la bougie en cours.
  function applyQuote(list, q, tf) {
    if (!q || !list.length || !(q.bid > 0) || !q.t) return;
    const last = list[list.length - 1], ts = barStart(q.t, tf, true) * 1000;
    if (ts < last.timestamp) return;
    if (ts === last.timestamp) { last.close = q.bid; last.high = Math.max(last.high, q.bid); last.low = Math.min(last.low, q.bid); return; }
    list.push({ timestamp: ts, open: q.bid, high: q.bid, low: q.bid, close: q.bid });
  }

  const age = () => FT.age + since(FT.readAt) / 1000;   // secondes depuis le dernier envoi de MT5
  function quoteM1() {   // le prix du moment complète aussi les bougies 1 minute gardées en mémoire
    for (const s in FT.quotes) {
      const q = FT.quotes[s], l = FT.bars[s + '@M1']; if (!l || !l.length || !(q.bid > 0) || !q.t) continue;
      const t = Math.floor(q.t / 60) * 60, z = l[l.length - 1];
      if (t > z[0]) l.push([t, q.bid, q.bid, q.bid, q.bid]); else if (t === z[0]) { z[2] = Math.max(z[2], q.bid); z[3] = Math.min(z[3], q.bid); z[4] = q.bid; }
    }
  }

  let always = () => false, barsRead = 0;   // vrai si des alertes doivent être surveillées page cachée
  async function ftPoll() {
    if (!S.key || FT.busy || (document.hidden && !always() && since(FT.readAt) < 20000)) return;
    FT.busy = true;
    try {
      // les bougies ne sont retéléchargées que lorsqu'elles changent (quota de transfert)
      const key = S.key, d = await rpc('desk_read', { p_key: key, p_trades: false, p_bars_after: document.hidden && since(barsRead) < 60000 ? 4e9 : FT.barsAt });   // page cachée : bougies une fois par minute au plus
      if (key !== S.key) return;
      FT.readAt = Date.now(); FT.error = '';
      FT.age = d.updated_at ? d.now - d.updated_at : Infinity;
      FT.quotes = d.quotes || {};
      if (d.account) FT.account = d.account;
      const fresh = !!d.bars;
      if (fresh) { barsRead = Date.now(); FT.bars = d.bars; FT.m1End = {}; for (const s in FT.quotes) { const l = d.bars[s + '@M1']; if (l && l.length) FT.m1End[s] = l[l.length - 1][0]; }   // la dernière bougie 1 minute n'est pas finie
        FT.barsAt = d.bars_updated_at; ls.set('gr.quotes', FT.quotes); if (FT.account) ls.set('gr.account', FT.account); }
      quoteM1();
      emit('quotes', fresh);
    } catch (e) { FT.error = e.message; emit('quotes-error', e.message); }
    finally { FT.busy = false; }
  }
  setInterval(ftPoll, 1000);   // une lecture par seconde (pont MT5 : InpSeconds = 1)

  /* Met d'accord les bougies affichées avec une liste sûre : corrige sur place, recharge s'il en manque une.
     Rend les bougies à ajouter à droite, ou null si le graphique se recharge.
     feed : { sym, tf, list(), push(c), reload(trou), forget(), status() } */
  function mend(feed, next) {
    const shown = feed.list(); let i = shown.length - 1, deep = false;
    if (!next.length || i < 0) return [];
    const last = shown[i].timestamp, first = shown[0].timestamp;
    if (next[0].timestamp > last) { feed.reload(); return null; }   // longue veille : trou entre les deux séries
    for (let j = next.length - 1; j >= 0; j--) {
      const c = next[j]; if (c.timestamp > last) continue; if (c.timestamp < first) break;
      while (shown[i].timestamp > c.timestamp) i--;
      const s = shown[i];
      if (s.timestamp !== c.timestamp) { if (feed.reload(true)) return null; continue; }   // bougie arrivée en retard
      if (s.open !== c.open || s.high !== c.high || s.low !== c.low || s.close !== c.close) { if (i < shown.length - 6) deep = true; Object.assign(s, c); }
    }
    if (deep) feed.forget();   // une bougie ancienne a changé : indicateurs recalculés en entier
    return next.filter(c => c.timestamp >= last);
  }
  // Prix FTMO reçu : met à jour le graphique abonné.
  function ftUpdate(feed, fresh) {
    const { sym, tf } = feed, shown = feed.list();
    if (!shown.length) return;
    let next = fresh ? mend(feed, ftCandles(sym, tf)) : [];
    if (!next) return;
    if (!next.length) next = [{ ...shown[shown.length - 1] }];
    applyQuote(next, FT.quotes[sym], tf);
    next.forEach(c => feed.push(c));
  }

  /* ---------- Direct (Binance) ---------- */
  const bn = k => ({ timestamp: +k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] });
  async function bnHistory(sym, tf, end, n = 1000, start = 0) {
    const [r, d] = await GR.ask(`${BN_REST}?symbol=${sym}&interval=${tf}&limit=${n}` + (end ? '&endTime=' + (end - 1) : '') + (start ? '&startTime=' + start : ''));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return d.map(bn);
  }
  // Flux continu ; après une coupure ou un silence, rattrape les bougies manquées. Rend la fonction d'arrêt.
  function bnStream(feed) {
    const { sym, tf } = feed;
    let ws = null, timer = 0, off = false, heard = 0;
    const read = async n => { const list = await bnHistory(sym, tf, 0, n); if (off) return; const l = mend(feed, list); if (l) l.forEach(feed.push); };
    const cut = () => { clearTimeout(timer); if (ws) { ws.onopen = ws.onclose = ws.onmessage = null; ws.close(); ws = null; } };
    const open = () => {
      heard = Date.now(); ws = new WebSocket(BN_WS + sym.toLowerCase() + '@kline_' + tf);
      ws.onopen = () => { heard = Date.now(); feed.status('live', 'En direct'); read(3).catch(() => {}); };   // la bougie a pu changer pendant la connexion
      ws.onmessage = ev => {
        const k = JSON.parse(ev.data).k; if (!k || off) return; heard = Date.now();
        feed.push({ timestamp: k.t, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }); feed.status('live', 'En direct');
      };
      ws.onclose = () => { if (off) return; ws = null; feed.status('late', 'Flux coupé, reconnexion…'); timer = setTimeout(resume, 2000); };
    };
    const resume = async () => {
      try { await read(1000); if (!off) open(); }
      catch (e) { if (!off) { feed.status('late', 'Flux coupé : ' + e.message); timer = setTimeout(resume, 5000); } }
    };
    const watch = setInterval(() => { if (ws && since(heard) > 30000) { cut(); feed.status('late', 'Rien reçu depuis 30 s, reconnexion…'); resume(); } }, 3000);
    open();
    return () => { off = true; clearInterval(watch); cut(); };
  }

  /* Prix de la liste d'actifs et des alertes « Direct » : un seul flux, ouvert seulement si quelqu'un en a besoin.
     quotes[symbole] = { p: prix, o: prix 24 h plus tôt, t: heure } */
  const BN = { quotes: {}, wants: [] };
  let mini = null, miniKey = '', miniAt = 0, miniTry = 0;
  setInterval(() => {
    const l = [...new Set(BN.wants.flatMap(f => f()))].sort(), key = l.join();
    if (mini && (key !== miniKey || since(miniAt) > 30000)) { mini.onclose = mini.onmessage = null; mini.close(); mini = null; miniTry = 0; }
    if (!key || mini || since(miniTry) < 5000) return;
    miniKey = key; miniTry = miniAt = Date.now(); mini = new WebSocket(BN_WS.replace('/ws/', '/stream?streams=') + l.map(s => s.toLowerCase() + '@miniTicker').join('/'));
    mini.onclose = () => { mini = null; };
    mini.onmessage = ev => { const d = JSON.parse(ev.data).data; if (!d || !d.s) return; miniAt = Date.now(); BN.quotes[d.s] = { p: +d.c, o: +d.o, t: d.E / 1000 }; emit('bn-quotes', d.s); };
  }, 1000);

  GR.data = { BN, fine, bars, HIST0, ftNext, TF, NAMES, DIRECT, isFt, ticker, name, srvOffset, barStart, group, FT, ftCandles, ftHistory, applyQuote, ftUpdate, ftPoll, age, m1, bnHistory, bnStream, gen: () => gen + ':' + FT.barsAt,
    watchAlways(fn) { always = fn; },
    symbols: () => [...new Set([...Object.keys(NAMES).slice(0, 2), ...Object.keys(FT.quotes)])].map(s => 'ft:' + s).concat(DIRECT.map(d => 'bn:' + d[0])),
    digits: sym => isFt(sym) ? (FT.quotes[ticker(sym)] || {}).dg ?? 2 : (DIRECT.find(d => d[0] === ticker(sym)) || [])[2] ?? 2,
    reset() { FT.barsAt = 0; cache.clear(); bh.clear(); } };
})();
