/* Graphiques : état de la page, historique (annuler / rétablir) et synchronisation entre appareils.
   Une ligne par dessin (« d:… ») et par réglage (« s:… »), gardée dans le navigateur (« gr.r.… ») puis envoyée
   à la base sous la clé MT5. La plus récente gagne, à l'heure du serveur. La clé elle-même n'est jamais copiée. */
window.GR = {};
(() => {
  'use strict';
  const ls = {
    get(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* stockage indisponible */ } }
  };
  const subs = {};
  const on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
  const emit = (ev, x) => { (subs[ev] || []).forEach(fn => { try { fn(x); } catch (e) { console.error(e); } }); };
  const same = (a, b) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => same(a[k], b[k]));
  };
  const copy = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const hash = s => {   // identifiant stable tiré d'un contenu (53 bits)
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const since = t => Math.abs(Date.now() - t);   // durée écoulée ; reste juste si l'horloge de l'ordinateur est reculée

  // Réglages propres à cet appareil
  const S = {
    sym: ls.get('gr.sym', 'ft:US100.cash'), tf: ls.get('gr.tf', '5m'), desk: ls.get('gr.desk', true),
    key: ls.get('gr.key', '') || (ls.get('gr.nokey', false) ? '' : ls.get('td.mt5key', '')),   // sans clé ici : celle de la page Trading, sauf si elle a été retirée
    magnet: ls.get('gr.magnet', 0), stay: ls.get('gr.stay', false), lockAll: ls.get('gr.lockAll', false), hideAll: ls.get('gr.hideAll', false),
    grid: ls.get('gr.grid', '1'), link: { sym: false, tf: false, cross: true, date: false, ...ls.get('gr.link', null) }   // plusieurs graphiques : disposition et liaisons
  };
  const keep = (k, v) => { S[k] = v; ls.set('gr.' + k, v); };
  const setKey = k => { ls.set('gr.nokey', !k); keep('key', k); emit('key'); };

  /* ---------- Lignes ---------- */
  const P = 'gr.r.', rows = new Map();   // id -> { d: données ou null, u: heure, p: 1 = pas encore confirmé }
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P)) { const r = ls.get(k); if (r && typeof r.u === 'number') { if (r.p === 2) r.p = 1; rows.set(k.slice(P.length), r); } } } } catch (e) { /* stockage indisponible */ }
  let offset = ls.get('gr.off', 0), full = false, warned = false;
  const now = () => Date.now() + offset;
  const get = id => { const r = rows.get(id); return r && r.d ? r.d : null; };
  function write(id, r) {
    rows.set(id, r);
    if (!r.d && !r.p) { rows.delete(id); ls.del(P + id); return; }
    if (ls.set(P + id, r)) return;
    ls.del('gr.cur');   // ligne non gardée : tout sera relu dans la base à la prochaine ouverture
    if (!full) { full = true; emit('toast', 'Mémoire du navigateur pleine : les derniers dessins ne sont gardés que dans la base.'); }
  }
  function put(id, d) {
    const r = rows.get(id);
    if (same(r ? r.d : null, d)) return false;
    write(id, { d: copy(d), u: Math.max(r ? r.u + 1 : 1, Math.round(now())), p: 1 });
    if (d == null) rows.forEach((x, i) => { if (x.p === 2) write(i, { ...x, p: 1 }); });   // une place libérée : les dessins refusés repartent
    return true;
  }

  /* ---------- Annuler / rétablir : dessin par dessin, sans toucher ce qu'un autre appareil a changé ---------- */
  const undo = [], redo = [];
  function commit(changes, o = {}) {
    const step = changes.map(c => ({ id: c.id, a: copy(get(c.id)), b: copy(c.d) })).filter(c => !same(c.a, c.b));
    if (!step.length) return;
    step.forEach(c => put(c.id, c.b));
    const z = undo[undo.length - 1];
    if (o.join && z && z.join === o.join) {   // suite du même geste (curseur d'opacité, texte tapé) : une seule étape d'annulation
      step.forEach(c => { const q = z.find(x => x.id === c.id); if (q) q.b = c.b; else z.push(c); }); redo.length = 0;
      if (z.every(c => same(c.a, c.b))) undo.pop();
    } else if (o.undo !== false) { step.join = o.join; undo.push(step); if (undo.length > 200) undo.shift(); redo.length = 0; }
    changed(step.map(c => c.id));
  }
  function back(from, to, a, b) {
    while (from.length) {
      const step = from.pop(), done = step.filter(c => same(get(c.id), c[b]));   // sauté si modifié ailleurs entre-temps
      if (!done.length) continue;
      done.forEach(c => put(c.id, c[a])); to.push(done); changed(done.map(c => c.id)); return done.map(c => c.id);
    }
    emit('hist'); return [];
  }
  function changed(ids) { emit('rows', ids); emit('hist'); soon(); }

  /* ---------- Réglages synchronisés ---------- */
  const conf = (name, f) => { const r = get('s:' + name); return r ? r.v : f; };
  const setConf = (name, v, o) => commit([{ id: 's:' + name, d: v === undefined ? null : { v } }], { undo: false, ...o });

  /* ---------- Synchronisation ---------- */
  const SB_URL = 'https://xakrdapoxthvvqpyjuji.supabase.co';
  const SB_KEY = 'sb_publishable_Hzn2bTrae-TflG_HCzLVWg_QYF4l0ec';   // clé publique par conception
  // Une connexion morte ne rend aucune erreur : au bout de « ms », la demande est abandonnée
  async function ask(url, o = {}, ms = 10000) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try { const r = await fetch(url, { ...o, signal: c.signal }); return [r, await r.json()]; }
    catch (e) { throw new Error(c.signal.aborted ? 'pas de réponse' : e.name === 'TypeError' ? 'pas de connexion' : e.message); }
    finally { clearTimeout(t); }
  }
  async function rpc(name, body, o, ms) {
    const [r, d] = await ask(SB_URL + '/rest/v1/rpc/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify(body), ...o }, ms);
    if (!r.ok) throw new Error(/unknown key/.test(d.message) ? 'clé MT5 inconnue' : d.message || 'HTTP ' + r.status);
    return d;
  }
  let cur = ls.get('gr.cur', 0), at = ls.get('gr.space', ''), busy = false, timer = 0, last = 0, best = ls.get('gr.off', null) == null ? Infinity : 300;
  const sync = { state: 'local', error: '' };
  const dirty = () => [...rows].filter(([, r]) => r.p === 1);
  function space() {   // autre clé = autre espace : tout est relu et renvoyé
    const h = S.key ? hash('espace' + S.key) : '';
    if (at !== h) { at = h; cur = 0; }
    if (ls.get('gr.space', '') === h) return;   // déjà fait par un autre onglet
    ls.set('gr.space', h); cur = 0; ls.set('gr.cur', 0);
    if (h) rows.forEach((r, id) => { if (r.d && r.p !== 1) write(id, { ...r, p: 1 }); });
  }
  function soon() { clearTimeout(timer); timer = setTimeout(run, 300); }
  function adopt(id, d, u) {   // ligne venue de la base ; une déplacée en ce moment garde sa position jusqu'au relâchement
    const mine = rows.get(id);
    if (!d && !mine) return false;
    const diff = !same(mine ? mine.d : null, d);
    write(id, { d: diff ? d : mine.d, u, p: 0 });
    return diff;
  }
  const asked = [];   // ceux qui attendent une lecture commencée après leur demande
  const fresh = () => !S.key ? Promise.resolve(true) : new Promise(f => { asked.push(f); run(); });
  async function run() {
    if (busy) return soon();
    if (!S.key) { sync.state = 'local'; asked.splice(0).forEach(f => f(true)); return; }
    space(); busy = true; last = Date.now();
    let more = false, rest = false; const key = S.key, mine = asked.splice(0);
    try {
      const items = dirty().slice(0, 80).map(([id, r]) => ({ id, u: r.u, data: r.d })), t0 = Date.now();
      const r = await rpc('desk_charts_sync', { p_key: key, p_since: cur, p_items: items.length ? items : null }, null, 15000);
      if (key !== S.key) { more = rest = true; return; }   // clé changée pendant la lecture : réponse de l'autre espace, ignorée
      // heure de la base : la réponse la plus rapide donne la mesure la plus juste ; refaite si l'horloge a sauté
      const half = Math.abs(Date.now() - t0) / 2, o = Math.round(r.now - t0 - half);
      if (half < best || Math.abs(o - offset) > half + best) { offset = o; best = half; ls.set('gr.off', o); }
      const ids = [], sent = new Map(items.map(i => [i.id, i.u]));
      (r.acks || []).forEach(a => {
        const mine = rows.get(a.id);
        if (!mine) return;
        if (a.err) { if (mine.u === sent.get(a.id)) write(a.id, { ...mine, p: 2 }); if (!warned) { warned = true; emit('toast', a.err === 'nombre' ? 'Limite de 5 000 dessins atteinte : les nouveaux restent sur cet appareil.' : 'Un dessin trop lourd reste sur cet appareil.'); } return; }
        if (mine.u === sent.get(a.id)) { if (adopt(a.id, a.data, a.u)) ids.push(a.id); }
        else if (mine.u <= a.u) write(a.id, { ...mine, u: a.u + 1 });   // modifié pendant l'envoi : repart au prochain tour
      });
      (r.rows || []).forEach(x => {
        const mine = rows.get(x.id);
        if (!sent.has(x.id) && (!mine || x.u > mine.u) && adopt(x.id, x.data, x.u)) ids.push(x.id);
      });
      cur = r.cur; if (!full) ls.set('gr.cur', cur);
      rest = r.more; more = rest || dirty().length > 0;
      sync.state = 'ok'; sync.error = '';
      if (ids.length) emit('rows', ids);
    } catch (e) { sync.state = 'erreur'; sync.error = e.message; }
    finally { busy = false; emit('sync', sync); if (rest) asked.unshift(...mine); else mine.forEach(f => f(sync.state === 'ok')); if (more) soon(); }
  }
  setInterval(() => { if (since(last) > (document.hidden ? 60000 : 4500)) run(); }, 1000);
  addEventListener('focus', () => run());
  addEventListener('online', () => run());
  addEventListener('pagehide', () => {
    const items = dirty().slice(0, 40).map(([id, r]) => ({ id, u: r.u, data: r.d }));
    if (S.key && items.length) rpc('desk_charts_sync', { p_key: S.key, p_since: cur, p_items: items }, { keepalive: true }).catch(() => {});
  });
  // autre onglet du même navigateur
  addEventListener('storage', e => {
    if (e.key === 'gr.key') { const k = ls.get('gr.key', ''); if (k !== S.key) { S.key = k; emit('key'); } return; }   // clé changée là-bas : elle change ici aussi
    if (!e.key || !e.key.startsWith(P)) return;
    const id = e.key.slice(P.length);
    let r = null; try { r = JSON.parse(e.newValue); } catch (x) { return; }
    const mine = rows.get(id);
    if (r ? mine && mine.u >= r.u && !(mine.p && !r.p && mine.u === r.u) : !mine) return;
    if (r) rows.set(id, r); else if (mine.p) return; else rows.delete(id);
    emit('rows', [id]);
  });

  /* ---------- Dessins de la première version (« gr.draw.<actif> ») ----------
     Convertis une fois avec tout leur aspect. L'ancienne copie reste dans le navigateur. */
  const OLD = {
    horizontalStraightLine: ['hline', { c: '#1677ff', w: 1 }], verticalStraightLine: ['vline', { c: '#1677ff', w: 1 }],
    segment: ['trend', { c: '#1677ff', w: 1 }], rayLine: ['ray', { c: '#1677ff', w: 1 }],
    parallelStraightLine: ['channel', { c: '#1677ff', w: 1, extL: true, extR: true, bg: false, mid: { on: false, c: '#1677ff', w: 1, d: 1 } }],
    zone: ['rect', { c: 'rgba(76,141,255,.7)', w: 1, bg: true, fc: 'rgba(76,141,255,.14)' }],
    fib: ['fib', { rev: true, extR: true, bg: false, w: 1, d: 0, tl: { on: true, c: '#7d8695', w: 1, d: 1 }, show: 'pct', price: true, ha: 'left', va: 'top',
      lv: [[0, '#e05260', 1], [0.382, '#7d8695', 1], [0.5, '#e4a24a', 1], [0.618, '#e4a24a', 1], [1, '#d6dae1', 1], [1.618, '#26a69a', 1]] }]
  };
  function convert() {
    const done = ls.get('gr.conv', {}), ids = [];
    let keys = [];
    try { keys = Object.keys(localStorage).filter(k => k.startsWith('gr.draw.')); } catch (e) { return; }
    keys.forEach(k => {
      const list = ls.get(k, []), sym = k.slice(8), seen = done[sym] || [];
      if (!Array.isArray(list)) return;
      list.forEach(o => {
        const m = o && OLD[o.name], pts = o && Array.isArray(o.points) ? o.points : [];
        if (!m || !pts.length || pts.some(p => !p || !Number.isFinite(p.timestamp) || (m[0] !== 'vline' && !Number.isFinite(p.value)))) return;
        const id = 'd:v1' + hash(sym + o.name + JSON.stringify(pts.map(p => [p.timestamp, p.value])));
        if (seen.includes(id)) return;
        seen.push(id);
        if (!rows.has(id)) { write(id, { d: { sym, k: m[0], p: pts.map(p => ({ t: Math.round(p.timestamp / 1000), v: Number.isFinite(p.value) ? p.value : 0 })), s: copy(m[1]), z: 0 }, u: 1, p: 1 }); ids.push(id); }
      });
      done[sym] = seen;
    });
    ls.set('gr.conv', done);
    if (ids.length) changed(ids);
  }

  Object.assign(GR, { $: s => document.querySelector(s), ls, on, emit, same, copy, hash, uid, S, keep, setKey, since, ask, rpc, sync, conf, setConf,
    db: { rows, get, commit, convert, sync: run, fresh, now,
      undo: () => back(undo, redo, 'a', 'b'), redo: () => back(redo, undo, 'b', 'a'), canUndo: () => undo.length > 0, canRedo: () => redo.length > 0,
      reset() { space(); run(); } } });
})();
