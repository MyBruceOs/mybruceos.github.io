/* Graphiques : relecture du marché. Une seule heure jouée pour tous les graphiques à l'écran.
   Chaque bougie se construit minute par minute (avant le 26/11/2023 : heure par heure). Rien de ce qui suit
   l'heure jouée n'est donné au graphique : ni bougie, ni prix en direct, ni position de Desk Key. */
(() => {
  'use strict';
  const { $, ls, emit, on, data, draw, kit, db } = GR, { h, ib, toast, win, select } = kit;
  const R = { on: false, pick: false, t: 0, play: false, wait: false, speed: ls.get('gr.rspeed', 1) };
  const SPEED = [[.2, '1 bougie en 5 s'], [.5, '1 bougie en 2 s'], [1, '1 bougie/s'], [2, '2 bougies/s'], [5, '5 bougies/s'], [10, '10 bougies/s']];
  const minute = () => Math.floor(db.now() / 60000) * 60, startOf = (v, t) => data.barStart(t, v.tf, v.ft);

  /* ---------- Bougies ---------- */
  // Bougies fines terminées de [a, b[ : { bars: [[heure, o, h, l, c, durée, volume]], to: lu jusque-là }
  async function read(v, a, b) {
    const now = minute(); b = Math.min(b, now); if (b <= a) return { bars: [], to: a };
    if (v.ft) return { bars: await data.fine(v.ticker, a, b, v.step >= 3600), to: b };
    const k = v.step <= 3600 ? '1m' : v.step <= 14400 ? '5m' : v.step <= 86400 ? '15m' : '1h', s = data.TF[k].s, l = await data.bnHistory(v.ticker, k, b * 1000, 1000, a * 1000);
    const bars = l.map(c => [c.timestamp / 1000, c.open, c.high, c.low, c.close, s, c.volume]).filter(x => x[0] >= a && x[0] + s <= b);
    return { bars, to: l.length === 1000 && bars.length ? bars[bars.length - 1][0] + s : b };
  }
  function merge(v, z, x) {   // ajoute une bougie fine à la bougie z, ou en commence une autre
    const ts = startOf(v, x[0]) * 1000;
    if (!z || ts > z.timestamp) return { timestamp: ts, open: x[1], high: x[2], low: x[3], close: x[4], volume: x[6] };
    return { ...z, high: Math.max(z.high, x[2]), low: Math.min(z.low, x[3]), close: x[4], volume: (z.volume || 0) + (x[6] || 0) };
  }
  // Appelé par le graphique à la place du chargement normal : bougies finies avant l'heure jouée, puis la bougie en cours
  async function start(v) {
    const t = R.t, a = startOf(v, t), p = v.tape = { buf: [], i: 0, to: a, busy: false, ready: false }; v.status('', 'Relecture');
    const past = async () => {
      if (!v.ft) { const list = await data.bnHistory(v.ticker, v.tf, a * 1000); return { list, more: list.length === 1000 }; }
      const l = data.ftCandles(v.ticker, v.tf).filter(c => c.timestamp < a * 1000); return l.length ? { list: l, more: true } : data.ftHistory(v.ticker, v.tf, a * 1000);
    };
    const [l, f] = await Promise.all([past(), read(v, a, t)]), list = l.list.filter(c => c.timestamp < a * 1000);
    let z = null; f.bars.forEach(x => { z = merge(v, z, x); }); if (z) list.push(z);
    if (f.bars.length) { const x = f.bars[f.bars.length - 1]; p.to = x[0] + x[5]; }
    return { list, more: l.more };
  }
  function ready(v) {
    if (!v.replay || !v.tape) return; v.tape.ready = true; v.host.classList.remove('wait'); if (R.fresh.delete(v) && v.list().length) v.leadTo(v.list().length + .25 * v.w() / v.bs());   // de la place à droite pour la suite
    sync(v); fill(v); paint();
  }
  const none = v => !v.list().length && v.ft && v.step < 3600 && R.t < minute() - 30 * 86400;   // unité sans bougies à cette date
  const rate = v => R.speed * v.step / 60, atNow = v => v.tape.to >= minute();   // minutes de marché par seconde ; tout est chargé jusqu'au présent
  async function fill(v) {   // garde quelques secondes d'avance
    const p = v.tape; if (p && p.ready && none(v)) { p.to = Math.max(p.to, R.t); return; }
    if (!p || !p.ready || p.busy || atNow(v) || p.buf.length - p.i > Math.max(600, v.step / 40, rate(v) * 4) || GR.since(p.fail || 0) < 2000) return;
    p.busy = true; const span = (v.step >= 86400 ? 14 : v.step >= 3600 ? 6 : 2) * 86400;
    try { const r = await read(v, p.to, Math.ceil((p.to + span) / 3600) * 3600); if (v.tape !== p) return; p.buf = p.buf.slice(p.i).concat(r.bars); p.i = 0; p.to = r.to; }
    catch (e) { p.fail = Date.now(); if (v.tape === p) v.status('late', 'Relecture : ' + e.message); return; }
    finally { p.busy = false; }
    v.status('', 'Relecture'); sync(v);
  }
  function sync(v) {   // amène un graphique à l'heure jouée
    const p = v.tape; if (!p || !p.ready || !v.feed) return;
    const D = v.list(); let z = D[D.length - 1], x, any = false;
    while ((x = p.buf[p.i]) && x[0] + x[5] <= R.t) { const n = merge(v, z, x); if (any && n.timestamp !== z.timestamp) v.feed.push(z); z = n; any = true; p.i++; }
    if (any) { v.say(''); v.feed.push(z); }
    fill(v);
  }

  /* ---------- Lecture : le graphique actif donne le pas ---------- */
  function move(j) {   // joue jusqu'à la bougie fine de rang j comprise
    const x = GR.vue.tape.buf[j]; R.t = Math.max(R.t, x[0] + x[5]); GR.vues.forEach(sync); label();
  }
  function stuck(v) {   // pas de bougies ici : ne pas sauter des semaines plus loin
    const x = v.tape.buf[v.tape.i]; if (!v.tape.ready || !(none(v) || (x && x[0] - R.t > 6 * 86400))) return false;
    R.play = R.step = R.wait = false; paint(); toast('Pas de bougies ' + v.tf + ' à cette date : choisis 1h ou plus.'); return true;
  }
  function empty(v) {   // plus rien d'avance : en chargement, ou arrivé au présent
    const p = v.tape; if (p && p.ready && !p.busy && atNow(v)) { stop(); toast('La relecture a rejoint le présent : retour au direct.'); return; }
    if (!R.wait) { R.wait = true; label(); } fill(v);
  }
  function candle() {   // jusqu'à la fin de la bougie affichée ; si elle est finie, la suivante
    const v = GR.vue, p = v.tape; if (p && stuck(v)) return; if (!p || !p.ready || p.i >= p.buf.length) { R.step = true; return empty(v); }
    const s = startOf(v, p.buf[p.i][0]); let j = p.i; while (j + 1 < p.buf.length && startOf(v, p.buf[j + 1][0]) === s) j++;
    if (j === p.buf.length - 1 && !atNow(v)) { R.step = true; return empty(v); }   // la fin de la bougie n'est pas encore chargée
    R.step = R.wait = false; move(j);
  }
  let last = 0, acc = 0;
  setInterval(() => {
    const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; if (!R.on) return;
    if (R.step) return candle(); if (!R.play) return;
    const v = GR.vue, p = v.tape; if (p && stuck(v)) return; if (!p || !p.ready || p.i >= p.buf.length) return empty(v);
    if (R.wait) { R.wait = false; label(); }
    acc += dt * rate(v); let j = p.i - 1; while (j + 1 < p.buf.length && p.buf[j + 1][5] / 60 <= acc + 1e-9) acc -= p.buf[++j][5] / 60;
    if (j >= p.i) move(j);
  }, 50);
  const play = (v = !R.play) => { R.play = v; R.step = R.wait = false; acc = 0; paint(); };

  /* ---------- Entrer, sortir ---------- */
  R.fresh = new Set();
  function each(on) { GR.vues.forEach(v => { v.replay = on ? R : null; v.tape = null; v.goal = null; v.past = null; v.waiting = null; v.theme(); v.twin = null; if (on) R.fresh.add(v); v.status('', on ? 'Relecture' : 'Chargement…'); v.chart.resetData(); }); }
  function go(t) {
    const now = minute(); t = Math.floor(t / 60) * 60; if (GR.vue.ft && t < data.HIST0) t = Math.floor(t / 3600) * 3600;
    if (t > now - 120) return toast('Choisis un départ plus ancien.');
    draw.cancel(true); draw.useTool(''); Object.assign(R, { on: true, pick: false, play: false, wait: false, step: false, t }); each(true); emit('replay'); paint();
  }
  function stop(quiet) { const was = R.on; Object.assign(R, { on: false, pick: false, play: false, wait: false, step: false }); R.fresh.clear(); veil(null); if (was) { if (quiet === true) GR.vues.forEach(v => { v.replay = v.tape = null; }); else each(false); } emit('replay'); paint(); }
  function choose(on = !R.pick) { R.pick = on; R.play = R.step = R.wait = false; if (on) { draw.useTool(''); draw.select([]); } else veil(null); emit('replay'); paint(); }
  const toggle = () => R.on || R.pick ? stop() : choose(true);

  /* ---------- Choix du départ sur le graphique ---------- */
  function veil(v, x) {   // ce qui sera caché est grisé
    GR.vues.forEach(o => { if (o !== v && o.veil) { o.veil.remove(); o.veil = null; } }); if (!v) return;
    if (!v.veil) v.host.append(v.veil = h('.veil', {})); Object.assign(v.veil.style, { left: Math.round(x) + 'px', width: Math.max(0, v.w() - x) + 'px' });
  }
  const barAt = (v, e) => { const r = v.dom('candle_pane').getBoundingClientRect(), x = e.clientX - r.left; return x < 0 || x > r.width || !v.list().length ? -1 : Math.max(0, Math.min(v.list().length - 1, Math.round(v.iAt(x)))); };
  function bind(v) {   // appelé pour chaque graphique
    let d = null;
    v.host.addEventListener('pointermove', e => { if (!R.pick || e.pointerType === 'touch') return; const i = barAt(v, e); if (i < 0) return veil(null); veil(v, Math.max(0, Math.min(v.w(), v.xi(i + .5)))); }, true);
    v.host.addEventListener('pointerleave', () => { if (R.pick) veil(null); });
    v.host.addEventListener('pointerdown', e => { d = R.pick && !e.target.closest('.leg [data-a], .bell') ? { x: e.clientX, y: e.clientY, n: e.isPrimary } : null; }, true);
    v.host.addEventListener('pointerup', e => {
      if (!R.pick || !d || !d.n || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || e.button > 0) return; const i = barAt(v, e); if (i < 0) return;
      const L = v.list(), t = i + 1 < L.length ? L[i + 1].timestamp / 1000 : Math.min(R.on ? R.t : Infinity, v.next(L[i].timestamp / 1000));
      GR.setActive(v); veil(null); setTimeout(() => { draw.select([]); go(t); }, 0);
    }, true);
  }
  function dateDialog() {
    const i = h('input', { type: 'datetime-local', value: GR.ui.local(R.on ? R.t : db.now() / 1000 - 5 * 86400), 'aria-label': 'Départ de la relecture' });
    win({ title: 'Départ de la relecture', body: [h('label.fl', {}, 'Date et heure', i), h('p.mut', {}, 'FTMO : minute par minute depuis le 27 novembre 2023 ; avant, heure par heure, à partir de l’unité 1h.')], foot: s => [h('span.grow'), h('button.btn', { onclick: () => s() }, 'Annuler'), h('button.btn.pri', { onclick: () => { const t = Date.parse(i.value) / 1000; s(true); if (t) go(t); } }, 'Démarrer')] }); i.focus();
  }

  /* ---------- Barre ---------- */
  const when = () => { const v = GR.vue; return GR.part(v.tz === 'UTC' ? 'UTC' : 'Europe/Paris', { ...(kit.phone() ? {} : { weekday: 'short' }), day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }, R.t * 1000).replace(',', ''); };
  function label() { const e = $('#rep .when'); if (e) e.textContent = R.wait ? 'Chargement…' : when(); }
  function paint() {
    const b = $('#rep'); b.hidden = !(R.on || R.pick); document.body.classList.toggle('picking', R.pick); if (b.hidden) return b.replaceChildren(); const ph = kit.phone();
    b.replaceChildren(...(R.pick ? [h('span.txt', {}, ph ? 'Touche la bougie de départ' : 'Clique sur la bougie de départ'), h('button.btn.sm', { onclick: dateDialog }, 'Choisir une date'), h('span.grow'), ib('x', 'Annuler', () => R.on ? choose(false) : stop())]
      : [ib('cut', 'Choisir un autre départ', () => choose(true), { text: ph ? '' : 'Départ' }), h('i.sep'), ib(R.play ? 'pause' : 'play', R.play ? 'Pause  (Maj + ↓)' : 'Lecture  (Maj + ↓)', () => play()), ib('step', 'Bougie suivante  (Maj + →)', () => { R.play = false; candle(); paint(); }), select(ph ? SPEED.map(([v]) => [v, String(v).replace('.', ',') + '/s']) : SPEED, () => R.speed, v => { R.speed = v; ls.set('gr.rspeed', v); GR.vues.forEach(fill); }), h('span.when', {}, ''), h('span.grow'), ib('x', 'Revenir au direct', () => stop(), { text: ph ? '' : 'Revenir au direct' })]));
    label();
  }
  on('view', () => { if (R.on) label(); });
  GR.replay = { state: R, get on() { return R.on; }, start, ready, bind, go, stop, toggle, choose, play, candle, paint, sync };
})();
