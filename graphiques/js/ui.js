/* Graphiques : barres, fenêtres de réglages, raccourcis et version téléphone. */
(() => {
  'use strict';
  const { $, S, ls, keep, conf, setConf, copy, db, on, emit, data, tools, draw, ind, desk, esc, kit, icon, Vue, replay, alerts, watch } = GR;
  const { h, ib, pop, menu, win, close, toast, field, line, num, check, select, chip, phone, touch, gp, sp, parse, show } = kit, { G, T } = draw, { TF } = data;
  const mac = /Mac|iPhone|iPad/.test(navigator.platform), CTRL = mac ? '⌘' : 'Ctrl+', ALT = mac ? '⌥' : 'Alt+', vue = () => GR.vue;
  const tgl = (k, v = !S[k]) => { keep(k, v); emit('modes'); };
  const TYPES = [['candle', 'Bougies'], ['hollow', 'Bougies creuses'], ['bars', 'Barres'], ['line', 'Ligne'], ['area', 'Aire']];
  const mine = () => [...db.rows].filter(([id, r]) => id[0] === 'd' && r.d && r.d.sym === vue().sym && tools.valid(r.d)).map(([id, r]) => ({ id, d: r.d }));

  /* ==================== Barre du haut ==================== */
  const favTf = () => { const l = conf('tfs', null); return (Array.isArray(l) ? l : ['1m', '5m', '15m', '1h', '4h', '1d']).filter(k => TF[k]); };
  function tfMenu(b) {
    const g = (t, l) => [t, ...l.map(k => ({ label: TF[k].n, on: vue().tf === k, icon: '', act: () => vue().setTf(k), star: favTf().includes(k), onstar: () => { const f = favTf(), has = f.includes(k); setConf('tfs', Object.keys(TF).filter(x => x === k ? !has : f.includes(x))); return !has; } }))];
    pop(b, menu([...g('Minutes', ['1m', '3m', '5m', '15m', '30m']), ...g('Heures', ['1h', '2h', '4h']), ...g('Jours', ['1d', '1w'])]));
  }
  const typeMenu = b => pop(b, menu(TYPES.map(([k, n]) => ({ icon: k, label: n, on: conf('type', 'candle') === k ? true : undefined, act: () => setConf('type', k) }))));
  const setTheme = () => setConf('theme', conf('theme', 'dark') === 'light' ? 'dark' : 'light');
  async function photo(copyIt) {
    const v = vue(), blob = await v.picture();
    if (copyIt) { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return toast('Image copiée.'); } catch (e) { toast('Copie impossible dans ce navigateur : l’image est téléchargée.'); } }
    const a = h('a', { href: URL.createObjectURL(blob), download: data.name(v.sym).replace(/[^\w]+/g, '-') + '-' + v.tf + '.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function fullscreen() {
    const d = document, r = d.documentElement; if (d.fullscreenElement) return d.exitFullscreen(); if (d.body.classList.contains('zen')) return d.body.classList.remove('zen');
    if (r.requestFullscreen) r.requestFullscreen().catch(() => d.body.classList.add('zen')); else d.body.classList.add('zen');
  }
  function topbar() {
    const v = vue(), ph = phone(), mid = !ph && innerWidth < 1000, f = favTf(), dk = desk.state, cur = conf('type', 'candle'), bar = $('#top');
    const tfs = ph ? [h('button.tb', { onclick: e => tfMenu(e.currentTarget), 'aria-label': 'Unité de temps' }, h('b', {}, v.tf), h('i', { html: icon('down') }))]
      : [...[...new Set([...f, v.tf])].sort((a, b) => TF[a].s - TF[b].s).map(k => h('button.tb.tf', { title: TF[k].n, 'aria-pressed': String(k === v.tf), onclick: () => v.setTf(k) }, k)), h('button.tb.nar', { title: 'Toutes les unités', 'aria-label': 'Toutes les unités', html: icon('down'), onclick: e => tfMenu(e.currentTarget) })];
    const sy = GR.sync.state, syncT = sy === 'ok' ? 'Dessins synchronisés' : sy === 'erreur' ? 'Synchronisation en attente : ' + GR.sync.error : 'Dessins gardés sur cet appareil (clé MT5 absente)';
    const dkOn = desk.active(), dkB = v.ft ? h('button.tb.dk', { 'aria-pressed': String(dkOn), title: 'Afficher ou masquer Desk Key : analyse et positions (lecture seule)' + (v.deskRed ? ' (🔴 : non prises, feu rouge)' : ''), onclick: () => desk.toggle() }, ph ? 'DK' : dk.err ? 'Desk Key · erreur' : 'Desk Key' + (dkOn && v.deskN ? ' · ' + v.deskN : '') + (dkOn && v.deskRed ? ' + ' + v.deskRed + ' 🔴' : '')) : null;
    const ch = v.ft && dkOn ? desk.choice(v) : null, chS = ch ? h('button.tb.nar2', { title: 'Stratégie affichée sur cet actif', 'aria-label': 'Stratégie Desk Key affichée', onclick: e => pop(e.currentTarget, menu(['Stratégie Desk Key', ...stratItems(v, ch)])) }, chipOf(ch), h('span', {}, ph ? { all: '2', none: '0' }[ch.cur] || '' : ch.cur === 'none' ? 'Aucune' : ch.items.find(i => i[0] === ch.cur)[1]), h('i', { html: icon('down') })) : null;
    const typeB = ib(cur, 'Type de graphique', e => typeMenu(e.currentTarget)), indB = ib('inds', 'Indicateurs  ( / )', indDialog, { text: ph || innerWidth < 1250 ? '' : 'Indicateurs' }), alB = ib('alarm', 'Créer une alerte  (' + ALT + 'A)', () => addAlert(), { text: innerWidth < 1450 ? '' : 'Alerte' }), rpB = ib('replay', 'Relecture du marché', () => replay.toggle(), { on: replay.on || replay.state.pick, text: innerWidth < 1450 ? '' : 'Relecture' });
    const un = ib('undo', 'Annuler  (' + CTRL + 'Z)', () => db.undo()), re = ib('redo', 'Rétablir  (' + CTRL + 'Y)', () => db.redo()); un.disabled = !db.canUndo(); re.disabled = !db.canRedo();
    const sep = () => h('i.sep');
    bar.replaceChildren(...[h('button.tb.sym', { title: 'Changer d’actif', onclick: () => symDialog('') }, ph ? null : h('i', { html: icon('search') }), h('b', {}, ph ? data.name(v.sym).replace(/ \(.*/, '') : data.name(v.sym))), sep(), ...tfs, sep(), typeB, indB, ph ? null : alB, ph ? null : rpB, dkB, chS, sep(), un, re, h('span.grow'),
      ...(ph ? [ib('more', 'Plus', e => moreMenu(e.currentTarget))] : [h('span.sync.' + (sy === 'ok' ? 'ok' : sy === 'erreur' ? 'ko' : 'lo'), { title: syncT, html: icon('cloud') }), ib('g' + lay(), 'Plusieurs graphiques', e => gridMenu(e.currentTarget), { on: GR.vues.length > 1 }), ...(mid ? [ib('more', 'Plus', e => moreMenu(e.currentTarget))] : [ib(conf('theme', 'dark') === 'light' ? 'moon' : 'sun', 'Thème clair / sombre', setTheme), ib('camera', 'Capture d’écran', e => pop(e.currentTarget, menu([{ icon: 'camera', label: 'Télécharger l’image', act: () => photo() }, { icon: 'copy', label: 'Copier l’image', act: () => photo(true) }]))), ib('full', 'Plein écran', fullscreen), ib('gear', 'Réglages', () => settings())])])].filter(Boolean));
  }
  // Stratégies d'un actif qui en a deux : carrés de couleur, puis « Les deux », l'une ou l'autre
  const chipOf = ch => h('i.dkq', {}, ch.items.slice(1).filter(i => ch.cur === 'all' || ch.cur === i[0]).map(i => h('u', { style: 'background:' + i[2] })));
  const stratItems = (v, ch) => ch.items.map(([k, n]) => ({ label: n, on: ch.cur === k || undefined, act: () => desk.choose(v, k) }));
  function moreMenu(b) {
    const v = vue(), ch = v.ft && desk.active() ? desk.choice(v) : null;
    const ph = phone(), top = ph ? [{ icon: 'watch', label: 'Liste d’actifs', act: () => panel('watch', true) }, { icon: 'key', label: 'Desk Key : ce qu’elle cherche', act: () => panel('desk', true) }, ...(ch ? [{ icon: 'layers', label: 'Stratégie : ' + (ch.cur === 'none' ? 'aucune' : ch.items.find(i => i[0] === ch.cur)[1]), sub: () => stratItems(v, ch), act() {} }] : []), { icon: 'alarm', label: 'Alertes', act: () => panel('alerts', true) }, { icon: 'replay', label: replay.on ? 'Quitter la relecture' : 'Relecture du marché', act: () => replay.toggle() }, { icon: 'g' + lay(), label: 'Plusieurs graphiques', sub: gridItems, act() {} }] : [];
    pop(b, menu([...top, 'Période affichée', { icon: 'calendar', label: 'Période…', sub: () => RANGES.map(r => ({ label: r[1], act: () => range(r) })), act: () => {} }, { icon: 'calendar', label: 'Aller à une date', act: gotoDialog }, '-', { icon: 'refresh', label: 'Échelle automatique', on: v.auto() || undefined, act: () => v.auto(!v.auto()) }, { label: 'Échelle logarithmique', on: v.scale() === 'logarithm' || undefined, act: () => v.scale(v.scale() === 'logarithm' ? 'normal' : 'logarithm') }, { label: 'Échelle en pourcentage', on: v.scale() === 'percentage' || undefined, act: () => v.scale(v.scale() === 'percentage' ? 'normal' : 'percentage') }, '-', draw.clipboard() ? { icon: 'copy', label: 'Coller le dessin copié', act: () => draw.paste(v) } : null,
      { icon: 'layers', label: 'Liste des dessins', act: () => panel('objs', true) }, { icon: conf('theme', 'dark') === 'light' ? 'moon' : 'sun', label: conf('theme', 'dark') === 'light' ? 'Thème sombre' : 'Thème clair', act: setTheme }, { icon: 'camera', label: 'Capture d’écran', act: () => photo() }, { icon: 'full', label: 'Plein écran', act: fullscreen }, { icon: 'gear', label: 'Réglages', act: () => settings() }]));
  }

  /* ==================== Recherche d'actif, unité au clavier, date ==================== */
  function symDialog(q) {
    const list = h('.syms'), inp = h('input.big', { placeholder: 'Nom ou symbole', value: q, 'aria-label': 'Rechercher un actif', autocomplete: 'off' }); let cur = 0, shown = [];
    const fill = () => {
      const s = inp.value.trim().toLowerCase(); shown = data.symbols().filter(x => (data.name(x) + ' ' + data.ticker(x)).toLowerCase().includes(s)); cur = Math.min(cur, Math.max(0, shown.length - 1));
      list.replaceChildren(...(shown.length ? shown.map((x, i) => { const qd = data.isFt(x) ? data.FT.quotes[data.ticker(x)] : null, dg = data.digits(x), pc = qd && qd.pdc > 0 ? (qd.bid / qd.pdc - 1) * 100 : null; return h('button.symr' + (i === cur ? '.on' : ''), { type: 'button', onclick: () => pick(x) }, h('b', {}, data.name(x)), h('span.mut', {}, data.ticker(x)), h('span.grow'), qd ? h('span', {}, GR.formats(dg).price(qd.bid)) : null, pc != null ? h('span.' + (pc >= 0 ? 'up' : 'dn'), {}, GR.formats(2).sgn(pc, 2) + ' %') : null, h('span.tag', {}, data.isFt(x) ? 'FTMO' : 'Binance')); }) : [h('p.mut', {}, 'Aucun actif trouvé. Pour en ajouter un, écris son symbole dans « InpSymbols » du pont MT5.')]));
    };
    const pick = x => { w.shut(true); vue().setSym(x); };
    inp.addEventListener('input', () => { cur = 0; fill(); }); inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = Math.max(0, Math.min(shown.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1))); fill(); } else if (e.key === 'Enter' && shown[cur]) { e.preventDefault(); pick(shown[cur]); } });
    const w = win({ title: 'Rechercher un actif', wide: true, body: [inp, list] }); fill(); inp.focus(); inp.setSelectionRange(q.length, q.length);
  }
  const readTf = s => { const m = /^(\d*)\s*([a-zA-Z]*)$/.exec(s.trim()); if (!m || (!m[1] && !m[2])) return null; const n = +(m[1] || 1), u = m[2].toLowerCase(); const k = !u ? { 60: '1h', 120: '2h', 240: '4h', 1440: '1d', 10080: '1w' }[n] || n + 'm' : /^(m|min)$/.test(u) ? n + 'm' : u === 'h' ? n + 'h' : u === 'd' || u === 'j' ? n + 'd' : u === 'w' || u === 's' ? n + 'w' : ''; return TF[k] ? k : null; };
  function tfDialog(q) {
    const inp = h('input.big', { value: q, 'aria-label': 'Unité de temps', autocomplete: 'off' }), hint = h('p.mut'), up = () => { const k = readTf(inp.value); hint.textContent = k ? TF[k].n : 'Unités : ' + Object.keys(TF).join(', '); return k; };
    const w = win({ title: 'Changer d’unité de temps', body: [inp, hint] }); inp.addEventListener('input', up); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const k = up(); if (k) { w.shut(true); vue().setTf(k); } } }); up(); inp.focus(); inp.setSelectionRange(9, 9);
  }
  const local = t => { const d = new Date(t * 1000), p = v => String(v).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  function gotoDialog() {
    const v = vue(), i = h('input', { type: 'datetime-local', value: local(v.cross ? v.timeAt(v.iAt(v.cross.x)) : v.clock()), 'aria-label': 'Date' });
    win({ title: 'Aller à une date', body: h('label.fl', {}, 'Date et heure', i), foot: s => [h('span.grow'), h('button.btn', { onclick: () => s() }, 'Annuler'), h('button.btn.pri', { onclick: () => { const t = Date.parse(i.value) / 1000; s(true); if (t) v.goTo(t); } }, 'Aller')] }); i.focus();
  }

  /* ==================== Barre du bas ==================== */
  // [clé, nom, jours, unité] : la plus petite unité qui garde des bougies lisibles
  const RANGES = [['1J', '1 jour', 1], ['5J', '5 jours', 7], ['1M', '1 mois', 30.5], ['3M', '3 mois', 91.5], ['6M', '6 mois', 183], ['1A', '1 an', 365], ['3A', '3 ans', 1096]];
  function range([, , days]) {
    const v = vue(), now = v.clock(), max = v.w() / 2.2, ft = v.ft; let from = now - days * 86400; if (days === 1 && ft) { const L = v.past ? data.ftCandles(v.ticker, v.tf) : v.list(), z = L.length ? L[L.length - 1].timestamp / 1000 : now; from = data.barStart(z, '1d', true); }
    const n = k => days * (ft ? 23 / 24 * (days > 3 ? 5 / 7 : 1) : 1) * 86400 / TF[k].s, k = Object.keys(TF).find(x => n(x) <= max && !(ft && days > 29 && TF[x].s < 3600)) || '1w'; v.setTf(k, { from });
  }
  function bottom() {
    const v = vue(), b = $('#bot'), sc = v.scale(), mode = (n, k, t) => h('button.tb', { 'aria-pressed': String(sc === k), title: t, onclick: () => v.scale(sc === k ? 'normal' : k) }, n);
    b.replaceChildren(...RANGES.map(r => h('button.tb', { title: r[1], onclick: () => range(r) }, r[0])), h('i.sep'), ib('calendar', 'Aller à une date  (' + ALT + 'G)', gotoDialog), h('span.grow'), h('span.mut', { id: 'clock' }), h('i.sep'), mode('%', 'percentage', 'Échelle en pourcentage'), mode('log', 'logarithm', 'Échelle logarithmique'), h('button.tb', { id: 'auto', 'aria-pressed': String(v.auto()), title: 'Échelle ajustée aux prix visibles', onclick: () => v.auto(!v.auto()) }, 'auto')); clock();
  }
  function clock() { const e = $('#clock'); if (e) { const d = db.now(); e.textContent = GR.part('Europe/Paris', { hour: '2-digit', minute: '2-digit', second: '2-digit' }, d) + ' (Paris)'; } const a = $('#auto'); if (a && vue().chart) a.setAttribute('aria-pressed', String(vue().auto())); const l = $('#last'); if (l && vue().chart) l.hidden = vue().list().length === 0 || (!vue().past && vue().chart.getVisibleRange().to >= vue().list().length); if (l && !l.hidden) { const a = $('#area'), o = vue().host; l.style.right = a.clientWidth - o.offsetLeft - o.offsetWidth + 76 + 'px'; l.style.bottom = a.clientHeight - o.offsetTop - o.offsetHeight + 34 + 'px'; } }

  /* ==================== Barre des outils ==================== */
  const lastOf = {}; GR.tools.GROUPS.forEach(([g, , l]) => { const s = GR.ls.get('gr.last.' + g, l[0]); lastOf[g] = l.includes(s) ? s : l[0]; });
  const favs = () => { const l = conf('favs', null); return Array.isArray(l) ? l.filter(k => T[k] && !T[k].hidden) : []; };
  const CUR = [['cross', 'Croix', 'cross'], ['dot', 'Point', 'dot'], ['arrow', 'Flèche', 'arrowc'], ['eraser', 'Gomme', 'eraser']];
  function pick(k, g) { if (g) { lastOf[g] = k; GR.ls.set('gr.last.' + g, k); } if (k === 'emoji' && !G.emoji) G.emoji = true; draw.useTool(k); }
  function emojiPop(b, g) { const cur = conf('def.emoji', null); pop(b, h('.pad', {}, kit.emojis(cur ? cur.em : '', x => { setConf('def.emoji', { ...tools.start('emoji'), em: x }); close(); pick('emoji', g); })), { side: 'right' }); }
  function groupMenu(b, [g, name, list]) {
    pop(b, menu([name, ...list.map(k => ({ icon: k, label: T[k].name, key: keyName(T[k].key), act: () => k === 'emoji' ? setTimeout(() => emojiPop(b, g)) : pick(k, g), star: favs().includes(k), onstar: () => { const f = favs(), has = f.includes(k); setConf('favs', has ? f.filter(x => x !== k) : [...f, k]); return !has; } }))]), { side: 'right' });
  }
  const keyName = k => !k ? '' : mac ? k.replace('Alt+', '⌥').replace('Maj+', '⇧') : k;
  const split = (main, more, title) => h('.tl', {}, main, h('button.more', { type: 'button', title, 'aria-label': title, html: icon('right'), onclick: e => more(e.currentTarget.parentNode) }));
  function toolbar() {
    const box = $('#tools'), ph = phone(), tch = ph || touch(), y = box.scrollTop, x = box.scrollLeft, cur = CUR.find(c => c[0] === G.cursor) || CUR[0], v = vue();
    const curMenu = b => pop(b, menu(CUR.map(([k, n, ic]) => ({ icon: ic, label: n, act: () => { G.cursor = k; draw.useTool(''); } }))), { side: 'right' });
    const magMenu = b => pop(b, menu([{ icon: 'magnet', label: 'Aimant faible', on: S.magnet === 1 || undefined, act: () => tgl('magnet', S.magnet === 1 ? 0 : 1) }, { icon: 'magnet', label: 'Aimant fort', on: S.magnet === 2 || undefined, act: () => tgl('magnet', S.magnet === 2 ? 0 : 2) }]), { side: 'right' });
    const all = mine(), nI = ind.list().length, delMenu = b => pop(b, menu([{ icon: 'trash', label: 'Supprimer les dessins (' + all.length + ')', off: !all.length, act: () => wipe(1, 0) }, { icon: 'trash', label: 'Supprimer les indicateurs (' + nI + ')', off: !nI, act: () => wipe(0, 1) }, { icon: 'trash', label: 'Supprimer dessins et indicateurs', danger: true, off: !(all.length && nI), act: () => wipe(1, 1) }]), { side: 'right' });
    box.replaceChildren(...[
      split(ib(cur[2], cur[1], e => tch ? curMenu(e.currentTarget) : (G.cursor === cur[0] && !G.tool ? curMenu(e.currentTarget) : draw.useTool('')), { on: !G.tool }), curMenu, 'Curseurs'),
      ...(ph ? favs().map(k => ib(k, T[k].name, () => G.tool === k ? draw.useTool('') : pick(k), { on: G.tool === k, cls: 'fv' })) : []), ph && favs().length ? h('i.sep') : null,
      ...GR.tools.GROUPS.map(gr => { const [g, name, l] = gr, k = lastOf[g], act = l.includes(G.tool); return split(ib(k, tch ? name : T[k].name + (T[k].key ? '  (' + keyName(T[k].key) + ')' : ''), e => act ? draw.useTool('') : tch ? groupMenu(e.currentTarget, gr) : pick(k, g), { on: act }), b => groupMenu(b, gr), name); }),
      h('i.sep'), ib('mes', 'Mesurer  (Maj + clic)', () => draw.useTool(G.tool === 'mes' ? '' : 'mes'), { on: G.tool === 'mes' }), ib('zoom', 'Zoomer sur une zone', () => draw.useTool(G.tool === 'zoom' ? '' : 'zoom'), { on: G.tool === 'zoom' }), v.zooms && v.zooms.length ? ib('unzoom', 'Zoom arrière', () => { v.unzoom(); toolbar(); }) : null,
      h('i.sep'), split(ib('magnet', 'Aimant ' + ['coupé', 'faible', 'fort'][S.magnet || 0], () => tgl('magnet', S.magnet ? 0 : GR.ls.get('gr.mag', 1)), { on: !!S.magnet }), magMenu, 'Force de l’aimant'), ib('stay', 'Rester en mode dessin', () => tgl('stay'), { on: S.stay }), ib(S.lockAll ? 'lock' : 'unlock', 'Verrouiller tous les dessins', () => tgl('lockAll'), { on: S.lockAll }), ib(S.hideAll ? 'eyeoff' : 'eye', 'Masquer tous les dessins  (' + CTRL + ALT + 'H)', () => tgl('hideAll'), { on: S.hideAll }),
      split(ib('trash', 'Supprimer', e => G.sel.size ? draw.remove() : delMenu(e.currentTarget)), delMenu, 'Tout supprimer')
    ].filter(Boolean)); box.scrollTop = y; box.scrollLeft = x;
  }
  function wipe(d, i) {
    const ids = mine().map(x => x.id), ch = []; if (d) ids.forEach(id => ch.push({ id, d: null })); if (i) ch.push({ id: 's:inds', d: { v: ind.pack([]) } });
    db.commit(ch); draw.select([]); toast(d ? ids.length + ' dessin(s) supprimé(s).' : 'Indicateurs supprimés.', 'Annuler', () => db.undo());
  }
  function favbar() {
    const b = $('#fav'), l = favs(); b.hidden = !l.length || phone(); if (b.hidden) return;
    b.replaceChildren(grip(b, 'favpos'), ...l.map(k => ib(k, T[k].name, () => G.tool === k ? draw.useTool('') : pick(k), { on: G.tool === k }))); settle(b, 'favpos', [.5, .84]);
  }
  // Barres flottantes : position gardée par appareil, toujours dans l'écran
  function settle(b, key, def) { const a = $('#area').getBoundingClientRect(), [x, y] = GR.ls.get('gr.' + key, def), w = b.offsetWidth, H = b.offsetHeight; b.style.left = Math.max(4, Math.min(a.width - w - 60, x * a.width - w / 2)) + 'px'; b.style.top = Math.max(4, Math.min(a.height - H - 30, y * a.height)) + 'px'; }
  function grip(b, key) {
    return h('span.grip', { title: 'Déplacer', html: icon('grip'), onpointerdown: e => { e.preventDefault(); const g = e.currentTarget, a = $('#area').getBoundingClientRect(), r = b.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; g.setPointerCapture(e.pointerId);
      const mv = m => { GR.ls.set('gr.' + key, [(m.clientX - dx - a.left + r.width / 2) / a.width, (m.clientY - dy - a.top) / a.height]); settle(b, key); }; g.addEventListener('pointermove', mv); g.addEventListener('pointerup', () => g.removeEventListener('pointermove', mv), { once: true }); } });
  }

  /* ==================== Barre du dessin choisi ==================== */
  const isOld = id => id.startsWith('d:v1');
  function remember(id, d) { if (!isOld(id)) { const s = tools.style(d); if (!GR.same(conf('def.' + d.k, null), s)) setConf('def.' + d.k, s); } }
  function restyle(fn, join) { const ids = draw.chosen(); draw.change(ids, d => { d.s = tools.style(d); fn(d.s, d); }, { join }); ids.forEach(id => remember(id, db.get(id))); }
  const has = (d, k) => gp(T[d.k].def, k) !== undefined;
  function selbar() {
    const b = $('#sel'), ids = draw.chosen(), ds = ids.map(draw.get); b.hidden = !ids.length || !!G.edit || (G.drag && G.drag.on); if (b.hidden) return;
    const d = ds[0], one = ds.length === 1, all = k => ds.every(x => has(x, k)), s = tools.style(d), t = T[d.k], cur = k => tools.style(draw.get(draw.chosen()[0]) || d)[k], live = new Map();
    const col = (k, ic, title) => h('button.ib.ink', { type: 'button', title, 'aria-label': title, html: icon(ic) + `<i style="background:${esc(s[k])}"></i>`, onclick: e => { const bt = e.currentTarget, join = 'c:' + GR.uid(); pop(bt, kit.palette(cur(k), c => { bt.querySelector('i').style.background = c; clearTimeout(live.get(k)); live.set(k, setTimeout(() => restyle(q => { if (has({ k: d.k }, k)) q[k] = c; if (k === 'fc' && 'bg' in q && typeof q.bg === 'boolean') q.bg = true; if (k === 'oc') q.one = true; }, join), 60)); })); } });
    const stylePop = (title, cur0, html, body) => h('button.ib', { type: 'button', title, 'aria-label': title, html, onclick: e => pop(e.currentTarget, h('.pad', {}, body())) }), fibW = !has(d, 'c') && all('w');
    const parts = [grip(b, 'selpos'),
      one && !t.txt ? ib('tpl', 'Modèles', e => pop(e.currentTarget, tplMenu(ids[0]))) : null,
      t.pos ? [col('tc', 'bucket', 'Couleur de l’objectif'), col('sc', 'bucket', 'Couleur du stop')] : [all('c') && !t.txt ? col('c', 'pencil', 'Couleur') : null, all('oc') ? col('oc', 'pencil', 'Une seule couleur') : null, all('fc') ? col('fc', 'bucket', 'Fond') : null, t.txt || d.k === 'plabel' || (one && d.txt) ? col('tc', 'tt', 'Couleur du texte') : null,
        t.txt && one ? stylePop('Taille du texte', 0, `<b>${s.fs}</b>`, () => kit.seg([10, 12, 14, 16, 20, 24, 28, 32, 40].map(n => [n, String(n), n + ' px']), cur('fs'), n => restyle(q => { q.fs = n; }))) : null,
        all('w') && d.k !== 'hl' ? stylePop('Épaisseur', 0, `<span class="px">${kit.stroke('currentColor', s.w, 0)}${show(s.w)}px</span>`, () => kit.widths(cur('w'), w => restyle(q => { q.w = w; }))) : null, all('d') && (all('c') || fibW) && !['brush'].includes(d.k) ? stylePop('Style du trait', 0, `<span class="px">${kit.stroke('currentColor', 2, s.d)}</span>`, () => kit.dashes(cur('d'), v => restyle(q => { q.d = v; }))) : null],
      one && alerts.canRef(d) ? ib('alarm', 'Alerte sur cette ligne', () => alerts.addLine(vue(), ids[0])) : null, one ? ib('gear', 'Réglages', () => settingsOf(ids[0])) : null, ib(ds.every(x => x.lock) ? 'lock' : 'unlock', ds.every(x => x.lock) ? 'Déverrouiller' : 'Verrouiller', () => { const l = !ds.every(x => x.lock); draw.change(ids, x => { if (l) x.lock = true; else delete x.lock; }); }, { on: ds.every(x => x.lock) }), ib('trash', 'Supprimer  (Suppr)', () => draw.remove()), ib('more', 'Plus', e => pop(e.currentTarget, menu(drawMenu(ids))))];
    b.replaceChildren(...parts.flat().filter(Boolean)); settle(b, 'selpos', phone() ? [.5, .86] : [.5, .03]);
  }
  function drawMenu(ids) {
    const one = ids.length === 1, d = db.get(ids[0]); if (!d) return [];
    return [one ? { icon: 'gear', label: 'Réglages…', act: () => settingsOf(ids[0]) } : null, one && T[d.k].txt ? { icon: 'tt', label: 'Modifier le texte', act: () => emit('edit', { vue: vue(), id: ids[0] }) } : null, one && alerts.canRef(d) ? { icon: 'alarm', label: 'Alerte sur cette ligne…', act: () => alerts.addLine(vue(), ids[0]) } : null, '-', { icon: 'front', label: 'Mettre au premier plan', act: () => draw.order(ids, true) }, { icon: 'back', label: 'Mettre à l’arrière-plan', act: () => draw.order(ids, false) }, one ? { icon: 'eye', label: 'Visibilité par unité…', act: () => settingsOf(ids[0], 'Visibilité') } : null, '-',
      { icon: 'copy', label: 'Cloner', act: () => draw.clone(vue(), ids.map(id => db.get(id)), 3, 15) }, { icon: 'copy', label: 'Copier', key: CTRL + 'C', act: () => { draw.copySel(); toast('Dessin copié.'); } }, '-', { icon: d.lock ? 'unlock' : 'lock', label: d.lock ? 'Déverrouiller' : 'Verrouiller', act: () => draw.change(ids, x => { if (d.lock) delete x.lock; else x.lock = true; }) }, { icon: 'eyeoff', label: 'Masquer', act: () => { draw.change(ids, x => { x.hide = true; }); draw.select([]); toast('Dessin masqué : il reste dans la liste des dessins.', 'Annuler', () => db.undo()); } }, { icon: 'trash', label: 'Supprimer', key: 'Suppr', danger: true, act: () => draw.remove(ids) }].filter(Boolean);
  }
  function tplMenu(id, live) {   // modèles nommés et réglages d'origine
    const k = db.get(id).k, l = conf('tpl.' + k, []), put = s => live ? live(copy(s)) : (draw.change([id], d => { d.s = copy(s); }), remember(id, db.get(id)));
    return menu([{ icon: 'plus', label: 'Enregistrer comme modèle…', act: () => { const s = copy(tools.style(draw.get(id))); kit.ask('Enregistrer un modèle', 'Nom du modèle', '', n => { setConf('tpl.' + k, [...conf('tpl.' + k, []).filter(x => x.n !== n), { n, s }].slice(-30)); toast('Modèle « ' + n + ' » enregistré.'); }); } }, { icon: 'refresh', label: 'Réglages d’origine', act: () => put(T[k].def) }, ...(l.length ? ['-', ...l.map(x => ({ icon: 'tpl', label: x.n, act: () => put(tools.clean(T[k].def, x.s)) })), '-', { icon: 'trash', label: 'Supprimer un modèle', act() {}, sub: () => l.map(x => ({ label: x.n, danger: true, act: () => setConf('tpl.' + k, l.filter(y => y.n !== x.n)) })) }] : [])]);
  }

  /* ==================== Fenêtre de réglages d'un dessin : aperçu immédiat, « Annuler » remet l'état d'avant ==================== */
  function settingsOf(id, tab) {
    const d0 = db.get(id); if (!d0) return; const v = vue(), t = T[d0.k], d = copy(d0); d.s = tools.style(d0); draw.select([id]);
    if (t.def.lv && d.s.lv.length < t.def.lv.length) d.s.lv = [...d.s.lv, ...t.def.lv.filter(l => !d.s.lv.some(x => x[0] === l[0])).map(l => [l[0], l[1], 0])].sort((x, y) => x[0] - y[0]);   // ancien Fibonacci : les autres niveaux sont proposés, décochés
    const s0 = copy(d.s);
    const up = () => { G.live.set(id, copy(d)); emit('live'); draw.redraw(); if ((d.z || 0) < 0) v.paint(); }, g = k => gp(d.s, k), s = (k, x) => { sp(d.s, k, x); up(); }, f = v.fmt(draw.paneOf(v, d) || 'candle_pane');
    const cols = { c: 'tc', fs: 'fs' }, styleTab = () => t.st.map(q => field(q, g, s));
    const textTab = () => { const a = h('textarea', { rows: 3, maxlength: 2000, 'aria-label': 'Texte', placeholder: 'Ajouter un texte', oninput: e => { d.txt = e.target.value; up(); } }); a.value = d.txt || ''; const hv = 'ha' in t.def; return [h('.fr', {}, chip(() => g(cols.c), c => s('tc', c), 'Couleur du texte'), select([8, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 40, 60].map(n => [n, String(n)]), () => g('fs'), n => s('fs', n)), h('.seg', {}, ...[['b', '<b>G</b>', 'Gras'], ['it', '<i>I</i>', 'Italique']].map(([k, html, n]) => h('button', { type: 'button', title: n, 'aria-label': n, html, 'aria-pressed': String(!!g(k)), onclick: e => { s(k, !g(k)); e.currentTarget.setAttribute('aria-pressed', String(g(k))); } })))), a, ...(hv ? [line('Alignement', [select([['top', 'Haut'], ['middle', 'Milieu'], ['bottom', 'Bas']], () => g('va'), x => s('va', x)), select([['left', 'Gauche'], ['center', 'Centre'], ['right', 'Droite']], () => g('ha'), x => s('ha', x))])] : []), ...(t.txt ? styleTab() : [])]; };
    const b0 = t.pos ? { v: d.p[0].v, ...d.g } : null, coordTab = () => (t.free ? [h('p.mut', {}, 'Un tracé au pinceau n’a pas de coordonnées à régler.')] : d.p.slice(0, t.pos ? 1 : 40).map((p, i) => line(t.pos ? 'Entrée' : '#' + (i + 1), [d.k === 'vline' ? null : num(() => +p.v.toFixed(f.dg), x => { const q = f.dg === v.dg ? v.round(x) : x; if (t.pos) t.entry(d, q, b0, v); else p.v = q; up(); }, { step: f.tick, w: 110 }), ['hline'].includes(d.k) ? null : h('input', { type: 'datetime-local', value: local(p.t), 'aria-label': 'Date du point ' + (i + 1), onchange: e => { const n = Date.parse(e.target.value) / 1000; if (!n) return; if (t.pos) { const w = v.idx(d.p[1].t) - v.idx(d.p[0].t); d.p[0].t = n; d.p[1].t = v.timeAt(v.idx(n) + w); } else p.t = n; up(); } })])));
    const UN = [['min', 'Minutes', 1, 59], ['heure', 'Heures', 1, 24], ['jour', 'Jours', 1, 366], ['sem', 'Semaines', 1, 52]];
    const visTab = () => UN.map(([k, n, a, b]) => { const r = () => (d.vis && d.vis[k]) || [1, a, b], w = (i, x) => { const q = [...r()]; q[i] = x; d.vis = { ...(d.vis || {}), [k]: q }; if (UN.every(([u, , y, z]) => GR.same((d.vis[u] || [1, y, z]), [1, y, z]))) delete d.vis; up(); }; return line(check(n, () => r()[0], x => w(0, x ? 1 : 0)), [num(() => r()[1], x => w(1, x), { min: a, max: b, w: 56 }), '–', num(() => r()[2], x => w(2, x), { min: a, max: b, w: 56 })]); });
    const tabs = [t.pos ? { name: 'Données', body: () => posTab(v, d, up, f) } : null, t.st.length && !t.txt ? { name: 'Style', body: styleTab } : null, t.tx ? { name: 'Texte', body: textTab } : null, { name: 'Coordonnées', body: coordTab }, { name: 'Visibilité', body: visTab }].filter(Boolean);
    const w = win({ title: t.name, tabs, cls: 'edit', onclose: ok => { G.live.delete(id); if (ok && db.get(id)) { const same = GR.same(s0, d.s); if (same) d.s = d0.s; db.commit([{ id, d }]); if (!same) remember(id, d); if (t.pos && !GR.same(d.a, d0.a)) setConf('pos', { risk: d.a.risk, rm: d.a.rm, lev: d.a.lev, ...(d.a.own ? { bal: d.a.bal, own: true } : {}) }); } if (ok && db.get(id) && !draw.okTf(d, v.tf)) { draw.select([]); toast('Dessin caché en ' + v.tf + ' par ses réglages de visibilité.'); } emit('live'); draw.redraw(); v.paint(); },
      foot: shut => [h('button.btn', { onclick: e => pop(e.currentTarget, tplMenu(id, st => { d.s = tools.clean(t.def, st); up(); w.refresh(); })) }, 'Modèle'), h('span.grow'), h('button.btn', { onclick: () => shut(false) }, 'Annuler'), h('button.btn.pri', { onclick: () => shut(true) }, 'OK')] });
    if (tab) w.go(Math.max(0, tabs.findIndex(x => x.name === tab)));
    w.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') { e.preventDefault(); w.shut(true); } });
  }
  function posTab(v, d, up, f) {
    const a = d.a = d.a || draw.account(v), dir = d.k === 'long' ? 1 : -1, t = T[d.k], out = h('.sum'), ins = [], cur = a.cur ? ' ' + a.cur : '';
    let base = null; const re = () => { up(); ins.forEach(i => i.refresh()); sum(); }, inp = (g, s, o) => { const i = num(g, x => { if (s(x) === false) return false; re(); }, o); i.addEventListener('focus', () => { base = { v: d.p[0].v, ...d.g }; }); ins.push(i); return i; };
    // Objectif ou stop du mauvais côté de l'entrée : champ rouge, rien ne change
    const set = (k, x) => { if (k === 0) return t.entry(d, x, base || { v: d.p[0].v, ...d.g }, v); if (dir * (k === 'tp' ? x - d.p[0].v : d.p[0].v - x) < v.tick * .5) return false; d.g[k] = v.round(x); }, ticks = k => Math.round(Math.abs(d.g[k] - d.p[0].v) / f.tick);
    function sum() {
      const o = tools.POS.calc(d); const r = (n, x) => h('div', {}, h('span.mut', {}, n), h('b', {}, x));
      out.replaceChildren(r('Quantité', o.q == null ? 'indisponible' : o.small ? 'risque trop petit' : f.num(o.q, a.vstep ? 2 : 4) + (a.vstep ? ' lot(s)' : ' unités') + (o.levCap ? ' (levier max)' : '')), r('Ratio', f.num(o.rr, 2)), r('Perte au stop', o.loss == null ? '–' : f.money(o.loss) + cur), r('Gain à l’objectif', o.win == null ? '–' : f.money(o.win) + cur));
      if (o.q == null) out.append(h('p.mut', {}, 'Le pont MT5 n’a pas encore donné la valeur d’un point pour cet actif : appuie sur « Actualiser ».'));
    }
    sum(); const bal = v.ft && data.FT.account && data.FT.account.bal > 0 ? data.FT.account.bal : 0;
    return [line('Capital', [inp(() => a.bal, x => { a.bal = x; a.own = true; }, { min: 0.01, step: 100, w: 110 }), h('button.btn.sm', { type: 'button', title: 'Reprendre le solde et la valeur du point donnés par MT5', onclick: () => { const n = draw.account(v); Object.assign(a, { bal: bal ? +(+bal).toFixed(2) : a.bal, ppv: n.ppv || a.ppv, vstep: n.vstep || a.vstep, vmin: n.vmin || a.vmin, vmax: n.vmax || a.vmax, cur: n.cur || a.cur }); if (bal) delete a.own; re(); } }, 'Actualiser')]),
      line('Risque', [inp(() => a.risk, x => { a.risk = x; }, { min: 0.0001, step: .1, w: 90 }), select([['pct', '%'], ['amt', a.cur || 'montant']], () => a.rm, x => { const o = tools.POS.calc(d); a.risk = +(x === 'amt' ? o.risk : o.risk / a.bal * 100).toFixed(2); a.rm = x; re(); })]), line('Levier', inp(() => a.lev, x => { a.lev = x; }, { min: 1, max: 1000, w: 70 })),
      h('.cap', {}, 'Niveaux'), line('Entrée', inp(() => d.p[0].v, x => set(0, x), { step: f.tick, w: 110 })), line('Objectif', [inp(() => d.g.tp, x => set('tp', x), { step: f.tick, w: 110 }), inp(() => ticks('tp'), x => set('tp', d.p[0].v + dir * x * f.tick), { min: 1, w: 80 }), 'ticks']), line('Stop', [inp(() => d.g.sl, x => set('sl', x), { step: f.tick, w: 110 }), inp(() => ticks('sl'), x => set('sl', d.p[0].v - dir * x * f.tick), { min: 1, w: 80 }), 'ticks']), out, h('p.mut', {}, 'Calcul et dessin seulement : aucun ordre n’est envoyé.')];
  }

  /* ==================== Indicateurs ==================== */
  function indDialog() {
    const inp = h('input.big', { placeholder: 'Rechercher', 'aria-label': 'Rechercher un indicateur', autocomplete: 'off' }), list = h('.syms');
    const fill = () => { const s = inp.value.trim().toLowerCase(), v = vue(); list.replaceChildren(...Object.entries(ind.IND).filter(([, t]) => (t.full + t.n).toLowerCase().includes(s)).map(([k, t]) => { const n = ind.list().filter(c => c.k === k).length, off = t.vol && v.ft, two = k === 'dk' && ind.list().some(c => c.id === 'dk'); return h('button.symr', { type: 'button', disabled: off, onclick: () => { const id = ind.add(k); if (two) { w.shut(true); indSettings(id, 'Règles'); return; } fill(); toast(t.full + ' ajouté.'); } }, h('b', {}, two ? 'Desk Key : ajouter une variante' : t.full), h('span.grow'), off ? h('span.mut', {}, 'pas de volume FTMO') : n ? h('span.tag', {}, n + ' sur le graphique') : h('i', { html: icon('plus') })); })); };
    const w = win({ title: 'Indicateurs', wide: true, body: [inp, list] }); inp.addEventListener('input', fill); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = list.querySelector('button:not(:disabled)'); if (b) b.click(); } }); fill(); if (!phone()) inp.focus();
  }
  // Règles d'une variante : « comme Desk Key » ou une valeur à soi ; celles de la vraie Desk Key se lisent sans se changer
  function dkRules(c, up, redo) {
    const v = vue(), own = desk.isVar(c), all = desk.profs(v).length ? desk.profs(v) : ['US100'], fr = x => String(x).replace('.', ',');
    const show = (k, q, x) => Array.isArray(q) ? (q.find(o => o[0] === x) || ['', 'H4'])[1] : k === 'tp' && !x ? 'autre côté du range' : fr(+(x * (q.k || 1)).toFixed(2)) + (k === 'tp' ? 'R' : ''), at = (R, m) => GR.dk.hm(GR.dk.hours({ ...R, ...desk.rules(c), lr: false }, GR.dk.dayOf(R, v.clock())).t930 + m * 60);
    if (!own) return [...all.flatMap(p => { const R = GR.dk.PROF[p]; return [h('.cap', {}, 'Règles de Desk Key sur ' + desk.nom(p)), ...(desk.fiche(p, v.clock()) || desk.RULES.map(([k, n, q]) => [n, show(k, q, R[k]), q.h ? '→ ' + at(R, R[k]) : ''])).map(([n, x, m]) => line(n, [h('b', {}, x), m ? h('span.mut', {}, m) : null]))]; }),
      h('p.mut', {}, 'Ces règles sont celles de Desk Key dans MT5. Pour en essayer d’autres, crée une variante : elle s’affiche à côté, sans toucher à Desk Key.'), h('button.btn', { type: 'button', onclick: () => { document.querySelector('.modal .whead button').click(); indSettings(ind.add('dk'), 'Règles'); } }, 'Créer une variante')];
    const ps = all.filter(p => !GR.dk.PROF[p].o3), R = GR.dk.PROF[ps[0]], val = k => c.o.r[k] === 'auto' ? R[k] : c.o.r[k];
    const rows = desk.RULES.map(([k, n, q]) => {
      const hint = q.h ? h('span.mut', {}, '→ ' + at(R, val(k))) : null, put = x => { c.o.r[k] = x; up(); }, auto = 'Comme Desk Key (' + show(k, q, R[k]) + ')';
      if (Array.isArray(q)) return line(n, select([['auto', auto], ...q], () => c.o.r[k], put));
      const free = c.o.r[k] !== 'auto', z = q.k || 1;
      return line(n, [select([[false, auto], [true, 'Ma valeur']], () => free, x => { put(x ? R[k] || (k === 'tp' ? 3 : 0) : 'auto'); redo(); }), free ? num(() => +(c.o.r[k] * z).toFixed(4), x => { put(x / z); if (hint) hint.textContent = '→ ' + at(R, val(k)); }, { min: q.min, max: q.max, step: q.step, w: 64 }) : null, hint]);
    });
    return [h('.cap', {}, 'Desk Key sur ' + ps.map(desk.nom).join(' et ')), ...rows, val('sort') <= val('deb') || val('finE') <= val('deb') ? h('p', {}, '⚠️ La fin des entrées ou la sortie est avant le début des entrées : aucun trade possible.') : null, h('p.mut', {}, 'Minutes comptées après l’ouverture ; à droite, l’heure de Paris. ' + (ps.includes('UK100M') ? 'FTSE matin : stratégie différente, seuls « Aucun » (tendance) et l’objectif changent quelque chose. ' : '') + (ps.length < all.length ? 'Pas de variante pour Or 5R. ' : '') + 'Affichage seulement : rien n’est envoyé à MT5, aucun résultat n’est enregistré.')].filter(Boolean);
  }
  function indSettings(id, tab) {
    const c0 = ind.cfg(id); if (!c0) return; const c = copy(c0), t = ind.IND[c.k], up = () => { ind.live.set(id, copy(c)); GR.vues.forEach(ind.apply); };
    const params = () => t.p.map(([k, n, def, opt]) => line(n, opt ? select(opt, () => c.p[k], x => { c.p[k] = x; up(); }) : num(() => c.p[k], x => { c.p[k] = Number.isInteger(def) && k !== 'k' ? Math.round(x) : c.k === 'sto' ? Math.round(x) : x; up(); }, { min: Number.isInteger(def) && k !== 'k' ? 1 : .001, max: 5000, step: Number.isInteger(def) ? 1 : .01, w: 90 })));
    const g = k => gp(c, k), s = (k, x) => { sp(c, k, x); up(); }, F = { line: (l, k, o) => ({ t: 'line', l, k, on: o }), col: (l, k, o) => ({ t: 'color', l, k, on: o }) };
    const style = () => [...Object.entries(t.l).map(([k, [n]]) => F.line(n, 'l.' + k + '.', 'l.' + k + '.on')), ...(c.fill ? [F.col('Fond', 'fill.c', 'fill.on')] : []), ...(c.b ? [F.col('Limites', 'b.c', 'b.on'), { t: 'num', l: 'Limite haute', k: 'b.hi' }, { t: 'num', l: 'Limite basse', k: 'b.lo' }, F.col('Fond entre les limites', 'b.fc', 'b.bg')] : []), ...(c.h ? t.vol ? [F.col('Volume en hausse', 'h.hu'), F.col('Volume en baisse', 'h.hd')] : [F.col('Barres au-dessus de 0, montantes', 'h.hu'), F.col('Au-dessus de 0, descendantes', 'h.hu2'), F.col('En dessous de 0, descendantes', 'h.hd'), F.col('En dessous de 0, montantes', 'h.hd2')] : [])].map(q => field(q, g, s));
    const mine = () => t.tabs.map(q => ({ name: q.name, body: () => q.rules ? dkRules(c, up, () => { const y = w.main.scrollTop; w.refresh(); w.main.scrollTop = y; }) : q.fields.filter(f => !(f.main && c.id !== 'dk')).map(f => field(f, k => gp(c.o, k), (k, x) => { sp(c.o, k, x); up(); })) }));
    const w = win({ title: c.k === 'dk' && desk.isVar(c) ? 'Desk Key : variante' : t.full, cls: 'edit', wide: c.k === 'dk' && desk.isVar(c), tabs: t.own ? mine() : [{ name: 'Paramètres', body: params }, { name: 'Style', body: style }], onclose: ok => { ind.live.delete(id); if (ok) ind.change(id, () => c); GR.vues.forEach(ind.apply); }, foot: shut => [ib('trash', 'Supprimer l’indicateur', () => { shut(false); dropInd(id); toast('Indicateur supprimé.', 'Annuler', () => db.undo()); }), ib(c0.hide ? 'eyeoff' : 'eye', c0.hide ? 'Afficher l’indicateur' : 'Masquer l’indicateur', () => { shut(false); ind.change(id, x => { x.hide = !x.hide; }); }), h('button.btn', { title: 'Réglages d’origine', onclick: () => { const n = ind.make(c.k, { id }); if (t.born && id !== 'dk') n.o.c = c.o.c; Object.assign(c, n); up(); w.refresh(); } }, 'D’origine'), h('span.grow'), h('button.btn', { onclick: () => shut(false) }, 'Annuler'), h('button.btn.pri', { onclick: () => shut(true) }, 'OK')] });
    if (tab) w.go(Math.max(0, (t.tabs || []).findIndex(q => q.name === tab))); w.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); w.shut(true); } });
  }
  function dropInd(id) { const l = ind.list().filter(c => c.id !== id), ch = [{ id: 's:inds', d: { v: ind.pack(copy(l)) } }]; db.rows.forEach((r, k) => { if (r.d && k[0] === 'd' && r.d.pn === id) ch.push({ id: k, d: null }); }); db.commit(ch); }

  /* ==================== Panneau de droite : actifs, Desk Key, alertes, dessins ==================== */
  const TABS = [['watch', 'Actifs', 'watch', 'Liste d’actifs'], ['desk', 'Desk Key', 'key', 'Desk Key : ce qu’elle cherche'], ['alerts', 'Alertes', 'alarm', 'Alertes'], ['objs', 'Dessins', 'layers', 'Liste des dessins']];
  let dkSeen = '', dkTri = 'all', dkMax = 30;
  const dkTab = () => { if (S.tab === 'desk' && S.panel && JSON.stringify(desk.model(vue())) !== dkSeen) side(); };
  const dkDate = (d, o = {}) => new Date(d + 'T12:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC', ...o });
  function dkPanel() {
    const v = vue(), m = desk.model(v), out = [], this_y = new Date(v.clock() * 1000).getUTCFullYear(), day = d => dkDate(d, +d.slice(0, 4) === this_y ? {} : { year: 'numeric' }); dkSeen = JSON.stringify(m); if (!m.ok) return [h('p.mut', {}, 'Desk Key ne trade pas cet actif. Choisis US100, SP500, l’or ou le FTSE.')]; if (!m.key) return [h('p.mut', {}, 'Ajoute ta clé MT5 dans les réglages.')];
    const nb = t => t.replace(/ (R|\$|€|pts)(?![\wà-ÿ])/g, '\u00a0$1');
    if (m.choix && !m.off) out.push(h('.dks', { role: 'group', 'aria-label': 'Stratégie affichée' }, m.choix.items.map(([k, n, c]) => h('button', { type: 'button', 'aria-pressed': String(m.choix.cur === k), onclick: () => desk.choose(v, k) }, c ? h('u', { style: 'background:' + c }) : null, n))));
    if (m.day) out.push(h('.dkn', {}, ib('left', 'Séance d’avant', () => desk.go(v, -1)), h('b', {}, h('button', { type: 'button', title: 'Voir cette séance sur le graphique', onclick: () => desk.pick(v, v.dkDay || m.day, 2) }, day(m.day))), ib('right', 'Séance d’après', () => desk.go(v, 1)), h('span.grow'), m.last ? h('span.mut', {}, 'dernière séance') : h('button.btn.sm', { type: 'button', onclick: () => desk.go(v, 0) }, 'Dernière')));
    if (m.far) out.push(h('p.mut', {}, 'Pas de bougies aussi loin en ' + v.tf + '. ', h('button.btn.sm', { type: 'button', onclick: () => { const t = GR.dk.hours(GR.dk.PROF[desk.profs(v)[0]], m.day).t930; v.setTf('1h', { at: t }); } }, 'Voir ce jour en 1h')));
    if (m.off) out.push(h('p', {}, h('button.btn.sm', { type: 'button', onclick: () => desk.toggle() }, 'Afficher Desk Key')));
    else if (!m.cards.length) out.push(h('p.mut', {}, 'Aucune stratégie cochée sur cet actif.'), h('p', {}, h('button.btn.sm', { type: 'button', onclick: () => desk.choose(v, 'all') }, 'Tout afficher')));
    const S1 = { ok: '✓', gain: '✓', perte: '✕', no: '✕', wait: '…', info: '·' }, ST = { ok: 'rempli', gain: 'gain', perte: 'perte', no: 'non rempli', wait: 'en attente', info: 'info' };
    m.cards.forEach(c => out.push(h('.dkc', { style: '--k:' + c.c }, h('.dkh', {}, h('b', {}, (c.v ? c.name + ' · ' : '') + desk.nom(c.p)), c.badge ? h('span.dkb.' + c.badge[0], {}, nb(c.badge[1])) : null),
      c.date !== m.day ? h('p.mut', {}, 'Séance du ' + day(c.date)) : null, c.wait ? h('p.mut', {}, 'Chargement des bougies…') : c.none ? h('p.mut', {}, c.old ? 'Pas de bougies 1 minute aussi loin.' : 'Pas de séance ce jour-là.') : null,
      c.verdict ? h('.dkv.' + c.verdict[0], {}, h('b', {}, c.verdict[1]), c.verdict[2].map(t => h('span', {}, nb(t)))) : null,
      c.steps.length ? h('ol', {}, c.steps.map(s => s.st === 'sep' ? h('li.sep', {}, s.n) : h('li.' + s.st, {}, h('i', { title: ST[s.st], 'aria-label': ST[s.st], role: 'img' }, S1[s.st]), h('div', {}, h('b', {}, s.n), s.v ? h('span', {}, nb(s.v)) : null, s.r ? h('small', {}, nb(s.r)) : null), s.t ? h('time', {}, GR.dk.hm(s.t)) : null))) : null,
      c.diff ? h('p.dkw', {}, '⚠️ Écart entre MT5 et le calcul de la page. ' + c.diff + '. Le graphique montre MT5.') : null, c.calc ? h('p.mut', {}, 'Calcul de la page : MT5 n’a rien enregistré pour ce jour.') : null,
      h('.dka', {}, h('button.btn.sm', { type: 'button', onclick: () => indSettings(c.id) }, 'Paramètres'), c.v ? h('button.btn.sm', { type: 'button', onclick: () => indSettings(c.id, 'Règles') }, 'Règles') : h('button.btn.sm', { type: 'button', onclick: () => indSettings(ind.add('dk'), 'Règles') }, 'Tester une variante')))));
    if (!m.off && m.cards.length) out.push(dkList(v, m, day, nb));
    out.push(h('p.mut', {}, 'Heures de Paris. Lecture seule : aucun ordre n’est envoyé.')); return out;
  }
  function dkList(v, m, day, nb) {   // séances enregistrées par MT5 ; un clic ouvre la séance
    const l = desk.sessions(v, dkTri), two = m.choix && m.choix.cur === 'all', col = Object.fromEntries((m.choix ? m.choix.items : []).map(i => [i[0], i[2]])); let d0 = '';
    return h('.dkl', {}, h('.cap', {}, 'Séances'), h('.dks', { role: 'group', 'aria-label': 'Filtre des séances' }, desk.TRI.map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(dkTri === k), onclick: () => { dkTri = k; dkMax = 30; side(); } }, n))),
      l.length ? l.slice(0, dkMax).map(s => { const first = s.date !== d0; d0 = s.date; return h('button.dkr' + (s.date === m.day ? '.on' : ''), { type: 'button', title: desk.nom(s.p) + ', ' + day(s.date) + ' : ' + s.txt, onclick: () => { if (phone()) panel('desk', false); desk.pick(v, s.date, 2, s.p); } }, h('span.d', {}, first ? day(s.date) : ''), two ? h('u', { style: 'background:' + col[s.p], title: desk.COURT[s.p] }) : null, h('span.t' + (s.cls ? '.' + s.cls : ''), {}, nb(s.txt))); }) : h('p.mut', {}, 'Aucune séance.'),
      l.length > dkMax ? h('p', {}, h('button.btn.sm', { type: 'button', onclick: () => { dkMax += 30; side(); } }, '30 de plus (' + (l.length - dkMax) + ' restantes)')) : null,
      l.length <= dkMax ? h('p.mut', {}, 'Séances enregistrées par MT5. Les plus anciennes, jusqu’en novembre 2023, se calculent en reculant sur le graphique.') : null);
  }
  function panel(tab = 'objs', open = !(S.panel && S.tab === tab)) { keep('tab', tab); keep('panel', open); side(); rail(); }
  function rail() { $('#rail').replaceChildren(...TABS.map(([k, , ic, t]) => { const n = k === 'alerts' ? alerts.count() : 0, b = ib(ic, t, () => panel(k), { on: S.panel && S.tab === k }); if (n) b.append(h('i.cnt', {}, String(n))); return b; })); }
  const objects = () => { if (S.tab === 'objs') side(); }, bells = () => { if (S.tab === 'alerts') side(); rail(); }, assets = () => { if (S.tab === 'watch') side(); };
  function side() {
    const p = $('#side'); p.hidden = !S.panel; if (p.hidden) return; const old = p.querySelector('.plist'), top = old && p.dataset.tab === S.tab ? old.scrollTop : 0; p.dataset.tab = S.tab;
    const body = S.tab === 'watch' ? watch.list(s => { vue().setSym(s); if (phone()) panel('watch', false); }) : S.tab === 'alerts' ? alerts.list() : S.tab === 'desk' ? dkPanel() : objs();
    p.replaceChildren(h('.whead', {}, h('.tabs', { role: 'tablist' }, TABS.map(([k, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(S.tab === k), onclick: () => panel(k, true) }, n))), h('span.grow'), ib('x', 'Fermer', () => panel(S.tab, false))), h('.plist', {}, body)); p.querySelector('.plist').scrollTop = top;
  }
  function objs() {
    const v = vue(), l = mine().sort((a, b) => (b.d.z || 0) - (a.d.z || 0) || (b.d.o || 0) - (a.d.o || 0));
    const row = ({ id, d }) => h('.obj' + (G.sel.has(id) ? '.on' : '') + (d.hide ? '.off' : ''), {}, h('button.nm', { type: 'button', onclick: e => { draw.select([id], e.ctrlKey || e.metaKey); if (phone()) panel('objs', false); }, ondblclick: () => settingsOf(id) }, h('span', { html: icon(d.k) }), h('span', {}, d.txt ? d.txt.split('\n')[0].slice(0, 30) : T[d.k].name)),
      ib(d.hide ? 'eyeoff' : 'eye', d.hide ? 'Afficher' : 'Masquer', () => draw.change([id], x => { if (x.hide) delete x.hide; else x.hide = true; })), ib(d.lock ? 'lock' : 'unlock', d.lock ? 'Déverrouiller' : 'Verrouiller', () => draw.change([id], x => { if (x.lock) delete x.lock; else x.lock = true; })), ib('trash', 'Supprimer', () => { draw.remove([id]); if (!d.lock) toast('Dessin supprimé.', 'Annuler', () => db.undo()); }));
    return [h('.cap', {}, data.name(v.sym)), ...(l.length ? l.map(row) : [h('p.mut', {}, 'Aucun dessin sur cet actif.')])];
  }

  /* ==================== Réglages et aide ==================== */
  function settings(tab) {
    const k0 = GR.look(), look = copy(k0), up = () => setConf('look', copy(look)), g = k => look[k], s = (k, v) => { look[k] = v; up(); }, key = h('input', { type: 'password', autocomplete: 'off', value: S.key, 'aria-label': 'Clé MT5' });
    const save = () => { const k = key.value.trim(); if (k === S.key) return; GR.setKey(k); toast(k ? 'Clé enregistrée.' : 'Clé retirée de cet appareil.'); };
    const sy = GR.sync, tabs = [{ name: 'Apparence', body: () => [line('Thème', select([['dark', 'Sombre'], ['light', 'Clair']], () => conf('theme', 'dark'), v => setConf('theme', v))), line('Type de graphique', select(TYPES, () => conf('type', 'candle'), v => setConf('type', v))), field({ t: 'color', l: 'Bougies en hausse', k: 'up' }, g, s), field({ t: 'color', l: 'Bougies en baisse', k: 'dn' }, g, s), field({ t: 'check', l: 'Grille', k: 'grid' }, g, s), field({ t: 'check', l: 'Ligne du dernier prix', k: 'line' }, g, s), field({ t: 'check', l: 'Temps restant avant la fin de la bougie', k: 'count' }, g, s), field({ t: 'check', l: 'Plus haut et plus bas visibles', k: 'hl' }, g, s), h('button.btn', { type: 'button', onclick: () => { setConf('look', undefined); w.shut(true); settings(); } }, 'Couleurs d’origine')] },
      { name: 'Connexion', body: () => [h('label.fl', {}, 'Clé MT5 (la même que dans Desk US)', key), h('p.mut', {}, 'La clé reste dans ce navigateur. Elle donne accès à tes prix FTMO et synchronise tes dessins entre tes appareils.'), h('p', {}, sy.state === 'ok' ? '✓ Dessins et réglages synchronisés.' : sy.state === 'erreur' ? 'Synchronisation en attente : ' + sy.error : 'Synchronisation arrêtée : ajoute ta clé.'), h('button.btn.pri', { type: 'button', onclick: () => { save(); w.shut(true); } }, 'Enregistrer')] }, { name: 'Raccourcis', body: help }];
    const w = win({ title: 'Réglages', tabs }); if (tab) w.go(tab); key.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); w.shut(true); } });
  }
  const help = () => { const A = ALT, C = CTRL, M = mac ? '⇧' : 'Maj+'; return [['Dessiner', [...Object.values(T).filter(t => t.key).map(t => [keyName(t.key), t.name]), [M + 'clic', 'Mesurer'], [M.replace('+', ''), 'Angle à 45°, déplacement droit'], [C.replace('+', ''), 'Aimant inversé pendant le tracé'], ['Échap ou clic droit', 'Annuler le tracé']]], ['Dessins choisis', [['Double-clic', 'Réglages'], [C + 'glisser', 'Copier'], [C + 'clic', 'Sélection multiple'], [C + 'C, ' + C + 'V', 'Copier, coller'], [C + 'Z, ' + C + 'Y', 'Annuler, rétablir'], ['Suppr', 'Supprimer'], ['Flèches', 'Déplacer d’une bougie ou d’un tick'], [C + A + 'H', 'Masquer tous les dessins']]], ['Graphique', [['Lettres', 'Chercher un actif'], ['Chiffres', 'Changer d’unité'], ['/', 'Indicateurs'], ['Molette', 'Zoomer'], [C + 'molette', 'Zoomer sur le pointeur'], ['← →', 'Défiler'], [C + '↑ ↓', 'Zoomer'], [A + 'R', 'Vue d’origine'], [A + 'G', 'Aller à une date'], [A + 'S', 'Capture d’écran'], [A + 'A', 'Créer une alerte']]], ['Relecture', [[M + '↓', 'Lecture, pause'], [M + '→', 'Bougie suivante'], ['Échap', 'Annuler le choix du départ']]]].flatMap(([t, l]) => [h('.cap', {}, t), h('.keys', {}, l.map(([k, n]) => [h('kbd', {}, k), h('span', {}, n)]))]); };

  /* ==================== Texte tapé directement sur le graphique ==================== */
  let endEdit = null;
  on('edit', ({ vue: v, id, fresh }) => {
    if (endEdit) endEdit(true); const d = db.get(id); if (!d || !v.chart) return; const s = tools.style(d), i = d.k === 'callout' ? 1 : 0, p = d.p[i], a = h('textarea.onchart', { maxlength: 2000, rows: 1, 'aria-label': 'Texte', placeholder: 'Texte' }), pane = draw.paneOf(v, d); if (!pane) return;
    a.value = d.txt || ''; G.edit = id; draw.redraw(); selbar();
    const off = d.k === 'note' ? [-60, -64] : d.k === 'callout' ? [0, -s.fs] : [0, 0], fs = Math.max(phone() ? 16 : 8, s.fs), size = () => { a.style.width = 'auto'; a.style.height = 'auto'; a.style.width = Math.min(420, Math.max(120, a.scrollWidth + 14)) + 'px'; a.style.height = a.scrollHeight + 2 + 'px'; };
    const put = () => v.chart && v.size(pane, 'root') && Object.assign(a.style, { left: Math.max(2, Math.min(v.w() - 130, v.x(p.t) + off[0])) + 'px', top: Math.max(2, v.size(pane, 'root').top + v.y(p.v, pane) + off[1]) + 'px' });
    Object.assign(a.style, { fontSize: fs + 'px', fontWeight: s.b ? 600 : 400, fontStyle: s.it ? 'italic' : '', color: d.k === 'text' ? s.tc : '' });
    let done = false; const follow = () => { if (!done) { put(); requestAnimationFrame(follow); } }; follow();   // le champ suit le zoom et le défilement
    const join = fresh ? { join: 't:' + id } : {}; endEdit = ok => { if (done) return; done = true; endEdit = null; const x = a.value.replace(/\s+$/, ''); a.remove(); G.edit = null; if (ok && x) draw.change([id], q => { q.txt = x; }, join); else if (fresh || (ok && !x)) { db.commit([{ id, d: null }], join); draw.select([]); } draw.redraw(); selbar(); };
    a.addEventListener('input', size); a.addEventListener('blur', () => endEdit && endEdit(true)); a.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') endEdit(!!(fresh && a.value.trim())); else if (e.key === 'Enter' && !e.shiftKey && !phone()) { e.preventDefault(); endEdit(true); } });
    v.host.append(a); size(); a.focus(); a.select();
  });
  document.addEventListener('pointerdown', e => { if (endEdit && !e.target.classList.contains('onchart')) endEdit(true); }, true);
  on('edit-end', () => endEdit && endEdit(true)); on('down', () => { close(); if (endEdit) endEdit(true); });

  /* ==================== Bandeau du téléphone pendant un tracé ==================== */
  function banner() {
    const b = $('#banner'), t = T[G.tool], ph = matchMedia('(pointer:coarse)').matches; b.hidden = !ph || !(t || G.tool === 'zoom'); if (b.hidden) { if (vue().dropCross && ph && !G.tool) vue().dropCross(); return; }
    const D = G.draft, n = t && t.n, step = !t ? 'Touche la zone à agrandir' : t.free ? 'Dessine avec le doigt' : n === Infinity ? 'Touche pour ajouter un point' : n > 1 ? `Point ${D ? D.i + 1 : 1} sur ${n}` : 'Touche pour placer';
    b.replaceChildren(h('.bt', {}, h('b', {}, t ? t.name : 'Zoom'), h('span', {}, step)), t && !t.free && n > 1 ? ib('angle', 'Angle à 45°', () => { G.sq45 = !G.sq45; banner(); }, { on: G.sq45 }) : null, h('button.btn', { onclick: () => { G.sq45 = false; if (n === Infinity && D) { draw.cancel(); draw.useTool(''); } else draw.useTool(''); } }, n === Infinity && D ? 'Terminer' : 'Annuler'), t && !t.free ? h('button.btn.pri', { onclick: () => vue().touchPoint() }, 'OK') : '');
  }

  /* ==================== Menu du clic droit ==================== */
  on('menu', ({ vue: v, id, x, y, price }) => {
    if (id) return pop({ x, y }, menu(drawMenu(draw.chosen())));
    const n = mine().length, nI = ind.list().length, f = v.f;
    pop({ x, y }, menu([{ icon: 'refresh', label: 'Vue d’origine', key: ALT + 'R', act: () => v.reset() }, '-', price != null ? { icon: 'copy', label: 'Copier le prix ' + f.price(price), act: () => navigator.clipboard && navigator.clipboard.writeText(String(price)).then(() => toast('Prix copié.'), () => {}) } : null, { icon: 'copy', label: 'Coller', key: CTRL + 'V', off: !draw.clipboard(), act: () => draw.paste(v) },
      ...(price != null ? ['-', { icon: 'alarm', label: 'Alerte à ' + f.price(price) + '…', key: ALT + 'A', act: () => alerts.add(v, price) }, { icon: 'hline', label: 'Ligne horizontale à ' + f.price(price), act: () => addAt(v, 'hline', price, x) }, { icon: 'long', label: 'Position achat ici', act: () => addAt(v, 'long', price, x) }, { icon: 'short', label: 'Position vente ici', act: () => addAt(v, 'short', price, x) }] : []), '-', { icon: 'layers', label: 'Liste des dessins…', act: () => panel('objs', true) }, { icon: S.hideAll ? 'eye' : 'eyeoff', label: S.hideAll ? 'Afficher les dessins' : 'Masquer les dessins', act: () => tgl('hideAll') }, { icon: 'trash', label: 'Supprimer les dessins (' + n + ')', off: !n, act: () => wipe(1, 0) }, { icon: 'trash', label: 'Supprimer les indicateurs (' + nI + ')', off: !nI, act: () => wipe(0, 1) }, '-', { icon: 'gear', label: 'Réglages…', act: () => settings() }]));
  });
  function addAt(v, k, price, x) { const r = v.dom('candle_pane').getBoundingClientRect(), t = v.timeAt(v.iAt(x - r.left)), d = { sym: v.sym, k, s: tools.start(k), z: 0, o: Date.now(), p: [{ t, v: price }] }; if (T[k].place) T[k].place(d, { t, v: price }, v); if (!tools.valid(d)) return; const id = 'd:' + GR.uid(); draw.reveal(); db.commit([{ id, d }]); draw.select([id]); }
  on('open', ({ id }) => { if (T[(db.get(id) || {}).k || 'trend'].txt) emit('edit', { vue: vue(), id }); else settingsOf(id); });

  /* ==================== Clavier ==================== */
  addEventListener('keydown', e => {
    const a = document.activeElement, typing = a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable), v = vue(), m = e.ctrlKey || e.metaKey, code = e.code, key = e.key; if (key === 'Shift') G.shift = true;
    if (key === 'Escape') {
      if (kit.pops.length) return close(kit.pops.length - 1); const w = kit.wins(); if (w.length) return w[w.length - 1].shut(false); if (typing) return a.blur(); if (replay.state.pick) return replay.on ? replay.choose(false) : replay.stop(); const D = !!G.draft; if (draw.cancel()) { if (D && !S.stay) draw.useTool(''); return; } if (G.tool) return draw.useTool(''); if (G.sel.size) return draw.select([]); if (document.body.classList.contains('zen')) document.body.classList.remove('zen'); return;
    }
    if (typing || kit.wins().length || e.isComposing) return; const go = fn => { e.preventDefault(); close(); fn(); };
    if (m && e.altKey && code === 'KeyH') return go(() => tgl('hideAll'));
    if (m && !e.altKey) {
      const k = key.toLowerCase();
      if (k === 'z') return go(() => e.shiftKey ? db.redo() : db.undo()); if (k === 'y') return go(() => db.redo()); if (k === 'c' && G.sel.size) return go(() => { draw.copySel(); toast('Dessin copié.'); }); if (k === 'v' && draw.clipboard()) return go(() => draw.paste(v)); if (k === 'a') return go(() => draw.select(draw.view(v, 'candle_pane').filter(i => !i.ghost).map(i => i.id)));
      if (key === 'ArrowUp' || key === 'ArrowDown') return go(() => v.zoom(key === 'ArrowUp' ? 1.2 : 1 / 1.2)); if (key === 'ArrowLeft' || key === 'ArrowRight') return go(() => v.chart.scrollByDistance((key === 'ArrowLeft' ? 1 : -1) * v.w() * .5, 120)); return;
    }
    if (e.altKey) {
      if (key === 'AltGraph') return; const t = { KeyT: 'trend', KeyH: 'hline', KeyJ: 'hray', KeyV: 'vline', KeyC: 'cross', KeyF: 'fib' }[code]; if (t && !e.shiftKey) return go(() => { const g = tools.GROUPS.find(x => x[2].includes(t)); pick(t, g[0]); });
      if (code === 'KeyR') return go(() => e.shiftKey ? pick('rect', 'shapes') : v.reset()); if (code === 'KeyA') return go(() => addAlert()); if (code === 'KeyG') return go(gotoDialog); if (code === 'KeyS') return go(() => photo()); return;
    }
    if (key === 'Delete' || key === 'Backspace') { if (G.sel.size) go(() => draw.remove()); return; }
    if (replay.on && e.shiftKey && !G.sel.size && (key === 'ArrowRight' || key === 'ArrowDown')) return go(() => { if (key === 'ArrowDown') replay.play(); else { replay.state.play = false; replay.candle(); replay.paint(); } });
    if (key.startsWith('Arrow')) { const dx = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0, dy = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0, k = e.shiftKey ? 10 : 1; if (G.sel.size) return go(() => draw.nudge(dx * k, dy * k)); if (dx) return go(() => v.chart.scrollByDistance(-dx * v.bs() * (e.shiftKey ? 10 : 3))); return; }
    if (key === '/') return go(indDialog); if (key === '?') return go(() => settings(2));
    const dg = /^(?:Digit|Numpad)(\d)$/.exec(code); if (dg && (!e.shiftKey || /\d/.test(key))) return go(() => tfDialog(dg[1]));
    if (/^\p{L}$/u.test(key)) return go(() => symDialog(key));
  });
  addEventListener('keyup', e => { if (e.key === 'Shift') G.shift = false; });

  /* ==================== Plusieurs graphiques ==================== */
  const LAY = { 1: 'Un graphique', '2h': 'Deux côte à côte', '2v': 'Deux l’un sous l’autre', 4: 'Quatre graphiques' }, LINK = [['sym', 'Actif'], ['tf', 'Unité de temps'], ['cross', 'Croix'], ['date', 'Dates affichées']];
  function lay() { const g = String(S.grid); return !LAY[g] ? '1' : phone() && g !== '1' ? '2v' : g; }   // téléphone : un graphique, ou deux l'un sous l'autre
  const link = k => { S.link = { ...S.link, [k]: !S.link[k] }; ls.set('gr.link', S.link); const v = vue(); if (S.link[k]) { if (k === 'sym') v.setSym(v.sym); if (k === 'tf') v.setTf(v.tf); if (k === 'date') GR.vues.forEach(o => o !== v && o.follow(v)); } else if (k === 'cross') GR.vues.forEach(o => { o.twin = null; o.redraw(); }); };
  const gridItems = () => [...Object.entries(LAY).sort(([a], [b]) => parseInt(a) - parseInt(b)).filter(([k]) => !phone() || k === '1' || k === '2v').map(([k, n]) => ({ icon: 'g' + k, label: n, on: lay() === k || undefined, act: () => setGrid(k) })), 'Lier les graphiques', ...LINK.map(([k, n]) => ({ icon: 'link', label: n, on: S.link[k] || undefined, act: () => link(k) }))];
  const gridMenu = b => pop(b, menu(['Disposition', ...gridItems()]));
  function setGrid(k) { keep('grid', k); layout(); }
  function keepCells() { const c = ls.get('gr.cells', []); GR.vues.forEach((v, i) => { c[i] = { sym: v.sym, tf: v.tf }; }); ls.set('gr.cells', c); ls.set('gr.act', GR.vues.indexOf(GR.vue)); }
  const mark = () => GR.vues.forEach(v => v.host.classList.toggle('act', GR.vues.length > 1 && v === GR.vue));
  function layout(act) {   // le graphique actif reste ; les autres reviennent avec leur actif et leur unité
    const box = $('#grid'), g = lay(), n = parseInt(g, 10), first = !GR.vues.length; emit('down'); draw.cancel(true); G.mes = null; if (!first) keepCells(); const c = ls.get('gr.cells', []);
    if (GR.vues.length > n) { const out = []; while (GR.vues.length > n) { const v = [...GR.vues].reverse().find(x => x !== GR.vue); out.unshift({ sym: v.sym, tf: v.tf }); v.destroy(); } ls.set('gr.cells', [...GR.vues.map(v => ({ sym: v.sym, tf: v.tf })), ...out, ...c.slice(n + out.length)]); }
    box.className = 'g' + g; const a = Math.max(0, Math.min(n - 1, act || 0));
    while (GR.vues.length < n) {
      const i = GR.vues.length, w = first ? { sym: S.sym, tf: S.tf } : { sym: GR.vue.sym, tf: GR.vue.tf }, used = [w.tf, ...GR.vues.map(v => v.tf)], q = first && i === a ? w : c[i] || { sym: w.sym, tf: ['1h', '15m', '4h', '5m', '1d'].find(k => !used.includes(k)) };
      wire(new Vue(box.appendChild(h('div')), S.link.sym ? w.sym : q.sym, S.link.tf ? w.tf : q.tf));
    }
    if (first) { GR.vue = GR.vues[a]; GR.pilot = GR.vue; } mark(); if (!first) { crosses(); emit('view', GR.vue); }
  }
  // Croix et dates liées. Seul le graphique manié entraîne les autres
  let src = null, wait1 = 0; const turn = new Set(), soon = fn => { turn.add(fn); if (!wait1) wait1 = requestAnimationFrame(() => { wait1 = 0; const l = [...turn]; turn.clear(); l.forEach(f => f()); }); };
  const twins = () => { const c = src && src.chart && src.cross, t = c && src.timeAt(src.iAt(c.x)); GR.vues.forEach(o => { const was = o.twin; o.twin = c && o !== src ? { t, v: o.sym === src.sym && c.pane === 'candle_pane' ? src.vAt(c.y) : null } : null; if (o.chart && (o.twin || was)) { o.redraw(); o.legend(); } }); };
  on('cross', v => { if (GR.vues.length < 2) return; if (v.cross && S.link.cross) src = v; else if (v !== src) return; else if (!v.cross) src = null; soon(twins); });
  const dates = () => { const v = GR.pilot; if (v && v.chart) GR.vues.forEach(o => { if (o !== v) o.follow(v); }); };
  on('range', v => { if (S.link.date && GR.vues.length > 1 && v === GR.pilot) soon(dates); });
  addEventListener('keydown', () => { GR.pilot = GR.vue; }, true); addEventListener('pointerdown', e => { if (!(e.target instanceof Element && e.target.closest('.vue'))) GR.pilot = GR.vue; }, true);
  const addAlert = () => alerts.add(GR.vues.find(v => v.cross) || vue());   // le graphique survolé, sinon l'actif

  /* ==================== Légende ==================== */
  function wire(v) {
    replay.bind(v); desk.bind(v);
    v.legs.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, r = b.closest('[data-ind]'), id = r && r.dataset.ind; GR.setActive(v);
      if (a === 'sym') symDialog(''); else if (a === 'fold') { tgl('legOff'); v.legend(); } else if (a === 'eye') ind.change(id, c => { c.hide = !c.hide; }); else if (a === 'set') indSettings(id); else if (a === 'del') { dropInd(id); toast('Indicateur supprimé.', 'Annuler', () => db.undo()); }
    });
  }

  /* ==================== Démarrage ==================== */
  let wait = 0; const need = new Set(), later = (...f) => { f.forEach(x => need.add(x)); if (!wait) wait = requestAnimationFrame(() => { wait = 0; const l = [...need]; need.clear(); l.forEach(x => x()); }); };
  const crosses = () => GR.vues.forEach(v => { v.crosshair(); v.cur = null; v.cursor(G.tool ? 'cross' : G.cursor); });
  on('sel', () => later(selbar, objects)); on('live', () => later(selbar)); on('hist', () => later(topbar)); on('tool', () => { crosses(); later(toolbar, banner, favbar); }); on('draft', () => later(banner)); on('sync', () => later(topbar)); on('desk', () => later(topbar)); on('desk-day', () => later(dkTab)); on('scale', () => later(bottom)); on('modes', () => { draw.redraw(); GR.vues.forEach(v => v.paint()); if (S.magnet) GR.ls.set('gr.mag', S.magnet); later(toolbar); }); on('view', () => { mark(); later(topbar, bottom, toolbar, side, selbar, keepCells); }); on('replay', () => later(topbar, bottom)); on('alerts', () => later(bells)); on('watch', () => later(assets));
  on('rows', ids => { if (ids.some(i => i[0] === 'd')) later(objects, selbar, bells); if (ids.includes('s:watch')) later(assets); if (ids.some(i => i[0] === 's')) later(topbar, favbar, toolbar); });
  GR.ui = { settingsOf, indSettings, settings, symDialog, indDialog, range, selbar, readTf, photo, local, panel, setGrid };
  db.convert(); GR.applyTheme();
  Object.entries({ legOff: false, panel: innerWidth >= 1200, tab: 'watch', scale: 'normal' }).forEach(([k, f]) => { S[k] = ls.get('gr.' + k, f); }); if (phone()) S.panel = false;
  layout(ls.get('gr.act', 0)); topbar(); toolbar(); bottom(); favbar(); side(); rail(); banner(); crosses();
  $('#last').onclick = () => vue().latest(); $('#unzen').onclick = () => document.body.classList.remove('zen'); $('#unzen').innerHTML = icon('x');
  let W = innerWidth; addEventListener('resize', () => { later(selbar, favbar, bottom); if ($('#grid').className !== 'g' + lay()) layout(); if (W !== innerWidth) { W = innerWidth; later(topbar, toolbar, banner); } });
  setInterval(clock, 1000);
})();
