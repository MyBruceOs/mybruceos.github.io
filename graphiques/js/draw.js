/* Graphiques : moteur de dessin. Peint les dessins dans KLineChart, trouve ce qui est sous la souris ou le doigt,
   et gère les gestes : tracer, déplacer, sélectionner, copier, mesurer. */
(() => {
  'use strict';
  const { S, db, copy, same, uid, emit, tools } = GR, { T } = tools;
  const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', CANDLE = 'candle_pane';
  const theme = () => document.documentElement.dataset.theme === 'light'
    ? { bg: '#ffffff', fg: '#131722', panel: 'rgba(255,255,255,.92)', dot: '#ffffff' } : { bg: '#0f1115', fg: '#d6dae1', panel: 'rgba(22,26,33,.92)', dot: '#0f1115' };

  /* ---------- Crayon : peint, ou mesure la distance à un point (probe) avec le même code ---------- */
  const mctx = document.createElement('canvas').getContext('2d');
  const near = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy); };
  const inside = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > p.y) !== (P[j].y > p.y) && p.x < (P[j].x - P[i].x) * (p.y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; };
  class Pen {
    constructor(ctx, w, h, probe) { Object.assign(this, { ctx, w, h, q: probe, th: theme(), hit: '' }); }
    col(c) { return c === 'bg' ? this.th.bg : c === 'fg' ? this.th.fg : c === 'panel' ? this.th.panel : c; }
    touch(solid) { if (solid) this.hit = 'line'; else if (!this.hit) this.hit = 'fill'; }
    pen(s) { const c = this.ctx, w = s.w || 1; c.strokeStyle = this.col(s.c); c.lineWidth = w; c.setLineDash(s.d === 1 ? [4 + 2 * w, 3 + w] : s.d === 2 ? [w, 2 + w] : []); }
    // Coupe un segment (prolongé ou non) au cadre visible ; rend aussi la longueur coupée, pour que les tirets ne glissent pas
    clip(a, b, L, R) {
      const dx = b.x - a.x, dy = b.y - a.y, m = 60; let t0 = L ? -Infinity : 0, t1 = R ? Infinity : 1;
      if (!isFinite(dx + dy + a.x + a.y) || (!dx && !dy)) return null;
      for (const [p, q] of [[-dx, a.x + m], [dx, this.w + m - a.x], [-dy, a.y + m], [dy, this.h + m - a.y]]) {
        if (!p) { if (q < 0) return null; continue; }
        const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
      }
      return t0 >= t1 ? null : [{ x: a.x + dx * t0, y: a.y + dy * t0 }, { x: a.x + dx * t1, y: a.y + dy * t1 }, t0 * Math.hypot(dx, dy)];
    }
    line(a, b, s, L, R) {
      const k = this.clip(a, b, L, R); if (!k) return;
      if (this.q) { if (near(this.q, k[0], k[1]) <= this.q.tol + (s.w || 1) / 2) this.touch(true); return; }
      const c = this.ctx, o = (s.w || 1) % 2 ? .5 : 0, flat = k[0].y === k[1].y, up = k[0].x === k[1].x, r = v => Math.round(v) + o;
      c.beginPath(); this.pen(s); c.lineDashOffset = k[2] || 0;
      c.moveTo(up ? r(k[0].x) : k[0].x, flat ? r(k[0].y) : k[0].y); c.lineTo(up ? r(k[1].x) : k[1].x, flat ? r(k[1].y) : k[1].y); c.stroke(); c.lineDashOffset = 0;
    }
    head(a, b, s) {
      const r = Math.atan2(b.y - a.y, b.x - a.x), l = 7 + 2.5 * (s.w || 1), p = k => ({ x: b.x - l * Math.cos(r + k), y: b.y - l * Math.sin(r + k) });
      this.line(p(.5), b, { ...s, d: 0 }); this.line(p(-.5), b, { ...s, d: 0 });
    }
    poly(P, s) {
      if (P.some(p => !isFinite(p.x + p.y))) return;
      if (this.q) { if (s.w) for (let i = 0; i < P.length; i++) this.line(P[i], P[(i + 1) % P.length], s); if (s.fill && inside(this.q, P)) this.touch(s.solid); return; }
      const c = this.ctx; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
      if (s.fill) { c.fillStyle = this.col(s.fill); c.fill(); } if (s.w) { this.pen(s); c.stroke(); }
    }
    rect(x, y, w, h, s) {
      const X = Math.min(x + w, this.w + 60), Y = Math.min(y + h, this.h + 60); x = Math.max(x, -60); y = Math.max(y, -60);
      if (!s.fill || !(X > x) || !(Y > y)) return;
      if (this.q) { if (this.q.x >= x && this.q.x <= X && this.q.y >= y && this.q.y <= Y) this.touch(s.solid); return; }
      this.ctx.fillStyle = this.col(s.fill); this.ctx.fillRect(x, y, X - x, Y - y);
    }
    band(a, b, A, B, fill, L, R) {   // surface entre deux droites, prolongée comme elles
      const far = 4 * (this.w + this.h), go = (p, q) => { const l = Math.hypot(q.x - p.x, q.y - p.y) || 1, k = far / l, ux = q.x - p.x, uy = q.y - p.y; return [L ? { x: p.x - ux * k, y: p.y - uy * k } : p, R ? { x: q.x + ux * k, y: q.y + uy * k } : q]; };
      const [p, q] = go(a, b), [P, Q] = a === A ? [p, go(A, B)[1]] : go(A, B); this.poly([p, q, Q, P], { fill });
    }
    oval(x, y, rx, ry, s) {
      if (!isFinite(x + y + rx + ry)) return;
      if (this.q) { const P = Array.from({ length: 48 }, (_, i) => ({ x: x + rx * Math.cos(i * Math.PI / 24), y: y + ry * Math.sin(i * Math.PI / 24) })); return this.poly(P, s); }
      const c = this.ctx; c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, 2 * Math.PI); if (s.fill) { c.fillStyle = this.col(s.fill); c.fill(); } this.pen(s); c.stroke();
    }
    curve(P, s) {
      P = P.filter(p => isFinite(p.x + p.y)); if (P.length < 2) return;
      if (this.q) { for (let i = 1; i < P.length; i++) this.line(P[i - 1], P[i], s); if (s.fill && inside(this.q, P)) this.touch(); return; }
      const c = this.ctx; c.beginPath(); c.lineCap = c.lineJoin = 'round'; c.moveTo(P[0].x, P[0].y);
      for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i].x, P[i].y, (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2);
      const z = P[P.length - 1]; c.lineTo(z.x, z.y); if (s.fill) { c.fillStyle = this.col(s.fill); c.fill(); } this.pen(s); c.stroke(); c.lineCap = c.lineJoin = 'miter'; c.lineCap = 'butt';
    }
    ring(p, r, col) { if (this.q) return; const c = this.ctx; c.beginPath(); c.setLineDash([]); c.arc(p.x, p.y, r, 0, 7); c.fillStyle = this.th.dot; c.fill(); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke(); }
    pin(p, col) {
      if (this.q) { if (Math.hypot(this.q.x - p.x, this.q.y - (p.y - 14)) < 14 + this.q.tol) this.touch(true); return; }
      const c = this.ctx; c.beginPath(); c.setLineDash([]); c.arc(p.x, p.y - 16, 9, Math.PI * .8, Math.PI * 2.2); c.lineTo(p.x, p.y); c.closePath(); c.fillStyle = col; c.fill(); c.beginPath(); c.arc(p.x, p.y - 16, 3.5, 0, 7); c.fillStyle = '#fff'; c.fill();
    }
    font(o) { return `${o.it ? 'italic ' : ''}${o.b ? '600 ' : ''}${o.fs || 12}px ${FONT}`; }
    size(str, o) { mctx.font = this.font(o); const l = String(str).split('\n'), p = o.pad || 0; return { l, lh: Math.round((o.fs || 12) * 1.3), w: Math.max(...l.map(t => mctx.measureText(t).width)) + 2 * p, h: Math.round((o.fs || 12) * 1.3) * l.length + 2 * p }; }
    // al : left, center, right ; va : top (sous le point), middle, bottom (au-dessus) ; gap : écart au point
    text(str, x, y, o) {
      const m = this.size(str, o), p = o.pad || 0, g = o.gap || 0, X = o.al === 'center' ? -m.w / 2 : o.al === 'right' ? -m.w : 0, Y = o.va === 'middle' ? -m.h / 2 : o.va === 'bottom' ? -m.h - g : g;
      if (o.keep && x + X + m.w > 2 && x + X < this.w - 2) x = Math.max(2 - X, Math.min(this.w - 2 - m.w - X, x));   // étiquette gardée entière à l'écran
      if (this.q) {
        const r = -(o.rot || 0), dx = this.q.x - x, dy = this.q.y - y, u = dx * Math.cos(r) - dy * Math.sin(r), v = dx * Math.sin(r) + dy * Math.cos(r), t = o.hit ? this.q.tol / 2 : 0;
        if (u >= X - t && u <= X + m.w + t && v >= Y - t && v <= Y + m.h + t) this.touch(true); return;
      }
      if (!o.rot && (x + X > this.w || x + X + m.w < 0 || y + Y > this.h || y + Y + m.h < 0)) return;
      const c = this.ctx; c.save(); c.translate(Math.round(x), Math.round(y)); if (o.rot) c.rotate(o.rot);
      if (o.bg || o.bc) {
        const k = o.bg === 'bg' && !p ? 2 : 0; c.beginPath(); c.setLineDash([]); if (c.roundRect) c.roundRect(X - k, Y, m.w + 2 * k, m.h, o.bg === 'bg' ? 0 : 3); else c.rect(X - k, Y, m.w + 2 * k, m.h);
        if (o.bg) { c.fillStyle = this.col(o.bg); c.fill(); } if (o.bc) { c.strokeStyle = this.col(o.bc); c.lineWidth = 1; c.stroke(); }
      }
      c.font = this.font(o); c.fillStyle = this.col(o.c); c.textBaseline = 'middle'; c.textAlign = o.al === 'center' ? 'center' : o.al === 'right' ? 'right' : 'left';
      const tx = o.al === 'center' ? 0 : o.al === 'right' ? -p : p; m.l.forEach((t, i) => c.fillText(t, tx, Y + p + m.lh * (i + .5))); c.restore();
    }
  }

  /* ---------- État des gestes ---------- */
  const G = { tool: '', cursor: 'cross', draft: null, sel: new Set(), hov: '', drag: null, mes: null, edit: null, box: null, live: new Map(), shift: false, sq45: false };
  const redraw = () => GR.vues.forEach(v => v.redraw());
  const get = id => G.live.get(id) || db.get(id);

  /* ---------- Dessins d'un graphique ---------- */
  const okTf = (d, tf) => { const v = d.vis; if (!v) return true; const g = { m: 'min', h: 'heure', d: 'jour', w: 'sem' }[tf.slice(-1)], n = parseInt(tf, 10), r = v[g]; return !r || (r[0] && n >= r[1] && n <= r[2]); };
  function items(vue) {   // gardés jusqu'au prochain changement : { id, d, s }
    if (vue.items && vue.itemsKey === vue.sym + vue.tf) return vue.items;
    vue.itemsKey = vue.sym + vue.tf; vue.items = [];
    db.rows.forEach((r, id) => { if (r.d && r.d.sym === vue.sym && id[0] === 'd' && tools.valid(r.d)) vue.items.push({ id, d: r.d, s: tools.style(r.d) }); });
    vue.items.sort((a, b) => (a.d.z || 0) - (b.d.z || 0) || (a.d.o || 0) - (b.d.o || 0) || (a.id < b.id ? -1 : 1));
    return vue.items;
  }
  const paneOf = (vue, d) => d.pn ? vue.paneId(d.pn) : CANDLE;
  function view(vue, pane) {   // ce qui doit être peint dans ce volet, copies en cours de déplacement comprises
    const out = [];
    items(vue).forEach(it => {
      const live = G.live.get(it.id), d = live || it.d;
      if ((S.hideAll && !live) || d.hide || !okTf(d, vue.tf)) return;
      const main = paneOf(vue, d) === pane; if (!main && !(T[d.k].allPanes && !d.pn)) return;
      out.push({ id: it.id, d, s: live ? tools.style(live) : it.s, ghost: !main });
    });
    G.live.forEach((d, id) => { if (d.sym === vue.sym && !db.get(id) && paneOf(vue, d) === pane) out.push({ id, d, s: tools.style(d) }); });
    return out;
  }
  function env(vue, pane, it) {
    const { d } = it, frac = T[d.k].free;
    return { ...it, vue, pane, w: vue.w(), h: vue.h(pane), sel: G.sel.has(it.id), hov: G.hov === it.id, edit: G.edit === it.id, f: vue.fmt(pane),
      P: d.p.map(p => { const i = frac ? vue.fidx(p.t) : vue.idx(p.t); return { x: vue.xi(i), y: vue.y(p.v, pane), t: p.t, v: p.v, i }; }) };
  }
  const handles = e => e.ghost ? [] : T[e.d.k].handles ? T[e.d.k].handles(e) : T[e.d.k].draw === undefined ? [] : e.P.map((p, k) => ({ k, x: p.x, y: p.y }));
  function paintOne(ctx, vue, pane, it) {
    ctx.save();
    try {
      const e = env(vue, pane, it), g = new Pen(ctx, e.w, e.h); T[it.d.k].draw(g, e);
      if ((e.sel || e.hov) && !e.edit && !it.temp) handles(e).forEach(h => {
        ctx.beginPath(); ctx.setLineDash([]); if (h.sq && ctx.roundRect) ctx.roundRect(h.x - 5, h.y - 5, 10, 10, 2); else ctx.arc(h.x, h.y, 5.5, 0, 7);
        ctx.fillStyle = g.th.dot; ctx.fill(); ctx.strokeStyle = tools.BLUE; ctx.lineWidth = e.sel ? 1.8 : 1; ctx.stroke();
      });
    } catch (err) { if (!paintOne.told) { paintOne.told = true; console.error('dessin', it.id, err); } }
    ctx.restore();
  }
  function paint(ctx, vue, pane) {
    if (pane === CANDLE) GR.ind.front(ctx, vue);
    try {
      const v = view(vue, pane); v.forEach(it => { if ((it.d.z || 0) >= 0 || G.sel.has(it.id)) paintOne(ctx, vue, pane, it); });
      const D = G.draft; if (D && D.d.sym === vue.sym && D.pane === pane) paintOne(ctx, vue, pane, { id: '', d: D.d, s: tools.style(D.d), temp: true });
      if (G.mes && G.mes.vue === vue && G.mes.pane === pane) paintOne(ctx, vue, pane, { id: '', d: G.mes.d, s: T.mes.def, temp: true });
      if (G.box && G.box.vue === vue && G.box.pane === pane) { const b = G.box, x = Math.min(b.x0, b.x1), y = Math.min(b.y0, b.y1); ctx.save(); ctx.fillStyle = 'rgba(47,107,255,.12)'; ctx.strokeStyle = tools.BLUE; ctx.setLineDash([4, 3]); ctx.fillRect(x, y, Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0)); ctx.strokeRect(x + .5, y + .5, Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0)); ctx.restore(); }
      if (vue.twin) {   // croix d'un autre graphique
        const x = Math.round(vue.x(vue.twin.t)) + .5, y = pane === CANDLE && vue.twin.v != null ? Math.round(vue.y(vue.twin.v, pane)) + .5 : NaN; ctx.save(); ctx.strokeStyle = theme().fg; ctx.globalAlpha = .55; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, vue.h(pane)); if (y === y) { ctx.moveTo(0, y); ctx.lineTo(vue.w(), y); } ctx.stroke(); ctx.restore();
      }
      if (GR.alerts && pane === CANDLE) GR.alerts.paint(ctx, vue);
      if (G.cursor === 'dot' && !G.tool && vue.cross && vue.cross.pane === pane) { ctx.beginPath(); ctx.arc(vue.cross.x, vue.cross.y, 4, 0, 7); ctx.fillStyle = theme().fg; ctx.fill(); }
    } catch (err) { console.error(err); }
  }
  // Dessins mis derrière les bougies : peints à part puis posés d'un coup sous le graphique
  const hasBack = vue => items(vue).some(it => (it.d.z || 0) < 0);
  function paintBack(ctx, vue, w, h) {
    const l = view(vue, CANDLE).filter(it => (it.d.z || 0) < 0 && !G.sel.has(it.id)); if (!l.length || !(w > 0 && h > 0)) return;
    const r = devicePixelRatio || 1, c = paintBack.c || (paintBack.c = document.createElement('canvas')); c.width = w * r; c.height = h * r;
    const x = c.getContext('2d'); x.scale(r, r); l.forEach(it => paintOne(x, vue, CANDLE, it)); ctx.drawImage(c, 0, 0, w, h);
  }
  // Étiquettes sur l'axe des prix et l'axe des heures
  function tag(ctx, str, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); const m = c.match(/[\d.]+/g) || [], [r, g, b] = c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : m.map(Number); ctx.fillStyle = r * .3 + g * .59 + b * .11 > 170 ? '#131722' : '#fff'; ctx.font = '11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, x + w / 2, y + h / 2 + .5); }
  const active = (vue, pane) => { const l = view(vue, pane).filter(it => !it.ghost), D = G.draft; if (D && D.d.sym === vue.sym && D.pane === pane) l.push({ id: '', d: D.d, s: tools.style(D.d), temp: true }); return l; };
  function yTags(ctx, vue, pane, w) {
    ctx.save();
    try {
      if (pane === CANDLE && GR.alerts) GR.alerts.levels(vue).forEach(l => { const y = vue.y(l.v, pane); if (y > -9 && y < vue.h(pane) + 9) tag(ctx, vue.f.price(l.v), 0, Math.round(y) - 9, w, 18, l.c); });
      if (vue.twin && vue.twin.v != null && pane === CANDLE) { const y = vue.y(vue.twin.v, pane); if (y > 0 && y < vue.h(pane)) tag(ctx, vue.f.price(vue.twin.v), 0, Math.round(y) - 9, w, 18, '#5d6270'); }
      active(vue, pane).forEach(it => {
        const e = env(vue, pane, it), t = T[it.d.k], on = e.sel || it.temp; e.sel = on;
        const l = t.tags ? t.tags(e) : on ? it.d.p.map(p => ({ v: p.v, c: '#2f6bff' })) : [];
        if (t.pos && !on) return;
        if (on && !t.free && l.length > 1) { const y = l.map(o => vue.y(o.v, pane)); ctx.fillStyle = 'rgba(47,107,255,.2)'; ctx.fillRect(0, Math.min(...y), w, Math.max(...y) - Math.min(...y)); }
        if (t.free) return;
        l.forEach(o => { const y = vue.y(o.v, pane); if (y > -9 && y < e.h + 9) tag(ctx, e.f.price(o.v), 0, Math.round(y) - 9, w, 18, tools.alpha(o.c, 1)); });
      });
    } catch (err) { console.error(err); }
    ctx.restore();
  }
  function xTags(ctx, vue, h) {
    ctx.save();
    try {
      if (vue.twin) { const str = vue.when(vue.twin.t); ctx.font = '11px ' + FONT; const w = ctx.measureText(str).width + 10; tag(ctx, str, Math.max(0, Math.min(vue.w() - w, vue.x(vue.twin.t) - w / 2)), 0, w, 19, '#5d6270'); }
      active(vue, CANDLE).forEach(it => {
        const e = env(vue, CANDLE, it), t = T[it.d.k], on = e.sel || it.temp; e.sel = on; if (t.free) return;
        const l = t.times ? t.times(e) : on ? it.d.p.map(p => ({ t: p.t, c: '#2f6bff' })) : [];
        if (on && l.length > 1) { const x = l.map(o => vue.x(o.t)); ctx.fillStyle = 'rgba(47,107,255,.2)'; ctx.fillRect(Math.min(...x), 0, Math.max(...x) - Math.min(...x), h); }
        l.forEach(o => { const x = vue.x(o.t), str = vue.when(o.t); if (x < -60 || x > e.w + 60) return; ctx.font = '11px ' + FONT; const w = ctx.measureText(str).width + 10; tag(ctx, str, x - w / 2, 0, w, 19, tools.alpha(o.c, 1)); });
      });
    } catch (err) { console.error(err); }
    ctx.restore();
  }

  /* ---------- Ce qui est sous le pointeur ---------- */
  function find(vue, pane, x, y, tol = 5) {
    const l = view(vue, pane).filter(it => !it.ghost).reverse();
    for (const it of l) if (G.sel.has(it.id) && !it.d.lock) {
      let best = null; handles(env(vue, pane, it)).forEach(h => { const r = Math.hypot(h.x - x, h.y - y); if (r <= tol + 5 && (!best || r < best.r)) best = { id: it.id, h: h.k, r }; });
      if (best) return best;
    }
    let soft = null;
    for (const pass of [l.filter(i => G.sel.has(i.id)), l]) for (const it of pass) {
      const g = new Pen(null, vue.w(), vue.h(pane), { x, y, tol });
      try { T[it.d.k].draw(g, env(vue, pane, it)); } catch (e) { continue; }
      if (g.hit === 'line' || (g.hit && G.sel.has(it.id))) return { id: it.id };
      if (g.hit && !soft) soft = { id: it.id, soft: true };   // fond d'un dessin non sélectionné : un clic le choisit, un glisser déplace le graphique
    }
    return soft;
  }
  /* Point posé : bougie la plus proche, prix arrondi au tick. ref : point voisin pour l'angle de 45°. */
  function snap(vue, pane, x, y, o = {}) {
    const i = Math.round(vue.iAt(x)), bar = vue.list()[i]; let v = vue.vAt(y, pane), t = vue.timeAt(i);
    if (o.ref && (G.shift || G.sq45)) {
      const rx = vue.x(o.ref.t), ry = vue.y(o.ref.v, pane), dx = x - rx, dy = y - ry, ax = Math.abs(dx), ay = Math.abs(dy), tan = Math.tan(Math.PI / 8);
      if (!o.square && ay < ax * tan) v = o.ref.v; else if (!o.square && ax < ay * tan) { t = o.ref.t; } else { const px = Math.abs(vue.x(t) - rx); v = vue.vAt(ry + Math.sign(dy || 1) * px, pane); }
    } else {
      const mode = o.inv ? (S.magnet ? 0 : 2) : S.magnet;
      if (mode && bar && pane === CANDLE && !o.free) {
        let best = null; (vue.closeOnly ? [bar.close] : [bar.open, bar.high, bar.low, bar.close]).forEach(p => { const r = Math.abs(vue.y(p, pane) - y); if (!best || r < best.r) best = { p, r }; });
        if (mode === 2 || best.r < 22) return { t, v: best.p };
      }
    }
    return { t, v: pane === CANDLE ? vue.round(v) : +v.toPrecision(7) };
  }
  // Déplace un dessin de di bougies et dy pixels (l'échelle log est respectée) ; un déplacement nul garde les heures exactes
  function shifted(vue, pane, d0, di, dy) {
    const d = copy(d0), lin = !vue.log(pane), h = vue.h(pane), k = (vue.vAt(h, pane) - vue.vAt(0, pane)) / h, dv = pane === CANDLE ? vue.round(k * dy) : k * dy;
    const V = v => !dy ? v : pane === CANDLE ? vue.round(lin ? v + dv : vue.vAt(vue.y(v, pane) + dy, pane)) : lin ? v + dv : vue.vAt(vue.y(v, pane) + dy, pane);
    d.p.forEach(p => { p.v = V(p.v); if (di) { const f = T[d.k].free ? p.t - vue.timeAt(vue.idx(p.t)) : 0; p.t = vue.timeAt(vue.idx(p.t) + di) + f; } });
    if (d.g) { d.g.tp = V(d.g.tp); d.g.sl = V(d.g.sl); }
    return d;
  }
  // Compte utilisé par les positions : figé dans le dessin, « Actualiser » le reprend
  function account(vue, old) {
    const a = GR.data.FT.account || {}, q = vue.ft ? GR.data.FT.quotes[vue.ticker] || {} : { ppv: 1 }, m = GR.conf('pos', {});
    return { bal: a.bal > 0 ? +(+a.bal).toFixed(2) : 100000, cur: a.cur || (vue.ft ? '' : 'USD'), risk: 1, rm: 'pct', lev: a.lev > 0 ? a.lev : 100, ...m, ...(old || {}), ...(old ? { bal: a.bal > 0 ? +(+a.bal).toFixed(2) : old.bal } : {}), ppv: +q.ppv || 0, vstep: +q.vstep || 0, vmin: +q.vmin || 0, vmax: +q.vmax || 0 };
  }

  /* ---------- Actions ---------- */
  function select(ids, add) { const n = new Set(add ? G.sel : []); ids.forEach(id => n.has(id) && add ? n.delete(id) : n.add(id)); if (same([...n], [...G.sel])) return; G.sel = n; emit('sel'); redraw(); }
  const chosen = () => [...G.sel].filter(id => get(id));
  const change = (ids, fn, o) => db.commit(ids.map(id => { const d = copy(db.get(id)); return d ? { id, d: fn(d) === null ? null : d } : null; }).filter(Boolean), o);
  const locked = id => S.lockAll || !!(db.get(id) || {}).lock, movable = () => chosen().filter(id => !locked(id)).map(id => [id, copy(db.get(id))]);
  function remove(ids = chosen()) {   // un dessin verrouillé ne s'efface pas (Suppr, gomme, barre, liste)
    const fix = ids.filter(id => (db.get(id) || {}).lock); change(ids.filter(id => !fix.includes(id)), () => null);
    if (fix.length) emit('toast', fix.length > 1 ? fix.length + ' dessins verrouillés : déverrouille-les pour les supprimer.' : 'Dessin verrouillé : déverrouille-le pour le supprimer.');
  }
  const reveal = () => { if (S.hideAll) { GR.keep('hideAll', false); emit('modes'); } };   // on ne dessine pas à l'aveugle
  function useTool(k) { cancel(true); G.tool = k || ''; G.sq45 = false; if (k) { select([]); G.mes = null; if (k !== 'mes' && k !== 'zoom') reveal(); } emit('tool'); redraw(); }
  function cancel(all) {   // Échap, clic droit : annule le tracé en cours ; un tracé libre à plusieurs points est terminé
    if (G.edit) { emit('edit-end'); return true; }
    if (G.drag && G.drag.kind !== 'pan') { G.drag = null; G.live.clear(); redraw(); return true; }
    const D = G.draft;
    if (D) { G.draft = null; if (!all && T[D.d.k].n === Infinity) { D.d.p.pop(); finish(D); } emit('draft'); redraw(); return true; }
    if (G.mes) { G.mes = null; redraw(); return true; }
    return false;
  }
  const vueOk = vue => vue.list().length > 0;
  const blank = (vue, pane, k) => ({ sym: vue.sym, k, p: [], s: tools.start(k), z: 0, o: Date.now(), ...(pane === CANDLE ? {} : { pn: vue.indOf(pane) }) });
  function place(vue, pane, pt) {   // pose un point ; vrai si le dessin est terminé
    const k = G.tool, t = T[k]; if (!t || !vueOk(vue)) return true;
    if (t.pos && pane !== CANDLE) { emit('toast', 'Une position se pose sur le graphique des prix.'); return true; }
    let D = G.draft;
    if (!D) {
      const d = blank(vue, pane, k); D = { vue, pane, d, i: 1 };
      if (t.place) { t.place(d, pt, vue); return finish(D); }
      if (k === 'emoji' && !db.rows.has('s:def.emoji')) d.s.em = tools.start('emoji').em;
      d.p = t.n === 1 ? [pt] : [pt, { ...pt }]; if (t.n === 1) return finish(D);
      G.draft = D; emit('draft'); redraw(); return false;
    }
    const prev = D.d.p[D.i - 1], close = p => Math.hypot(vue.x(p.t) - vue.x(pt.t), vue.y(p.v, pane) - vue.y(pt.v, pane)) < 4;
    if (close(prev)) return false;   // deux clics au même endroit : le second ne compte pas
    if (t.n === Infinity && D.i > 2 && close(D.d.p[0])) { D.d.p.pop(); D.d.closed = true; G.draft = null; return finish(D); }
    D.d.p[D.i] = pt;
    if (D.i === t.n - 1) { G.draft = null; return finish(D); }
    D.d.p.push({ ...pt }); D.i++; emit('draft'); redraw(); return false;
  }
  function finish(D) {
    const { d, vue, pane } = D, t = T[d.k]; G.draft = null;
    if (d.k === 'mes') { G.mes = { vue, pane, d }; G.tool = ''; emit('tool'); redraw(); return true; }
    if (d.k === 'zoom') return true;
    if (t.norm) t.norm(d, vue, pane);
    if (!tools.valid(d)) { emit('draft'); redraw(); return true; }
    const id = 'd:' + uid(); db.commit([{ id, d }], { join: 't:' + id });
    if (!t.free) { if (!S.stay) { G.tool = ''; G.sq45 = false; } select([id]); }
    emit('tool'); emit('draft'); redraw(); if (t.txt) { const go = () => emit('edit', { vue, id, fresh: true }); if (G.byTouch) go(); else setTimeout(go); } return true;   // au doigt : tout de suite, sinon l'iPhone n'ouvre pas son clavier
  }
  let clip = [];
  const copySel = () => { clip = chosen().map(id => copy(db.get(id))); return clip.length; };
  function clone(vue, list, di, dy) {   // copies décalées, sélectionnées
    const now = Date.now(), ch = list.map((d, i) => { const n = d.sym === vue.sym ? shifted(vue, paneOf(vue, d) || CANDLE, d, di, dy) : { ...copy(d), sym: vue.sym }; n.o = now + i; delete n.lock; return { id: 'd:' + uid(), d: n }; });
    reveal(); db.commit(ch); select(ch.map(c => c.id));
  }
  const order = (ids, front) => change(ids, d => { d.z = front ? 0 : -1; d.o = front ? Date.now() : -Date.now(); });

  /* ---------- Souris ---------- */
  function bind(vue) {
    const el = vue.box, at = e => { const pane = vue.paneAt(e.target); if (!pane) return null; const r = vue.dom(pane).getBoundingClientRect(); return { pane, x: e.clientX - r.left, y: e.clientY - r.top }; };
    const pos = (e, pane) => { const r = vue.dom(pane).getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const stop = e => { e.stopPropagation(); e.preventDefault(); const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); };
    const mod = e => e.ctrlKey || e.metaKey;
    let touchAt = 0;

    // Mise à jour du tracé, du déplacement ou du survol
    function moving(x, y, o) {
      const D = G.draft, M = G.drag;
      if (D && D.vue === vue) {
        if (D.free) { const i = vue.iAt(x), f = Math.floor(i), z = D.d.p[D.d.p.length - 1], n = { t: vue.timeAt(f) + (i - f) * vue.step, v: vue.vAt(y, D.pane) }; if (!z || Math.hypot(vue.xf(z.t) - x, vue.y(z.v, D.pane) - y) > 3) D.d.p.push(n); }
        else D.d.p[D.i] = snap(vue, D.pane, x, y, { ref: D.d.p[D.i - 1], square: T[D.d.k].square, inv: o.ctrl });
        redraw(); return;
      }
      if (!M || M.vue !== vue) return;
      if (M.kind === 'box') { G.box = { vue, pane: M.pane, x0: M.x, y0: M.y, x1: x, y1: y }; redraw(); return; }
      if (!M.on && Math.hypot(x - M.x, y - M.y) < (M.touch ? 6 : 3)) return;
      if (!M.on) { M.on = true; if (M.kind === 'move' && o.ctrl && !M.touch) { M.clone = true; M.from = M.from.map(([, d]) => ['d:' + uid(), { ...copy(d), o: Date.now() }]); } }
      if (M.kind === 'handle') {
        const d = copy(M.d0), t = T[d.k], ref = !t.pos && d.p.length > 1 && typeof M.h === 'number' ? d.p[M.h === 0 ? 1 : M.h - 1] : t.square && M.h === 'ab' ? { t: d.p[1].t, v: d.p[0].v } : t.square && M.h === 'ba' ? { t: d.p[0].t, v: d.p[1].v } : null;
        const p = snap(vue, M.pane, x - M.ox, y - M.oy, { ref, square: t.square, inv: o.ctrl });
        if (typeof M.h === 'number' && d.p[M.h] && vue.idx(d.p[M.h].t) === vue.idx(p.t)) p.t = d.p[M.h].t;   // même bougie : l'heure exacte ne change pas
        if (t.move) t.move(d, M.h, p, vue); else d.p[M.h] = p;
        G.live.set(M.id, d);
      } else {
        let dx = x - M.x, dy = y - M.y; if (G.shift || G.sq45) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
        const di = Math.round(dx / vue.bs()); M.from.forEach(([id, d]) => G.live.set(id, shifted(vue, paneOf(vue, d), d, di, dy)));
      }
      emit('live'); redraw();
    }
    function drop() {   // fin d'un déplacement : une seule étape d'annulation
      const M = G.drag; G.drag = null; if (!M || M.kind === 'pan') return;
      if (M.kind === 'box') {
        const b = G.box; G.box = null; if (!b) return redraw();
        const X = [b.x0, b.x1].sort((p, q) => p - q), Y = [b.y0, b.y1].sort((p, q) => p - q);
        select(view(vue, b.pane).filter(it => !it.ghost && env(vue, b.pane, it).P.some(p => p.x >= X[0] && p.x <= X[1] && p.y >= Y[0] && p.y <= Y[1])).map(it => it.id)); return redraw();
      }
      const l = [...G.live].map(([id, d]) => ({ id, d })); G.live.clear();
      if (M.on && l.length) { db.commit(l); if (M.clone) select(l.map(c => c.id)); } else if (!M.on && M.toggle) select([M.toggle], true); else if (!M.on && M.only) select([M.only]);
      emit('live'); redraw();
    }
    function grab(h, pane, x, y, o) {   // début d'un déplacement
      const d = db.get(h.id); if (!d) return;
      if (h.h !== undefined) { const k = handles(env(vue, pane, { id: h.id, d, s: tools.style(d) })).find(q => q.k === h.h); G.drag = { kind: 'handle', vue, pane, id: h.id, h: h.h, d0: copy(d), x, y, ox: x - k.x, oy: y - k.y, touch: o.touch }; return; }
      const many = G.sel.has(h.id) && G.sel.size > 1; if (!G.sel.has(h.id)) select([h.id]);
      G.drag = { kind: 'move', vue, pane, x, y, touch: o.touch, only: many ? h.id : '', toggle: o.toggle ? h.id : '', from: movable() };
    }
    const startFree = (pane, x, y) => { const d = blank(vue, pane, G.tool); G.draft = { vue, pane, d, i: 0, free: true }; moving(x, y, {}); };
    function endFree() { const D = G.draft; G.draft = null; if (D.d.p.length > 1) { D.d.p = thin(D.d.p, vue, D.pane); finish(D); } else redraw(); }

    el.addEventListener('mousedown', e => {
      if (Date.now() - touchAt < 900) return;
      const a = at(e); if (!a) return;
      GR.setActive(vue); G.shift = e.shiftKey; emit('down');
      if (e.button === 2) { if (G.draft || G.tool) { stop(e); return; } return e.stopPropagation(); }
      if (e.button !== 0) return;
      const { pane, x, y } = a, ctrl = mod(e);
      if (G.mes) { G.mes = null; redraw(); if (!G.tool) { stop(e); return; } }
      if (G.tool) {
        stop(e); if (!vueOk(vue)) return;
        if (G.tool === 'zoom') { G.draft = null; G.drag = { kind: 'box', zoom: true, vue, pane, x, y }; return; }
        if (T[G.tool].free) return startFree(pane, x, y);
        const D = G.draft; if (D && (D.vue !== vue || D.pane !== pane)) return;
        place(vue, pane, snap(vue, pane, x, y, { ref: D ? D.d.p[D.i - 1] : null, square: T[G.tool].square, inv: ctrl })); if (G.draft) G.draft.down = { x, y };
        return;
      }
      const h = S.hideAll ? null : find(vue, pane, x, y);
      if (G.cursor === 'eraser') { stop(e); if (h) remove([h.id]); return; }
      if (h && !ctrl && locked(h.id)) { G.drag = { kind: 'pan', vue, pane, x, y, soft: h.id }; return; }   // verrouillé : un clic le choisit, un glisser déplace le graphique
      if (h && !h.soft) {
        stop(e); if (ctrl && h.h === undefined && !G.sel.has(h.id)) { select([h.id], true); G.drag = { kind: 'move', vue, pane, x, y, from: movable() }; return; }
        return grab(h, pane, x, y, { toggle: ctrl && h.h === undefined });
      }
      if (e.shiftKey) { stop(e); G.tool = 'mes'; place(vue, pane, snap(vue, pane, x, y, { inv: false })); emit('tool'); return; }
      if (ctrl) { stop(e); G.drag = { kind: 'box', vue, pane, x, y }; return; }
      G.drag = { kind: 'pan', vue, pane, x, y, soft: h ? h.id : '' };   // le graphique se déplace ; un simple clic choisit ou désélectionne
    }, true);
    el.addEventListener('mousemove', e => {
      if (Date.now() - touchAt < 900 || G.drag || (G.draft && G.draft.vue === vue)) return;
      const a = at(e), h = a && !G.tool && !S.hideAll && !e.buttons ? find(vue, a.pane, a.x, a.y) : null, id = h && !h.soft ? h.id : '';
      vue.cursor(!a ? '' : G.tool ? 'cross' : h && h.h !== undefined ? 'grab' : id || (a.pane === CANDLE && GR.desk.hit(vue, a.x, a.y)) ? 'pointer' : G.cursor);
      if (id !== G.hov) { G.hov = id; redraw(); }
    });
    el.addEventListener('mouseleave', () => { if (Date.now() - touchAt > 1500 && vue.cross) vue.crossAt(null); if (G.hov) { G.hov = ''; redraw(); } });
    const own = { signal: vue.off.signal };   // retirés avec le graphique
    window.addEventListener('mousemove', e => { if (Date.now() - touchAt < 900) return; G.shift = e.shiftKey; const D = G.draft, M = G.drag, o = D && D.vue === vue ? D : M && M.vue === vue && M.kind !== 'pan' ? M : null; if (o) { const p = pos(e, o.pane); moving(p.x, p.y, { ctrl: mod(e) }); } }, own);
    window.addEventListener('mouseup', e => {
      if (Date.now() - touchAt < 900) return;
      const D = G.draft, M = G.drag;
      if (D && D.vue === vue) {
        if (D.free) return endFree();
        const p = pos(e, D.pane); if (D.down && Math.hypot(p.x - D.down.x, p.y - D.down.y) > 6) { D.down = null; place(vue, D.pane, snap(vue, D.pane, p.x, p.y, { ref: D.d.p[D.i - 1], square: T[D.d.k].square, inv: mod(e) })); } else D.down = null;
        return;
      }
      if (!M || M.vue !== vue) return;
      const p = pos(e, M.pane);
      if (M.kind === 'pan') { G.drag = null; if (Math.hypot(p.x - M.x, p.y - M.y) < 4) select(M.soft ? [M.soft] : []); return; }
      if (M.zoom) { const b = G.box; G.box = null; G.drag = null; useTool(''); if (b && Math.abs(b.x1 - b.x0) > 8) vue.zoomTo(vue.iAt(Math.min(b.x0, b.x1)), vue.iAt(Math.max(b.x0, b.x1))); return redraw(); }
      drop();
    }, own);
    el.addEventListener('dblclick', e => {
      const a = at(e); if (!a) return;
      if (G.draft && T[G.draft.d.k].n === Infinity) { stop(e); return cancel(); }
      const h = G.tool ? null : find(vue, a.pane, a.x, a.y); if (h) { stop(e); select([h.id]); emit('open', { vue, id: h.id }); }
    }, true);
    el.addEventListener('contextmenu', e => {
      e.preventDefault(); if (Date.now() - touchAt < 1500) return; const a = at(e), D = !!G.draft; if (cancel()) { if (D && !S.stay) useTool(''); return; } if (G.tool) return useTool('');
      if (a) menu(a.pane, a.x, a.y, e.clientX, e.clientY);
    });
    function menu(pane, x, y, cx, cy) { const h = find(vue, pane, x, y); if (h && !G.sel.has(h.id)) select([h.id]); emit('menu', { vue, pane, id: h ? h.id : '', x: cx, y: cy, price: pane === CANDLE ? vue.round(vue.vAt(y, pane)) : null }); }
    el.addEventListener('wheel', e => {   // molette : zoom calé à droite ; Ctrl : sur le pointeur ; horizontal ou Maj : défilement
      const a = at(e); if (!a) return; e.preventDefault(); e.stopPropagation(); GR.pilot = vue;
      const k = e.deltaMode === 1 ? 33 : 1, dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k, dy = e.shiftKey ? 0 : e.deltaY * k;
      if (Math.abs(dx) > Math.abs(dy)) return vue.chart.scrollByDistance(-dx); vue.zoom(Math.exp(-Math.max(-120, Math.min(120, dy)) * .0016 * (mod(e) && Math.abs(dy) < 40 ? 4 : 1)), mod(e) ? a.x : vue.w());
    }, { capture: true, passive: false });

    /* ---------- Doigts ----------
       Outil actif : le doigt déplace la croix, un toucher pose le point (là où l'on touche, ou sur la croix si on l'a déplacée). */
    let t0 = null, cross = null, pinch = null, tap = null, hold = 0;
    const two = e => { const [p, q] = e.touches, r = vue.dom(CANDLE).getBoundingClientRect(); return { l: Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY), x: (p.clientX + q.clientX) / 2 - r.left }; };
    const showCross = () => { if (cross) { vue.chart.executeAction('onCrosshairChange', { x: cross.x, y: cross.y, paneId: cross.pane }); vue.crossAt({ x: cross.x, y: cross.y, paneId: cross.pane }); } };
    vue.dropCross = () => { cross = null; vue.chart && vue.chart.executeAction('onCrosshairChange'); };
    vue.touchPoint = () => { if (!cross || !G.tool) return; G.byTouch = true; try { place(vue, cross.pane, snap(vue, cross.pane, cross.x, cross.y, { ref: G.draft ? G.draft.d.p[G.draft.i - 1] : null, square: T[G.tool].square })); } finally { G.byTouch = false; } cross.moved = false; if (!G.tool) vue.dropCross(); };
    el.addEventListener('touchstart', e => {
      touchAt = Date.now(); clearTimeout(hold); G.shift = false;
      const a = at(e.touches[0]); if (!a) return; GR.setActive(vue); emit('down');
      const mine = () => { e.stopPropagation(); e.preventDefault(); };
      if (e.touches.length > 1) {
        if (!G.tool && !(t0 && t0.own)) { t0 = null; G.drag = null; return; }   // sans outil, la bibliothèque zoome elle-même
        mine(); if (G.draft && G.draft.free) { G.draft = null; redraw(); } if (G.drag) { G.drag = null; G.live.clear(); redraw(); }
        t0 = null; pinch = two(e); return;
      }
      t0 = { ...a, at: Date.now(), cx: e.touches[0].clientX, cy: e.touches[0].clientY, own: false, moved: false };
      if (G.mes) { G.mes = null; redraw(); }
      if (G.tool) {
        mine(); t0.own = true; if (!vueOk(vue)) return;
        if (G.tool !== 'zoom' && T[G.tool].free) return startFree(a.pane, a.x, a.y);
        if (!cross || cross.pane !== a.pane) cross = null; t0.c = cross ? { ...cross } : null; return;
      }
      const h = S.hideAll ? null : find(vue, a.pane, a.x, a.y, 14); t0.h = h;
      if (h && G.sel.has(h.id) && (h.h !== undefined || !h.soft) && !locked(h.id) && G.cursor !== 'eraser') { mine(); t0.own = true; grab(h, a.pane, a.x, a.y, { touch: true }); }
      if (h) hold = setTimeout(() => { if (!t0 || t0.moved) return; t0.held = true; G.drag = null; G.live.clear(); if (navigator.vibrate) navigator.vibrate(15); menu(a.pane, a.x, a.y, t0.cx, t0.cy); }, 550);
    }, { capture: true, passive: false });
    el.addEventListener('touchmove', e => {
      touchAt = Date.now();
      if (pinch && e.touches.length > 1) { e.preventDefault(); e.stopPropagation(); const n = two(e); vue.chart.scrollByDistance(n.x - pinch.x); vue.zoom(n.l / pinch.l, n.x); pinch = n; return; }
      if (!t0) return; const p = pos(e.touches[0], t0.pane), dx = p.x - t0.x, dy = p.y - t0.y;
      if (!t0.moved && Math.hypot(dx, dy) > 8) { t0.moved = true; clearTimeout(hold); }
      if (t0.own || t0.held) { e.preventDefault(); e.stopPropagation(); } if (!t0.own || t0.held) return;
      if (G.draft && G.draft.free) return moving(p.x, p.y, {});
      if (G.drag) return moving(p.x, p.y, {});
      if (!t0.moved || G.tool === 'zoom') return;
      if (!t0.c) t0.c = { pane: t0.pane, x: t0.x, y: t0.y - 40 };   // la croix se place un peu au-dessus du doigt
      cross = { pane: t0.pane, x: Math.max(0, Math.min(vue.w(), t0.c.x + dx)), y: Math.max(0, Math.min(vue.h(t0.pane), t0.c.y + dy)), moved: true };
      showCross(); moving(cross.x, cross.y, {});
    }, { capture: true, passive: false });
    const end = e => {
      touchAt = Date.now(); clearTimeout(hold);
      if (pinch) { e.preventDefault(); e.stopPropagation(); if (!e.touches.length) pinch = null; return; }
      const s = t0; t0 = null; if (!s) return;
      if (s.own || s.held) { e.preventDefault(); e.stopPropagation(); } if (s.held) return;
      if (G.draft && G.draft.free) return e.type === 'touchcancel' ? (G.draft = null, redraw()) : endFree();
      const quick = !s.moved && Date.now() - s.at < 500, dbl = quick && tap && Date.now() - tap.at < 350 && Math.hypot(tap.x - s.x, tap.y - s.y) < 30; tap = quick ? { at: Date.now(), x: s.x, y: s.y } : null;
      if (G.tool && s.own) {
        if (!quick || e.type === 'touchcancel') return;
        if (G.tool === 'zoom') { vue.zoom(1.6, s.x); return useTool(''); }
        if (!cross || !cross.moved) cross = { pane: s.pane, x: s.x, y: s.y, moved: false }; showCross(); return vue.touchPoint();
      }
      if (G.drag) { drop(); if (dbl && s.h) emit('open', { vue, id: s.h.id }); else if (quick && s.h && T[(get(s.h.id) || {}).k || 'trend'].txt && G.sel.has(s.h.id)) emit('edit', { vue, id: s.h.id }); return; }
      if (!quick) return; if (G.cursor === 'eraser') { select([]); if (s.h) remove([s.h.id]); return; }
      if (s.h) { select([s.h.id]); if (dbl) emit('open', { vue, id: s.h.id }); } else select([]);
    };
    el.addEventListener('touchend', end, { capture: true, passive: false }); el.addEventListener('touchcancel', end, { capture: true, passive: false });
  }
  // Allège un tracé au pinceau : garde les points utiles (à moins d'un pixel), 800 au plus
  function thin(p, vue, pane) {
    const P = p.map(q => ({ x: vue.xf(q.t), y: vue.y(q.v, pane) })), keep = new Set([0, p.length - 1]);
    const cut = tol => { const st = [[0, P.length - 1]]; while (st.length) { const [a, b] = st.pop(); let m = 0, k = 0; for (let i = a + 1; i < b; i++) { const r = near(P[i], P[a], P[b]); if (r > m) { m = r; k = i; } } if (m > tol) { keep.add(k); st.push([a, k], [k, b]); } } };
    let tol = .8; do { keep.clear(); keep.add(0); keep.add(p.length - 1); cut(tol); tol *= 1.6; } while (keep.size > 800);
    return [...keep].sort((a, b) => a - b).map(i => ({ t: Math.round(p[i].t * 10) / 10, v: +p[i].v.toPrecision(9) }));
  }

  /* ---------- Clavier : sélection ---------- */
  function nudge(dx, dy) { const vue = GR.vue, l = chosen().filter(id => !db.get(id).lock); if (!vue || !l.length || S.lockAll) return false; const h = pane => Math.abs(vue.y(0, pane) - vue.y(vue.tick, pane)) || 1; db.commit(l.map(id => { const d = db.get(id), p = paneOf(vue, d) || CANDLE; return { id, d: shifted(vue, p, d, dx, dy * (vue.log(p) ? 1 : Math.max(h(p), 1e-9))) }; })); return true; }

  GR.on('rows', ids => {
    if (!ids.some(id => id[0] === 'd')) return;
    GR.vues.forEach(v => { v.items = null; v.back(); });
    const gone = [...G.sel].filter(id => !db.get(id)); if (gone.length) { gone.forEach(id => G.sel.delete(id)); emit('sel'); } else if (ids.some(id => G.sel.has(id))) emit('live');
    redraw();
  });

  GR.vues = []; GR.vue = null;
  GR.draw = { G, T, Pen, FONT, theme, paint, paintBack, hasBack, yTags, xTags, items, view, env, find, snap, bind, select, chosen, change, remove, reveal, useTool, cancel, clone, copySel, order, nudge, account, get, redraw, paneOf, okTf,
    paste(vue) { if (clip.length) clone(vue, clip, 3, 15); }, clipboard: () => clip.length };
})();
