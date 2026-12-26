/* Graphiques : alertes sur un prix ou une ligne. Une ligne synchronisée par alerte (« a:… »).
   Surveillées tant que la page est ouverte, même pour un actif non affiché ; un seul onglet s'en charge par navigateur.
   a : { sym, dir: 'x' croise | 'up' | 'dn', rep: 'once' | 'bar', tf, v: prix ou ref: dessin, log, txt, on, arm, made, at, bt, hit } */
(() => {
  'use strict';
  const { S, ls, emit, on, data, db, draw, kit, tools, setConf, conf } = GR, { FT, BN, isFt, ticker } = data, { h, ib, toast, win, line, num, select, check } = kit;
  const DIR = [['x', 'Croise'], ['up', 'Croise vers le haut'], ['dn', 'Croise vers le bas']], LINES = ['hline', 'hray', 'trend', 'ray', 'ext'], C = '#ff9800';
  let memo = null;   // relu à chaque changement
  const all = () => memo || (memo = [...db.rows].filter(([id, r]) => id[0] === 'a' && r.d && r.d.sym).map(([id, r]) => ({ id, ...r.d })).sort((a, b) => b.made - a.made));
  on('rows', ids => { if (ids.some(i => i[0] === 'a')) memo = null; });
  const rearm = a => { const { at, bt, hit, ...x } = a; return { ...x, on: true, arm: GR.uid(), made: Math.round(db.now()) }; };   // repart comme neuve
  const put = (id, d) => { const { id: _, ...x } = d || {}; db.commit([{ id, d: d ? x : null }], { undo: false }); };
  const price = sym => {   // en relecture : le prix joué, jamais celui du direct
    if (GR.replay.on) { const v = GR.vues.find(v => v.sym === sym), L = v ? v.list() : []; return L.length ? L[L.length - 1].close : 0; }
    return isFt(sym) ? (FT.quotes[ticker(sym)] || {}).bid : (BN.quotes[ticker(sym)] || {}).p;
  }, fmt = a => GR.formats(data.digits(a.sym));

  /* ---------- Niveau d'une alerte à une heure donnée ---------- */
  // Une ligne penchée est droite en rang de bougies : même calcul que le graphique, sur les bougies de l'unité de l'alerte
  const grids = new Map();
  function grid(a, from) {
    const k = a.sym + a.tf, ft = isFt(a.sym); let g = grids.get(k);
    if (!g) grids.set(k, g = Object.assign(Object.create(GR.Vue.prototype), { sym: a.sym, ticker: ticker(a.sym), ft, tf: a.tf, step: data.TF[a.tf].s, fut: [], futFrom: 0, spots: new Map(), bars: [], end: 0, at: -1, more: true, list() { return this.bars; } }));
    if (ft && g.at !== FT.barsAt) {
      g.at = FT.barsAt; const l = data.ftCandles(g.ticker, a.tf), z = l.length ? l[0].timestamp : Infinity, joined = z <= g.end;   // après une longue veille, l'ancienne série ne touche plus la nouvelle : on la relit
      g.bars = (joined ? g.bars.filter(b => b.timestamp < z) : []).concat(l); if (!joined) g.more = true; if (l.length) g.end = l[l.length - 1].timestamp; g.spots.clear();
    }
    const q = ft && FT.quotes[g.ticker]; if (q) data.applyQuote(g.bars, q, a.tf);
    const first = g.bars.length ? g.bars[0].timestamp / 1000 : 0;
    if (g.more && !g.busy && from < (first || Infinity) && g.bars.length < 45000 && GR.since(g.fail || 0) > 10000) {   // remonte jusqu'aux points de la ligne
      g.busy = true; const t = first ? first * 1000 : 0;
      (ft ? first ? data.ftHistory(g.ticker, a.tf, t) : Promise.resolve({ list: [], more: true }) : data.bnHistory(g.ticker, a.tf, t).then(list => ({ list, more: list.length === 1000 })))
        .then(r => { if (!g.bars.length || !r.list.length || r.list[r.list.length - 1].timestamp < g.bars[0].timestamp) { g.bars = r.list.concat(g.bars); g.spots.clear(); } g.more = r.more; }, () => { g.fail = Date.now(); }).finally(() => { g.busy = false; });
    }
    g.sure = !g.busy && (!g.more || from >= (g.bars.length ? g.bars[0].timestamp / 1000 : Infinity) || g.bars.length >= 45000); return g;
  }
  const ends = d => { const s = tools.style(d); return [!!s.extL, !!s.extR]; };
  function level(a, t) {   // prix ; null : pas de ligne à cette heure ; undefined : pas encore connu
    if (!a.ref) return a.v;
    const d = db.get(a.ref); if (!d || d.sym !== a.sym || !LINES.includes(d.k)) return null;
    const p = d.p; if (d.k === 'hline') return p[0].v; if (d.k === 'hray') return t >= p[0].t ? p[0].v : null;
    const from = Math.min(p[0].t, p[1].t), shown = GR.vues.find(v => v.sym === a.sym && v.tf === a.tf && !v.replay && !v.past && v.list().length && (!v.ft || v.first() <= from)), g = shown || grid(a, from); if (!shown && !g.sure) return undefined;
    let [i, j] = [g.idx(p[0].t), g.idx(p[1].t)], [x, y] = [p[0].v, p[1].v], [L, R] = ends(d); const n = g.idx(t); if (i === j) return null;
    if (i > j) { [i, j, x, y] = [j, i, y, x]; [L, R] = [R, L]; } if ((n < i && !L) || (n > j && !R)) return null;
    const k = (n - i) / (j - i); return a.log && x > 0 && y > 0 ? x * (y / x) ** k : x + (y - x) * k;
  }
  const shape = a => { const d = a.ref && db.get(a.ref); return a.arm + (d ? JSON.stringify([d.k, d.p, ends(d)]) : a.v); };   // ligne déplacée : on repart de zéro

  /* ---------- Franchissement ----------
     Le prix du moment est lu chaque seconde ; les bougies 1 minute finies rattrapent ce qui s'est passé entre deux lectures,
     pendant une veille ou une coupure ; au-delà de 6 h, elles sont relues dans l'historique. st : { k: forme, sq / sb: côté du prix / des bougies, m: minute contrôlée, f: minute où le prix a sonné } */
  const mem = ls.get('gr.al', {}), side = (p, L, s) => p > L ? 1 : p < L ? -1 : s;
  const busy = new Set(), firing = new Set(), held = new Map(), sloped = a => { const d = a.ref && db.get(a.ref); return !!d && d.p.length > 1; };
  const live = a => (FT.bars[ticker(a.sym) + '@M1'] || []).filter(b => b[0] < (FT.m1End[ticker(a.sym)] || 0));   // bougies 1 minute finies du pont (6 h environ)
  function check1(a, q, fresh) {
    if (busy.has(a.id) || firing.has(a.id)) return; const ft = isFt(a.sym);
    if (ft && sloped(a) && q.t - (FT.m1End[ticker(a.sym)] || q.t) > 240) {   // au réveil, le prix arrive avant les bougies : la pente se compte en bougies, on les attend (3 minutes au plus)
      if (!held.has(a.id)) held.set(a.id, Date.now()); if (GR.since(held.get(a.id)) < 180000) return;
    } else held.delete(a.id);
    const now = level(a, q.t), k = shape(a); let st = mem[a.id]; if (now === undefined) return;
    if (!st || st.k !== k) { if (now === null) return; st = mem[a.id] = { k, sq: side(q.p, now, 0), sb: 0, m: Math.floor(Math.max(q.t, a.made / 1000) / 60) * 60, f: 0, t: q.t }; st.sb = st.sq; return; }
    const h = missed(a, st, q, fresh); if (h) return;
    let hit = ft && fresh ? walk(a, st, live(a)) : null;
    if (q.t > st.t) {
      const s = st.sq, up = s < 0 && q.p >= now, dn = s > 0 && q.p <= now; st.t = q.t; if (now === null) { st.sq = 0; return; }
      if ((up && a.dir !== 'dn') || (dn && a.dir !== 'up')) { hit = hit && a.rep === 'once' ? hit : { t: q.t, L: now }; st.f = Math.floor(q.t / 60) * 60; }
      st.sq = q.p === now && s ? 0 : side(q.p, now, s); if (!st.sb) st.sb = st.sq;
    }
    if (hit) fire(a, hit);
  }
  function walk(a, st, bars) {   // bougies finies, dans l'ordre ; rend le premier franchissement (« une fois par bougie » : le dernier)
    let hit = null;
    for (const b of bars) {
      if (b[0] <= st.m) continue; const L = level(a, b[0]), n = (b[5] || 60) - 60; if (L === undefined) break; st.m = b[0] + n; if (L === null) { st.sb = 0; continue; }
      const s = st.sb, up = (s < 0 && b[2] >= L) || (s > 0 && b[3] < L && b[4] >= L), dn = (s > 0 && b[3] <= L) || (s < 0 && b[2] > L && b[4] <= L);
      if (st.f !== b[0] && ((up && a.dir !== 'dn') || (dn && a.dir !== 'up')) && !(hit && a.rep === 'once')) hit = { t: b[0] + n + 59, L };
      st.sb = side(b[4], L, 0); if (b[0] > st.t) st.sq = st.sb;
    }
    return hit;
  }
  // Longue veille ou coupure : les minutes que le direct ne contient plus sont relues (7 jours au plus). Vrai si l'alerte doit attendre
  const reads = new Map();   // une seule lecture pour les alertes du même actif
  function missed(a, st, q, fresh) {
    const ft = isFt(a.sym), s = ticker(a.sym), l = ft && fresh ? live(a) : [], to = ft ? (l.length ? l[0][0] : 0) : Math.floor(q.t / 60) * 60; if (!ft && q.t - st.t < 90) return false;
    const from = Math.max(st.m + 60, to - 7 * 86400); if (from >= to || GR.since(st.no || 0) < 20000) return false;
    const w = to - from, [tf, n] = w < 6e4 ? ['1m', 60] : w < 28e4 ? ['5m', 300] : ['1h', 3600], k = [a.sym, from, to].join();
    if (!reads.has(k)) reads.set(k, (ft ? data.fine(s, from, to, true) : data.bnHistory(s, tf, to * 1000, 1000, from * 1000).then(r => r.map(c => [c.timestamp / 1000, c.open, c.high, c.low, c.close, n]).filter(b => b[0] + n <= to))).finally(() => setTimeout(() => reads.delete(k), 5000)));
    busy.add(a.id);
    reads.get(k).then(r => {
      busy.delete(a.id); const z = db.get(a.id), x = { id: a.id, ...z }; if (!z || !z.on || mem[a.id] !== st || shape(x) !== st.k) return;
      const all = r.concat(ft ? live(x) : []), last = all[all.length - 1], hit = walk(x, st, all); if (!last || st.m >= last[0]) { st.m = Math.max(st.m, to - 60); st.no = 0; if (!ft) st.t = Math.max(st.t, to); } if (hit) fire(x, hit);
    }, () => { busy.delete(a.id); st.no = Date.now(); });   // pas de réponse : nouvel essai plus tard
    return true;
  }
  const bar = (a, t) => data.barStart(t, a.tf, isFt(a.sym)), key = a => a.arm + (a.rep === 'bar' ? ':' + bar(a, a.bt) : ''), wait = ms => new Promise(f => setTimeout(f, ms));
  // Avant de sonner, on relit la base : l'alerte a pu être supprimée ou déplacée sur un autre appareil. Sans réponse, elle sonne quand même
  async function fire(a, { t, L }) {
    if (firing.has(a.id)) return; firing.add(a.id); const k = shape(a);
    try { for (let i = 0; i < 3 && !await Promise.race([db.fresh(), wait(4000)]); i++) await wait(1200); } finally { firing.delete(a.id); }
    const z = db.get(a.id); if (!z || !z.on || shape({ id: a.id, ...z }) !== k || (z.rep === 'bar' && z.bt && bar(z, z.bt) >= bar(z, t))) return;
    put(a.id, { ...z, bt: Math.round(t), at: Math.round(db.now()), hit: +L.toPrecision(10), on: z.rep === 'bar' });
  }

  /* ---------- Un seul onglet par navigateur ---------- */
  let lead = false;
  if (navigator.locks) navigator.locks.request('gr.alertes', () => { lead = true; Object.assign(mem, ls.get('gr.al', {})); return new Promise(() => {}); }).catch(() => { lead = true; }); else lead = true;
  const active = f => all().filter(a => a.on && f(a.sym));
  let saved = 0;
  function look(fresh, only) {
    if (!lead) return; const l = active(s => only ? s === 'bn:' + only : isFt(s)); if (!l.length) return;
    l.forEach(a => { const q = isFt(a.sym) ? FT.quotes[ticker(a.sym)] : BN.quotes[ticker(a.sym)], p = q && (q.bid || q.p); if (p > 0 && q.t) check1(a, { p, t: q.t }, fresh); });
    if (GR.since(saved) > 5000) keepMem();
  }
  function keepMem() { saved = Date.now(); for (const id in mem) if (!db.get(id)) delete mem[id]; ls.set('gr.al', mem); }
  on('quotes', fresh => look(fresh)); on('bn-quotes', s => look(false, s)); addEventListener('pagehide', () => { if (lead) keepMem(); });
  BN.wants.push(() => active(s => !isFt(s)).map(a => ticker(a.sym)));
  data.watchAlways(() => lead && active(isFt).length > 0);
  // Page cachée : le navigateur ralentit les minuteries de la page, pas celles d'un « worker »
  let worker = null;
  const pace = () => {
    const want = document.hidden && lead && active(isFt).length > 0; if (want === !!worker) return;
    if (worker) { worker.terminate(); worker = null; return; }
    try { const u = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000)'], { type: 'text/javascript' })); worker = new Worker(u); URL.revokeObjectURL(u); worker.onmessage = () => { data.ftPoll(); if (!document.hidden) pace(); }; } catch (e) { worker = null; }
  };
  document.addEventListener('visibilitychange', pace); on('rows', ids => { if (ids.some(i => i[0] === 'a')) pace(); });

  /* ---------- Son, message, notification ---------- */
  let ac = null;
  const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* pas de son ici */ } };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);   // un navigateur n'autorise le son qu'après un premier geste
  function ring() {
    if (!ls.get('gr.sound', true) || !ac || ac.state !== 'running') return false; const t = ac.currentTime + .03;
    [[0, 880], [.16, 1175], [.32, 1568], [.9, 880], [1.06, 1175], [1.22, 1568]].forEach(([d, f]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.25, t + d + .01); g.gain.exponentialRampToValueAtTime(.001, t + d + .35); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + .4); });
    return true;
  }
  // Un onglet jamais touché n'a pas droit au son : un autre onglet ouvert sonne à sa place, un seul
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('gr.alertes') : null;
  if (chan) chan.onmessage = e => navigator.locks && navigator.locks.request('gr.son', () => { if (ls.get('gr.rungby', '') !== e.data && ring()) ls.set('gr.rungby', e.data); });
  const recent = [];   // plusieurs alertes à la fois : un message par ligne
  function say(a, text) {
    while (recent.length && GR.since(recent[0].t) > 12000) recent.shift(); recent.push({ t: Date.now(), s: '🔔 ' + data.name(a.sym) + ' · ' + text }); if (recent.length > 5) recent.shift();
    toast(recent.map(r => r.s).join('\n'), 'Voir', () => { recent.length = 0; GR.vue.setSym(a.sym); }, 12000);
  }
  const canNote = () => 'Notification' in window && window.isSecureContext;
  async function sw() { return 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).catch(() => null) : null; }
  if (canNote() && Notification.permission === 'granted') sw();
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const a = e.data && e.data.alerte; if (a && a.sym) GR.vue.setSym(a.sym); });
  async function notify(a, text) {
    if (!canNote() || Notification.permission !== 'granted') return; const o = { body: text, tag: a.id, renotify: true, data: { sym: a.sym }, lang: 'fr' }, title = '🔔 ' + data.name(a.sym), r = await sw();
    try { if (r) await r.showNotification(title, o); else new Notification(title, o).onclick = () => { focus(); GR.vue.setSym(a.sym); }; } catch (e) { /* refusée par le navigateur */ }
  }
  const allow = async () => { const p = await Notification.requestPermission(); if (p === 'granted') { sw(); toast('Notifications autorisées.'); } else toast('Notifications refusées : le son et le message restent.'); emit('alerts'); };
  const day = t => GR.part('Europe/Paris', { day: 'numeric', month: 'short' }, t * 1000), time = t => (day(t) === day(db.now() / 1000) ? '' : day(t) + ' ') + GR.part('Europe/Paris', { hour: '2-digit', minute: '2-digit' }, t * 1000);
  const what = a => { const d = a.ref && db.get(a.ref), dir = DIR.find(x => x[0] === a.dir)[1]; return a.ref ? dir + ' : ' + (d ? (d.txt ? d.txt.split('\n')[0].slice(0, 24) : tools.T[d.k].name.toLowerCase()) : 'ligne supprimée') : dir + ' ' + fmt(a).price(a.v); };
  // Une alerte déclenchée ici, dans un autre onglet ou sur un autre appareil arrive toujours par sa ligne : une sonnerie par déclenchement
  const seen = new Map(all().map(a => [a.id, a.at || 0])), told = {}; let title0 = '';
  function heard(a) {
    const rung = ls.get('gr.rung', {}), first = rung[a.id] !== key(a), late = db.now() / 1000 - a.bt > 120, text = what(a) + (late ? ' (' + time(a.bt) + ')' : '') + (a.txt ? ' · ' + a.txt : '');
    if (db.now() - a.at > 120000) return;   // ancienne : visible dans la liste seulement
    const mine = lead && first, loud = mine && ring(), mute = mine && !loud && ls.get('gr.sound', true); if (mute && chan) chan.postMessage(key(a));
    if (told[a.id] !== key(a)) say(a, text + (mute ? '. Son bloqué ici : clique une fois sur la page.' : '')); told[a.id] = key(a);
    if (!mine) return; for (const i in rung) if (!db.get(i)) delete rung[i]; rung[a.id] = key(a); ls.set('gr.rung', rung);
    notify(a, text); if (document.hidden && !title0) { title0 = document.title; document.title = '🔔 ' + data.name(a.sym); }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && title0) { document.title = title0; title0 = ''; } });
  on('rows', ids => {
    const l = ids.filter(i => i[0] === 'a'); if (!l.length && !ids.some(i => i[0] === 'd')) return;
    l.forEach(id => { const a = db.get(id); if (!a) return seen.delete(id); const old = seen.get(id) || 0; seen.set(id, a.at || 0); if (a.at && a.at > old) heard({ id, ...a }); });
    if (l.length) { draw.redraw(); emit('alerts'); }
  });

  /* ---------- Sur le graphique ---------- */
  const mine = vue => all().filter(a => a.sym === vue.sym && a.on), livev = new Map();   // livev : alerte en cours de déplacement
  const levels = vue => mine(vue).filter(a => !a.ref).map(a => ({ id: a.id, v: livev.get(a.id) ?? a.v, c: C }));
  const bell = new Path2D('M8 1.5a4 4 0 00-4 4v3L2.500 11h11L12 8.500v-3a4 4 0 00-4-4zM6.500 12.500a1.500 1.500 0 003 0z');
  function icon(ctx, x, y) { ctx.save(); ctx.translate(x, y - 8); ctx.fillStyle = C; ctx.fill(bell); ctx.restore(); }
  function paint(ctx, vue) {
    const w = vue.w(), H = vue.h('candle_pane'), l = mine(vue); if (!l.length) return tags(vue, []); ctx.save(); ctx.strokeStyle = C; ctx.lineWidth = 1; ctx.setLineDash([6, 4]);
    const lv = levels(vue).map(o => ({ ...o, y: Math.round(vue.y(o.v)) })); lv.forEach(o => { ctx.beginPath(); ctx.moveTo(0, o.y + .5); ctx.lineTo(w, o.y + .5); ctx.stroke(); }); ctx.restore();
    if (!S.hideAll) l.filter(a => a.ref).forEach(a => { const d = db.get(a.ref); if (!d || d.hide || !draw.okTf(d, vue.tf)) return; const p = d.p[d.p.length - 1], x = d.k === 'hline' ? w - 40 : Math.max(10, Math.min(w - 40, vue.x(p.t) + 8)), y = vue.y(p.v); if (y > 0 && y < H) icon(ctx, x, y - 12); });
    tags(vue, lv.filter(o => o.y > 0 && o.y < H));
  }
  // Pastille à droite de la ligne : glisser déplace l'alerte, un clic ouvre ses réglages
  function tags(vue, l) {
    const box = vue.bells || (vue.bells = new Map()); box.forEach((e, id) => { if (!e.held && !l.some(o => o.id === id)) { e.remove(); box.delete(id); } });
    l.forEach(o => {
      let e = box.get(o.id); if (!e) {
        e = h('button.bell', { type: 'button', title: 'Alerte : glisser pour déplacer, cliquer pour régler', 'aria-label': 'Alerte', html: kit.icon('alarm') }); box.set(o.id, e); vue.host.append(e);
        e.addEventListener('pointerdown', ev => {
          ev.preventDefault(); ev.stopPropagation(); GR.setActive(vue); e.setPointerCapture(ev.pointerId); const y0 = ev.clientY, v0 = db.get(o.id).v, py = vue.y(v0), H = vue.h('candle_pane'); let moved = false; e.held = true;
          const mv = m => { if (!moved && Math.abs(m.clientY - y0) < 4) return; moved = true; livev.set(o.id, vue.round(vue.vAt(Math.max(2, Math.min(H - 2, py + m.clientY - y0))))); draw.redraw(); };
          const up = m => { if (!e.held) return; e.held = false; e.removeEventListener('pointermove', mv); const v = livev.get(o.id); livev.delete(o.id); if (m.type === 'pointerup') { if (!moved) dialog(o.id); else { const a = db.get(o.id); if (a && v !== a.v) put(o.id, { ...rearm(a), v }); } } draw.redraw(); };
          e.addEventListener('pointermove', mv); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => e.addEventListener(n, up, { once: true }));
        });
      }
      const y = o.y - 11, r = Math.round(vue.box.clientWidth - vue.w()) + 6; if (e.y !== y || e.r !== r) { e.y = y; e.r = r; e.style.top = y + 'px'; e.style.right = r + 'px'; }
    });
  }

  /* ---------- Création, réglages, liste ---------- */
  const right = d => (d.p[1].t >= d.p[0].t ? 'extR' : 'extL'), over = d => !!d && ['trend', 'ray', 'ext'].includes(d.k) && !tools.style(d)[right(d)] && Math.max(d.p[0].t, d.p[1].t) < db.now() / 1000;   // la ligne s'arrête avant maintenant
  const canRef = d => !!d && LINES.includes(d.k) && !d.pn;
  function blank(vue, v, ref) {
    const L = vue.list(), p = price(vue.sym) || (L.length ? L[L.length - 1].close : 0); return { sym: vue.sym, dir: 'x', rep: 'once', tf: vue.tf, ...(ref ? { ref, ...(vue.log('candle_pane') ? { log: 1 } : {}) } : { v: vue.round(v ?? p) }), txt: '', on: true };
  }
  function dialog(id, a0) {   // id : alerte existante ; a0 : nouvelle
    const a = GR.copy(a0 || db.get(id)); if (!a) return; const f = fmt(a), now = price(a.sym), tick = 1 / 10 ** f.dg, d = a.ref && db.get(a.ref); let txt;
    const w = win({ title: a0 ? 'Nouvelle alerte' : 'Modifier l’alerte', body: '', foot: shut => [a0 ? null : ib('trash', 'Supprimer l’alerte', () => { shut(true); put(id, null); }), h('span.grow'), h('button.btn', { onclick: () => shut(false) }, 'Annuler'), h('button.btn.pri', { onclick: save }, a0 ? 'Créer' : 'Enregistrer')] });
    function save() {
      if (!a.ref && !(a.v > 0)) return; const z = a.ref && db.get(a.ref); if (over(z)) db.commit([{ id: a.ref, d: { ...z, s: { ...z.s, [right(z)]: true } } }]);
      a.txt = txt.value.trim(); w.shut(true); put(id || 'a:' + GR.uid(), rearm(a)); if (canNote() && Notification.permission === 'default') ask1(); else toast('Alerte active tant que cette page est ouverte.');
    }
    txt = h('input', { value: a.txt || '', maxlength: 120, placeholder: 'Facultatif', 'aria-label': 'Message' });
    w.main.replaceChildren(...[line('Actif', h('b', {}, data.name(a.sym))), line('Condition', select(DIR, () => a.dir, x => { a.dir = x; })),
      line(a.ref ? 'Ligne' : 'Prix', a.ref ? h('b', {}, d ? tools.T[d.k].name + ' (' + a.tf + ')' : 'ligne supprimée') : num(() => a.v, x => { a.v = +x.toFixed(f.dg); }, { min: tick, step: tick, w: 120 })), line('Répétition', select([['once', 'Une seule fois'], ['bar', 'Une fois par bougie ' + a.tf]], () => a.rep, x => { a.rep = x; })), line('Message', txt),
      over(d) ? h('p', {}, 'Cette ligne s’arrête avant la bougie en cours. Elle sera prolongée à droite pour que l’alerte puisse sonner.') : null,
      h('p.mut', {}, (GR.replay.on ? 'Relecture en cours : l’alerte suit le marché en direct. ' : now > 0 ? 'Prix actuel : ' + f.price(now) + '. ' : '') + 'L’alerte sonne tant que cette page est ouverte sur un appareil ; sur téléphone, écran allumé.')].filter(Boolean));
    w.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); save(); } });
  }
  const ask1 = () => toast('Alerte créée. Pour être prévenu page cachée :', 'Autoriser', allow, 12000);
  const add = (vue, v) => { const c = vue.cross; dialog(null, blank(vue, v ?? (c && c.pane === 'candle_pane' ? vue.vAt(c.y) : undefined))); },   // sans prix donné : celui de la croix, sinon le prix actuel
    addLine = (vue, ref) => { if (canRef(db.get(ref))) dialog(null, blank(vue, 0, ref)); };
  function list() {   // contenu du panneau
    const l = all(), row = a => h('.obj.al' + (a.on ? '' : '.off'), {}, h('button.nm', { type: 'button', title: 'Afficher cet actif', onclick: () => GR.vue.setSym(a.sym) }, h('span', {}, h('b', {}, data.name(a.sym)), h('span', {}, what(a)), h('span.mut', {}, a.on && over(a.ref && db.get(a.ref)) ? 'La ligne est terminée : prolonge-la' : a.txt || (a.at ? 'Déclenchée ' + GR.part('Europe/Paris', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }, a.bt * 1000) : a.rep === 'bar' ? 'Une fois par bougie ' + a.tf : 'Une seule fois')))),
      ib(a.on ? 'pause' : 'refresh', a.on ? 'Mettre en pause' : 'Réactiver', () => put(a.id, a.on ? { ...a, on: false } : rearm(a))), ib('gear', 'Régler', () => dialog(a.id)), ib('trash', 'Supprimer', () => put(a.id, null)));
    return [h('.alh', {}, h('button.btn.sm', { onclick: () => add(GR.vue) }, 'Nouvelle alerte'), h('span.grow'), check('Son', () => ls.get('gr.sound', true), v => { ls.set('gr.sound', v); wake(); if (v) setTimeout(ring, 60); })),
      canNote() && Notification.permission === 'default' ? h('p', {}, h('button.btn.sm', { onclick: allow }, 'Autoriser les notifications')) : null, ...(l.length ? l.map(row) : [h('p.mut', {}, 'Aucune alerte. ' + (kit.touch() ? 'Pose la croix au prix voulu, puis touche « Nouvelle alerte ».' : 'Clic droit sur le graphique, ou « Alt + A ».'))]), h('p.mut', {}, 'Les alertes sonnent tant que cette page est ouverte sur un appareil.')].filter(Boolean);
  }
  GR.alerts = { all, level, levels, paint, dialog, add, addLine, canRef, list, count: () => all().filter(a => a.on).length, check: check1, ring, isLead: () => lead, mem, idle: () => !busy.size && !firing.size };
})();
