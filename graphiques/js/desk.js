/* Graphiques : Desk Key en lecture seule.
   Positions calculées par Desk Key (MT5) et lues dans la base : rien n'est envoyé ni modifié. */
(() => {
  'use strict';
  const { S, rpc, emit } = GR;
  const DK = { rows: new Map(), since: 0, at: 0, busy: false, err: false, n: 0, red: 0 };
  const TP_REF = { UK100: '2', UK100M: 'liq' };   // objectif propre au profil, 3R pour les autres
  const fmtR = r => (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' R';

  klinecharts.registerOverlay({
    name: 'deskpos', totalStep: 4, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
    createPointFigures: ({ coordinates: p, overlay }) => {
      if (p.length < 3) return [];
      const d = overlay.extendData, x = p[0].x, w = Math.max(10, p[1].x - x), e = p[0].y, sl = p[1].y, tp = p[2].y, th = GR.draw.theme(), neutral = d.color === '#d6dae1' ? th.fg : d.color;
      const box = (y, rgb) => ({ type: 'rect', ignoreEvent: true, attrs: { x, y: Math.min(e, y), width: w, height: Math.abs(y - e) },
        styles: { style: 'stroke_fill', color: `rgba(${rgb},${d.wait ? .07 : .18})`, borderColor: `rgba(${rgb},.6)`, borderStyle: d.wait ? 'dashed' : 'solid' } });
      return [box(tp, '38,166,154'), box(sl, '239,83,80'),
        { type: 'line', ignoreEvent: true, attrs: { coordinates: [{ x, y: e }, { x: x + w, y: e }] }, styles: { color: th.fg } },
        { type: 'text', ignoreEvent: true, attrs: { x: x + (d.red ? 12 : 0), y: Math.min(sl, tp) - 3, text: d.label, baseline: 'bottom' }, styles: { color: neutral, backgroundColor: th.panel, size: 11 } },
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
  function draw(vue) {
    const c = vue.chart, bars = vue.list();
    if (!c || !vue.ft || !bars.length) return;
    const first = bars[0].timestamp / 1000, last = bars[bars.length - 1].timestamp / 1000 + vue.step - 1;
    const list = !S.desk || vue.replay ? [] : [...DK.rows.values()].filter(d => d.sym === vue.ticker).flatMap(deskTrades)
      .map(o => ({ ...o, end: o.end || last })).filter(o => o.end >= first && o.t <= last);
    const sig = JSON.stringify(list);
    if (sig === vue.deskSig) return;
    vue.deskSig = sig;
    c.removeOverlay({ groupId: 'desk' });
    list.forEach(o => {
      const a = Math.max(o.t, first) * 1000, b = Math.min(o.end, last) * 1000;
      c.createOverlay({ name: 'deskpos', groupId: 'desk', lock: true, zLevel: -1, extendData: { label: o.label, color: o.color, wait: !!o.wait, red: o.red }, onRightClick: e => e.preventDefault(),
        points: [{ timestamp: a, value: o.e }, { timestamp: b, value: o.sl }, { timestamp: b, value: o.tp }] });
    });
    vue.deskRed = list.filter(o => o.red).length; vue.deskN = list.length - vue.deskRed;
    emit('desk', vue);
  }
  async function poll() {
    if (!S.desk || !S.key || DK.busy || Date.now() - DK.at < 10000 || (document.hidden && Date.now() - DK.at < 60000)) return;
    DK.busy = true; DK.at = Date.now();
    const key = S.key;
    try {
      const d = await rpc('desk_setups_since', { p_key: key, p_since: DK.since, p_days: 200 });
      if (key !== S.key) return;
      (d.rows || []).forEach(x => DK.rows.set(x.profile + x.date, { ...x.data, profile: x.profile }));
      DK.since = d.now || 0;
      if (DK.err) { DK.err = false; emit('desk', GR.vue); }
      GR.vues.forEach(draw);
    } catch (e) { DK.err = true; emit('desk', GR.vue); }
    finally { DK.busy = false; }
  }
  GR.on('quotes', () => { if (GR.vues.some(v => v.ft)) poll(); });
  GR.desk = { draw, poll, trades: deskTrades, state: DK,
    toggle() { GR.keep('desk', !S.desk); GR.vues.forEach(v => { v.deskSig = '-'; draw(v); }); emit('desk', GR.vue); poll(); },
    reset() { DK.rows.clear(); DK.since = 0; DK.at = 0; } };
})();
