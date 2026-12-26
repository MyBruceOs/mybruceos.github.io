/* Graphiques : un graphique (classe Vue). Rendu par KLineChart ; le temps, les conversions et la légende sont à nous.
   Chaque dessin garde sa vraie heure : ici on la traduit en rang de bougie, week-ends et pauses compris. */
(() => {
  'use strict';
  const { S, ls, keep, conf, emit, on, data } = GR, { TF, FT, srvOffset, barStart } = data, CANDLE = 'candle_pane', CAP = 40000;   // CAP : bougies gardées par graphique
  const NB = '\u202f', group = s => { const [a, b] = s.split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, NB) + (b ? ',' + b : ''); };
  const num = (v, d) => (v < 0 && +v.toFixed(d) !== 0 ? '−' : '') + group(Math.abs(v).toFixed(d)), trim = s => s.includes(',') ? s.replace(/,?0+$/, '') : s;
  const plural = (n, a) => n + ' ' + a + (n > 1 ? 's' : '');
  const dur = s => { const a = Math.abs(Math.round(s / 60)), j = Math.floor(a / 1440), h = Math.floor(a % 1440 / 60), m = a % 60; return (s < 0 ? '−' : '') + ([j ? j + ' j' : '', h ? h + ' h' : '', m && !(j && h) ? m + ' min' : ''].filter(Boolean).join(' ') || '0 min'); };
  function formats(dg, tick) {
    return { tick, dg, price: v => num(v, dg), diff: v => num(v, dg), int: v => num(v, 0), num: (v, d) => trim(num(v, d)), fix: num, pct: v => num(v, 2) + NB + '%', sgn: (v, d) => (v > 0 ? '+' : '') + num(v, d), dur, money: v => num(v, Math.abs(v) < 1000 ? 2 : 0) };
  }
  const intl = new Map();
  const part = (tz, o, t) => { const k = tz + JSON.stringify(o); if (!intl.has(k)) intl.set(k, new Intl.DateTimeFormat('fr-FR', { timeZone: tz, ...o })); return intl.get(k).format(t); };

  /* ---------- Calques dans la bibliothèque ---------- */
  const vueOf = chart => GR.vues.find(v => v.chart === chart);
  const fig = (name, draw) => klinecharts.registerFigure({ name, draw, checkEventOn: () => false });
  fig('grdraw', (ctx, a) => GR.draw.paint(ctx, a.vue, a.pane)); fig('grtagy', (ctx, a) => GR.draw.yTags(ctx, a.vue, a.pane, a.w)); fig('grtagx', (ctx, a) => GR.draw.xTags(ctx, a.vue, a.h));
  const layer = (type, more) => ({ chart, overlay, bounding }) => { const vue = vueOf(chart); return vue ? [{ type, ignoreEvent: true, attrs: { vue, pane: overlay.paneId, ...more(bounding) } }] : []; };
  klinecharts.registerOverlay({
    name: 'grdraw', totalStep: 2, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
    createPointFigures: layer('grdraw', () => ({})), createYAxisFigures: layer('grtagy', b => ({ w: b.width })), createXAxisFigures: p => p.overlay.paneId === CANDLE ? layer('grtagx', b => ({ h: b.height }))(p) : []
  });
  klinecharts.registerIndicator({   // dessins à l'arrière-plan : sous les bougies
    name: 'grback', shortName: '', series: 'price', zLevel: -1, figures: [], calc: () => [],
    draw: ({ ctx, chart, bounding }) => { const v = vueOf(chart); if (v) GR.draw.paintBack(ctx, v, bounding.width, bounding.height); return true; }
  });

  /* ---------- Aspect ---------- */
  const LOOK = { up: '#26a69a', dn: '#ef5350', grid: true, line: true, count: true, hl: false };
  const look = () => GR.tools.clean(LOOK, conf('look', null));
  const light = () => document.documentElement.dataset.theme === 'light';
  function styles(type) {
    const k = look(), l = light(), grid = l ? '#eef0f3' : '#1a1f27', axis = l ? '#d6dae1' : '#262c36', txt = l ? '#50596a' : '#8b94a3', mark = l ? '#50596a' : '#363c4e', area = type === 'line' || type === 'area', font = GR.draw.FONT, blue = '#2f6bff';
    const text = { color: '#fff', backgroundColor: mark, borderColor: mark, family: font, size: 11 };
    return {
      grid: { show: k.grid, horizontal: { color: grid }, vertical: { color: grid } },
      candle: {
        type: area ? 'area' : { candle: 'candle_solid', hollow: 'candle_up_stroke', bars: 'ohlc' }[type] || 'candle_solid',
        bar: { compareRule: 'current_open', upColor: k.up, downColor: k.dn, noChangeColor: k.up, upBorderColor: k.up, downBorderColor: k.dn, noChangeBorderColor: k.up, upWickColor: k.up, downWickColor: k.dn, noChangeWickColor: k.up },
        area: { lineSize: 2, lineColor: blue, backgroundColor: type === 'line' ? 'transparent' : [{ offset: 0, color: 'rgba(47,107,255,.01)' }, { offset: 1, color: 'rgba(47,107,255,.25)' }], point: { show: area, animation: false, color: blue, rippleColor: 'transparent' } },
        priceMark: {
          high: { show: k.hl, color: txt }, low: { show: k.hl, color: txt },
          last: { upColor: k.up, downColor: k.dn, noChangeColor: k.up, line: { show: k.line, style: 'dashed', dashedValue: [2, 3] }, text: { family: font, size: 11 },
            extendTexts: [{ show: k.count, position: 'below_price', updateInterval: 1000, style: 'fill', size: 11, family: font, weight: 'normal', color: '#fff', backgroundColor: null, borderColor: 'transparent', borderStyle: 'solid', borderSize: 0, borderDashedValue: [2, 2], borderRadius: 2, paddingLeft: 4, paddingRight: 4, paddingTop: 2, paddingBottom: 3 }] }
        },
        tooltip: { showRule: 'none' }
      },
      indicator: { tooltip: { showRule: 'none' }, lastValueMark: { show: false } },
      xAxis: { axisLine: { color: axis }, tickLine: { color: axis, show: false }, tickText: { color: txt, family: font, size: 11 } }, yAxis: { axisLine: { color: axis }, tickLine: { show: false }, tickText: { color: txt, family: font, size: 11, marginStart: 6, marginEnd: 6 } },
      separator: { color: axis, size: 1, activeBackgroundColor: 'rgba(47,107,255,.25)' },
      crosshair: { horizontal: { line: { color: txt, dashedValue: [4, 3] }, text }, vertical: { line: { color: txt, dashedValue: [4, 3] }, text } }
    };
  }

  class Vue {
    constructor(host, sym, tf) {
      host.classList.add('vue'); host.innerHTML = '<div class="cv"></div><div class="legs"></div><div class="msg" hidden></div>';
      Object.assign(this, { host, box: host.querySelector('.cv'), legs: host.querySelector('.legs'), msg: host.querySelector('.msg'), sym, tf, n: 0, turn: 0, panes: [], state: { cls: '', text: '' }, cross: null, twin: null, goal: null, replay: GR.replay.on ? GR.replay.state : null, spots: new Map(), off: new AbortController() });
      GR.vues.push(this); if (!GR.vue) GR.vue = this;
      GR.draw.bind(this); this.build();
    }
    /* ---------- Construction : à chaque changement d'actif ou d'unité ---------- */
    build() {
      const my = ++this.n, sym = this.sym, tf = this.tf = TF[this.tf] ? this.tf : '5m', ft = this.ft = data.isFt(sym), ticker = this.ticker = data.ticker(sym);
      if (this.stop) this.stop(); if (this.chart) klinecharts.dispose(this.box);
      this.step = TF[tf].s; this.dg = data.digits(sym); this.tick = 1 / 10 ** this.dg; this.tz = this.step < 86400 ? 'Europe/Paris' : ft ? 'Asia/Riyadh' : 'UTC';   // séance FTMO : minuit serveur = 21 h ou 22 h UTC, donc même date à UTC+3
      Object.assign(this, { chart: null, stop: null, waiting: null, feed: null, more: false, items: null, tracks: null, fut: [], futFrom: 0, panes: [], cross: null, deskSig: '', past: null, right: false, f: formats(this.dg, this.tick) }); this.spots.clear(); this.zooms = []; this.fails = 0;
      this.say(''); this.status('', 'Chargement…');
      const c = this.chart = klinecharts.init(this.box, { locale: 'en-US', timezone: this.tz, hotkey: { enabled: false }, layout: { barSpaceLimit: { min: .5, max: 100 }, yAxis: { gap: { top: .12, bottom: .08 } } },
        thousandsSeparator: { sign: NB, format: v => { const s = String(v); return /^-?\d+(\.\d+)?%?$/.test(s) ? (s[0] === '-' ? '−' : '') + group(s.replace(/[-%]/g, '')) + (s.endsWith('%') ? NB + '%' : '') : s; } } });
      this.theme();
      c.setFormatter({ formatDate: ({ timestamp, template, type }) => type === 'xAxis' ? this.tickText(timestamp, template) : this.when(timestamp / 1000), formatExtendText: ({ data: bar }) => this.countdown(bar) });
      const st = c.getChartStore(), own = st.dataIndexToTimestamp;   // zone future : vraies séances, sans pause ni week-end
      st.dataIndexToTimestamp = i => { const n = st.getDataList().length; return n && i >= n ? this.timeAt(i) * 1000 : own.call(st, i); };
      c.setOffsetRightDistance(this.box.clientWidth < 600 ? 40 : 90);
      if (S.scale && S.scale !== 'normal') c.overrideYAxis({ paneId: CANDLE, name: S.scale });
      c.createIndicator({ name: 'grback', id: 'grback', paneId: CANDLE }, true); this.addPane(CANDLE);
      c.subscribeAction('onCrosshairChange', x => this.crossAt(x)); c.subscribeAction('onVisibleRangeChange', () => emit('range', this));
      c.subscribeAction('onPaneDrag', () => { this.panes.forEach(p => { if (p !== CANDLE) ls.set('gr.h.' + p.slice(2), Math.round(this.size(p, 'main').height)); }); this.legend(); });
      c.setSymbol({ ticker: data.name(sym), pricePrecision: this.dg, volumePrecision: 2 }); c.setPeriod(TF[tf].p);
      c.setDataLoader(this.loader(my, sym, ticker, tf, ft));
      GR.ind.apply(this); emit('view', this);
      if (ft) data.ftPoll();
    }
    loader(my, sym, ticker, tf, ft) {
      const c = this.chart, live = t => my === this.n && t === this.turn;
      const getBars = async ({ type, timestamp, callback }) => {
        const t = type === 'init' ? ++this.turn : this.turn; if (type === 'init') { this.host.classList.toggle('wait', !!this.replay); if (this.replay) this.say('Chargement…'); }   // la suite du marché reste cachée jusqu'aux bougies de la relecture
        const give = (list, forward, backward = false) => { callback(list, { forward, backward }); if (type !== 'backward') this.more = forward; this.right = !!this.past && (type === 'forward' ? this.right : backward); this.fails = 0; this.spots.clear(); this.tracks = null; if (list.length) this.say(''); this.reach(); this.legend(); };
        try {
          if (type !== 'init' && ft && !this.replay && this.step < 3600 && c.getDataList().length > CAP) {   // trop de bougies en mémoire : la fenêtre se recentre sur ce qui est regardé
            const a = this.iAt(0), b = this.iAt(this.w()); if (b - a < CAP / 2) return this.window({ from: this.timeAt(a + .5), to: this.timeAt(b - .5) });
          }
          if (type === 'backward') {   // vers la droite, seulement dans une période passée
            if (!this.past || this.replay) return callback([], false);
            const r = await data.ftNext(ticker, tf, timestamp); if (!live(t)) return;
            if (r.live) { this.past = null; this.theme(); } give(r.list, this.more, r.more); if (r.live) emit('range', this); GR.desk.draw(this); return;
          }
          if (type === 'init' && this.replay) {   // relecture : rien après l'heure jouée
            const l = await GR.replay.start(this); if (!live(t)) return;
            if (l.list.length) give(l.list, l.more); else { callback([], false); this.say('Pas de bougies ' + tf + ' à cette date.' + (ft && this.step < 3600 ? ' Choisis 1h ou plus, ou une autre date.' : '')); }
            GR.desk.draw(this); GR.replay.ready(this); return;
          }
          if (ft && type === 'forward') { const h = await data.ftHistory(ticker, tf, timestamp); if (live(t)) give(h.list, h.more); return; }
          if (ft) {
            if (!S.key) { callback([], false); this.status('late', 'MT5 non connecté'); this.say('Ouvre les réglages (⚙) et colle ta clé MT5 pour voir tes prix FTMO.'); return; }
            if (type === 'init') this.aim();
            if (this.past) {   // période passée ouverte directement, sans charger tout ce qui la sépare d'aujourd'hui
              this.say('Chargement…'); this.theme(); const h = await data.ftHistory(ticker, tf, this.past.to * 1000); if (!live(t)) return;
              if (h.list.length) { give(h.list, h.more, true); emit('range', this); GR.desk.draw(this); return; }
              this.past = this.goal = null; this.theme(); GR.kit.toast('Pas de bougies ' + tf + ' à cette date pour ' + data.name(sym) + '.');
            }
            const load = () => { const list = data.ftCandles(ticker, tf); if (!list.length) return false; data.applyQuote(list, FT.quotes[ticker], tf); give(list, true); GR.desk.draw(this); return true; };
            if (load()) return;
            this.say(FT.readAt ? 'Pas encore de bougies pour cet actif : ajoute son symbole dans « InpSymbols » du pont MT5.' : 'En attente de MT5…');
            this.waiting = () => { if (!live(t)) { this.waiting = null; return; } if (data.digits(sym) !== this.dg) return this.build(); if (load()) this.waiting = null; };   // nombre de décimales connu au premier prix reçu
          } else {
            const list = await data.bnHistory(ticker, tf, type === 'forward' ? timestamp : 0);
            if (live(t)) give(list, list.length === 1000);
          }
        } catch (e) {
          if (!live(t)) return;
          if (type !== 'init') { setTimeout(() => { if (live(t)) { callback([], { forward: true, backward: true }); this.reach(); } }, Math.min(60000, 3000 * 2 ** this.fails++)); return; }
          setTimeout(() => { if (live(t)) getBars({ type, timestamp, callback }); }, 5000);
          this.status('late', 'Source injoignable'); this.say('Impossible de charger les prix (' + e.message + '). Nouvel essai…');
        }
      };
      return {
        getBars,
        subscribeBar: ({ callback }) => {
          if (my !== this.n || this.feed) return;
          this.feed = { sym: ticker, tf, list: () => c.getDataList(), push: b => { if (my === this.n) { callback(b); this.legend(); } }, forget: () => GR.ind.forget(c.getDataList()),
            reload: hole => {   // garde l'endroit regardé si on est remonté dans le passé
              if (my !== this.n || (hole && GR.since(this.redo || 0) < 30000)) return false;
              const a = this.iAt(0), b = this.iAt(this.w()); if (!this.goal && b < c.getDataList().length - 1) this.goal = { from: this.timeAt(a + .5), to: this.timeAt(b - .5) };
              this.redo = Date.now(); c.resetData(); return true;
            },
             status: (a, b) => { if (my === this.n) this.status(a, b); } };
          if (!ft && !this.replay) this.stop = data.bnStream(this.feed);
        },
        unsubscribeBar: () => { if (this.stop) this.stop(); this.stop = null; this.feed = null; }
      };
    }
    quote(fresh) {   // prix FTMO reçu
      if (!this.ft || this.replay) return;
      if (this.waiting) this.waiting(); else if (this.feed && !this.past) data.ftUpdate(this.feed, fresh);   // jamais de prix en direct collé à une période passée
      this.pulse(); GR.desk.draw(this);
    }
    pulse() {   // âge du dernier prix, revu chaque seconde même si plus rien n'arrive
      if (!this.ft || this.replay || !S.key || !FT.readAt || FT.error) return;
      const a = data.age(), ago = a < 120 ? Math.max(0, Math.round(a)) + ' s' : a < 7200 ? Math.round(a / 60) + ' min' : Math.round(a / 3600) + ' h';
      if (a > 90) this.status('late', 'MT5 ne répond plus depuis ' + ago); else this.status(a > 10 ? 'late' : 'live', 'FTMO · reçu il y a ' + ago);
    }
    others(k, fn) { if (S.link[k]) GR.vues.forEach(v => { if (v !== this) fn(v); }); }   // graphiques liés
    setSym(sym, alone) { if (!alone) this.others('sym', v => v.setSym(sym, true)); if (sym === this.sym) return; GR.draw.cancel(true); GR.draw.select([]); this.sym = sym; if (this === GR.vue) keep('sym', sym); this.goal = null; this.build(); }
    setTf(tf, goal, alone) { if (!TF[tf]) return; if (!alone) this.others('tf', v => v.setTf(tf, null, true)); if (tf === this.tf && !goal) return; const same = tf === this.tf, z = this.seen(); GR.draw.cancel(true); this.tf = tf; if (this === GR.vue) keep('tf', tf); this.goal = goal || (z ? { at: z } : null); if (same) this.reach(); else this.build(); }
    seen() { const n = this.list().length; if (!n || this.replay) return 0; const b = this.iAt(this.w()); return (this.past || b < n - 1) ? this.timeAt((Math.max(0, this.iAt(0)) + Math.min(n - 1, b)) / 2) : 0; }   // date au milieu de l'écran quand on est remonté dans le passé
    theme() { const c = this.chart; if (!c) return; const type = conf('type', 'candle'); this.closeOnly = type === 'line' || type === 'area'; c.setStyles(light() ? 'light' : 'dark'); c.setStyles(styles(type)); if (this.past) c.setStyles({ candle: { priceMark: { last: { show: false } } } }); this.paint(); }
    say(t) { this.msg.hidden = !t; this.msg.textContent = t; }
    status(cls, text) { if (this.state.cls === cls && this.state.text === text) return; this.state = { cls, text }; emit('status', this); this.legend(); }

    /* ---------- Volets ---------- */
    addPane(p) { this.panes.push(p); this.chart.createOverlay({ name: 'grdraw', id: 'gr_' + p, paneId: p, lock: true, points: [{ dataIndex: 0, value: 0 }], onRightClick: e => e.preventDefault() }); }
    dropPane(p) { this.panes = this.panes.filter(x => x !== p); this.chart.removeOverlay({ id: 'gr_' + p }); }
    paneId(ind) { return this.panes.includes('p_' + ind) ? 'p_' + ind : null; }
    indOf(p) { return p.slice(2); }
    dom(p) { return this.chart.getDom(p, 'main'); }
    paneAt(el) { return this.panes.find(p => { const d = this.dom(p); return d && d.contains(el); }) || null; }
    size(p, pos = 'main') { return this.chart.getSize(p, pos) || { width: 0, height: 0, top: 0 }; }
    w() { return this.size(CANDLE).width; }
    h(p) { return this.size(p).height; }
    axis(p) { return this.chart.getYAxes({ paneId: p })[0]; }
    redraw() { if (this.chart) this.chart.updatePane(1); }           // dessins seulement
    paint() { if (this.chart) this.chart.updatePane(3); }            // tout
    back() { const b = GR.draw.hasBack(this); if (b || this.hadBack) this.paint(); this.hadBack = b; }
    fmt(p) { if (p === CANDLE) return this.f; const i = this.chart.getIndicators({ paneId: p })[0], d = i ? i.precision : 2; return formats(d, 1 / 10 ** d); }
    cursor(k) { if (this.cur === k) return; this.host.classList.remove('cur-' + this.cur); this.cur = k; if (k) this.host.classList.add('cur-' + k); }
    crosshair() { const show = !(GR.draw.G.cursor === 'arrow' && !GR.draw.G.tool); if (this.chart && this.crossShown !== show) { this.crossShown = show; this.chart.setStyles({ crosshair: { show } }); } }

    /* ---------- Temps et rang des bougies ---------- */
    clock() { return this.replay ? this.replay.t : GR.db.now() / 1000; }   // maintenant, ou l'heure jouée
    list() { return this.chart ? this.chart.getDataList() : []; }
    first() { const l = this.list(); return l.length ? l[0].timestamp / 1000 : 0; }
    // Secondes cotées entre a et b : 23 h par jour, hors samedi et dimanche (heure du serveur)
    weekdays(a, b) { let s = 0; for (let t = a; t < b;) { const o = srvOffset(t), day = Math.floor((t + o) / 86400), end = Math.min(b, (day + 1) * 86400 - o), wd = (day + 4) % 7; if (wd !== 0 && wd !== 6) s += (end - t) * 23 / 24; t = Math.max(end, t + 1); } return s; }
    traded(a, first) {   // avant la première bougie chargée : bougies 1h connues, puis jours ouvrés ; rend un nombre de bougies
      const h = FT.bars[this.ticker + '@H1'] || [], h0 = h.length ? h[0][0] : first;
      let s = a < h0 ? this.weekdays(a, Math.min(h0, first)) : 0;
      for (const x of h) if (x[0] < first && x[0] + 3600 > a) s += Math.min(x[0] + 3600, first) - Math.max(x[0], a);
      return this.step === 604800 ? s * 24 / 23 / 432000 : s * (this.step >= 14400 ? 24 / 23 : 1) / this.step;   // une journée de 23 h fait 6 bougies 4h et 1 bougie jour
    }
    open(a) {   // une bougie peut-elle commencer là ? (appris des dernières séances)
      const s = this.step; if (!this.ft || s >= 604800) return true;
      const wd = d => { const k = (Math.floor(d / 86400) + 4) % 7; return k !== 0 && k !== 6; }, x = a + srvOffset(a);
      if (s >= 86400) return wd(x + 3600);
      if (!this.hours || this.hoursAt !== FT.barsAt + this.ticker) {
        const q = new Set(), sq = t => Math.floor((t + srvOffset(t)) % 86400 / 300), get = k => FT.bars[this.ticker + k] || [];   // tranches de 5 minutes de la journée du serveur
        const fill = (list, n) => list.forEach(b => { const k = sq(b[0]); for (let j = 0; j < n; j++) if (q.has(k + j)) return; for (let j = 0; j < n; j++) q.add(k + j); });
        fill(get('@M5'), 1); fill(get(''), 3); fill(get('@H1'), 12);   // la série la plus fine d'abord
        if (q.size < 72) for (let i = 12; i < 288; i++) q.add(i);
        this.hours = q; this.hoursAt = FT.barsAt + this.ticker;
      }
      for (let t = Math.floor(x / 300) * 300; t < x + s; t += 300) if (wd(t) && this.hours.has(Math.floor(t % 86400 / 300))) return true;
      return false;
    }
    next(t) {   // début de la bougie qui suivra
      const s = this.step, jump = s >= 86400 ? s + 7200 : s; let c = barStart(t + jump, this.tf, this.ft);
      for (let k = 0; !this.open(c) && k < 2000; k++) c = s < 300 ? Math.max(c + s, barStart(Math.floor(c / 300) * 300 + 300, this.tf, this.ft)) : barStart(c + jump, this.tf, this.ft);
      return c;
    }
    slots(n) {
      const l = this.list(), z = l[l.length - 1].timestamp / 1000;
      if (this.futFrom !== z) { if (this.fut[0] === z) this.fut.shift(); else this.fut = []; this.futFrom = z; }
      const f = this.fut; while (f.length < n) f.push(this.next(f.length ? f[f.length - 1] : z));
      return f;
    }
    idx(t) {   // rang de la bougie qui contient t ; dans une heure fermée, la bougie suivante
      const L = this.list(), n = L.length, s = this.step; if (!n) return 0;
      const f = L[0].timestamp / 1000, z = L[n - 1].timestamp / 1000;
      if (t < f) { if (!this.ft) return Math.floor((t - f) / s + 1e-6); let v = this.spots.get(t); if (v === undefined) { v = Math.floor(1e-6 - this.traded(t, f)); if (this.spots.size > 5000) this.spots.clear(); this.spots.set(t, v); } return v; }
      if (t >= z) {
        let k = Math.max(64, this.fut.length), F = this.slots(k); while (F[F.length - 1] + s <= t && k < 4096) F = this.slots(k *= 2);
        if (t < F[0]) return t < z + s ? n - 1 : n;
        const e = F[F.length - 1]; if (e + s <= t) return n + F.length - 1 + Math.floor((t - e) / s);
        let a = 0, b = F.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (F[m] <= t) a = m; else b = m - 1; }
        return n + a + (t >= F[a] + s ? 1 : 0);
      }
      let a = 0, b = n - 1; while (a < b) { const m = (a + b + 1) >> 1; if (L[m].timestamp / 1000 <= t) a = m; else b = m - 1; }
      return t >= L[a].timestamp / 1000 + s ? a + 1 : a;
    }
    timeAt(i) {
      const L = this.list(), n = L.length; if (!n) return 0; i = Math.round(i);
      if (i >= 0 && i < n) return L[i].timestamp / 1000;
      if (i >= n) { const k = i - n, F = this.slots(Math.min(k + 1, 4096)); return k < F.length ? F[k] : F[F.length - 1] + (k - F.length + 1) * this.step; }
      const f = this.first(); if (!this.ft) return f + i * this.step;
      let lo = f + (i * 2 - 1) * this.step - 14 * 86400, hi = f;   // inverse de traded()
      for (let k = 0; k < 45; k++) { const m = (lo + hi) / 2; if (this.traded(m, f) > -i) lo = m; else hi = m; }
      return Math.ceil(hi / 60) * 60;
    }
    fidx(t) { const i = this.idx(t), a = this.timeAt(i); return i + Math.max(0, Math.min(.999, (t - a) / this.step)); }   // position à l'intérieur de la bougie (pinceau)

    /* ---------- Pixels ---------- */
    bs() { return this.chart.getBarSpace().bar; }
    lead() { return this.list().length + this.chart.getChartStore().getLastBarRightSideDiffBarCount() - .5; }
    xi(i) { return this.w() - (this.lead() - i) * this.bs(); }
    iAt(x) { return this.lead() - (this.w() - x) / this.bs(); }
    x(t) { return this.xi(this.idx(t)); }
    xf(t) { return this.xi(this.fidx(t)); }
    y(v, p) { const a = this.axis(p || CANDLE); if (!a) return NaN; const r = a.getRange(); return (1 - (a.valueToRealValue(v, { range: r }) - r.realFrom) / r.realRange) * a.getBounding().height; }
    vAt(y, p) { return this.axis(p || CANDLE).convertFromPixel(y); }
    round(v) { return +(Math.round(v / this.tick) * this.tick).toFixed(this.dg); }
    log(p) { return p === CANDLE && this.axis(CANDLE).name === 'logarithm'; }
    zoom(k, x) { this.chart.zoomAtCoordinate(k, { x: x ?? this.w(), y: 0 }); this.goal = null; }
    show(a, b) {   // affiche les bougies de rang a à b
      const c = this.chart, n = this.list().length; if (!n) return;
      c.setBarSpace(Math.max(.5, Math.min(100, this.w() / Math.max(3, b - a + 1))));
      c.scrollByDistance((c.getChartStore().getLastBarRightSideDiffBarCount() - (b - n + 1.5)) * this.bs());
    }
    leadTo(l) { const d = this.chart.getChartStore().getLastBarRightSideDiffBarCount(); this.chart.scrollByDistance((d - (l - this.list().length + .5)) * this.bs()); }   // rang au bord droit
    edge() { const l = this.lead(), i = Math.round(l); return this.timeAt(i) + (l - i + .5) * this.step; }   // heure au bord droit
    follow(v) {   // même date au bord droit que l'autre graphique ; même largeur aussi si l'unité est la même
      if (!this.chart || !this.list().length || !v.list().length) return; const t = v.edge();
      const past = v.lead() - v.list().length + .5; if (past >= 0 && v.ft === this.ft && !v.past) {   // l'autre montre la dernière bougie : ici aussi, avec la même marge
        if (this.past) this.live();
        this.goal = null; this.leadTo(this.list().length - .5 + Math.min(past * v.bs() / v.w(), .5) * this.w() / this.bs()); return;
      }
      if (v.tf === this.tf) { const b = Math.max(.5, Math.min(100, this.w() / (v.w() / v.bs()))); if (Math.abs(b - this.bs()) > .01) this.chart.setBarSpace(b); }
      this.goal = { from: t - this.w() / this.bs() * this.step, lead: t }; this.reach();
    }
    zoomTo(a, b) { const r = [this.iAt(0), this.iAt(this.w())]; (this.zooms = this.zooms || []).push(r); this.show(a, b); }
    unzoom() { const r = (this.zooms || []).pop(); if (r) this.show(r[0] + .5, r[1] - .5); }
    live(g = null) { this.past = null; this.goal = g; this.theme(); this.chart.resetData(); }   // quitte une période passée
    latest() { this.goal = null; if (this.past) { this.live(); this.auto(true); } else this.chart.scrollToRealTime(250); }
    reset() { const c = this.chart; this.goal = null; if (this.past) this.live(); c.setBarSpace(8); c.scrollToRealTime(); this.auto(true); }
    /* goal : { from, to } en secondes. Charge l'historique jusque-là, puis cadre. */
    far() { return Math.max(10, 8 * ({ '1m': 1, '3m': 2, '5m': 3 }[this.tf] || 5)) * 86400; }   // au-delà, la période est ouverte directement
    end(g) { return g.at || g.lead || g.to || Infinity; }
    frame(g) { this.past = { g, to: Math.ceil((this.end(g) + (g.at ? .8 * this.w() / this.bs() * this.step : 0) + 86400) / 172800) * 172800 }; }   // période à charger : jusqu'un peu après la date visée
    window(g) { this.goal = g; this.frame(g); this.chart.resetData(); }
    aim() {   // avant le premier chargement : la date visée est-elle loin des bougies en direct ?
      const g = this.goal; if (!g || this.past || this.replay || this.step >= 3600 || this.end(g) === Infinity) return; const l = data.ftCandles(this.ticker, this.tf);
      if (l.length && this.end(g) < l[0].timestamp / 1000 - this.far()) this.frame(g);
    }
    reach() {
      const g = this.goal, L = this.list(), n = L.length, k = GR.ind.need(this); if (!n) return;
      if (g && g.from === undefined) g.from = g.at - this.w() / this.bs() * this.step - (this.step < 86400 ? 172800 : 0);
      if (g && this.ft && this.step < 3600 && !this.replay) {
        const to = this.end(g), z = L[n - 1].timestamp / 1000;
        if (this.past && to === Infinity) return this.live(g);
        if (!this.past || this.past.g !== g) if ((this.past && to > z + this.far()) || to < this.first() - this.far()) return this.window(g);
        if (this.past && this.right && to > z) return void setTimeout(() => { const st = this.chart && this.chart.getChartStore(); if (st) st._processDataLoad('backward'); }, 20);
      }
      const far = g && g.from < this.first();
      if (this.more && (far || (k && n < k + this.w() / this.bs()))) setTimeout(() => { const st = this.chart && this.chart.getChartStore(); if (st) st._processDataLoad('forward'); }, 20);
      if (!g || (far && this.more)) return;
      this.goal = null; if (g.lead) { this.leadTo(this.fidx(g.lead) - .5); return; }
      // Rangs lus au dernier moment : des bougies plus anciennes ont pu arriver entre-temps
      if (g.at) { setTimeout(() => { if (this.chart) { const i = this.idx(g.at), half = this.w() / this.bs() / 2; this.show(i - half + .5, i + half - .5); this.auto(true); } }, 0); return; }
      setTimeout(() => {
        if (!this.chart) return; const n = this.list().length, a = Math.max(0, this.idx(g.from)), b = g.to ? this.idx(g.to) : n - 1 + Math.max(2, Math.round((n - a) * .06)); this.show(a, b); this.auto(true);
      }, 0);
    }
    goTo(t) { if (this.ft && this.step < 3600 && t < data.HIST0 + 86400) { t = data.HIST0 + 2.5 * 86400; GR.kit.toast('Les bougies de moins d’une heure commencent le 27 novembre 2023.'); } this.goal = { at: t }; this.reach(); }   // au milieu de l'écran, même largeur de bougies
    auto(on) { const a = this.axis(CANDLE); if (on === undefined) return a.getAutoCalcTickFlag(); a.setAutoCalcTickFlag(on); this.chart.layout({ measureWidth: true, update: true, buildYAxisTick: true, forceBuildYAxisTick: true }); emit('scale'); }
    scale(name) { if (name) { keep('scale', name); this.chart.overrideYAxis({ paneId: CANDLE, name }); this.auto(true); } return this.axis(CANDLE).name; }

    /* ---------- Textes ---------- */
    when(t) { const d = t * 1000, day = part(this.tz, { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit' }, d).replace(/ (\d\d)$/, " '$1"); return this.step >= 86400 ? day : day + '  ' + part(this.tz, { hour: '2-digit', minute: '2-digit' }, d); }
    tickText(ts, tpl) { return tpl === 'YYYY' ? part(this.tz, { year: 'numeric' }, ts) : tpl === 'YYYY-MM' ? part(this.tz, { month: 'short' }, ts) : tpl === 'MM-DD' || tpl === 'YYYY-MM-DD' ? part(this.tz, { day: 'numeric' }, ts) : part(this.tz, { hour: '2-digit', minute: '2-digit' }, ts); }
    countdown(bar) {
      const L = this.list(); if (this.replay || this.past || !bar || !L.length || bar !== L[L.length - 1]) return '';
      const s = Math.floor(bar.timestamp / 1000 + this.step - GR.db.now() / 1000), p = v => String(v).padStart(2, '0'); if (s <= 0 || (this.ft && data.age() > 90)) return '';
      return s >= 86400 ? Math.floor(s / 86400) + ' j ' + p(Math.floor(s % 86400 / 3600)) + ' h' : (s >= 3600 ? p(Math.floor(s / 3600)) + ':' : '') + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60);
    }
    crossAt(c) { this.cross = c && c.x != null && c.paneId ? { x: c.x, y: c.y, pane: c.paneId } : null; this.legend(); emit('cross', this); }

    /* ---------- Légende ---------- */
    legend() { if (this.legWait) return; this.legWait = true; requestAnimationFrame(() => { this.legWait = false; if (this.chart) this.drawLegend(); }); }
    drawLegend() {
      const L = this.list(), n = L.length, f = this.f, esc = GR.esc, i = !n ? -1 : this.twin ? Math.max(0, Math.min(n - 1, this.idx(this.twin.t))) : this.cross && this.cross.pane !== 'x_axis_pane' ? Math.max(0, Math.min(n - 1, Math.round(this.iAt(this.cross.x)))) : this.past ? Math.max(0, Math.min(n - 1, Math.floor(this.iAt(this.w())))) : n - 1, b = L[i], q = L[i - 1];
      const up = b && b.close >= (this.closeOnly && q ? q.close : b.open), ch = b && q ? b.close - q.close : 0;
      const ohlc = !b ? '' : `<span class="ohlc ${up ? 'up' : 'dn'}">${[['O', b.open], ['H', b.high], ['B', b.low], ['C', b.close]].map(([k, v]) => `<i>${k}</i>${f.price(v)}`).join(' ')} <span>${f.sgn(ch, this.dg)} (${f.sgn(q ? ch / q.close * 100 : 0, 2)}${NB}%)</span></span>`;
      const row = c => {
        const t = GR.ind.IND[c.k], me = this.chart.getIndicators({ id: c.id })[0], r = me && me.result[i], dg = t.dg ?? (t.vol ? 2 : this.dg), S0 = GR.ind.cfg(c.id) || c;
        const vals = t.own ? (t.note && !c.hide ? t.note(this, S0) : '') : !r || c.hide ? '' : [...(t.hist && c.h ? [[t.hist, r[t.hist] >= 0 ? S0.h.hu : S0.h.hd]] : []), ...Object.keys(t.l).filter(k => S0.l[k].on).map(k => [k, S0.l[k].c])].map(([k, col]) => Number.isFinite(r[k]) ? `<b style="color:${col}">${f.fix(r[k], dg)}</b>` : '').join(' ');
        return `<div class="ind${c.hide ? ' off' : ''}" data-ind="${esc(c.id)}"><span class="nm" data-a="set"${t.tint ? ` style="color:${t.tint(S0)}"` : ''}>${esc(GR.ind.title(S0))}</span> <button data-a="eye" title="${c.hide ? 'Afficher' : 'Masquer'}">${GR.icon(c.hide ? 'eyeoff' : 'eye')}</button><button data-a="set" title="Réglages">${GR.icon('gear')}</button><button data-a="del" title="Supprimer">${GR.icon('x')}</button> ${vals}</div>`;
      };
      const l = GR.ind.list().filter(c => GR.ind.shown(c, this)), main = l.filter(c => GR.ind.IND[c.k].main);
      const html = `<div class="leg"><div class="ttl"><b data-a="sym">${esc(data.name(this.sym))}</b> <span class="u">${this.tf}</span> <span class="dot ${this.state.cls}" title="${esc(this.state.text)}"></span> ${ohlc}</div>${S.legOff ? '' : main.map(row).join('')}${main.length ? `<button class="fold" data-a="fold" title="${S.legOff ? 'Afficher' : 'Replier'} les indicateurs">${GR.icon(S.legOff ? 'down' : 'up')}${S.legOff ? ' ' + main.length : ''}</button>` : ''}</div>`
        + l.filter(c => !GR.ind.IND[c.k].main && this.paneId(c.id)).map(c => `<div class="leg sub" style="top:${Math.round(this.size('p_' + c.id, 'root').top) + 4}px">${row(c)}</div>`).join('');
      if (html !== this.legHtml) { this.legHtml = html; this.legs.innerHTML = html; this.legs.style.right = Math.round(this.size(CANDLE, 'yAxis').width) + 'px'; }
      const k = [this.sym, S.legOff, b ? f.price(b.close).length : 0, this.legs.clientWidth, ...main.map(c => GR.ind.title(GR.ind.cfg(c.id) || c))].join('|');   // place de la légende : les textes dessinés l'évitent
      if (k !== this.legKey) { this.legKey = k; const z = this.legs.getBoundingClientRect(), box = (q, w) => [...this.legs.querySelectorAll(q)].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => ({ x0: 0, x1: r.right - z.left + w, y0: r.top - z.top, y1: r.bottom - z.top })); this.legBox = [...box('.leg:not(.sub) .ttl .ohlc', 0), ...box('.leg:not(.sub) .nm', 70)]; this.paint(); }
    }
    /* ---------- Image ---------- */
    async picture() {
      GR.draw.select([]); this.chart.executeAction('onCrosshairChange'); this.crossAt(null); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))));
      const img = new Image(), th = GR.draw.theme(), L = this.list(), b = L[L.length - 1]; img.src = this.chart.getConvertPictureUrl(true, 'png', th.bg); await img.decode();
      const r = img.width / this.box.clientWidth, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = img.width; c.height = img.height + 34 * r; x.fillStyle = th.bg; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 34 * r);
      x.scale(r, r); x.fillStyle = th.fg; x.textBaseline = 'middle'; x.font = '600 14px ' + GR.draw.FONT; const t = data.name(this.sym) + ' · ' + this.tf; x.fillText(t, 10, 18); const w = x.measureText(t).width; x.font = '12px ' + GR.draw.FONT;
      if (b) x.fillText(`O ${this.f.price(b.open)}  H ${this.f.price(b.high)}  B ${this.f.price(b.low)}  C ${this.f.price(b.close)}    ${part('Europe/Paris', { dateStyle: 'medium', timeStyle: 'short' }, this.clock() * 1000)}`, 22 + w, 18);
      return new Promise(res => c.toBlob(res, 'image/png'));
    }
    destroy() { this.n++; this.off.abort(); if (this.stop) this.stop(); klinecharts.dispose(this.box); this.chart = null; GR.vues.splice(GR.vues.indexOf(this), 1); this.host.remove(); }
  }

  GR.setActive = vue => { GR.pilot = vue; if (GR.vue === vue) return; GR.vue = vue; keep('sym', vue.sym); keep('tf', vue.tf); emit('view', vue); };
  on('quotes', fresh => GR.vues.forEach(v => v.quote(fresh)));
  on('quotes-error', m => GR.vues.forEach(v => { if (v.ft) v.status('late', 'Erreur : ' + m); }));
  setInterval(() => GR.vues.forEach(v => v.pulse()), 1000);
  on('key', () => { if (GR.replay.on) GR.replay.stop(true); data.reset(); GR.desk.reset(); GR.db.reset(); GR.vues.forEach(v => v.build()); });
  on('rows', ids => { if (ids.includes('s:look') || ids.includes('s:type') || ids.includes('s:theme')) { GR.applyTheme(); GR.vues.forEach(v => { v.theme(); v.legend(); }); } });
  GR.applyTheme = () => { document.documentElement.dataset.theme = conf('theme', 'dark') === 'light' ? 'light' : 'dark'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = light() ? '#ffffff' : '#161a21'; };
  GR.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  Object.assign(GR, { Vue, look, LOOK, formats, part, plural });
})();
