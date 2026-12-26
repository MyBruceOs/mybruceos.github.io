/* Graphiques : briques d'interface : icônes, menus, fenêtres, choix de couleur, champs de réglage. */
(() => {
  'use strict';
  const { ls } = GR;
  /* ---------- Icônes (dessinées pour cette page) ---------- */
  const o = (x, y) => `<circle cx="${x}" cy="${y}" r="1.9"/>`, p = d => `<path d="${d}"/>`, t = (x, y, s, c = 7) => `<text x="${x}" y="${y}" font-size="${c}" font-weight="700" fill="currentColor" stroke="none" text-anchor="middle" font-family="system-ui">${s}</text>`;
  const IC = {
    cross: p('M12 3v7M12 14v7M3 12h7M14 12h7'), dot: '<circle cx="12" cy="12" r="3" fill="currentColor"/>', arrowc: p('M6 3l12 9-6 1-3 6z'), eraser: p('M4 15l9-9 6 6-7 7H8zM9 10l6 6M12 19h8'),
    trend: p('M6.4 17.6L17.6 6.4') + o(5, 19) + o(19, 5), ray: p('M6.4 16.7l4.4-3.4M13.9 11L21 5.5') + o(5, 18) + o(12.3, 12.2), ext: p('M2 21l4.6-4.6M9.4 13.6l5.2-5.2M17.4 6.6L22 2') + o(8, 15) + o(16, 7), info: p('M6.4 17.6l8-8') + o(5, 19) + o(16, 8) + p('M18 13v5M18 10.5v.2'),
    hline: p('M2 12h8M14 12h8') + o(12, 12), hray: p('M7 12h15') + o(5, 12), vline: p('M12 2v8M12 14v8') + o(12, 12), channel: p('M5.5 11.5l9-7M9.5 19.5l9-7') + o(4, 13) + o(16, 3.5) + o(20, 11), pitch: p('M6 18L20 5M4 11L14 2M12 20l9-8') + o(5, 19),
    fib: p('M3 5h18M3 9.5h18M3 14h18M3 19h18') + o(5, 19) + o(19, 5), fibext: p('M3 4h18M3 8h18M3 12h12M5 20l5-6 3 3 6-8'), fibfan: p('M4 20L20 4M4 20L20 11M4 20L11 4M4 20h17M4 20V3'), fibtime: p('M4 3v18M8 3v18M13 3v18M20 3v18'),
    xabcd: p('M3 18L8 5l4 8 4-6 5 12') + o(8, 5) + o(12, 13) + o(16, 7), abcd: p('M4 18L10 7l4 7 6-10') + o(10, 7) + o(14, 14), hs: p('M2 19l4-8 3 5 3-11 3 11 3-5 4 8M2 16h20'), ell5: p('M3 20l4-7 2 3 5-10 2 5 5-8') + t(18, 21, '5'), ell3: p('M3 5l6 11 5-7 6 11') + t(18, 8, 'C'),
    long: '<rect x="4" y="4" width="16" height="9" fill="#089981" stroke="none" opacity=".55"/><rect x="4" y="14" width="16" height="6" fill="#f23645" stroke="none" opacity=".55"/>' + p('M4 13.5h16M12 11V6M9.8 8L12 5.8 14.2 8'), short: '<rect x="4" y="4" width="16" height="6" fill="#f23645" stroke="none" opacity=".55"/><rect x="4" y="11" width="16" height="9" fill="#089981" stroke="none" opacity=".55"/>' + p('M4 10.5h16M12 13v5M9.8 16l2.2 2.2 2.2-2.2'),
    prange: p('M4 4h16M4 20h16M12 7v10M9.5 9L12 6.5 14.5 9M9.5 15l2.5 2.5 2.5-2.5'), drange: p('M4 4v16M20 4v16M7 12h10M9 9.5L6.5 12 9 14.5M15 9.5l2.5 2.5-2.5 2.5'), dprange: p('M4 4h16v16H4zM12 16V8M9.5 10L12 7.5l2.5 2.5M8 12h8'),
    brush: p('M4 20c3 0 5-1 5-4l9-11 2 2-10 10M9 16l1 1'), hl: p('M5 20h14M8 16l-1-3 8-9 4 4-8 9zM12 7l4 4'), rect: p('M6 6h12M6 18h12M6 7v10M18 7v10') + o(5, 6) + o(19, 18), circle: '<circle cx="12" cy="12" r="8"/>' + o(12, 12), ellipse: '<ellipse cx="12" cy="12" rx="9" ry="5.5"/>', tri: p('M12 5l8 14H4z') + o(12, 5) + o(4, 19) + o(20, 19), path: p('M4 19l5-8 5 4 6-10') + o(9, 11) + o(14, 15) + p('M16 5h4v4'), arrow: p('M5 19L19 5M11 5h8v8'),
    text: p('M5 7V5h14v2M12 5v14M9 19h6'), note: p('M12 21c-4-5-6-7-6-11a6 6 0 0112 0c0 4-2 6-6 11z') + o(12, 10), callout: p('M4 5h16v10h-9l-5 5v-5H4z'), plabel: p('M4 6h16v9H10l-4 5v-5H4z') + t(12, 13, '1,2', 6.5), emoji: '<circle cx="12" cy="12" r="8.5"/>' + p('M8.5 14.5c1.8 2.4 5.2 2.4 7 0M9 9.5v.3M15 9.5v.3'),
    mes: p('M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2'), zoom: '<circle cx="10.5" cy="10.5" r="6.5"/>' + p('M15.5 15.5L21 21M7.5 10.5h6M10.5 7.5v6'), unzoom: '<circle cx="10.5" cy="10.5" r="6.5"/>' + p('M15.5 15.5L21 21M7.5 10.5h6'),
    magnet: p('M5 4h4v8a3 3 0 006 0V4h4v8a7 7 0 01-14 0zM5 8h4M15 8h4'), stay: p('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3') + p('M19 15v5M16.5 17.5h5'), lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/>' + p('M8 11V8a4 4 0 018 0v3'), unlock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/>' + p('M8 11V8a4 4 0 017.5-2'),
    eye: p('M2.5 12S6 5.5 12 5.5 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z') + '<circle cx="12" cy="12" r="3"/>', eyeoff: p('M4 4l16 16M9.500 6A9 9 0 0112 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 01-3 3.700M6 7.500A17 17 0 002.500 12S6 18.500 12 18.500a9 9 0 004-1'), trash: p('M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
    undo: p('M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3'), redo: p('M16 5l4 4-4 4M20 9H10a5 5 0 000 10h3'), gear: '<circle cx="12" cy="12" r="3"/>' + p('M12 3l1 2.700 2.800.8 2.500-1.300 1.700 2.900-1.700 2.200v2.900l1.700 2.200-1.700 2.900-2.500-1.300-2.800.8-1 2.700-1-2.700-2.800-.8-2.500 1.300L4 15.400l1.700-2.200v-2.900L4 8.100l1.700-2.900 2.500 1.300 2.800-.8z'),
    x: p('M6 6l12 12M18 6L6 18'), down: p('M7 10l5 5 5-5'), up: p('M7 14l5-5 5 5'), right: p('M10 7l5 5-5 5'), left: p('M14 7l-5 5 5 5'), search: '<circle cx="10.500" cy="10.500" r="6"/>' + p('M15 15l5.500 5.500'), more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/></g>', grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.300"/><circle cx="15" cy="6" r="1.300"/><circle cx="9" cy="12" r="1.300"/><circle cx="15" cy="12" r="1.300"/><circle cx="9" cy="18" r="1.300"/><circle cx="15" cy="18" r="1.300"/></g>',
    star: p('M12 4l2.500 5.200 5.700.7-4.200 3.900 1.100 5.600L12 16.600l-5.100 2.800L8 13.800 3.800 9.900l5.700-.7z'), inds: p('M3 17l5-6 4 4 8-10M16 5h4v4') + p('M3 21h18'), sun: '<circle cx="12" cy="12" r="4"/>' + p('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'), moon: p('M20 14.500A8.500 8.500 0 119.500 4a7 7 0 0010.500 10.500z'), camera: p('M4 8h4l2-3h4l2 3h4v11H4z') + '<circle cx="12" cy="13" r="3.500"/>', full: p('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'),
    layers: p('M12 4l9 5-9 5-9-5zM3 13.500l9 5 9-5'), plus: p('M12 5v14M5 12h14'), check: p('M5 13l4 4L19 7'), copy: p('M9 9h11v11H9zM5 15H4V4h11v1'), front: p('M8 8h12v12H8z') + p('M4 16V4h12'), back: p('M4 4h12v12H4z') + p('M8 20h12V8'), help: '<circle cx="12" cy="12" r="9"/>' + p('M9.500 9.500a2.500 2.500 0 115 0c0 2-2.500 2-2.500 4M12 16.500v.3'), calendar: p('M4 6h16v14H4zM4 10h16M8 3v5M16 3v5'), tpl: p('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 16.500h7M16.500 13v7'), bucket: p('M5 12l7-7 7 7-7 7zM12 5L9 2M20 15s2 2.500 2 4a2 2 0 01-4 0c0-1.500 2-4 2-4z'), pencil: p('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'), tt: p('M6 18L11.500 5h1L18 18M8 14h8'), key: '<circle cx="8" cy="15" r="4"/>' + p('M11 12l9-9M16 7l3 3'), angle: p('M4 20L18 6M4 20h16M12 20a8 8 0 00-2.500-5.500'), cloud: p('M7 18a4 4 0 010-8 6 6 0 0111.500 1.500A3.300 3.300 0 0118 18z'), refresh: p('M19 8a8 8 0 10.900 6M20 4v5h-5'),
    alarm: p('M12 4a5.500 5.500 0 00-5.500 5.500V13L4.500 17h15l-2-4V9.500A5.500 5.500 0 0012 4zM10 19.500a2.200 2.200 0 004 0'), replay: p('M11 7l-6 5 6 5zM19 7l-6 5 6 5z'), play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>', pause: '<g fill="currentColor" stroke="none"><rect x="6.500" y="5" width="4" height="14" rx="1"/><rect x="13.500" y="5" width="4" height="14" rx="1"/></g>', step: '<path d="M6 6l9 6-9 6z" fill="currentColor"/>' + p('M18 6v12'), cut: p('M12 3v3M12 9v3M12 15v3M12 21v0M16 8l4 4-4 4M8 8l-4 4 4 4'),
    watch: p('M4 6h10M4 11h10M4 16h10M18 5l2 2-2 2M18 14l2 2-2 2'), g1: '<rect x="4" y="5" width="16" height="14" rx="1"/>', g2h: '<rect x="4" y="5" width="16" height="14" rx="1"/>' + p('M12 5v14'), g2v: '<rect x="4" y="5" width="16" height="14" rx="1"/>' + p('M4 12h16'), g4: '<rect x="4" y="5" width="16" height="14" rx="1"/>' + p('M12 5v14M4 12h16'), link: p('M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1'),
    candle: p('M8 3v4M8 15v5M16 4v3M16 17v4') + '<rect x="5.500" y="7" width="5" height="8" fill="currentColor"/><rect x="13.500" y="7" width="5" height="10"/>', hollow: p('M8 3v4M8 15v5M16 4v3M16 17v4') + '<rect x="5.500" y="7" width="5" height="8"/><rect x="13.500" y="7" width="5" height="10"/>', bars: p('M8 4v16M8 8H5M8 16h3M16 5v14M16 8h-3M16 15h3'), line: p('M3 17l5-6 4 3 8-9'), area: p('M3 17l5-6 4 3 8-9') + '<path d="M3 17l5-6 4 3 8-9v15H3z" fill="currentColor" stroke="none" opacity=".3"/>'
  };
  const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

  /* ---------- Éléments ---------- */
  function h(tag, a, ...kids) {
    const [n, ...cls] = tag.split('.'), e = document.createElement(n || 'div'); if (cls.length) e.className = cls.join(' ');
    for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat(3).filter(c => c != null && c !== false)); return e;
  }
  const ib = (ic, title, fn, a = {}) => h('button.ib' + (a.cls ? '.' + a.cls : ''), { title, 'aria-label': title, html: icon(ic) + (a.text ? `<span>${GR.esc(a.text)}</span>` : ''), onclick: fn, ...(a.on != null ? { 'aria-pressed': String(!!a.on) } : {}), type: 'button' });
  const phone = () => matchMedia('(max-width:760px),(max-height:480px)').matches, touch = () => matchMedia('(pointer:coarse)').matches;
  if (window.visualViewport) { const vv = visualViewport, kb = () => document.documentElement.style.setProperty('--kb', (vv.scale > 1.01 ? 0 : Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop))) + 'px'); vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }   // hauteur du clavier du téléphone

  let toastT = 0;
  function toast(text, act, fn, ms = 4500) { const e = document.querySelector('#toast'); e.replaceChildren(h('span', {}, text), ...(act ? [h('button', { onclick: () => { e.hidden = true; fn(); } }, act)] : [])); e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, ms); }

  /* ---------- Menus et bulles : posés près d'un bouton ; en bas de l'écran sur téléphone ---------- */
  const pops = []; let wins = [];
  const close = (from = 0) => { if (pops.length <= from) return; while (pops.length > from) { const q = pops.pop(); q.el.remove(); if (q.shade) q.shade.remove(); if (q.onclose) q.onclose(); } const w = wins[wins.length - 1]; if (w && !pops.length && !w.el.contains(document.activeElement)) w.el.focus({ preventScroll: true }); };
  function pop(anchor, body, { side = 'down', cls = '', onclose, sheet = true } = {}) {
    const isEl = anchor instanceof Element, dup = isEl && pops.findIndex(q => q.anchor === anchor); if (isEl && dup > -1) { close(dup); return null; }
    let lvl = 0; pops.forEach((q, i) => { if (isEl && q.el.contains(anchor)) lvl = i + 1; }); close(lvl);
    const el = h('.pop' + (cls ? '.' + cls : ''), {}, body), small = phone() && sheet, q = { el, anchor, onclose };
    if (small) { q.shade = h('.shade', { onclick: () => close(pops.indexOf(q)) }); document.body.append(q.shade); el.classList.add('sheet'); }
    document.body.append(el); pops.push(q);
    if (!small) {
      const r = isEl ? anchor.getBoundingClientRect() : { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y }, w = el.offsetWidth, H = el.offsetHeight, W = innerWidth, V = innerHeight;
      let x = side === 'right' ? r.right + 6 : r.left, y = side === 'right' ? r.top - 4 : r.bottom + 4;
      if (side === 'down' && y + H > V - 6 && r.top - H - 4 > 6) y = r.top - H - 4; if (side === 'right' && x + w > W - 6) x = r.left - w - 6;
      el.style.left = Math.max(6, Math.min(x, W - w - 6)) + 'px'; el.style.top = Math.max(6, Math.min(y, V - H - 6)) + 'px';
    }
    return el;
  }
  let shut1 = false;   // ce toucher vient de fermer un menu : il ne ferme pas aussi la fenêtre dessous
  document.addEventListener('pointerdown', e => {
    shut1 = false; if (e.target.className === 'shade') return;   // le voile se ferme au relâchement, pour ne rien déclencher dessous
    let k = -1; pops.forEach((q, i) => { if (q.el.contains(e.target)) k = i; });   // garde le menu touché et ceux qui l'ont ouvert
    const n = pops[k + 1]; if (n && !(n.anchor instanceof Element && n.anchor.contains(e.target))) { close(k + 1); shut1 = true; }
  }, true);
  // items : { icon, label, key, act, on, danger, off, sub } ; '-' = séparateur ; texte = titre
  function menu(items) {
    return h('.menu', { role: 'menu' }, items.filter(Boolean).map(i => i === '-' ? h('hr') : typeof i === 'string' ? h('.cap', {}, i) : h('button' + (i.danger ? '.danger' : ''), { role: 'menuitem', type: 'button', disabled: i.off, 'aria-checked': i.on == null ? null : String(!!i.on), onclick: e => { if (i.sub) return pop(e.currentTarget, menu(i.sub()), { side: 'right' }); if (!i.stay) close(); i.act(e); } },
      h('span.ic', { html: i.on === true ? icon('check') : i.icon ? icon(i.icon) : '' }), h('span.lb', {}, i.label), i.key ? h('kbd', {}, i.key) : null, i.sub ? h('span.ic', { html: icon('right') }) : null, i.star != null ? h('span.star' + (i.star ? '.on' : ''), { role: 'button', title: 'Favori', html: icon('star'), onclick: e => { e.stopPropagation(); const v = i.onstar(); e.currentTarget.classList.toggle('on', v); } }) : null)));
  }

  /* ---------- Fenêtres ---------- */
  function win({ title, tabs, body, foot, wide, onclose, cls = '' }) {
    close(); const main = h('.wbody'), w = { closed: false };
    const shut = ok => { if (w.closed) return; w.closed = true; close(); back.remove(); wins = wins.filter(x => x !== w); const p = wins[wins.length - 1]; if (p) p.el.focus({ preventScroll: true }); if (onclose) onclose(!!ok); };
    const bar = tabs && tabs.length > 1 ? h('.tabs', { role: 'tablist' }, tabs.map((t, i) => h('button', { type: 'button', role: 'tab', onclick: () => go(i) }, t.name))) : null;
    const go = i => { w.tab = i; if (bar) [...bar.children].forEach((b, j) => b.setAttribute('aria-selected', String(i === j))); main.replaceChildren(...[tabs ? tabs[i].body() : body].flat()); main.scrollTop = 0; };
    const head = h('.whead', {}, h('b', {}, title), h('span.grow'), ib('x', 'Fermer', () => shut(true)));   // croix ou clic à côté : garde les changements ; « Annuler » et Échap les défont
    let down = false; const box = h('.win' + (wide ? '.wide' : '') + (cls ? '.' + cls : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: -1 }, head, bar, main, foot ? h('.wfoot', {}, foot(shut)) : null), back = h('.modal', { onpointerdown: e => { down = e.target === back && !shut1; }, onclick: e => { if (e.target === back && down) shut(true); } }, box);
    document.body.append(back); Object.assign(w, { shut, go, el: box, main, refresh: () => go(w.tab || 0) }); wins.push(w); go(0); box.focus({ preventScroll: true });
    box.addEventListener('keydown', e => {   // Tab reste dans la fenêtre
      if (e.key !== 'Tab') return; const l = [...box.querySelectorAll('button,input,select,textarea')].filter(x => !x.disabled && x.offsetParent), a = document.activeElement, z = e.shiftKey ? l[0] : l[l.length - 1]; if (!l.length) return;
      if (a === z || (a === box && e.shiftKey)) { e.preventDefault(); (e.shiftKey ? l[l.length - 1] : l[0]).focus(); }
    });
    head.addEventListener('pointerdown', e => {   // déplacement à la souris
      if (e.target.closest('button') || phone()) return; const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; box.style.position = 'fixed'; box.style.margin = 0; head.setPointerCapture(e.pointerId);
      const mv = m => { box.style.left = Math.max(4 - r.width / 2, Math.min(innerWidth - r.width / 2, m.clientX - dx)) + 'px'; box.style.top = Math.max(4, Math.min(innerHeight - 60, m.clientY - dy)) + 'px'; }; mv(e); head.addEventListener('pointermove', mv); head.addEventListener('pointerup', () => head.removeEventListener('pointermove', mv), { once: true });
    });
    return w;
  }
  function ask(title, label, value, ok) { const i = h('input', { value, maxlength: 60 }); const w = win({ title, body: h('label.fl', {}, label, i), foot: s => [h('span.grow'), h('button.btn', { onclick: () => s() }, 'Annuler'), h('button.btn.pri', { onclick: () => { const v = i.value.trim(); s(true); if (v) ok(v); } }, 'Enregistrer')] }); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); w.el.querySelector('.pri').click(); } }); i.focus(); i.select(); }

  /* ---------- Couleurs ---------- */
  const hsl = (H, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + H / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const GREYS = ['#ffffff', '#d6dae1', '#b2b5be', '#9598a1', '#787b86', '#5d606b', '#434651', '#2a2e39', '#131722', '#000000'], BASE = ['#f23645', '#ff9800', '#ffeb3b', '#4caf50', '#089981', '#00bcd4', '#2f6bff', '#673ab7', '#9c27b0', '#e91e63'], HUE = [355, 36, 54, 122, 170, 187, 223, 262, 291, 340];
  const PAL = [GREYS, BASE, ...[.9, .8, .68, .4, .28].map(l => HUE.map(H => hsl(H, .75, l)))];
  const rgba = c => { const m = c[0] === '#' ? [1, 3, 5].map(i => parseInt((c.length === 4 ? c.replace(/[0-9a-f]/gi, '$&$&') : c).slice(i, i + 2), 16)) : (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return { hex: '#' + m.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), a: m[3] ?? 1 }; };
  const mix = (hex, a) => a >= 1 ? hex : GR.tools.alpha(hex, +a.toFixed(2));
  function palette(c, set) {
    let { hex, a } = rgba(c); const mark = () => box.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', b.dataset.c === hex)), put = (n, na) => { hex = n; a = na; mark(); pc.textContent = Math.round(a * 100) + ' %'; range.style.setProperty('--c', hex); set(mix(hex, a)); };
    const pc = h('span.pc', {}, Math.round(a * 100) + ' %'), range = h('input.op', { type: 'range', min: 0, max: 100, value: a * 100, 'aria-label': 'Opacité', style: '--c:' + hex, oninput: e => put(hex, e.target.value / 100) }), own = h('input', { type: 'color', value: hex, 'aria-label': 'Autre couleur', oninput: e => put(e.target.value, a || 1) });
    const box = h('.pal', {}, h('.grid', {}, PAL.flat().map(k => h('button.sw', { type: 'button', 'data-c': k, style: 'background:' + k, 'aria-label': k, onclick: () => put(k, a || 1) }))), h('.row', {}, h('label.own', {}, own, 'Autre…')), h('.row', {}, h('span', {}, 'Opacité'), range, pc)); mark(); return box;
  }
  const chip = (get, set, title) => { const paint = () => { b.firstChild.style.background = get(); }, b = h('button.chip', { type: 'button', title: title || 'Couleur', 'aria-label': title || 'Couleur', onclick: () => pop(b, palette(get(), c => { set(c); paint(); }), { side: 'down' }) }, h('i')); paint(); return b; };
  const DASH = ['', '6 4', '2 3'], DN = ['Trait plein', 'Tirets', 'Pointillés'], stroke = (c, w, d) => `<svg viewBox="0 0 44 14" class="stk"><path d="M2 7h40" stroke="${c}" stroke-width="${Math.min(8, w)}" stroke-dasharray="${DASH[d || 0]}" fill="none"/></svg>`;
  const seg = (list, cur, set) => { const b = h('.seg', {}, list.map(([v, html, name]) => h('button', { type: 'button', title: name, 'aria-label': name, 'aria-pressed': String(v === cur), html, onclick: e => { [...b.children].forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); set(v); } }))); return b; };
  const widths = (cur, set) => seg([1, 2, 3, 4].map(w => [w, stroke('currentColor', w, 0), w + ' px']), cur, set), dashes = (cur, set) => seg([0, 1, 2].map(d => [d, stroke('currentColor', 2, d), DN[d]]), cur, set);

  /* ---------- Champs de réglage ----------
     g(chemin) lit, s(chemin, valeur) écrit : « tl.on », « sx.pr »… */
  const gp = (x, k) => k.split('.').reduce((a, q) => a == null ? a : a[q], x), sp = (x, k, v) => { const l = k.split('.'), z = l.pop(); l.reduce((a, q) => a[q] && typeof a[q] === 'object' ? a[q] : (a[q] = {}), x)[z] = v; };
  const parse = v => { const n = parseFloat(String(v).replace(/[\s\u202f\u00a0]/g, '').replace(',', '.').replace('−', '-')); return Number.isFinite(n) ? n : NaN; };
  const show = v => String(v).replace('.', ',');
  function num(get, set, { min = -Infinity, max = Infinity, step = 0, w } = {}) {
    const put = v => { return Number.isFinite(v) && v >= min && v <= max && set(v) !== false; }, i = h('input.num', { inputmode: 'decimal', autocomplete: 'off', value: show(get()), style: w ? 'width:' + w + 'px' : null, oninput: () => i.classList.toggle('bad', !put(parse(i.value))), onblur: () => { i.value = show(get()); i.classList.remove('bad'); },
      onkeydown: e => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); const s = step || 1, v = +(parse(i.value) + (e.key === 'ArrowUp' ? s : -s)).toPrecision(12); if (put(v)) i.value = show(v); } }); i.refresh = () => { if (document.activeElement !== i) i.value = show(get()); }; return i;
  }
  const check = (label, get, set) => h('label.ck', {}, h('input', { type: 'checkbox', checked: !!get(), onchange: e => set(e.target.checked) }), h('span', {}, label));
  const select = (list, get, set) => h('select', { onchange: e => set(list[e.target.selectedIndex][0]) }, list.map(([v, n]) => h('option', { selected: v === get() }, n)));
  const EMO = '🚀 🔥 ⭐ ✅ ❌ ⚠️ 💰 💎 📈 📉 🎯 🛑 🟢 🔴 🟡 🔵 👀 👍 👎 💪 🙏 😀 😎 🤔 😡 😱 🥳 🐂 🐻 🐳 🏆 ⏰ 📌 🔔 💡 ❤️ ⬆️ ⬇️ ➡️ ❓'.split(' ');
  const emojis = (cur, set) => { const b = h('.emo', {}, EMO.map(x => h('button', { type: 'button', 'aria-pressed': String(x === cur), onclick: e => { [...b.children].forEach(q => q.setAttribute('aria-pressed', String(q === e.currentTarget))); set(x); } }, x))); return b; };
  function lineCtl(g, s, k, noColor, noDash) {   // un seul bouton : couleur, épaisseur, style
    const draw = () => { b.innerHTML = stroke(noColor ? 'currentColor' : g(k + 'c'), g(k + 'w'), noDash ? 0 : g(k + 'd')); }, set = (q, v) => { s(k + q, v); draw(); };
    const b = h('button.lnb', { type: 'button', title: 'Couleur, épaisseur, style', 'aria-label': 'Trait', onclick: () => pop(b, h('.linepop', {}, noColor ? null : palette(g(k + 'c'), c => set('c', c)), h('.row', {}, h('span', {}, 'Épaisseur'), widths(g(k + 'w'), w => set('w', w))), noDash ? null : h('.row', {}, h('span', {}, 'Style'), dashes(g(k + 'd'), d => set('d', d))))) }); draw(); return b;
  }
  const line = (label, ctl) => h('.fr', {}, h('span.fn', {}, label), h('.fc', {}, ctl));
  function field(f, g, s) {
    if (f.t === 'sep') return h('.cap', {}, f.l);
    const lab = f.on ? check(f.l, () => g(f.on), v => s(f.on, v)) : f.l;
    if (f.t === 'line') { const k = f.k === '-' || f.k === '~' ? '' : f.k; return line(lab, lineCtl(g, s, k, f.k === '-', f.k === '~')); }
    if (f.t === 'color') return line(lab, chip(() => g(f.k), v => s(f.k, v), f.l));
    if (f.t === 'check') return h('.fr', {}, check(f.l, () => g(f.k), v => s(f.k, v)));
    if (f.t === 'select') return line(f.l, select(f.o, () => g(f.k), v => s(f.k, v)));
    if (f.t === 'note') return h('p.mut', {}, f.l);
    if (f.t === 'num') return line(f.l, num(() => g(f.k), v => s(f.k, f.int ? Math.round(v) : v), f));
    if (f.t === 'range') return line(f.l, h('input', { type: 'range', min: 0, max: 100, value: g(f.k) * 100, 'aria-label': f.l, oninput: e => s(f.k, e.target.value / 100) }));
    if (f.t === 'emoji') return emojis(g(f.k), v => s(f.k, v));
    if (f.t === 'levels') {
      const all = () => g(f.k), up = (i, j, v) => { const l = GR.copy(all()); l[i][j] = v; s(f.k, l); };
      return h('.fblk', {}, h('.cap', {}, f.l), h('.lvs', {}, all().map((l, i) => h('.lvl', {}, h('input', { type: 'checkbox', checked: !!l[2], 'aria-label': 'Afficher ' + show(l[0]), onchange: e => up(i, 2, e.target.checked ? 1 : 0) }), num(() => all()[i][0], v => up(i, 0, v), { min: -100, max: 1000, step: .1 }), chip(() => all()[i][1], c => up(i, 1, c), 'Couleur du niveau ' + show(l[0])))))); }
    return h('span');
  }
  GR.icon = icon; GR.kit = { h, ib, IC, icon, phone, touch, toast, pop, close, pops, menu, win, wins: () => wins, ask, palette, chip, stroke, seg, widths, dashes, gp, sp, parse, show, num, check, select, emojis, field, line, lineCtl, rgba, mix, DN };
  GR.on('toast', t => toast(t));
})();
