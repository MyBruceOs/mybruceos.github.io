/* Graphiques : liste d'actifs. Prix du moment et variation depuis la clôture de la veille (Binance : sur 24 h).
   L'ordre et les actifs retirés sont un réglage synchronisé (« watch »). */
(() => {
  'use strict';
  const { conf, setConf, on, data, kit, S } = GR, { FT, BN, isFt, ticker } = data, { h, ib } = kit;
  const open = () => S.panel && S.tab === 'watch';
  const saved = () => { const w = conf('watch', null); return w && Array.isArray(w.l) ? w : { l: [], off: [] }; };
  function syms() {   // ordre choisi, puis les nouveaux actifs du pont à la fin
    const w = saved(), a = data.symbols(), off = w.off || []; return [...w.l.filter(s => a.includes(s)), ...a.filter(s => !w.l.includes(s))].filter(s => !off.includes(s));
  }
  const keepList = (l, off) => { const a = data.symbols(), w = saved(); setConf('watch', { l: [...l, ...w.l.filter(s => !a.includes(s))], off }); };   // un actif absent pour l'instant garde sa place
  BN.wants.push(() => open() && !document.hidden ? syms().filter(s => !isFt(s)).map(ticker) : []);
  function quote(s) { const t = ticker(s); if (!isFt(s)) { const q = BN.quotes[t]; return q ? { p: q.p, o: q.o } : {}; } const q = FT.quotes[t] || {}; return { p: q.bid, o: q.pdc }; }
  const rows = new Map(); let key = '';
  function price(s) {
    const r = rows.get(s); if (!r) return; const { p, o } = quote(s); if (!(p > 0)) { r.p.textContent = '–'; return; } const f = GR.formats(data.digits(s)), pc = o > 0 ? (p / o - 1) * 100 : NaN;
    if (r.v !== p) { if (r.v) { r.p.classList.remove('fu', 'fd'); void r.p.offsetWidth; r.p.classList.add(p > r.v ? 'fu' : 'fd'); } r.v = p; r.p.textContent = f.price(p); }
    const up = pc >= 0, d = pc === pc ? f.sgn(p - o, Math.abs(p - o) >= 1000 ? 0 : f.dg) : '–', c = pc === pc ? GR.formats(2).sgn(pc, 2) + ' %' : '–'; if (r.c.textContent !== c || r.d.textContent !== d) { r.c.textContent = c; r.d.textContent = d; r.c.className = r.d.className = pc === pc ? up ? 'up' : 'dn' : 'mut'; }
  }
  function grab(e, s) {   // glisser la poignée change l'ordre
    e.preventDefault(); const r = rows.get(s).el, box = r.parentNode, g = e.currentTarget; g.setPointerCapture(e.pointerId); r.classList.add('move');
    const mv = m => { const o = [...box.querySelectorAll('.wr')].filter(x => x !== r), n = o.find(x => { const b = x.getBoundingClientRect(); return m.clientY < b.top + b.height / 2; }); if (n) { if (n.previousSibling !== r) box.insertBefore(r, n); } else if (o.length && o[o.length - 1].nextSibling !== r) o[o.length - 1].after(r); g.setPointerCapture(e.pointerId); };
    const end = () => { g.removeEventListener('pointermove', mv); r.classList.remove('move'); const l = [...box.querySelectorAll('.wr')].map(x => x.dataset.s); if (l.join() !== syms().join()) keepList(l, saved().off || []); };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', end, { once: true }); g.addEventListener('pointercancel', end, { once: true });
  }
  function list(pick) {   // contenu du panneau
    rows.clear(); const l = syms(), off = data.symbols().filter(s => !l.includes(s)), cur = GR.vue.sym; key = data.symbols().join();
    const out = [h('.wh.mut', {}, h('span', {}, 'Actif'), h('span', {}, 'Prix'), h('span', {}, 'Var.'), h('span', {}, 'Var. %')), ...l.map(s => {
      const r = { p: h('b', {}, '–'), d: h('span', {}, ''), c: h('span', {}, '') };
      r.el = h('.wr' + (s === cur ? '.on' : ''), { 'data-s': s }, h('span.grip', { title: 'Glisser pour changer l’ordre', html: kit.icon('grip'), onpointerdown: e => grab(e, s) }), h('button.nm', { type: 'button', title: data.name(s) + (isFt(s) ? ' · FTMO' : ' · Binance, variation sur 24 h'), onclick: () => pick(s) }, h('span', {}, data.name(s)), r.p, r.d, r.c), ib('x', 'Retirer de la liste', () => keepList(l.filter(x => x !== s), [...(saved().off || []), s])));
      rows.set(s, r); return r.el;
    })];
    if (off.length) out.push(h('.pad', {}, h('button.btn.sm', { type: 'button', onclick: e => kit.pop(e.currentTarget, kit.menu(off.map(s => ({ icon: 'plus', label: data.name(s), act: () => keepList([...l, s], (saved().off || []).filter(x => x !== s)) })))) }, 'Remettre un actif')));
    setTimeout(() => l.forEach(price), 0); return out;
  }
  on('quotes', () => { if (!open()) return; if (key !== data.symbols().join()) GR.emit('watch'); else rows.forEach((_, s) => { if (isFt(s)) price(s); }); });
  on('bn-quotes', t => { if (open()) price('bn:' + t); });
  GR.watch = { list, syms };
})();
