/* Desk US · Règle A : suivi en direct (Desk Key), journal des setups, suivi du test et règles.
   26/12/2026 : changer de compte (financé, démo, prochain compte) dans la barre du haut ; règles et nom enregistrés par compte ; Or 5R (Desk Key 1.21).
   25/12/2026 : compte principal épinglé (compte financé), versements, mois par mois, jour par jour, alerte « deux ordinateurs ».
   1.09 : or (XAUUSD) avec second trade, feu rouge des indices (journal, aujourd'hui, mon compte, suivi).
   1.10 : Desk Key aligne l'exécution sur le graphique (spread) ; règles mises à jour.
   1.16 : FTSE (UK100) ; un actif peut avoir son propre objectif (rules.tpFixe : le FTSE est compté à 2R, les autres à l'objectif choisi).
   1.20 : seconde stratégie de l'or (XAUUSD3, rules.mode = 'o3'), second graphique de l'or ; objectif 5R depuis Desk Key 1.21 (3R avant).
   1.17 : FTSE matin (UK100M, London reversal) : objectif « liquidité externe » (rules.tpRef = 'liq'), range asiatique au lieu du pré-marché.
   1.18 : durée de chaque trade dans le journal (data.out : heure de sortie par objectif, envoyée par Desk Key 1.18 ou recalculée sur l'historique M1).
   Onglet Risque (assets/risque.js) : plan de risque choisi, réussite du challenge, mois par actif.
   Onglet Simulateur (assets/sim.js) : challenge FTMO à plusieurs comptes et compte propre, sur les 3 ans de résultats.
   Les actifs (profils) sont lus dans la base : ajouter un actif validé en backtest suffit pour qu'il apparaisse partout. */
(function () {
  'use strict';

  /* ================= Outils ================= */
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* rien */ } }
  };
  const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : NaN; };
  const fmtN = (v, d = 2) => isFinite(v) ? Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
  const fmtP = v => isFinite(v) ? Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
  const fmtR = v => isFinite(v) ? (v > 0 ? '+' : '') + fmtN(v, 2) + ' R' : '—';
  let CUR = store.get('td.cur', 'USD');
  const fmtM = v => isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('fr-FR') + ' ' + (CUR === 'EUR' ? '€' : CUR === 'USD' ? '$' : CUR) : '—';
  const fmtE = v => isFinite(v) ? Math.round(v).toLocaleString('fr-FR') + ' ' + (CUR === 'EUR' ? '€' : CUR === 'USD' ? '$' : CUR) : '—';
  const pct = v => isFinite(v) ? Math.round(v * 100) + ' %' : '—';
  const cls = v => v > 0 ? 'bull' : v < 0 ? 'bear' : '';
  const dur = ms => {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s + ' s';
    const m = Math.floor(s / 60); if (m < 60) return m + ' min';
    const h = Math.floor(m / 60); return h + ' h ' + String(m % 60).padStart(2, '0');
  };

  /* ================= Fuseaux horaires ================= */
  const TZP = 'Europe/Paris', TZN = 'America/New_York';
  const fmtCache = {};
  function partsIn(tz, d) {
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' }));
    const o = {}; for (const p of f.formatToParts(d)) o[p.type] = p.value;
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) };
  }
  function zoned(tz, y, m, d, h, mi) {
    const guess = Date.UTC(y, m - 1, d, h, mi);
    const p = partsIn(tz, new Date(guess));
    const off = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - guess;
    return new Date(guess - off);
  }
  const pad = n => String(n).padStart(2, '0');
  const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const hmIn = (tz, t) => { const p = partsIn(tz, t instanceof Date ? t : new Date(t * 1000)); return pad(p.h) + ':' + pad(p.mi); };
  const hmP = t => hmIn(TZP, t);
  const nyToday = () => { const p = partsIn(TZN, new Date()); return { y: p.y, m: p.m, d: p.d, wd: p.wd, str: ymd(p.y, p.m, p.d) }; };
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const dateFr = s => { const [y, m, d] = s.split('-').map(Number); return JOURS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + ' ' + pad(d) + '/' + pad(m); };
  function sessionTimes(y, m, d) {
    const T = (h, mi) => zoned(TZN, y, m, d, h, mi);
    return { pre: T(8, 0), open: T(9, 30), j950: T(9, 50), e10: T(10, 0), e11: T(11, 0), e12: T(12, 0), exit: T(13, 0) };
  }

  /* ================= Préférences ================= */
  const DEF = { tp: 3, risk: 1000, includeHist: false, ftmo: { phase: 'challenge', daily: 5, max: 10, target: 10, init: 0 } };
  const PREF = Object.assign({}, DEF, store.get('dk.pref', {}));
  PREF.ftmo = Object.assign({}, DEF.ftmo, PREF.ftmo || {});
  const savePref = () => store.set('dk.pref', PREF);
  const tpKey = () => String(PREF.tp);
  // objectif d'un actif : le sien s'il est fixé par le profil (FTSE 2R), sinon celui choisi dans Réglages
  const tpOfProfile = id => { const p = (PROFILES || []).find(x => x.id === id); if (p && p.rules && p.rules.tpFixe && p.rules.tpRef === 'liq') return 'liq'; return p && p.rules && p.rules.tpFixe && Number(p.rules.tpRef) > 0 ? Number(p.rules.tpRef) : PREF.tp; };
  // setup d'or envoyé par Desk Key 1.20 (objectif 3R) : compté à 3R, pas à 5R
  const tpFor = d => { const tp = tpOfProfile(d && d.profile); return tp === 5 && d && (d.res || d.tp) && !(d.res && d.res['5'] != null) && !(d.tp && d.tp['5'] != null) ? 3 : tp; };
  const tpKeyOf = tp => tp === 2.5 ? '25' : String(tp);
  const tpName = tp => tp === 'liq' ? 'liquidité' : `${tp}R`;   // FTSE matin : objectif = liquidité externe
  const isLR = p => !!(p && p.rules && p.rules.mode === 'lr');
  const isO3 = p => !!(p && p.rules && p.rules.mode === 'o3');   // seconde stratégie de l'or (second graphique)
  const nomO3 = p => `Or ${(p && p.rules && p.rules.tpRef) || 5}R`;
  const pasInstalle = p => isO3(p) && !SETUPS.some(x => x.profile === p.id);   // jamais reçu : second graphique de l'or pas encore posé, pas d'alerte
  const nomCourt = p => ({ UK100: 'FTSE', UK100M: 'FTSE matin', XAUUSD: 'Or', XAUUSD3: nomO3(p) })[p.id] || p.id;
  const tpLabel = () => { const f = (PROFILES || []).filter(p => p.rules && p.rules.tpFixe && !(isO3(p) && PREF.tp === p.rules.tpRef)); return `${PREF.tp}R` + (f.length ? ` (${f.map(p => isO3(p) ? nomO3(p) : p.id + ' ' + tpName(p.rules.tpRef)).join(', ')})` : ''); };

  /* ================= Service (Supabase) ================= */
  const SB_URL = 'https://xakrdapoxthvvqpyjuji.supabase.co';
  const SB_KEY = 'sb_publishable_Hzn2bTrae-TflG_HCzLVWg_QYF4l0ec'; // clé publique par conception
  async function rpc(fn, args) {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify(args || {}) });
    const txt = await r.text();
    let body = null; try { body = txt ? JSON.parse(txt) : null; } catch (e) { /* texte brut */ }
    if (!r.ok) throw new Error((body && (body.message || body.hint)) || ('HTTP ' + r.status));
    return body;
  }
  const hex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  const sha256 = async txt => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)));

  const LIVE = { key: store.get('td.mt5key', ''), data: null, trades: [], readAt: 0, err: '', n: 0, busy: false };
  let PROFILES = store.get('dk.profiles', []);   // profils tradables
  let COMBINED = store.get('dk.combined', null); // attentes pour l'ensemble
  let SETUPS = [];                                // [{profile, date, data, at}]
  let SETUPS_AT = 0;
  let HIST = null, HIST_BUSY = false, HIST_MERGED = null, HIST_AT = 0, openRow = null;   // journal au-delà de 400 jours
  const TESTS = new Map();                        // robot or en test (profil XAUPB) : jamais mélangé aux actifs tradés
  const isTest = x => x.profile === 'XAUPB';
  const robotIds = () => { const s = new Set(); TESTS.forEach(x => (Array.isArray(x.data.trades) ? x.data.trades : []).forEach(t => { if (t.reel) s.add(String(t.reel.id)); })); return s; };
  const showOrTest = () => { if (active('ortest') && window.DeskOrTest) window.DeskOrTest.show([...TESTS.values()], { key: LIVE.key, risk: PREF.risk, loaded: SINCE.setups > 0, err: LIVE.err }); };
  const splitTests = rows => rows.filter(x => { if (isTest(x)) TESTS.set(x.date, x); return !isTest(x); });
  // lectures incrémentales : on ne télécharge que ce qui a changé (quota de transfert Supabase)
  const SINCE = { key: '', setups: 0, trades: 0, full: 0 };
  function sinceFor(key) { if (SINCE.key !== key || Date.now() - SINCE.full > 30 * 60 * 1000) { SINCE.key = key; SINCE.setups = 0; SINCE.trades = 0; SINCE.full = Date.now(); } }
  let EVENTS = [];

  /* Compte suivi : celui choisi dans la barre du haut, sinon le principal (base : desk_accounts.main).
     Chaque compte garde ses trades, ses setups pris, ses règles et son nom ; un autre ordinateur peut envoyer un autre compte en même temps.
     MAIN = {login, main, account, positions, meta:{label,phase,init,start,daily,max,target}, days:[{date,start,bal,eq,min,max}], updated_at} */
  let MAIN = null, OTHER = null, MAIN_ERR = '';   // OTHER : autre compte envoyé par MT5, ou « 0 » si MT5 n'est pas connecté au courtier
  let COMPTES = store.get('dk.comptes', []), CHOIX = String(store.get('dk.compte', '') || ''), GEN = 0;   // CHOIX : numéro du compte suivi (vide = principal) ; GEN : change à chaque changement de compte
  const VUS = { pont: new Map(), auto: new Map() };   // versions vues : deux versions à la fois = deux ordinateurs
  const TYPES = { funded: ['Financé', 'var(--bull)'], challenge: ['Challenge', 'var(--accent)'], verification: ['Vérification', 'var(--accent)'], demo: ['Démo', 'var(--info)'], perso: ['Personnel', 'var(--asia)'] };
  const REGLES = { challenge: { daily: 5, max: 10, target: 10 }, verification: { daily: 5, max: 10, target: 5 }, funded: { daily: 5, max: 10, target: 0 }, demo: { daily: 5, max: 10, target: 0 }, perso: { daily: 0, max: 0, target: 0 } };
  const court = v => v >= 1000 ? Math.round(v / 1000) + 'K' : String(Math.round(v));
  const nomCompte = c => {
    if (!c) return '';
    const m = c.meta || {}, i = num(m.init) || num(c.init) || num(c.account && c.account.init);
    return m.label || (TYPES[m.phase] ? TYPES[m.phase][0] + (i > 0 ? ' ' + court(i) : '') : 'Compte') + (TYPES[m.phase] && m.phase === 'funded' ? '' : ' …' + String(c.login).slice(-3));
  };
  const typeCompte = c => TYPES[c && c.meta && c.meta.phase] || ['À préciser', 'var(--range)'];
  // règles du compte suivi : celles de sa fiche, sinon celles de son type, sinon celles de cet appareil
  function regles() {
    const m = (MAIN && MAIN.meta) || {};
    if (!TYPES[m.phase]) return MAIN && !MAIN.main ? Object.assign({ phase: 'demo', init: 0 }, REGLES.demo) : PREF.ftmo;
    const R = Object.assign({ phase: m.phase, init: num(m.init) || 0 }, REGLES[m.phase]);
    ['daily', 'max', 'target'].forEach(k => { if (m[k] != null && num(m[k]) >= 0) R[k] = num(m[k]); });
    return R;
  }
  const isFunded = () => !!(MAIN && MAIN.meta && MAIN.meta.phase === 'funded');
  const parisDate = t => { const p = partsIn(TZP, new Date(t * 1000)); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
  async function loadMain(light) {
    const g = GEN;
    try {
      const arg = { p_key: LIVE.key };
      if (CHOIX) arg.p_login = CHOIX;
      if (light) arg.p_light = true;
      const r = await rpc('desk_account_read', arg);
      if (g !== GEN) return;
      MAIN_ERR = '';
      if (r && Array.isArray(r.accounts)) { COMPTES = r.accounts; store.set('dk.comptes', COMPTES); }
      if (!r || !r.login) { if (CHOIX && r) { choisirCompte(''); } return; }
      MAIN = Object.assign(light && MAIN && MAIN.login === r.login ? { days: MAIN.days } : {}, r);
      MAIN.main = r.main !== false;   // base sans la fonction « plusieurs comptes » : c'est forcément le principal
      if (MAIN.main) store.set('dk.main', r.login);
      renderComptes();
    } catch (e) { if (g === GEN) MAIN_ERR = e.message || 'erreur'; }
  }
  // changer de compte : rien de l'ancien compte ne doit rester à l'écran
  function choisirCompte(login) {
    const c = COMPTES.find(x => x.login === login);
    CHOIX = c && c.main ? '' : String(login || ''); store.set('dk.compte', CHOIX);
    GEN++; MAIN = null; OTHER = null; MAIN_ERR = ''; SETUPS = []; SETUPS_AT = 0; HIST = null; HIST_MERGED = null; HIST_BUSY = false; openRow = null;
    VUS.auto.clear(); VUS.pont.clear(); SINCE.key = ''; LIVE.busy = false;
    if (LIVE.data) Object.assign(LIVE.data, { account: null, positions: [], updated_at: 0 });
    renderComptes(); renderAll(); poll(true);
  }
  function renderComptes() {
    const box = $('#compteBox'), sel = $('#compteSel');
    box.hidden = !LIVE.key || !COMPTES.length;
    if (box.hidden) { document.body.classList.remove('autre-compte'); return; }
    const cur = CHOIX || (COMPTES.find(c => c.main) || {}).login || '', c = COMPTES.find(x => x.login === cur) || (MAIN && MAIN.login === cur ? MAIN : null);
    const html = COMPTES.map(x => `<option value="${esc(x.login)}">${esc(nomCompte(x))}${x.main ? ' ★' : ''}</option>`).join('') + '<option value="_gerer">Gérer les comptes…</option>';
    if (sel.dataset.h !== html) { sel.innerHTML = html; sel.dataset.h = html; }
    sel.value = cur;
    box.style.setProperty('--cc', typeCompte(c)[1]);
    const nt = typeCompte(c)[0]; $('#compteType').textContent = nomCompte(c).startsWith(nt) ? '' : nt;
    document.body.classList.toggle('autre-compte', !!(c && !c.main));
  }
  $('#compteSel').addEventListener('change', e => { const v = e.target.value; if (v === '_gerer') { renderComptes(); showTab('reglages'); $('#comptesCard').scrollIntoView({ block: 'start' }); return; } choisirCompte(v); });
  document.addEventListener('click', ev => { const g = ev.target.closest('[data-compte]'); if (g) choisirCompte(g.dataset.compte); });
  const vu = (map, k) => { if (k) map.set(k, Date.now()); map.forEach((t, x) => { if (Date.now() - t > 10 * 60 * 1000) map.delete(x); }); return map.size; };
  // Desk Key en AUTO dans deux versions sur le même actif : deux ordinateurs peuvent placer le même trade
  function noterAuto(rows) {
    const t = nyToday().str;
    rows.forEach(x => { if (x.date === t && x.data && x.data.auto && x.data.v && x.at && Date.now() / 1000 - x.at < 600) vu(VUS.auto, x.profile + '|' + x.data.v); });
  }
  const autoDoubles = () => { vu(VUS.auto); const m = {}; VUS.auto.forEach((t, k) => { const [p, v] = k.split('|'); (m[p] = m[p] || []).push(v); }); return [...new Set(Object.values(m).filter(v => v.length > 1).flat())].sort(); };

  function liveAge() { const d = LIVE.data; if (!d || !d.updated_at) return Infinity; return (d.now - d.updated_at) + (Date.now() - LIVE.readAt) / 1000; }
  const liveAgeOf = d => d && d.updated_at ? d.now - d.updated_at : Infinity;
  const liveOn = () => liveAge() < 30;
  const account = () => (LIVE.data && LIVE.data.account) || null;
  // trades clôturés du compte MT5 connecté (Bridge 1.07 et plus) : un ancien compte (démo, challenge raté) ne se mélange pas au compte en cours
  const accTrades = () => { const a = account(), lg = a && a.login ? String(a.login) : ''; return LIVE.trades.map(r => r.data).filter(t => t && (!lg || String(t.acc) === lg)); };
  const quoteFor = p => { const q = LIVE.data && LIVE.data.quotes; if (!q) return null; for (const s of p.symbols || []) if (q[s]) return q[s]; return null; };
  const profileForSym = sym => PROFILES.find(p => (p.symbols || []).some(s => s.toLowerCase() === String(sym).toLowerCase())) || null;
  const pColor = p => (p.rules && p.rules.color) || 'var(--accent)';
  const hasGold = () => PROFILES.some(p => p.rules && p.rules.entryEnd === '12:00');

  /* ================= Onglets ================= */
  function showTab(name) {
    $$('nav.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name ? 'true' : 'false'));
    $$('section.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + name));
    store.set('dk.tab', name);
    renderAll();
  }
  $$('nav.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.addEventListener('click', ev => { const g = ev.target.closest('[data-goto]'); if (g) showTab(g.dataset.goto); });
  const active = name => $('#tab-' + name).classList.contains('active');

  /* ================= Horloges et séance ================= */
  function sessionPhase(now) {
    const t = nyToday();
    if (t.wd === 0 || t.wd === 6) return { cls: 'off', label: 'Marché fermé (week-end)', phase: 'off' };
    const S = sessionTimes(t.y, t.m, t.d);
    if (now < S.pre) return { cls: 'off', label: 'Avant le pré-marché · ' + hmP(S.pre) + ' Paris', phase: 'before', next: S.pre };
    if (now < S.open) return { cls: 'warn', label: 'Pré-marché (liquidité) · ouverture ' + hmP(S.open), phase: 'pre', next: S.open };
    if (now < S.e10) return { cls: 'warn', label: 'Ouverture : Judas possible · entrées à ' + hmP(S.e10), phase: 'open', next: S.e10 };
    if (now < S.e11) return { cls: 'live', label: 'Fenêtre d\'entrée ouverte · jusqu\'à ' + hmP(S.e11) + (hasGold() ? ' (or : ' + hmP(S.e12) + ')' : ''), phase: 'entry', next: S.e11 };
    if (hasGold() && now < S.e12) return { cls: 'live', label: 'Entrées de l\'or jusqu\'à ' + hmP(S.e12) + ' · gestion des indices', phase: 'entry', next: S.e12 };
    if (now < S.exit) return { cls: 'warn', label: 'Gestion · sortie à ' + hmP(S.exit), phase: 'manage', next: S.exit };
    return { cls: 'off', label: 'Séance terminée', phase: 'done' };
  }
  function setPill(el, c, text) { el.className = 'pill ' + c; el.lastElementChild.textContent = text; }
  function tickClock() {
    const now = new Date();
    $('#clkParis').textContent = partsIn(TZP, now).h.toString().padStart(2, '0') + ':' + pad(partsIn(TZP, now).mi) + ':' + pad(partsIn(TZP, now).s);
    $('#clkNY').textContent = hmIn(TZN, now);
    const ph = sessionPhase(now);
    setPill($('#pillSession'), ph.cls, ph.label + (ph.next ? ' (' + dur(ph.next - now) + ')' : ''));
  }

  /* ================= Libellés des étapes ================= */
  const ETAT = {
    avant: ['off', 'Avant l\'ouverture'], pas_de_trade: ['off', 'Pas de trade aujourd\'hui'], judas: ['off', 'Attente du Judas'],
    cassure: ['warn', 'Judas fait · attente de la cassure'], pret: ['live', 'Setup prêt · ordre limite au 50 %'],
    rempli: ['info', 'Entrée touchée'], ignore: ['off', 'Touché avant le début des entrées · pas de trade'],
    expire: ['off', 'Pas de remplissage dans la fenêtre'], pas_de_setup: ['off', 'Pas de setup']
  };
  const etatOf = d => d.mode === 'o3' && d.etat === 'pret' ? [ETAT.pret[0], 'Trade en place · entrée au 50 %'] : ETAT[d.etat] || ['off', d.etat || '—'];
  const sens = v => v > 0 ? '<span class="tag bull">haussière</span>' : v < 0 ? '<span class="tag bear">baissière</span>' : '<span class="tag range">neutre</span>';
  const dirTag = v => v > 0 ? '<span class="tag bull">Achat</span>' : v < 0 ? '<span class="tag bear">Vente</span>' : '<span class="tag range">—</span>';
  // résultat de la règle au TP choisi ; or : trade 1 avec son stop remonté + second trade (s'il a été rempli)
  const s2Filled = d => !!(d && d.s2 && d.s2.etat === 'rempli' && isFinite(num(d.s2.r)) && isFinite(num(d.s2.t1)));
  const resOf = d => {
    if (!d || !d.res) return NaN;
    const tp = tpFor(d);
    if (s2Filled(d) && num(d.s2.tpR || 3) === tp) return num(d.s2.t1) + num(d.s2.r);
    return num(d.res[String(tp)]);
  };
  // feu rouge des indices (Desk Key 1.09) : somme des 10 setups précédents à 3R
  const feuOf = d => d && d.feu ? { rouge: d.feu.c === 'rouge', s: num(d.feu.s), n: num(d.feu.n), on: d.feu.on !== false } : null;
  const sousRouge = d => { const f = feuOf(d); return !!(f && f.rouge); };
  const bloqueRouge = d => { const f = feuOf(d); return !!(f && f.rouge && f.on); };
  function feuTag(d, long) {
    const f = feuOf(d);
    if (!f) return long ? '' : '<span class="muted">—</span>';
    const t = `10 setups précédents : ${fmtR(f.s)}${f.n < 10 ? ' (' + f.n + ' seulement)' : ''}`;
    if (f.rouge) return `<span class="tag bear" style="white-space:nowrap" title="${esc(t)}">● Rouge</span>` + (long ? ` <small class="muted">${esc(t)} · ${f.on ? 'pas de trade, la règle est suivie à blanc' : 'feu désactivé dans Desk Key (prévenir seulement)'}</small>` : '');
    return `<span class="tag bull" style="white-space:nowrap" title="${esc(t)}">● Vert</span>` + (long ? ` <small class="muted">${esc(t)}</small>` : '');
  }
  // second trade de l'or : texte de l'étape
  function s2Text(d) {
    const s = d && d.s2; if (!s) return '';
    const lv = s.e ? `limite <span class="mono">${fmtP(s.e)}</span> · SL <span class="mono">${fmtP(s.sl)}</span> · TP <span class="mono">${fmtP(s.tp)}</span> (${fmtN(num(s.rr), 1)}R)` : '';
    if (s.etat === 'impulsion') return 'attente d\'une impulsion au-delà de la jambe du trade 1';
    if (s.etat === 'repli') return 'impulsion faite · attente d\'un repli au-dessus du stop 1';
    if (s.etat === 'cassure') return `repli à <span class="mono">${fmtP(s.pl)}</span> · attente d'une clôture au-delà de <span class="mono">${fmtP(s.sh)}</span>`;
    if (s.etat === 'pret') return 'prêt · ' + lv + ' · rempli avant la fin de la fenêtre · au remplissage, le stop du trade 1 passe à <span class="mono">' + fmtP(s.sl) + '</span>';
    if (s.etat === 'rempli') return `rempli à ${hmP(s.fill)} · ${lv} · second trade <b class="${cls(num(s.r))}">${fmtR(num(s.r))}</b> · trade 1 avec stop remonté <b class="${cls(num(s.t1))}">${fmtR(num(s.t1))}</b>${s.fini ? '' : ' (en cours)'}`;
    return esc(s.info || 'pas de second trade');
  }
  function realOf(d, key) {
    key = key || 'pris';
    if (!d || !d[key]) return null;
    const row = LIVE.trades.find(t => t.data && String(t.data.id) === String(d[key].id));
    if (!row) return { open: true };
    const t = row.data, risk = t.sl > 0 ? Math.abs(t.pi - t.sl) : 0;
    return { r: risk > 0 ? (t.px - t.pi) * t.dir / risk : NaN, net: t.net, vol: t.vol, pi: t.pi, px: t.px, acc: t.acc };
  }
  // trades réels du jour : trade 1, plus le second trade de l'or
  function realAll(d) {
    const a = realOf(d), b = realOf(d, 'pris2');
    if (!a && !b) return null;
    if ((a && a.open) || (b && b.open)) return { open: true };
    const xs = [a, b].filter(Boolean);
    return { r: xs.reduce((x, y) => x + (isFinite(y.r) ? y.r : 0), 0), net: xs.reduce((x, y) => x + (y.net || 0), 0), vol: xs[0].vol, pi: xs[0].pi, px: xs[0].px, acc: xs[0].acc, n: xs.length, t2: b };
  }
  // délai entre la cassure (clôture M1) et la touche du 50 %, en minutes
  const delayOf = d => d && d.mss && d.mss.t && d.fill ? Math.round((d.fill - d.mss.t) / 60) : NaN;
  const delayCell = d => { const m = delayOf(d); return isFinite(m) ? (m > 20 ? `<span class="tag D" title="touché plus de 20 min après la cassure">${m} min</span>` : `<span class="mono">${m} min</span>`) : '—'; };
  // durée du trade (Desk Key 1.18 ou recalculée sur l'historique) : de l'entrée à la sortie, à l'objectif retenu ; or avec second trade : jusqu'à la sortie du dernier des deux
  const outOf = d => {
    if (!d || !d.out || !d.fill) return NaN;
    const tp = tpFor(d);
    if (s2Filled(d) && num(d.s2.tpR || 3) === tp) { const a = num(d.out.t1), b = num(d.out.s2); return isFinite(a) && isFinite(b) ? Math.max(a, b) : NaN; }
    return num(d.out[String(tp)]);
  };
  const durOf = d => { const x = outOf(d); return isFinite(x) ? Math.max(0, Math.round((x - d.fill) / 60)) : NaN; };
  const fmtDur = m => !isFinite(m) ? '—' : m < 1 ? '< 1 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + pad(m % 60);
  // comment le trade est sorti : objectif, stop ou heure de fin de la règle
  const exitKind = d => {
    const tp = tpFor(d), r = num(d.res && d.res[String(tp)]);
    if (s2Filled(d) && num(d.s2.tpR || 3) === tp) return '';
    if (r === -1) return 'stop';
    if (tp === 'liq') return d.lr && Math.abs(r - num(d.lr.tgtR)) < 0.03 ? 'liquidité' : 'heure';
    return Math.abs(r - num(tp)) < 0.01 ? 'TP' : 'heure';
  };
  const durCell = d => {
    const m = durOf(d); if (!isFinite(m)) return d.etat === 'rempli' && !d.fini ? '<span class="muted">en cours</span>' : '—';
    const k = exitKind(d), x = outOf(d);
    return `<span class="mono" title="sortie à ${hmP(x)} Paris${k ? ' (' + (k === 'heure' ? 'heure de fin de la règle' : k) + ')' : ''}">${fmtDur(m)}</span>${k ? ` <small class="${k === 'stop' ? 'r-neg' : k === 'heure' ? 'muted' : 'r-pos'}">${k === 'heure' ? 'fin' : k}</small>` : ''}`;
  };
  const takenIds = () => { const m = new Map(); SETUPS.forEach(s => { if (s.data.pris) m.set(String(s.data.pris.id), s); if (s.data.pris2) m.set(String(s.data.pris2.id), s); }); return m; };
  const todaySetup = p => SETUPS.find(s => s.profile === p.id && s.date === nyToday().str);

  /* ================= Aujourd'hui ================= */
  function renderSession() {
    const now = new Date(), t = nyToday(), S = sessionTimes(t.y, t.m, t.d), ph = sessionPhase(now);
    const a = S.pre.getTime(), b = S.exit.getTime(), X = v => Math.max(0, Math.min(100, (v - a) / (b - a) * 100));
    const seg = (from, to, c, label) => `<div class="sbar-seg" style="left:${X(from)}%;width:${X(to) - X(from)}%;background:${c}" title="${esc(label)}"><span>${esc(label)}</span></div>`;
    const mark = (at, label) => `<div class="sbar-mark" style="left:${X(at)}%"><span>${esc(label)}</span></div>`;
    const nowPos = now >= S.pre && now <= S.exit ? `<div class="sbar-now" style="left:${X(now)}%"></div>` : '';
    $('#sessionCard').innerHTML = `
      <h2>Séance du ${dateFr(t.str)} (heure de Paris)<span class="spacer"></span><span class="tag ${ph.cls === 'live' ? 'bull' : 'range'}">${esc(ph.label)}</span></h2>
      <div class="sbar">${seg(S.pre, S.open, 'rgba(124,108,240,.35)', 'Pré-marché ' + hmP(S.pre) + '–' + hmP(S.open))}
        ${seg(S.open, S.e10, 'rgba(229,83,75,.22)', 'Judas')}
        ${seg(S.e10, S.e11, 'rgba(63,182,139,.35)', 'Entrées ' + hmP(S.e10) + '–' + hmP(S.e11))}
        ${seg(S.e11, S.exit, 'rgba(228,162,74,.22)', 'Gestion jusqu\'à ' + hmP(S.exit))}
        ${mark(S.j950, '9:50 NY (' + hmP(S.j950) + ')')}${hasGold() ? mark(S.e12, 'Or : fin des entrées ' + hmP(S.e12)) : ''}${nowPos}</div>
      <p class="hint">Règle commune : un sens par jour (tendance du profil), Judas sur le haut ou le bas du pré-marché, cassure M1, ordre limite au 50 % rempli entre ${hmP(S.e10)} et ${hmP(S.e11)} (${hmP(S.e12)} pour l'or), sortie ${hmP(S.exit)}. Si le 50 % est touché avant ${hmP(S.e10)}, pas de trade ce jour-là. Le repère 9:50 NY ne concerne que les profils avec « Judas après 9:50 ». US100 et SP500 : pas de trade sous feu rouge (10 derniers setups négatifs). Or : second trade possible jusqu'à ${hmP(S.e12)}, avec le stop du trade 1 remonté.${PROFILES.some(isLR) ? " FTSE matin (London reversal, second graphique UK100) : range asiatique 0:00 – 6:00, entrée au marché sur cassure nette entre 8:00 et 12:00, objectif l'autre côté du range, sortie 17:30 (heure de Paris)." : ''}</p>`;
  }

  function stepRow(ok, title, body) {
    return `<div class="step ${ok === true ? 'ok' : ok === false ? 'ko' : ''}"><b>${ok === true ? '✓' : ok === false ? '✕' : '·'}</b><div><span>${title}</span>${body ? `<small>${body}</small>` : ''}</div></div>`;
  }
  // 1.17 FTSE matin (London reversal) : range asiatique 0:00 – 6:00 Paris, prise d'un côté, cassure nette, entrée au marché, objectif = l'autre côté du range
  function profileCardLR(p, d, head, r) {
    const steps = [];
    if (d.pre) steps.push(stepRow(true, 'Range asiatique (0:00 – 6:00)', `haut <span class="mono">${fmtP(d.pre.hi)}</span> · bas <span class="mono">${fmtP(d.pre.lo)}</span>`));
    else steps.push(stepRow(null, 'Range asiatique (0:00 – 6:00)', d.info ? esc(d.info) : 'en cours'));
    steps.push(d.judas ? stepRow(true, 'Prise de liquidité', `à ${hmP(d.judas.t)} · ${d.dir < 0 ? 'haut' : 'bas'} du range · extrême <span class="mono">${fmtP(d.judas.ext)}</span>`)
      : stepRow(null, 'Prise de liquidité', 'à partir de 8:00 Paris, le prix dépasse le haut ou le bas du range'));
    if (d.mss) steps.push(stepRow(true, 'Cassure nette M1', `à ${hmP(d.mss.t)} · niveau <span class="mono">${fmtP(d.mss.niveau)}</span> · +${fmtN(d.mss.pts, 1)} pts${d.lr ? ` (${Math.round(num(d.lr.nette) * 100)} % de la jambe)` : ''}`));
    else if (d.etat === 'pas_de_trade' && d.info) steps.push(stepRow(false, 'Cassure nette M1', esc(d.info)));
    else steps.push(stepRow(null, 'Cassure nette M1', `clôture au-delà du dernier creux / sommet d'au moins ${Math.round((r.netteMin || 0.1) * 100)} % de la jambe, avant 12:00 Paris`));
    if (d.entry) {
      const tp = d.tp ? d.tp[String(tpFor(d))] : NaN;
      steps.push(stepRow(d.etat === 'rempli' ? true : null, `${d.dir > 0 ? 'Achat' : 'Vente'} au marché`,
        `entrée <span class="mono">${fmtP(d.entry)}</span> · SL <span class="mono">${fmtP(d.sl)}</span> · TP ${tpName(tpFor(d))} <span class="mono">${fmtP(tp)}</span>${d.lr ? ` (${fmtN(d.lr.tgtR, 1)}R)` : ''} · risque ${fmtN(d.risk, 1)} ${esc(r.unit || 'pts')}${d.lot ? ` · lot <b>${fmtN(d.lot, 2)}</b>` : ''} · sortie 17:30 Paris`));
    }
    let foot = '';
    const real = realAll(d);
    if (d.pris) foot += `<span class="tag mt5">Trade pris</span> ${real && !real.open ? `réel ${fmtR(real.r)} · ${fmtM(real.net)}` : 'en cours'}`;
    if (d.etat === 'rempli') foot += ` <span class="muted">Résultat de la règle (${tpName(tpFor(d))}) : <b class="${cls(resOf(d))}">${fmtR(resOf(d))}</b>${d.fini ? '' : ' (en cours)'}</span>`;
    if (d.auto) foot += ' <span class="tag bear">AUTO actif</span>';
    return `<div class="card c6">${head}
      <div class="muted" style="font-size:14px">H4 ${sens(d.h4)} : pas de trade contre lui · le sens vient du côté du range qui est pris${d.dir ? ` → <b class="${d.dir > 0 ? 'bull' : 'bear'}">${d.dir > 0 ? 'ACHAT' : 'VENTE'}</b>` : ''}</div>
      <div class="steps">${steps.join('')}</div>${foot ? `<p style="margin:10px 0 0;font-size:14px">${foot}</p>` : ''}</div>`;
  }
  // seconde stratégie de l'or : liquidité M1 prise, cassure de structure, entrée au marché au retour à 50 %, objectif 5R (alerte à 3R)
  function profileCardO3(p, d, head, r) {
    const steps = [], annonce = /^jour d'annonce/.test(d.info || '');
    if (annonce) steps.push(stepRow(false, 'Jour d\'annonce', `${esc((d.info || '').replace(/^jour d'annonce : /, ''))} : pas de trade aujourd'hui`));
    else {
      steps.push(d.judas ? stepRow(true, 'Liquidité prise', `à ${hmP(d.judas.t)}${d.liq ? ` · ${d.dir < 0 ? 'sommet' : 'creux'} de ${hmP(d.liq.t)} à <span class="mono">${fmtP(d.liq.px)}</span>` : ''} · extrême <span class="mono">${fmtP(d.judas.ext)}</span>`)
        : stepRow(null, 'Liquidité', d.info && d.etat !== 'pas_de_trade' ? esc(d.info) : 'un sommet ou un creux M1 en place depuis 15 minutes au moins doit être dépassé'));
      steps.push(d.mss ? stepRow(true, 'Cassure de structure M1', `à ${hmP(d.mss.t)} · niveau <span class="mono">${fmtP(d.mss.niveau)}</span>`) : stepRow(null, 'Cassure de structure M1', 'clôture de l\'autre côté du dernier pivot'));
      if (d.etat === 'pas_de_trade' && d.info) steps.push(stepRow(false, 'Retour à 50 %', esc(d.info)));
    }
    if (d.entry && d.etat !== 'pas_de_trade') steps.push(stepRow(d.etat === 'rempli' ? true : null, `${d.dir > 0 ? 'Achat' : 'Vente'} au marché au retour à 50 %`,
      `entrée <span class="mono">${fmtP(d.entry)}</span> · SL <span class="mono">${fmtP(d.sl)}</span> · TP ${tpName(tpFor(d))} <span class="mono">${fmtP(d.tp && d.tp[String(tpFor(d))])}</span>${tpFor(d) === 5 ? ` · alerte à 3R <span class="mono">${fmtP(d.tp && d.tp['3'])}</span>` : ''} · risque ${fmtN(d.risk, 2)} ${esc(r.unit || '$')}${d.lot ? ` · lot <b>${fmtN(d.lot, 2)}</b>` : ''} · avant ${hmP(d.fin)} · sortie 22:00 Paris`));
    let foot = '';
    const real = realAll(d);
    if (d.pris) foot += `<span class="tag mt5">Trade pris</span> ${real && !real.open ? `réel ${fmtR(real.r)} · ${fmtM(real.net)}` : 'en cours'}`;
    if (d.etat === 'rempli') foot += ` <span class="muted">Résultat de la règle (${tpName(tpFor(d))}) : <b class="${cls(resOf(d))}">${fmtR(resOf(d))}</b>${d.fini ? '' : ' (en cours)'}</span>`;
    if (d.auto) foot += ' <span class="tag bear">AUTO actif</span>';
    const t5 = num(d.t5), fort = Math.abs(t5) >= 0.4;
    return `<div class="card c6">${head}
      <div class="muted" style="font-size:14px">Tendance H1 (120 bougies) : ${isFinite(t5) ? `<b class="${fort ? (t5 > 0 ? 'bull' : 'bear') : 'muted'}">${t5 > 0 ? 'haussière' : 'baissière'} ${fmtN(Math.abs(t5), 2)}</b>${fort ? ` → ${t5 > 0 ? 'achats' : 'ventes'} uniquement` : ' : trop faible (il faut 0,4)'}` : '—'} · un seul trade d'or à la fois avec l'or de Desk Key</div>
      <div class="steps">${steps.join('')}</div>${foot ? `<p style="margin:10px 0 0;font-size:14px">${foot}</p>` : ''}
      <p class="hint">Desk Key ${esc(d.v || '')}</p></div>`;
  }
  function profileCard(p) {
    const row = todaySetup(p), d = row ? row.data : null, q = quoteFor(p), r = p.rules || {};
    const head = `<h2><span class="dotc" style="background:${pColor(p)}"></span>${esc(p.name)}${q && q.bid ? `<span class="mono muted" style="text-transform:none;letter-spacing:0">${fmtP(q.bid)}</span>` : ''}<span class="spacer"></span>${d ? `<span class="pill ${etatOf(d)[0] === 'live' ? 'live' : etatOf(d)[0] === 'warn' ? 'warn' : etatOf(d)[0] === 'info' ? 'live' : 'off'}"><span class="dot"></span><span>${esc(etatOf(d)[1])}</span></span>` : ''}</h2>`;
    if (!d && pasInstalle(p)) return `<div class="card c6">${head}<p class="muted" style="margin:0">Pas encore installé. Il faut Desk Key 1.21 sur un second graphique M1 ${esc((p.symbols || [])[0] || '')}, profil « ${nomO3(p)} ». <button class="btn small" data-goto="reglages">Installer</button></p></div>`;
    if (!d) {
      return `<div class="card c6">${head}<p class="muted" style="margin:0">Desk Key n'a rien envoyé aujourd'hui pour ${esc(p.name)}. Vérifiez qu'il tourne sur un graphique M1 ${esc((p.symbols || [])[0] || '')} (MT5 ouvert, « Autoriser le trading algorithmique » coché)${r.second ? ', en version 1.09 au moins (profil or)' : ''} et que le robot DeskUS_Bridge 1.05 est à jour. <button class="btn small" data-goto="reglages">Installer</button></p></div>`;
    }
    if (isLR(p)) return profileCardLR(p, d, head, r);
    if (isO3(p)) return profileCardO3(p, d, head, r);
    const trend = `H4 ${sens(d.h4)}${r.trend === 'H4+D1' ? ` · Daily ${sens(d.d1)}` : r.trend === 'H4|H1' ? ` · H1 ${sens(d.h1)} <small class="muted">(H4 ou H1, sans conflit)</small>` : ` · H1 ${sens(d.h1)}`}`;
    const dir = d.dir > 0 ? '<b class="bull">ACHATS uniquement</b>' : d.dir < 0 ? '<b class="bear">VENTES uniquement</b>' : `<b class="muted">Pas de trade : ${esc(d.raison || '')}</b>`;
    const steps = [];
    if (d.pre) steps.push(stepRow(true, 'Pré-marché', `haut <span class="mono">${fmtP(d.pre.hi)}</span> · bas <span class="mono">${fmtP(d.pre.lo)}</span>${d.dir ? ` · cible : le ${d.dir > 0 ? 'bas' : 'haut'}` : ''}`));
    if (d.dir) {
      steps.push(d.judas ? stepRow(true, 'Judas', `à ${hmP(d.judas.t)} · extrême <span class="mono">${fmtP(d.judas.ext)}</span> à ${hmP(d.judas.text)}`)
        : stepRow(null, 'Judas', `attendre un passage ${d.dir > 0 ? 'sous le bas' : 'au-dessus du haut'} du pré-marché`));
      const rule = r.judasAfterMin ? `fond du Judas au moins ${r.judasAfterMin} min après le début de la séance` : r.breakMinR ? `cassure nette (≥ ${Math.round(r.breakMinR * 100)} % du risque)${r.fvg ? ' + FVG M1' : ''}` : '';
      steps.push(d.mss ? stepRow(true, 'Cassure M1', `à ${hmP(d.mss.t)} · niveau <span class="mono">${fmtP(d.mss.niveau)}</span>${r.breakMinR ? ` · +${fmtN(d.mss.pts, 1)} pts` : ''}${d.mss.fvg ? ' · FVG' : ''}`)
        : stepRow(d.info ? false : null, 'Cassure M1', esc(d.info || rule)));
      if (d.entry) {
        const tp = d.tp ? d.tp[String(tpFor(d))] : NaN;
        steps.push(stepRow(d.etat === 'rempli' ? true : null, `${d.dir > 0 ? 'Achat' : 'Vente'} limite`,
          `entrée <span class="mono">${fmtP(d.entry)}</span> · SL <span class="mono">${fmtP(d.sl)}</span> · TP ${tpName(tpFor(d))} <span class="mono">${fmtP(tp)}</span> · risque ${fmtN(d.risk, 1)} ${esc(r.unit || 'pts')}${d.lot ? ` · lot <b>${fmtN(d.lot, 2)}</b>` : ''}${d.fin ? ` · rempli avant ${hmP(d.fin)}` : ''}`));
      }
      if (d.s2) steps.push(stepRow(d.s2.etat === 'rempli' ? true : d.s2.etat === 'annule' ? false : null, 'Second trade', s2Text(d)));
    }
    let foot = '';
    const real = realAll(d);
    if (d.pris) foot += `<span class="tag mt5">Trade pris${d.pris2 ? ' + second trade' : ''}</span> ${real && !real.open ? `réel ${fmtR(real.r)} · ${fmtM(real.net)}` : 'en cours'}`;
    else if (d.ordre) foot += '<span class="tag mt5">Ordre placé</span>';
    if (d.ordre2) foot += ' <span class="tag mt5">Second trade placé</span>';
    if (bloqueRouge(d)) foot += ' <span class="tag bear">FEU ROUGE</span> <span class="muted">pas d\'ordre aujourd\'hui, la règle est suivie à blanc</span>';
    if (d.etat === 'rempli') foot += ` <span class="muted">Résultat de la règle (${tpName(tpFor(d))}) : <b class="${cls(resOf(d))}">${fmtR(resOf(d))}</b>${d.fini ? '' : ' (en cours)'}</span>`;
    if (d.auto) foot += ' <span class="tag bear">AUTO actif</span>';
    if (d.protection) foot += ' <span class="tag info">Protection annonces</span>';
    return `<div class="card c6">${head}
      <div class="muted" style="font-size:14px">Tendance : ${trend} → ${dir}</div>
      ${d.feu ? `<div style="font-size:14px;margin-top:4px">Feu : ${feuTag(d, true)}</div>` : ''}
      <div class="steps">${steps.join('')}</div>
      ${foot ? `<div style="margin-top:10px;font-size:14px">${foot}</div>` : ''}
      <p class="hint">Mis à jour il y a ${dur(Date.now() - row.at * 1000)} par Desk Key ${esc(d.v || '')}</p></div>`;
  }
  function renderProfiles() {
    if (!PROFILES.length) { $('#profileCards').innerHTML = '<div class="card c12 muted">Chargement des profils…</div>'; return; }
    if (!LIVE.key) { $('#profileCards').innerHTML = `<div class="card c12"><p class="muted" style="margin:0">Connectez MT5 pour voir le setup du jour de chaque indice (${PROFILES.map(p => esc(p.name)).join(', ')}). <button class="btn small" data-goto="reglages">Connecter MT5</button></p></div>`; return; }
    $('#profileCards').innerHTML = PROFILES.map(profileCard).join('');
  }
  function renderNews() {
    const t = nyToday();
    const todays = EVENTS.filter(e => e.date === t.str), next = EVENTS.filter(e => e.date > t.str).slice(0, 8);
    const line = e => {
      const [h, mi] = e.time.split(':').map(Number); const [y, m, d] = e.date.split('-').map(Number);
      const at = zoned(TZN, y, m, d, h, mi);
      const where = e.time === '10:00' ? '<span class="tag D">pendant la fenêtre d\'entrée</span>' : e.time === '08:30' ? '<span class="tag A">pendant le pré-marché</span>' : '';
      return `<tr><td class="mono">${e.date === t.str ? '' : dateFr(e.date) + ' '}${hmP(at)}</td><td>${esc(e.name)}</td><td>${where}</td></tr>`;
    };
    $('#newsCard').innerHTML = `<h2>Annonces économiques US</h2>
      ${todays.length ? `<table><tbody>${todays.map(line).join('')}</tbody></table>` : '<p class="muted" style="margin:0">Aucune annonce majeure aujourd\'hui.</p>'}
      ${next.length ? `<h3>Prochains jours</h3><table><tbody>${next.map(line).join('')}</tbody></table>` : ''}
      <p class="hint">Backtest : les annonces de 10:00 NY ne sont pas un motif de perte (elles sont même plutôt favorables au SP500). Elles ne changent pas la règle ; elles expliquent seulement une volatilité plus forte.</p><p class="hint">Compte FTMO financé (hors Swing) : activez la <b>protection annonces</b> dans Desk Key (bouton ANNONCES) pour qu'aucun ordre ne soit placé ni rempli de 2 min avant à 2 min après une annonce ; l'ordre est remis ensuite s'il est encore valide.</p>`;
  }

  /* ---------- Compte FTMO ---------- */
  function ftmoInit() { const R = regles(); if (R.init > 0) return R.init;   // fixe : le capital envoyé par MT5 baisse à chaque versement
    const a = account(); return a && a.init > 0 ? a.init : 100000; }
  function ftmoNumbers() {
    const a = account(), R = regles(); if (!a) return null;
    const init = ftmoInit(), dailyLimit = init * R.daily / 100;
    const vieux = !!MAIN && a.t > 0 && parisDate(a.t) < parisDate(Date.now() / 1000);   // donnée d'hier : la perte du jour est repartie de zéro à minuit
    const dayStart = vieux ? a.bal : isFinite(a.day_pl) ? a.bal - a.day_pl : (a.day_start || a.bal);
    const dayLoss = Math.max(0, dayStart - a.eq), dayLeft = R.daily > 0 ? dailyLimit - dayLoss : NaN;
    const floor = init * (1 - R.max / 100), maxLeft = R.max > 0 ? a.eq - floor : NaN;
    const target = init * R.target / 100;
    return { a, R, init, dailyLimit, dayStart, dayLoss, dayLeft, floor, maxLeft, target, progress: target > 0 ? (a.bal - init) / target : NaN };
  }
  const bar = (ratio, color) => `<div class="meter" style="height:8px"><i style="width:${Math.max(0, Math.min(1, ratio)) * 100}%;background:${color}"></i></div>`;
  function renderFtmo() {
    const card = $('#ftmoCard');
    if (!LIVE.key) { card.innerHTML = '<h2>Compte FTMO</h2><p class="muted" style="margin:0">Connectez MT5 pour voir le compte en direct. <button class="btn small" data-goto="reglages">Connecter MT5</button></p>'; return; }
    const F = ftmoNumbers();
    if (!F) { card.innerHTML = `<h2>Compte FTMO</h2><p class="muted" style="margin:0">En attente des données du robot DeskUS_Bridge… ${esc(LIVE.err)}</p>`; return; }
    const { a } = F, dayRes = a.eq - F.dayStart, used = F.dailyLimit > 0 ? F.dayLoss / F.dailyLimit : 0;
    const pos = (LIVE.data.positions || []);
    card.innerHTML = `<h2>${MAIN ? esc(nomCompte(MAIN)) : 'Compte FTMO'}<span class="spacer"></span><span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">${liveOn() ? 'en direct' : 'dernière donnée il y a ' + dur(liveAge() * 1000)}</span></h2>
      <div class="res" style="margin-top:0">
        <div class="kpi"><small>Solde</small><b>${fmtE(a.bal)}</b></div>
        <div class="kpi"><small>Équité</small><b>${fmtE(a.eq)}</b></div>
        <div class="kpi"><small>Flottant</small><b class="${cls(a.pl)}">${fmtM(a.pl)}</b></div>
        <div class="kpi"><small>Résultat du jour</small><b class="${cls(dayRes)}">${fmtM(dayRes)}</b></div>
        ${F.R.max > 0 ? `<div class="kpi"><small>Marge avant la perte max</small><b>${fmtE(F.maxLeft)}</b></div>` : ''}
      </div>
      ${F.R.daily > 0 && F.R.max > 0 ? `<div class="grid" style="gap:14px;margin-top:14px">
        <div class="c4"><small class="muted">Perte du jour (max ${F.R.daily} % = ${fmtE(F.dailyLimit)})</small>${bar(used, used > 0.7 ? 'var(--bear)' : used > 0.4 ? 'var(--accent)' : 'var(--bull)')}<div style="font-size:13px;margin-top:4px">Utilisé ${fmtE(F.dayLoss)} · il reste <b>${fmtE(F.dayLeft)}</b></div></div>
        <div class="c4"><small class="muted">Perte max (${F.R.max} % · plancher ${fmtE(F.floor)})</small>${bar(1 - F.maxLeft / (F.init * F.R.max / 100), 'var(--bull)')}</div>
        <div class="c4"><small class="muted">${F.target > 0 ? `Objectif +${F.R.target} %` : esc(typeCompte(MAIN)[0]) + (isFunded() ? '' : ' : pas d\'objectif')}</small>${F.target > 0 ? bar(F.progress, 'var(--accent)') + `<div style="font-size:13px;margin-top:4px">Progression <b>${pct(Math.max(0, F.progress))}</b></div>` : !isFunded() ? `<div style="font-size:13px;margin-top:4px"><button class="btn small" data-goto="compte">Suivi complet</button></div>` : (() => { const n = isFunded() ? fundedStats(accTrades().filter(t => isFinite(t.tc)), F.init).next : null; return `<div style="font-size:13px;margin-top:4px">${n ? `Versement possible ${n.days < 0 ? 'depuis' : ''} le <b>${dateFr(n.date)}</b>` : 'Premier versement 14 jours après le premier trade'} · <button class="btn small" data-goto="compte">Suivi complet</button></div>`; })()}</div>
      </div>` : ''}
      ${pos.length ? `<h3>Positions ouvertes</h3><div class="tbl-wrap"><table style="min-width:560px"><thead><tr><th>Actif</th><th>Sens</th><th>Lots</th><th>Entrée</th><th>SL</th><th>TP</th><th>P&amp;L</th></tr></thead><tbody>${pos.map(p => {
        const pf = profileForSym(p.sym);
        return `<tr><td>${esc(pf ? pf.name : p.sym)}</td><td>${dirTag(p.dir)}</td><td class="mono">${p.vol}</td><td class="mono">${fmtP(p.po)}</td><td class="mono">${p.sl ? fmtP(p.sl) : '<span style="color:var(--bear)">aucun</span>'}</td><td class="mono">${p.tp ? fmtP(p.tp) : '—'}</td><td class="${p.pl >= 0 ? 'r-pos' : 'r-neg'}">${fmtM(p.pl)}</td></tr>`;
      }).join('')}</tbody></table></div>` : ''}`;
  }

  /* ================= Mon compte ================= */
  // risque par trade : celui réglé dans Desk Key (envoyé avec le setup du jour), sinon celui des Réglages
  function riskNow() {
    const live = SETUPS.filter(s => s.data && s.data.live && num(s.data.rUsd) > 0).sort((a, b) => (b.date > a.date) - (b.date < a.date))[0];
    return live ? { usd: num(live.data.rUsd), src: 'Desk Key', mode: live.data.rMode, val: num(live.data.rVal) } : { usd: PREF.risk, src: 'Réglages', mode: 0, val: PREF.risk };
  }
  function timeSvg(series, fmtY, base, W) {
    W = Math.max(300, Math.round(W || 900)); const H = W < 600 ? 220 : 260, pl = 62, pr = 10, pt = 12, pb = 26;
    const all = series.flatMap(s => s.pts);
    if (all.length < 2) return '';
    const t0 = Math.min(...all.map(p => p[0])), t1 = Math.max(t0 + 3600, ...all.map(p => p[0]));
    let lo = Math.min(base, ...all.map(p => p[1])), hi = Math.max(base, ...all.map(p => p[1]));
    const padY = Math.max(1, (hi - lo) * 0.08); lo -= padY; hi += padY;
    const X = t => pl + (W - pl - pr) * (t - t0) / (t1 - t0), Y = v => pt + (H - pt - pb) * (hi - v) / (hi - lo);
    let g = `<line x1="${pl}" x2="${W - pr}" y1="${Y(base)}" y2="${Y(base)}" stroke="var(--line)" stroke-dasharray="4 4"/>`;
    const stepY = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4))), k = Math.ceil((hi - lo) / 4 / stepY) * stepY;
    for (let v = Math.ceil(lo / k) * k; v <= hi; v += k) g += `<text x="${pl - 8}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11" text-anchor="end">${esc(fmtY(v))}</text>`;
    for (let i = 0; i <= 4; i++) { const t = t0 + (t1 - t0) * i / 4, p = partsIn(TZP, new Date(t * 1000)); g += `<text x="${X(t)}" y="${H - 6}" fill="var(--faint)" font-size="11" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${pad(p.d)}/${pad(p.m)}</text>`; }
    series.forEach(s => {
      if (s.pts.length < 2) return;
      const d = s.step ? s.pts.map((p, i) => (i ? `L${X(p[0])},${Y(s.pts[i - 1][1])}L` : 'M') + X(p[0]) + ',' + Y(p[1])).join('') : 'M' + s.pts.map(p => X(p[0]) + ',' + Y(p[1])).join('L');
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.w || 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:${W}px">${g}</svg>`;
  }
  // Résultat du compte, versements ou retraits compris : un retrait fait baisser le solde sans être une perte
  function fundedStats(trades, init) {
    const days = (MAIN.days || []).slice().sort((x, y) => (x.date > y.date) - (x.date < y.date)), today = parisDate(Date.now() / 1000);
    const byDay = new Map(); trades.forEach(t => { const k = parisDate(t.tc), v = byDay.get(k) || { net: 0, n: 0 }; v.net += t.net || 0; v.n++; byDay.set(k, v); });
    // versement : MT5 envoie la somme des dépôts et retraits du compte ; ce qui manque par rapport au capital de départ a été retiré
    const outs = []; let dep = init;
    days.forEach(d => { const v = num(d.init); if (!(v > 0)) return; if (dep - v >= 1) outs.push({ date: d.date, usd: dep - v }); dep = v; });
    const cur = num((account() || {}).init);
    if (cur > 0 && dep - cur >= 1) outs.push({ date: today, usd: dep - cur });
    const opens = ((LIVE.data && LIVE.data.positions) || []).map(p => num(p.to)).filter(v => v > 0);
    const t1 = Math.min(...trades.map(t => t.to || t.tc), ...opens);
    // premier versement : 14 jours après le premier trade ; ensuite un mois après le dernier versement
    let next = null;
    if (outs.length || isFinite(t1)) {
      const [y, m, d] = (outs.length ? outs[outs.length - 1].date : parisDate(t1)).split('-').map(Number);
      const x = outs.length ? new Date(Date.UTC(y, m, Math.min(d, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))) : new Date(Date.UTC(y, m - 1, d + 14));
      const date = x.toISOString().slice(0, 10);
      next = { date, first: !outs.length, days: Math.round((x - Date.parse(today)) / 86400000) };
    }
    return { days, byDay, outs, retire: outs.reduce((x, o) => x + o.usd, 0), next, today };
  }
  const heatBg = (v, max) => !v ? '' : `background:rgba(${v > 0 ? '63,182,139' : '229,83,75'},${(0.12 + 0.45 * Math.min(1, Math.abs(v) / (max || 1))).toFixed(2)})`;
  const MOIS = ['Janv.', 'Févr.', 'Mars', 'Avril', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
  const tradeR = t => t.sl > 0 && Math.abs(t.pi - t.sl) > 0 ? (t.px - t.pi) * t.dir / Math.abs(t.pi - t.sl) : NaN;
  function payoutCard(F, st, kpi) {
    const a = F.a, gain = a.bal - F.init, j = n => n < 0 ? 'déjà possible' : n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : `dans ${n} jours`;
    return `<div class="card c12"><h2>Prochain versement</h2>
      <div class="res" style="margin-top:0">
        ${kpi(st.next ? (st.next.first ? 'Premier versement' : 'Versement') + ' possible' : 'Premier versement possible', st.next ? `${dateFr(st.next.date)} <small>${j(st.next.days)}</small>` : '14 jours après le 1er trade')}
        ${kpi('Gain sur le compte', gain > 0 ? fmtM(gain) : fmtE(0), cls(Math.max(0, gain)))}
        ${kpi('Votre part (80 %)', fmtE(Math.max(0, gain) * 0.8))}
        ${st.outs.length ? kpi('Déjà retiré du compte', fmtE(st.retire)) : ''}
      </div>
      <p class="hint">${gain < 0 ? `Il faut d'abord regagner ${fmtE(-gain)} pour revenir au capital de départ. ` : ''}Date calculée : 14 jours après le premier trade, puis un mois après chaque versement. FTMO demande de fermer toutes les positions et tous les ordres avant la demande. La date exacte et votre part sont dans votre espace client FTMO.${st.outs.length ? ` Retraits repérés : ${st.outs.map(o => `${dateFr(o.date)} ${fmtE(o.usd)}`).join(' · ')}.` : ''}</p></div>`;
  }
  function moisCard(trades, init, linked, rob) {
    if (!trades.length) return '<div class="card c12"><h2>Mois par mois</h2><p class="muted" style="margin:0">Le tableau se remplira avec le premier trade clôturé sur ce compte.</p></div>';
    const cols = PROFILES.map(p => ({ id: p.id, name: nomCourt(p) })).concat({ id: '_', name: 'Hors Desk Key' });
    const M = new Map();
    trades.forEach(t => {
      const k = parisDate(t.tc).slice(0, 7), s = linked.get(String(t.id)), id = s ? s.profile : '_';
      if (!M.has(k)) M.set(k, { n: 0, win: 0, net: 0, r: 0, noR: 0, c: {} });
      const m = M.get(k), r = tradeR(t), c = m.c[id] = m.c[id] || { net: 0, n: 0 };
      m.n++; if (t.net > 0) m.win++; m.net += t.net || 0; if (isFinite(r)) m.r += r; else m.noR++; c.net += t.net || 0; c.n++;
    });
    const rows = [...M.entries()].sort((x, y) => (x[0] < y[0]) - (x[0] > y[0])), used = cols.filter(c => rows.some(([, m]) => m.c[c.id]));
    const mx = Math.max(...rows.flatMap(([, m]) => Object.values(m.c).map(c => Math.abs(c.net)))), mt = Math.max(...rows.map(([, m]) => Math.abs(m.net)));
    const noR = rows.reduce((x, [, m]) => x + m.noR, 0);
    return `<div class="card c12"><h2>Mois par mois</h2><div class="tbl-wrap nw"><table style="min-width:${420 + used.length * 95}px"><thead><tr><th>Mois</th>${used.map(c => `<th>${esc(c.name)}</th>`).join('')}<th>Total</th><th>% du capital</th><th>R</th><th>Trades</th><th>Gagnants</th></tr></thead><tbody>
      ${rows.map(([k, m]) => `<tr><td>${MOIS[+k.slice(5) - 1]} ${k.slice(0, 4)}</td>${used.map(c => { const x = m.c[c.id]; return `<td class="mono" style="${x ? heatBg(x.net, mx) : ''}">${x ? fmtM(x.net) : '—'}</td>`; }).join('')}<td class="mono" style="${heatBg(m.net, mt)}"><b>${fmtM(m.net)}</b></td><td class="mono">${m.net < 0 ? '−' : '+'}${fmtN(Math.abs(m.net / init * 100), 2)} %</td><td class="mono">${m.noR === m.n ? '—' : fmtR(m.r)}</td><td class="mono">${m.n}</td><td class="mono">${pct(m.win / m.n)}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">Gains et pertes nets (frais compris) des trades de ce compte seulement, au mois de leur clôture. Repère du backtest : 7 mois sur 36 finissaient dans le rouge (environ un sur cinq) : un mauvais mois n'est pas un signal d'alarme.${noR ? ` ${noR} trade${noR > 1 ? 's' : ''} sans stop connu : pas compté${noR > 1 ? 's' : ''} dans les R.` : ''}</p></div>`;
  }
  function joursCard(F, st) {
    const fin = isFunded(), lim = F.dailyLimit, rows = st.days.concat([...st.byDay.keys()].filter(k => !st.days.some(d => d.date === k)).map(date => ({ date, vide: true }))).sort((x, y) => (x.date < y.date) - (x.date > y.date)).filter(d => st.byDay.has(d.date) || num(d.min) < num(d.start) - 1 || d.date === st.today).slice(0, 15);
    if (!rows.length) return '';
    return `<div class="card c12"><h2>Jour par jour</h2><div class="tbl-wrap nw"><table style="min-width:520px"><thead><tr><th>Jour</th><th>Trades</th><th>Résultat</th><th>Pire moment du jour</th>${lim > 0 ? '<th>Limite du jour utilisée</th>' : ''}</tr></thead><tbody>
      ${rows.map(d => { const x = st.byDay.get(d.date) || { net: 0, n: 0 }, out = st.outs.filter(o => o.date === d.date).reduce((q, o) => q + o.usd, 0), w = Math.max(0, num(d.start) - num(d.min) - out), u = lim > 0 ? w / lim : 0;
        return `<tr><td class="mono">${dateFr(d.date)}</td><td class="mono">${x.n || '—'}</td><td class="mono ${cls(x.net)}">${x.n ? fmtM(x.net) : '—'}${out ? ` <small class="muted">${fin ? 'versement' : 'retrait'} ${fmtE(out)}</small>` : ''}</td>${d.vide ? `<td>—</td><td><small class="muted">pas de relevé ce jour-là (MT5 éteint)</small></td></tr>` : `<td class="mono">${w > 0.5 ? '−' + fmtE(w) : '—'}</td>${lim > 0 ? `<td style="min-width:140px">${bar(u, u > 0.7 ? 'var(--bear)' : u > 0.4 ? 'var(--accent)' : 'var(--bull)')}<small class="muted">${pct(u)} de ${fmtE(lim)}</small></td>` : ''}</tr>`}`; }).join('')}</tbody></table></div>
      <p class="hint">« Pire moment » : équité la plus basse vue pendant la journée, positions ouvertes comprises.${lim > 0 ? ' C\'est elle que FTMO regarde pour la perte du jour (minuit à minuit, heure de Paris).' : ''}</p></div>`;
  }
  function renderCompte() {
    const box = $('#compteBody');
    if (!LIVE.key) { box.innerHTML = '<div class="card c12"><p class="muted" style="margin:0">Connectez MT5 (Réglages) pour suivre votre compte. <button class="btn small" data-goto="reglages">Connecter MT5</button></p></div>'; return; }
    const F = ftmoNumbers();
    if (!F) { box.innerHTML = `<div class="card c12"><p class="muted" style="margin:0">En attente des données du robot DeskUS_Bridge… ${esc(LIVE.err)}</p></div>`; return; }
    const a = F.a, init = F.init, now = Date.now() / 1000;
    const trades = accTrades().filter(t => isFinite(t.tc)).sort((x, y) => x.tc - y.tc);
    const fin = isFunded(), suivi = !!MAIN, st = suivi ? fundedStats(trades, init) : null;
    const total = a.eq - init + (st ? st.retire : 0);
    const linked = takenIds(), rob = robotIds();
    const dkT = trades.filter(t => linked.has(String(t.id))), roT = trades.filter(t => rob.has(String(t.id))), hoT = trades.filter(t => !linked.has(String(t.id)) && !rob.has(String(t.id)));
    const sum = (arr, f) => arr.reduce((x, y) => x + (f(y) || 0), 0);
    const dkNet = sum(dkT, t => t.net), hoNet = sum(hoT, t => t.net), roNet = sum(roT, t => t.net), other = total - dkNet - hoNet - roNet - (a.pl || 0);
    const R = riskNow();
    // --- KPIs
    const kpi = (l, v, c = '') => `<div class="kpi"><small>${l}</small><b class="${c}">${v}</b></div>`;
    const pctOf = v => (v >= 0 ? '+' : '−') + fmtN(Math.abs(v / init * 100), 2) + ' %';
    let html = `<div class="card c12"><h2>${fin ? 'Mon compte financé FTMO ' + fmtE(init) : MAIN ? esc(nomCompte(MAIN)) + ' · ' + esc(typeCompte(MAIN)[0]) : 'Mon compte'}<span class="spacer"></span><span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">${liveOn() ? 'en direct' : 'dernière donnée il y a ' + dur(liveAge() * 1000)}</span></h2>
      <div class="res" style="margin-top:0">${kpi('Capital de départ', fmtE(init))}${kpi('Équité', fmtE(a.eq))}${kpi('Total réel', fmtM(total) + ' <small>' + pctOf(total) + '</small>', cls(total))}${kpi('Résultat du jour', fmtM(a.eq - F.dayStart), cls(a.eq - F.dayStart))}</div>
      <h3>D'où vient le total</h3>
      <div class="res" style="margin-top:6px">${kpi('Trades Desk Key (' + dkT.length + ')', fmtM(dkNet), cls(dkNet))}${kpi('Trades hors Desk Key (' + hoT.length + ')', fmtM(hoNet), cls(hoNet))}${roT.length ? kpi('Robot or en test (' + roT.length + ')', fmtM(roNet), cls(roNet)) : ''}${kpi('Flottant', fmtM(a.pl || 0), cls(a.pl))}${Math.abs(other) >= 1 ? kpi('Avant le suivi / ajustements', fmtM(other), cls(other)) : ''}</div>
      <p class="hint">Total réel = équité − capital de départ${st && st.retire ? (fin ? ' + versements déjà retirés' : ' + retraits') : ''} : il compte tout (trades Desk Key, trades à la main, frais, swaps). « Avant le suivi » = trades plus anciens que l'historique envoyé par DeskUS_Bridge.${a.login ? ` Seuls les trades du compte n° ${esc(String(a.login))} sont comptés.` : ''}</p></div>`;
    if (fin) html += payoutCard(F, st, kpi);
    // --- objectif et marges, au risque actuel
    const r = R.usd, need = F.target > 0 ? Math.max(0, init + F.target - a.bal) : NaN;
    const wins = r > 0 && isFinite(need) ? Math.ceil(need / (r * PREF.tp)) : NaN, losses = r > 0 ? Math.floor(F.maxLeft / r) : NaN, dayL = r > 0 ? Math.floor(F.dayLeft / r) : NaN;
    html += `<div class="card c12"><h2>Au risque actuel : ${fmtE(r)} par trade <small class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">(${R.src === 'Desk Key' ? 'réglé dans Desk Key' : 'Réglages de l\'appli, en attendant Desk Key 1.06'} · ${fmtN(r / init * 100, 2)} % du capital)</small></h2>
      <div class="res" style="margin-top:0">${F.target > 0 ? kpi('Reste pour l\'objectif', fmtE(need)) + kpi('Gagnants à ' + PREF.tp + 'R nécessaires', isFinite(wins) ? wins : '—') : ''}${F.R.max > 0 ? kpi('Pertes avant la perte max', isFinite(losses) ? losses : '—', losses <= 6 ? 'bear' : '') : ''}${F.R.daily > 0 ? kpi('Pertes possibles aujourd\'hui', isFinite(dayL) ? Math.max(0, dayL) : '—', dayL < 2 ? 'bear' : '') : ''}</div>
      <p class="hint">Backtest 3 ans (US100, SP500 et or, feu rouge sur les indices) : séries de 8 pertes d'affilée normales sur une année, 11 une année sur 10, 14 au pire une année sur 100 ; pire creux réel −13,6 R.${F.R.max > 0 ? ' Avec moins de pertes possibles que ça avant la perte max, le compte peut sauter sur une série normale.' : ''}${F.R.daily > 0 ? ' Les trois actifs peuvent perdre le même jour (pire journée réelle environ −3,5 R) : il faut au moins 3 à 4 pertes possibles sur la journée.' : ''}</p></div>`;
    if (suivi) html += moisCard(trades, init, linked, rob) + joursCard(F, st);
    // --- courbes : equity réelle contre règle
    // on ne compare qu'à partir du début du compte (sa fiche, sinon son premier relevé), pas avec les setups d'avant
    const d0 = suivi ? MAIN.meta.start || (!MAIN.main && st.days.length ? st.days[0].date : '') : '', debut = d0 ? zoned(TZP, ...d0.split('-').map(Number), 0, 0).getTime() / 1000 : 0;
    // la règle telle qu'elle se trade : entrées vues en direct, sauf celles sous feu rouge (pas de trade ces jours-là)
    const liveAll = SETUPS.filter(s => s.data.live && s.data.etat === 'rempli' && s.data.fini && isFinite(resOf(s.data)) && isFinite(s.data.fill) && s.data.fill >= debut).sort((x, y) => x.data.fill - y.data.fill);
    const live = liveAll.filter(s => !bloqueRouge(s.data)), redSkip = liveAll.filter(s => bloqueRouge(s.data));
    const starts = [trades.length ? trades[0].to || trades[0].tc : Infinity, live.length ? live[0].data.fill : Infinity];
    const T0 = Math.min(...starts) - 3600;
    if (!isFinite(T0)) { box.innerHTML = html + '<div class="card c12"><h2>Mon equity contre la règle</h2><p class="muted" style="margin:0">Les courbes apparaîtront avec le premier trade clôturé ou la première entrée de la règle vue en direct par Desk Key.</p></div>'; return; }
    const inP = trades.filter(t => t.tc >= T0);
    let bal0 = fin ? init : a.bal - sum(inP, t => t.net), acc = bal0;   // financé : résultat cumulé, sans les versements
    const real = [[T0, bal0]]; inP.forEach(t => { acc += t.net; real.push([t.tc, acc]); }); real.push([now, fin ? acc + (a.pl || 0) : a.eq]);
    let rv = bal0; const rule = [[T0, bal0]]; live.forEach(s => { rv += resOf(s.data) * r; rule.push([s.data.fill, rv]); }); rule.push([now, rv]);
    const notTaken = sum(live.filter(s => !s.data.pris), s => resOf(s.data) * r);
    const takenRule = sum(live.filter(s => s.data.pris), s => resOf(s.data) * r);
    const takenReal = sum(live.filter(s => s.data.pris), s => { const x = realAll(s.data); return x && !x.open ? x.net : 0; });
    // la règle au risque réellement pris sur chaque trade (pour séparer exécution et taille de position)
    const takenRuleReal = sum(live.filter(s => s.data.pris), s => { const x = realAll(s.data); const ru = x && !x.open && isFinite(x.r) && Math.abs(x.r) > 0.05 ? Math.abs(x.net / x.r) : r; return resOf(s.data) * ru; });
    const redSkipR = sum(redSkip, s => resOf(s.data) * r);
    const hoP = sum(inP.filter(t => !linked.has(String(t.id)) && !rob.has(String(t.id))), t => t.net), roP = sum(inP.filter(t => rob.has(String(t.id))), t => t.net);
    const gapReal = fin ? acc + (a.pl || 0) - bal0 : a.eq - bal0, gapRule = rv - bal0;
    html += `<div class="card c12"><h2>Mon equity contre la règle</h2>
      ${timeSvg([{ pts: rule, color: 'var(--accent)', w: 2, dash: '6 4', step: true }, { pts: real, color: 'var(--bull)', w: 2.4, step: true }], v => Math.round(v).toLocaleString('fr-FR'), bal0, box.clientWidth - 36)}
      <p class="hint" style="margin-top:0"><span class="dotc" style="background:var(--bull)"></span>Mon equity réelle &nbsp; <span class="dotc" style="background:var(--accent)"></span>La règle (entrées vues en direct par Desk Key × ${fmtE(r)}, objectif ${tpLabel()}, sans les jours sous feu rouge) · depuis le ${dateFr(new Date(T0 * 1000).toISOString().slice(0, 10))}${redSkip.length ? ` · ${redSkip.length} entrée${redSkip.length > 1 ? 's' : ''} sous feu rouge non comptée${redSkip.length > 1 ? 's' : ''} (${fmtM(redSkipR)} évités)` : ''}</p>
      <div class="res">${kpi('Mon résultat', fmtM(gapReal), cls(gapReal))}${kpi('La règle', fmtM(gapRule), cls(gapRule))}${kpi('Écart', fmtM(gapReal - gapRule), cls(gapReal - gapRule))}</div>
      <h3>Explication de l'écart</h3>
      <div class="res" style="margin-top:6px">${kpi('Entrées de la règle non prises (' + live.filter(s => !s.data.pris).length + ')', fmtM(-notTaken), cls(-notTaken))}${kpi('Trades pris : exécution', fmtM(takenReal - takenRuleReal), cls(takenReal - takenRuleReal))}${Math.abs(takenRuleReal - takenRule) >= 1 ? kpi('Trades pris : risque ≠ ' + fmtE(r), fmtM(takenRuleReal - takenRule), cls(takenRuleReal - takenRule)) : ''}${kpi('Trades hors Desk Key', fmtM(hoP), cls(hoP))}${roP ? kpi('Robot or en test', fmtM(roP), cls(roP)) : ''}${kpi('Flottant', fmtM(a.pl || 0), cls(a.pl))}</div>
      <p class="hint">« Exécution » : sur les trades pris, résultat réel moins résultat de la règle au même risque (glissement, spread, lot arrondi, sortie différente). « Risque ≠ » : ces trades ont été pris avec un autre risque que ${fmtE(r)}. La règle ne compte que les jours suivis en direct (pas l'historique recalculé). Or : trade 1 avec son stop remonté, plus le second trade quand il a été rempli. Sous feu rouge (feu actif dans Desk Key), l'entrée de la règle n'est ni comptée ni considérée comme ratée.</p></div>`;
    box.innerHTML = html;
  }

  /* ================= Journal ================= */
  // au-delà de 400 jours (1 à 3 ans) : historique chargé à la demande, une seule fois (les vieux jours ne changent plus)
  async function loadHist() {
    if (HIST || HIST_BUSY || !LIVE.key) return;
    HIST_BUSY = true; const g = GEN;
    try { const r = await rpc('desk_setups_since', Object.assign({ p_key: LIVE.key, p_since: 0, p_days: 1200 }, CHOIX ? { p_login: CHOIX } : {})); if (g !== GEN) return; HIST = ((r && r.rows) || []).filter(x => !isTest(x)); HIST_MERGED = null; }
    catch (e) { if (g === GEN) HIST = null; }
    finally { if (g === GEN) { HIST_BUSY = false; if (active('journal')) renderJournal(); } }
  }
  function journalSource(days) {
    if (days <= 400) return SETUPS;
    if (!HIST) { loadHist(); return SETUPS; }
    if (!HIST_MERGED || HIST_AT !== SETUPS_AT) {
      const m = new Map(HIST.map(x => [x.profile + '|' + x.date, x]));
      SETUPS.forEach(x => m.set(x.profile + '|' + x.date, x));
      HIST_MERGED = [...m.values()].sort((a, b) => (b.date > a.date) - (b.date < a.date) || (a.profile > b.profile) - (a.profile < b.profile));
      HIST_AT = SETUPS_AT;
    }
    return HIST_MERGED;
  }
  function filteredSetups() {
    const prof = $('#jProfile').value, days = +$('#jPeriod').value, type = $('#jType').value;
    const t = nyToday(); const from = new Date(Date.UTC(t.y, t.m - 1, t.d) - days * 86400000).toISOString().slice(0, 10);
    return journalSource(days).filter(s => (prof === 'all' || s.profile === prof) && s.date >= from).filter(s => {
      const d = s.data;
      if (type === 'setup') return !!d.entry;
      if (type === 'filled') return d.etat === 'rempli';
      if (type === 'taken') return !!d.pris;
      if (type === 'missed') return d.etat === 'rempli' && !d.pris && !bloqueRouge(d);
      if (type === 'green') return !!d.feu && !sousRouge(d);
      if (type === 'red') return sousRouge(d);
      return true;
    });
  }
  function renderJournal() {
    const sel = $('#jProfile');
    if (sel.options.length !== PROFILES.length + 1) {
      const v = sel.value || 'all';
      sel.innerHTML = '<option value="all">Tous les actifs</option>' + PROFILES.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
      sel.value = v;
    }
    if (!LIVE.key) { $('#jTable').innerHTML = ''; $('#jSummary').innerHTML = '<p class="muted">Connectez MT5 (Réglages) pour recevoir les setups de Desk Key.</p>'; $('#otherTradesCard').innerHTML = ''; return; }
    const rows = filteredSetups();
    const filled = rows.filter(s => s.data.etat === 'rempli' && s.data.fini);
    const wins = filled.filter(s => resOf(s.data) > 0).length, sumR = filled.reduce((a, s) => a + (resOf(s.data) || 0), 0);
    const taken = rows.filter(s => s.data.pris), reals = taken.map(s => realAll(s.data)).filter(x => x && !x.open && (!MAIN || String(x.acc) === String(MAIN.login)));
    const realR = reals.reduce((a, x) => a + (isFinite(x.r) ? x.r : 0), 0), realNet = reals.reduce((a, x) => a + (x.net || 0), 0);
    const redDays = rows.filter(s => sousRouge(s.data)).length, traded = filled.filter(s => !bloqueRouge(s.data));
    const tradedR = traded.reduce((a, s) => a + (resOf(s.data) || 0), 0);
    // touches lentes (plus de 20 min après la cassure) contre rapides : piste suivie (backtests.md 4 quindecies)
    const withD = filled.filter(s => isFinite(delayOf(s.data))), slow = withD.filter(s => delayOf(s.data) > 20), fast = withD.filter(s => delayOf(s.data) <= 20);
    const sumOf = arr => arr.reduce((a, s) => a + (resOf(s.data) || 0), 0);
    const withDur = filled.filter(s => isFinite(durOf(s.data))), durShort = withDur.filter(s => durOf(s.data) < 60), durMid = withDur.filter(s => durOf(s.data) >= 60 && durOf(s.data) < 120), durLong = withDur.filter(s => durOf(s.data) >= 120);
    const dKpi = (lab, arr) => `<div class="kpi"><small>${lab}</small><b class="${cls(sumOf(arr))}">${arr.length ? fmtR(sumOf(arr)) : '—'}</b>${arr.length ? `<div class="muted" style="font-size:12px;margin-top:2px">${arr.length} entrée${arr.length > 1 ? 's' : ''} · ${fmtR(sumOf(arr) / arr.length)} par entrée · ${pct(arr.filter(s => resOf(s.data) > 0).length / arr.length)} gagnants</div>` : ''}</div>`;
    const waitHist = +$('#jPeriod').value > 400 && !HIST;
    $('#jSummary').innerHTML = (waitHist ? '<p class="muted" style="margin:0 0 8px;width:100%">Chargement de l\'historique sur 3 ans…</p>' : '') + `
      <div class="kpi"><small>Jours</small><b>${rows.length}</b></div>
      <div class="kpi"><small>Setups validés</small><b>${rows.filter(s => s.data.entry).length}</b></div>
      <div class="kpi"><small>Entrées touchées</small><b>${filled.length}</b></div>
      <div class="kpi"><small>Win rate règle (${tpLabel()})</small><b>${filled.length ? pct(wins / filled.length) : '—'}</b></div>
      <div class="kpi"><small>Règle (${tpLabel()})</small><b class="${cls(sumR)}">${fmtR(sumR)}</b></div>
      <div class="kpi"><small>Équivalent à ${fmtE(PREF.risk)} / trade</small><b class="${cls(sumR)}">${fmtM(sumR * PREF.risk)}</b></div>
      ${withD.length ? dKpi('Touché dans les 20 min après la cassure', fast) + dKpi('Touché plus de 20 min après la cassure', slow) : ''}
      ${withDur.length ? dKpi('Trade de moins d\'une heure', durShort) + dKpi('Trade de 1 h à 2 h', durMid) + dKpi('Trade de 2 h et plus', durLong) : ''}
      ${redDays ? `<div class="kpi"><small>Jours sous feu rouge</small><b>${redDays}</b></div><div class="kpi"><small>Règle telle que tradée (sans le feu rouge)</small><b class="${cls(tradedR)}">${fmtR(tradedR)}</b></div>` : ''}
      <div class="kpi"><small>Trades pris</small><b>${taken.length}</b></div>
      <div class="kpi"><small>Résultat réel${MAIN ? ' (' + esc(nomCompte(MAIN)) + ')' : ''}</small><b class="${cls(realNet)}">${reals.length ? fmtM(realNet) : '—'}</b></div>`;
    const pname = id => { const p = PROFILES.find(x => x.id === id); return p ? `<span class="dotc" style="background:${pColor(p)}"></span>${esc(p.name)}` : esc(id); };
    const body = rows.map(s => {
      const d = s.data, e = etatOf(d), res = resOf(d), real = realAll(d), key = s.profile + '|' + s.date;
      const pf = PROFILES.find(x => x.id === s.profile), unit = esc((pf && pf.rules && pf.rules.unit) || 'pts');
      const tp = d.tp ? d.tp[String(tpFor(d))] : NaN;
      const main = `<tr class="jrow" data-k="${esc(key)}">
        <td class="mono">${dateFr(s.date)}</td><td>${pname(s.profile)}</td><td>${dirTag(d.dir)}</td><td>${feuTag(d)}</td>
        <td><span class="tag ${e[0] === 'live' || e[0] === 'info' ? 'bull' : e[0] === 'warn' ? 'D' : 'range'}">${esc(e[1])}</span>${d.etat === 'pas_de_trade' && d.raison ? ` <small class="muted">${esc(d.raison)}</small>` : ''}${d.live ? '' : d.src === 'backtest' ? ' <small class="muted" title="jour avant l\'installation de Desk Key : résultat du moteur de backtest (mêmes règles)">backtest</small>' : ' <small class="muted" title="calculé après coup par Desk Key">histo</small>'}</td>
        <td class="mono">${d.entry ? fmtP(d.entry) : '—'}</td><td class="mono">${d.sl ? fmtP(d.sl) : '—'}</td><td class="mono">${isFinite(tp) ? fmtP(tp) : '—'}</td><td>${d.etat === 'rempli' ? delayCell(d) : '—'}</td><td>${d.etat === 'rempli' ? durCell(d) : '—'}</td>
        <td class="${res > 0 ? 'r-pos' : res < 0 ? 'r-neg' : 'r-zero'}">${d.etat === 'rempli' ? fmtR(res) + (d.fini && (!s2Filled(d) || d.s2.fini) ? '' : ' …') + (s2Filled(d) ? ' <small class="muted" title="trade 1 avec stop remonté + second trade">2 trades</small>' : '') : '—'}</td>
        <td>${d.pris ? (real && !real.open ? `<span class="${real.r >= 0 ? 'r-pos' : 'r-neg'}">${fmtR(real.r)} · ${fmtM(real.net)}</span>${real.n > 1 ? ' <small class="muted">2 trades</small>' : ''}` : '<span class="tag mt5">en cours</span>') : d.etat === 'rempli' ? (bloqueRouge(d) ? '<span class="muted">feu rouge</span>' : '<span class="muted">non pris</span>') : ''}</td></tr>`;
      if (openRow !== key) return main;
      const tr = v => isFinite(v) ? fmtR(v) : '—';
      return main + `<tr class="jdetail"><td colspan="12"><div class="steps">
        ${stepRow(null, 'Tendance', d.mode === 'o3' ? `H1 sur 120 bougies ${sens(d.h1)}` : `H4 ${sens(d.h4)} · Daily ${sens(d.d1)} · H1 ${sens(d.h1)}${d.raison ? ' · ' + esc(d.raison) : ''}`)}
        ${d.liq ? stepRow(true, 'Liquidité', `${d.dir < 0 ? 'sommet' : 'creux'} de ${hmP(d.liq.t)} · <span class="mono">${fmtP(d.liq.px)}</span>`) : ''}
        ${d.feu ? stepRow(sousRouge(d) ? false : true, 'Feu', feuTag(d, true)) : ''}
        ${d.pre ? stepRow(null, d.mode === 'lr' ? 'Range asiatique' : 'Pré-marché', `haut <span class="mono">${fmtP(d.pre.hi)}</span> · bas <span class="mono">${fmtP(d.pre.lo)}</span>`) : ''}
        ${d.judas ? stepRow(true, d.mode === 'lr' || d.mode === 'o3' ? 'Prise de liquidité' : 'Judas', `à ${hmP(d.judas.t)} · extrême <span class="mono">${fmtP(d.judas.ext)}</span> à ${hmP(d.judas.text)}`) : ''}
        ${d.mss ? stepRow(true, 'Cassure M1', `à ${hmP(d.mss.t)} · niveau <span class="mono">${fmtP(d.mss.niveau)}</span> · +${fmtN(d.mss.pts, 1)} ${unit}${d.mss.fvg ? ' · FVG' : ''}`) : d.info ? stepRow(false, 'Cassure', esc(d.info)) : ''}
        ${d.entry ? stepRow(d.etat === 'rempli', 'Ordre', `entrée <span class="mono">${fmtP(d.entry)}</span> · SL <span class="mono">${fmtP(d.sl)}</span> · risque ${fmtN(d.risk, 1)} ${unit} · TP 2R <span class="mono">${fmtP(d.tp && d.tp['2'])}</span> · 2,5R <span class="mono">${fmtP(d.tp && d.tp['2.5'])}</span> · 3R <span class="mono">${fmtP(d.tp && d.tp['3'])}</span>${d.tp && d.tp['5'] ? ` · 5R <span class="mono">${fmtP(d.tp['5'])}</span>` : ''}${d.tp && d.tp.liq ? ` · liquidité <span class="mono">${fmtP(d.tp.liq)}</span>${d.lr ? ` (${fmtN(d.lr.tgtR, 1)}R)` : ''}` : ''}${d.fill ? ` · touché à ${hmP(d.fill)}${isFinite(delayOf(d)) ? ', ' + delayOf(d) + ' min après la cassure' : ''}` : ''}`) : ''}
        ${d.res ? stepRow(null, 'Résultat de la règle', `${d.res.liq != null ? `liquidité ${tr(num(d.res.liq))} · ` : ''}2R ${tr(num(d.res['2']))} · 2,5R ${tr(num(d.res['2.5']))} · 3R ${tr(num(d.res['3']))}${d.res['5'] != null ? ` · 5R ${tr(num(d.res['5']))}` : ''}${s2Filled(d) ? ' (trade 1 seul, sans second trade)' : ''}`) : ''}
        ${isFinite(durOf(d)) ? stepRow(null, 'Sortie', `à ${hmP(outOf(d))} Paris · durée ${fmtDur(durOf(d))}${exitKind(d) ? ' · ' + (exitKind(d) === 'heure' ? 'heure de fin de la règle' : exitKind(d) === 'stop' ? 'stop touché' : exitKind(d) === 'TP' ? 'objectif touché' : 'liquidité touchée') : ''} (${tpName(tpFor(d))})${d.out && d.out.liq && tpFor(d) !== 'liq' ? ` · liquidité : ${hmP(d.out.liq)}` : ''}`) : ''}
        ${d.s2 ? stepRow(d.s2.etat === 'rempli' ? true : d.s2.etat === 'annule' ? false : null, 'Second trade', s2Text(d)) : ''}
        ${s2Filled(d) ? stepRow(null, 'Or : résultat des 2 trades', `trade 1 avec stop remonté ${tr(num(d.s2.t1))} + second trade ${tr(num(d.s2.r))} = <b>${tr(num(d.s2.t1) + num(d.s2.r))}</b>`) : ''}
        ${d.pris ? stepRow(null, 'Trade réel', (() => { const a = realOf(d); return a && !a.open ? `${fmtN(a.vol, 2)} lot · entrée <span class="mono">${fmtP(a.pi)}</span> · sortie <span class="mono">${fmtP(a.px)}</span> · ${fmtR(a.r)} · ${fmtM(a.net)}` : 'position ouverte'; })()) : ''}
        ${d.pris2 ? stepRow(null, 'Second trade réel', (() => { const b = realOf(d, 'pris2'); return b && !b.open ? `${fmtN(b.vol, 2)} lot · entrée <span class="mono">${fmtP(b.pi)}</span> · sortie <span class="mono">${fmtP(b.px)}</span> · ${fmtR(b.r)} · ${fmtM(b.net)}` : 'position ouverte'; })()) : ''}
      </div></td></tr>`;
    }).join('');
    $('#jTable').innerHTML = rows.length ? `<thead><tr><th>Date</th><th>Actif</th><th>Sens</th><th title="feu rouge de l'indice ce jour-là">Feu</th><th>Étape</th><th>Entrée</th><th>SL</th><th>TP ${tpLabel()}</th><th title="délai entre la cassure et la touche du 50 %">Délai</th><th title="durée du trade, de l'entrée à la sortie (objectif, stop ou heure de fin de la règle)">Durée</th><th>Règle</th><th>Trade réel</th></tr></thead><tbody>${body}</tbody>`
      : '<tbody><tr><td class="muted">Aucun setup sur cette période. Desk Key envoie les 7 derniers jours dès son installation, puis chaque séance.</td></tr></tbody>';
    // trades MT5 hors Desk Key
    const linked = takenIds(), rob = robotIds();
    const others = accTrades().filter(t => !linked.has(String(t.id)) && !rob.has(String(t.id))).slice(0, 50);
    $('#otherTradesCard').innerHTML = `<h2>Trades MT5 hors Desk Key</h2>` + (others.length ? `<div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Symbole</th><th>Sens</th><th>Lots</th><th>Entrée</th><th>Sortie</th><th>SL</th><th>Net</th></tr></thead><tbody>${others.map(t => {
      const p = partsIn(TZP, new Date(t.to * 1000));
      return `<tr><td class="mono">${pad(p.d)}/${pad(p.m)} ${pad(p.h)}:${pad(p.mi)}</td><td>${esc(t.sym)}</td><td>${dirTag(t.dir)}</td><td class="mono">${t.vol}</td><td class="mono">${fmtP(t.pi)}</td><td class="mono">${fmtP(t.px)}</td><td class="mono">${t.sl ? fmtP(t.sl) : '—'}</td><td class="${t.net >= 0 ? 'r-pos' : 'r-neg'}">${fmtM(t.net)}</td></tr>`;
    }).join('')}</tbody></table></div>` : '<p class="muted" style="margin:0">Aucun : tous les trades clôturés sont reliés à un setup Desk Key.</p>');
  }
  $('#jTable').addEventListener('click', ev => { const tr = ev.target.closest('tr.jrow'); if (!tr) return; openRow = openRow === tr.dataset.k ? null : tr.dataset.k; renderJournal(); });
  ['#jProfile', '#jPeriod', '#jType'].forEach(s => $(s).addEventListener('change', renderJournal));
  $('#jCsv').addEventListener('click', () => {
    const head = ['date', 'actif', 'sens', 'feu', 'feu_10_setups_R', 'etape', 'raison', 'entree', 'sl', 'tp2', 'tp2.5', 'tp3', 'tp5', 'risque_pts', 'judas', 'cassure', 'touche', 'delai_min', 'sortie', 'duree_min', 'regle_2R', 'regle_2.5R', 'regle_3R', 'regle_5R', 'or_2e_trade_entree', 'or_2e_trade_sl', 'or_2e_trade_R', 'or_trade1_stop_remonte_R', 'regle_retenue_R', 'pris', 'reel_R', 'reel_net'];
    const lines = filteredSetups().map(s => {
      const d = s.data, real = realAll(d) || {}, t = v => v ? hmP(v) : '', f = feuOf(d), s2 = d.s2 || {};
      return [s.date, s.profile, d.dir, f ? (f.rouge ? 'rouge' : 'vert') : '', f ? f.s : '', d.etat, d.raison || d.info || '', d.entry, d.sl, d.tp && d.tp['2'], d.tp && d.tp['2.5'], d.tp && d.tp['3'], d.tp && d.tp['5'], d.risk, d.judas ? t(d.judas.t) : '', d.mss ? t(d.mss.t) : '', t(d.fill), isFinite(delayOf(d)) ? delayOf(d) : '', isFinite(outOf(d)) ? hmP(outOf(d)) : '', isFinite(durOf(d)) ? durOf(d) : '', d.res && d.res['2'], d.res && d.res['2.5'], d.res && d.res['3'], d.res && d.res['5'],
        s2.etat === 'rempli' ? s2.e : '', s2.etat === 'rempli' ? s2.sl : '', s2.etat === 'rempli' ? s2.r : '', s2.etat === 'rempli' ? s2.t1 : '', d.etat === 'rempli' && isFinite(resOf(d)) ? resOf(d).toFixed(2) : '', d.pris ? (d.pris2 ? 'oui (2 trades)' : 'oui') : '', isFinite(real.r) ? real.r.toFixed(2) : '', real.net != null ? real.net : '']
        .map(v => v == null ? '' : /[;"\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v)).join(';');
    });
    const blob = new Blob(['﻿' + head.join(';') + '\n' + lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'desk-us-setups.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  /* ================= Suivi du test ================= */
  function seriesFor(ids) {
    const rows = SETUPS.filter(s => ids.includes(s.profile) && s.data.etat === 'rempli' && s.data.fini && (PREF.includeHist || s.data.live))
      .slice().sort((a, b) => (a.data.fill || 0) - (b.data.fill || 0));
    let eq = 0, pk = 0, dd = 0, cur = 0, maxL = 0;
    const pts = [0];
    rows.forEach(s => { const r = resOf(s.data) || 0; eq += r; pk = Math.max(pk, eq); dd = Math.min(dd, eq - pk); if (r > 0) cur = 0; else { cur++; maxL = Math.max(maxL, cur); } pts.push(eq); });
    const wins = rows.filter(s => resOf(s.data) > 0).length;
    const first = rows.length ? rows[0].date : null, last = rows.length ? rows[rows.length - 1].date : null;
    const months = first ? Math.max(1, (Date.parse(last) - Date.parse(first)) / (30.4 * 86400000)) : 0;
    const taken = rows.filter(s => s.data.pris), reals = taken.map(s => realAll(s.data)).filter(x => x && !x.open && (!MAIN || String(x.acc) === String(MAIN.login)));
    const eqVert = rows.filter(s => !bloqueRouge(s.data)).reduce((a, s) => a + (resOf(s.data) || 0), 0), nRouge = rows.filter(s => sousRouge(s.data)).length;
    return { rows, n: rows.length, eq, dd, cur, maxL, win: rows.length ? wins / rows.length : NaN, mean: rows.length ? eq / rows.length : NaN, perMonth: months ? rows.length / months : NaN, pts, first, eqVert, nRouge,
      taken: taken.length, realR: reals.reduce((a, x) => a + (isFinite(x.r) ? x.r : 0), 0), realNet: reals.reduce((a, x) => a + (x.net || 0), 0) };
  }
  function verdict(st, ex) {
    if (!ex || !st.n) return ['range', 'pas encore de données'];
    if (st.dd <= ex.ddAlarm || st.cur >= ex.lsAlarm) return ['bear', 'ALARME : hors des bornes du backtest, arrêter et analyser'];
    if (st.dd <= ex.dd10 || st.cur >= ex.ls90) return ['D', 'à surveiller : creux ou série dans les 10 % les plus durs attendus'];
    return ['bull', 'dans la norme du backtest'];
  }
  function equitySvg(series) {
    const W = 900, H = 200, pl = 40, pr = 10, pt = 10, pb = 20;
    const all = series.flatMap(s => s.pts); const lo = Math.min(-2, ...all), hi = Math.max(2, ...all);
    const n = Math.max(2, ...series.map(s => s.pts.length));
    const X = i => pl + (W - pl - pr) * i / (n - 1), Y = v => pt + (H - pt - pb) * (hi - v) / (hi - lo);
    let g = `<line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line)"/>`;
    for (let v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) g += `<text x="${pl - 6}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11" text-anchor="end">${v} R</text>`;
    series.forEach(s => { if (s.pts.length > 1) g += `<path d="M${s.pts.map((v, i) => X(i) + ',' + Y(v)).join('L')}" fill="none" stroke="${s.color}" stroke-width="${s.w || 2}" opacity="${s.op || 1}"/>`; });
    return `<svg viewBox="0 0 ${W} ${H}" class="equity" preserveAspectRatio="none" style="height:200px">${g}</svg>`;
  }
  function renderSuivi() {
    $('#sHist').checked = !!PREF.includeHist;
    if (!LIVE.key) { $('#suiviBody').innerHTML = '<p class="muted">Connectez MT5 (Réglages) pour suivre le test.</p>'; return; }
    const groups = PROFILES.map(p => ({ id: p.id, name: p.name, color: pColor(p), ids: [p.id], ex: p.stats && p.stats.expect, bt: p.stats, tp: tpOfProfile(p.id) }));
    if (PROFILES.length > 1 && COMBINED) groups.push({ id: '_all', name: 'Ensemble', color: 'var(--fg)', ids: PROFILES.filter(p => !isO3(p)).map(p => p.id), ex: COMBINED.expect, bt: COMBINED, tp: PREF.tp });
    const stats = groups.map(g => Object.assign({ g }, seriesFor(g.ids)));
    if (!stats.some(s => s.n)) {
      $('#suiviBody').innerHTML = `<p class="muted" style="margin:0">Le suivi démarre avec la première entrée touchée observée en direct par Desk Key. ${PREF.includeHist ? '' : 'Cochez « inclure l\'historique » pour voir aussi les 7 jours envoyés à l\'installation.'}</p>`;
      return;
    }
    const rowsHtml = stats.map(s => {
      const ex = s.g.ex || {}, v = verdict(s, ex);
      const today = s.g.id !== '_all' ? SETUPS.find(x => x.profile === s.g.id && x.date === nyToday().str) : null;
      return `<tr><td><span class="dotc" style="background:${s.g.color}"></span><b>${esc(s.g.name)}</b>${today && today.data.feu ? '<br>' + feuTag(today.data) : ''}</td>
        <td class="mono">${s.n}${isFinite(s.perMonth) ? ` <small class="muted">(${fmtN(s.perMonth, 1)}/mois)</small>` : ''}</td>
        <td class="mono">${pct(s.win)} <small class="muted">bt ${s.g.bt && s.g.bt['win' + tpKeyOf(s.g.tp)] != null ? s.g.bt['win' + tpKeyOf(s.g.tp)] + ' %' : '—'}</small></td>
        <td class="mono ${cls(s.mean)}">${fmtR(s.mean)} <small class="muted">bt ${ex.meanR != null ? fmtN(ex.meanR, 2) : '—'}</small></td>
        <td class="mono ${cls(s.eq)}">${fmtR(s.eq)}<br><small class="muted">${fmtM(s.eq * PREF.risk)}</small>${s.nRouge ? `<br><small class="${cls(s.eqVert)}" title="sans les entrées sous feu rouge">tradé : ${fmtR(s.eqVert)}</small>` : ''}</td>
        <td class="mono">${s.cur} <small class="muted">(max ${s.maxL} · normal ≤ ${ex.ls90 ?? '—'} · alarme ${ex.lsAlarm ?? '—'})</small></td>
        <td class="mono">${fmtN(s.dd, 1)} R <small class="muted">(normal ≥ ${ex.dd10 ?? '—'} · alarme ${ex.ddAlarm ?? '—'})</small></td>
        <td class="mono">${s.taken}${s.taken ? `<br><small class="${cls(s.realNet)}">${fmtM(s.realNet)}</small>` : ''}</td>
        <td><span class="tag ${v[0]}">${esc(v[1])}</span></td></tr>`;
    }).join('');
    $('#suiviBody').innerHTML = `
      <div class="tbl-wrap"><table style="min-width:1080px"><thead><tr><th>Groupe</th><th>Entrées</th><th>Win rate (${tpLabel()})</th><th>R moyen</th><th>Total</th><th>Pertes d'affilée</th><th>Creux</th><th>Pris</th><th>Verdict</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
      <h3>Courbe de la règle en R (${tpLabel()})</h3>
      ${equitySvg(stats.slice().sort((x, y) => (y.g.id === '_all') - (x.g.id === '_all')).map(s => ({ pts: s.pts, color: s.g.color, w: s.g.id === '_all' ? 3 : 1.8, op: s.g.id === '_all' ? 0.45 : 1 })))}
      <p class="hint" style="margin-top:0">${stats.map(s => `<span class="dotc" style="background:${s.g.color}"></span>${esc(s.g.name)}`).join(' &nbsp; ')} · axe horizontal : entrées successives de chaque groupe.</p>
      <p class="hint">« Entrées » = jours où le 50 % a été touché dans la fenêtre d'entrée (10:00–11:00 NY, 12:00 NY pour l'or, une heure plus tôt l'été américain ; résultat simulé par Desk Key, comme le backtest, que vous ayez pris le trade ou non ; or : trade 1 avec stop remonté + second trade). Les entrées sous feu rouge restent comptées ici (c'est la règle elle-même qu'on surveille) ; « tradé » = sans elles. Bornes « normal » et « alarme » : simulations de 10 000 années à partir du backtest sur 3 ans (1 année sur 10 et 1 sur 100). Un creux ou une série dans la zone normale ne remet pas la règle en cause.</p>`;
  }
  $('#sHist').addEventListener('change', e => { PREF.includeHist = e.target.checked; savePref(); renderSuivi(); });

  /* ================= Règles ================= */
  const COMMON = ['Toujours en heure de New York. Les heures ci-dessous sont celles de l\'hiver. Pendant l\'heure d\'été américaine (deuxième dimanche de mars → premier dimanche de novembre), Desk Key 1.14 avance toute la séance d\'une heure, comme le backtest de référence : pré-marché 7:00–8:30, Judas après 8:30, entrées 9:00–10:00 (11:00 pour l\'or), sortie 12:00 NY. Desk Key 1.15 : l\'US100 garde cette séance de 9:00 toute l\'année (meilleure dans les deux saisons). En heure de Paris : entrées 16:00–17:00 l\'hiver, 15:00–16:00 l\'été, US100 15:00–16:00 toute l\'année (14:00–15:00 pendant les semaines où New York est déjà ou encore à l\'heure d\'été et pas Paris).',
    'Liquidité : haut et bas du pré-marché (8:00–9:30 NY). Un seul sens par jour, fixé à 9:25 NY par la tendance du profil.',
    'Judas : après 9:30 NY, passage sous le bas (achat) ou au-dessus du haut (vente) du pré-marché.',
    'Cassure M1 : clôture au-delà du dernier sommet (creux) pivot de 2 bougies formé avant l\'extrême du Judas.',
    'Ordre limite au 50 % du Fibo (Judas = 0 %, plus haut de la jambe = 100 %, retracé tant que la jambe s\'allonge).',
    'Remplissage entre 10:00 et 11:00 NY (12:00 NY pour l\'or) ; touché avant 10:00 = pas de trade ; pas de remplissage à la fin de la fenêtre = annulé. Desk Key 1.10 : si le graphique touche le 50 % d\'un achat sans que l\'ordre se remplisse (spread), achat au marché ; ventes du SP500 et de l\'or : stop et objectif décalés du spread.',
    'Stop derrière le Judas (marge du profil), objectif en R (3R de référence), sortie à 13:00 NY. Chaque actif est indépendant : la règle donne au plus un setup par actif et par jour (plus le second trade de l\'or), sans limite de trades sur l\'ensemble du compte ; le risque par trade et les limites FTMO encadrent le reste.'];
  function renderRules() {
    // tp : objectif de l'actif (3 ; FTSE 2) ; lab : libellé du résultat (ensemble : objectif de chaque actif)
    const statKpis = (s, tp, lab) => { tp = tp || 3; const k = tpKeyOf(tp), u = s['usd' + k] ?? s.usd3, dd = s['dd' + k] ?? s.dd3; return `<div class="res" style="margin-top:8px">
      <div class="kpi"><small>Trades</small><b>${s.trades ?? '—'}</b></div><div class="kpi"><small>% des jours</small><b>${s.pctDays != null ? s.pctDays + ' %' : '—'}</b></div>
      <div class="kpi"><small>${tp === 5 ? 'Trades gagnants' : 'Win rate 2R / 3R'}</small><b>${tp === 5 ? s.win5 ?? s.win3 ?? '—' : `${s.win2 ?? '—'} / ${s.win3 ?? '—'}`} %</b></div>
      <div class="kpi"><small>${esc(lab || 'Résultat ' + tpName(tp))}</small><b class="bull">${u != null ? '+' + Math.round(u).toLocaleString('fr-FR') + ' $' : '—'}</b></div>
      <div class="kpi"><small>Pire baisse</small><b class="bear">${dd != null ? Math.round(dd).toLocaleString('fr-FR') + ' $' : '—'}</b></div></div>`; };
    const usd = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString('fr-FR')} $`;
    const monthly = (m, head, tp) => m && m.length ? `<div class="tbl-wrap"><table style="min-width:420px"><thead><tr><th>${head || 'Mois'}</th><th>Trades</th><th>Win rate ${tpName(tp || 3)}</th><th>Résultat ${tpName(tp || 3)}</th></tr></thead><tbody>${m.map(r => `<tr><td class="mono">${r[0]}</td><td class="mono">${r[1]}</td><td class="mono">${r[2]} %</td><td class="${r[3] >= 0 ? 'r-pos' : 'r-neg'}">${usd(r[3])}</td></tr>`).join('')}</tbody></table></div>` : '';
    const lightLine = l => l ? `<p class="hint">Avec le feu rouge : ${l.trades} trades, ${usd(l.usd3)} au lieu du total ci-dessus, pire baisse ${usd(l.dd3)} ; par année ${l.yearly.map(y => y[0] + ' ' + usd(y[1])).join(' · ')}.</p>` : '';
    $('#rulesBody').innerHTML = `<div class="card c12"><h2>Règle A · commun à tous les actifs</h2><ol class="stack" style="margin:0;padding-left:18px;font-size:14px">${COMMON.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <p class="hint">Résultats de backtest pour 1 000 $ de risque par trade, vraies bougies M1 FTMO${PROFILES[0] && PROFILES[0].stats.period ? ' (' + esc(PROFILES[0].stats.period) + ')' : ''}.</p></div>
      <div class="card c12"><h2>Feu rouge · US100 et SP500</h2><ul class="stack" style="margin:0;padding-left:18px;font-size:14px">
        <li>Chaque matin, Desk Key additionne le résultat des 10 derniers setups de l'indice (entrées touchées, à 3R, pris ou non).</li>
        <li>Somme négative : <b>feu rouge</b>, pas de trade sur cet indice ; la règle continue d'être suivie à blanc. Somme positive ou nulle : feu vert. Le retour au vert est automatique.</li>
        <li>Pas de feu rouge sur l'or ni sur le FTSE : sur 3 ans, il leur fait perdre plus qu'il ne protège.</li>
        <li>Désactivable dans Desk Key (bouton FEU ROUGE ou paramètre) : Desk Key prévient alors seulement.</li></ul>
        <p class="hint">Backtest 3 ans (Desk Key 1.15) : US100 +69 → +75 R, pire creux −22,0 → −12,0 R ; SP500 +39 → +39 R, creux −10,5 → −5,1 R. Le journal indique pour chaque jour si l'indice était sous feu vert ou rouge.</p></div>` +
      PROFILES.map(p => `<div class="card c6"><h2><span class="dotc" style="background:${pColor(p)}"></span>${esc(p.name)}<span class="spacer"></span><span class="muted mono" style="text-transform:none;letter-spacing:0">${esc((p.symbols || []).join(' · '))}</span></h2>
        <ul class="stack" style="margin:0;padding-left:18px;font-size:14px">${((p.rules && p.rules.items) || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        ${(p.rules && p.rules.options && p.rules.options.length) ? `<p class="hint">Options : ${p.rules.options.map(esc).join(' · ')}</p>` : ''}
        ${statKpis(p.stats || {}, p.rules && p.rules.tpRef)}
        ${p.stats && p.stats.expect ? `<p class="hint">À attendre sur une année : creux normal jusqu'à ${p.stats.expect.dd10} R, jusqu'à ${p.stats.expect.ls90} pertes d'affilée ; alarme au-delà de ${p.stats.expect.ddAlarm} R ou ${p.stats.expect.lsAlarm} pertes d'affilée.</p>` : ''}
        ${lightLine(p.stats && p.stats.light)}
        ${p.stats && p.stats.yearly ? '<h3>Par année</h3>' + monthly(p.stats.yearly, 'Année', p.rules && p.rules.tpRef) : '<h3>Par mois</h3>' + monthly(p.stats && p.stats.monthly)}</div>`).join('') +
      (COMBINED ? `<div class="card c12"><h2>Ensemble des actifs</h2>${statKpis(COMBINED, 3, PROFILES.some(p => p.rules && p.rules.tpFixe) ? "Résultat (objectif de chaque actif)" : null)}${COMBINED.light ? `<p class="hint">Compte tel qu'il se trade (feu rouge sur les indices) : ${usd(COMBINED.light.usd3)}, pire baisse ${usd(COMBINED.light.dd3)} ; par année ${COMBINED.light.yearly.map(y => y[0] + ' ' + usd(y[1])).join(' · ')}.</p>` : ''}<p class="hint">Creux normal sur une année jusqu'à ${COMBINED.expect.dd10} R, séries jusqu'à ${COMBINED.expect.ls90} pertes ; alarme au-delà de ${COMBINED.expect.ddAlarm} R ou ${COMBINED.expect.lsAlarm} pertes d'affilée. Résultat médian attendu sur une année : +${COMBINED.expect.year50} R.</p></div>` : '');
  }

  /* ================= Réglages ================= */
  function renderMt5Settings() {
    const box = $('#mt5Box');
    if (!LIVE.key) {
      box.innerHTML = `<p style="margin-top:0">Première connexion : saisissez le code d'activation. Une clé secrète est créée dans ce navigateur ; vous la collerez dans le robot DeskUS_Bridge.</p>
        <div class="row"><input type="text" id="mt5Code" placeholder="Code d'activation" style="max-width:240px" autocomplete="off"><button class="btn primary" id="mt5Activate">Activer</button></div>
        <p class="hint">Autre appareil déjà configuré ? Collez votre clé :</p>
        <div class="row"><input type="text" id="mt5KeyIn" placeholder="dk_…" style="max-width:360px" autocomplete="off"><button class="btn" id="mt5UseKey">Utiliser cette clé</button></div>
        <p class="hint" id="mt5Msg"></p>
        <p class="hint">Nouvel ordinateur ou VPS : <a href="docs/installation.md" target="_blank" rel="noopener">guide d'installation pas à pas</a>.</p>`;
      return;
    }
    const d = LIVE.data, a = account();
    const status = LIVE.err ? `<span style="color:var(--bear)">${esc(LIVE.err)}</span>` : !d || !d.updated_at ? 'Clé active. En attente du robot DeskUS_Bridge.'
      : `${liveOn() ? '<b style="color:var(--bull)">Robot connecté</b>' : '<b style="color:var(--accent)">Robot silencieux</b>'} · dernière donnée il y a ${dur(liveAge() * 1000)} · robot v${esc(d.v || '?')}${a ? ` · ${esc(a.server)} · ${esc(a.cur)}` : ''}`;
    const last = PROFILES.map(p => { const s = SETUPS.find(x => x.profile === p.id); return `${esc(p.name)} : ${s ? 'dernier envoi il y a ' + dur(Date.now() - s.at * 1000) : 'rien reçu'}`; }).join(' · ');
    box.innerHTML = `<p style="margin-top:0">${status}</p>
      <p class="hint" style="margin-top:0">Desk Key · ${last || '—'}</p>
      <div class="row"><input type="text" id="mt5KeyShow" readonly value="${'•'.repeat(24)}" style="max-width:360px;font-family:var(--mono)"><button class="btn small" id="mt5Reveal">Afficher</button><button class="btn small" id="mt5Copy">Copier la clé</button></div>
      <ol style="padding-left:18px;margin:10px 0 0;font-size:14px" class="stack">
        <li>MT5 : <b>Outils → Options → Expert Advisors</b> → cocher « Autoriser WebRequest » et ajouter <code class="mono">${SB_URL}</code>.</li>
        <li>Robot <a href="mt5/DeskUS_Bridge.mq5" download>DeskUS_Bridge</a> sur un graphique, clé collée dans « Clé Desk US » (onglet Données d'entrée). Il envoie compte, cours et trades, et transmet la clé à Desk Key.</li>
        <li><a href="mt5/DeskUS_Key.mq5" download>Desk Key</a> sur un graphique M1 par actif (US100, SP500, XAUUSD).</li>
      </ol>
      <p class="hint">Nouvel ordinateur ou VPS : <a href="docs/installation.md" target="_blank" rel="noopener">guide d'installation pas à pas</a>.</p>
      <div class="row" style="margin-top:10px"><button class="btn small danger" id="mt5Forget">Oublier la clé sur cet appareil</button></div>`;
  }
  $('#mt5Box').addEventListener('click', async ev => {
    const id = ev.target.id;
    if (id === 'mt5Activate') {
      const code = $('#mt5Code').value.trim(), msg = $('#mt5Msg'); if (!code) return;
      try {
        const key = 'dk_' + hex(crypto.getRandomValues(new Uint8Array(32)));
        const ok = await rpc('desk_claim', { p_code: code, p_key_hash: await sha256(key) });
        if (!ok) { msg.textContent = 'Code invalide ou déjà utilisé.'; return; }
        LIVE.key = key; store.set('td.mt5key', key); poll(true); loadSetups(); renderAll();
        alert('Connexion activée. Copiez votre clé (bouton « Copier la clé ») : elle sert au robot MT5 et à vos autres appareils.');
      } catch (e) { msg.textContent = 'Activation impossible : ' + e.message; }
    }
    if (id === 'mt5UseKey') {
      const key = $('#mt5KeyIn').value.trim(), msg = $('#mt5Msg');
      try { await rpc('desk_read', { p_key: key, p_trades: false, p_bars_after: 9e12 }); }
      catch (e) { msg.textContent = /unknown key/.test(e.message) ? 'Clé inconnue.' : 'Vérification impossible : ' + e.message; return; }
      LIVE.key = key; store.set('td.mt5key', key); poll(true); loadSetups(); renderAll();
    }
    if (id === 'mt5Reveal') { const i = $('#mt5KeyShow'), shown = i.value === LIVE.key; i.value = shown ? '•'.repeat(24) : LIVE.key; ev.target.textContent = shown ? 'Afficher' : 'Masquer'; }
    if (id === 'mt5Copy') {
      try { await navigator.clipboard.writeText(LIVE.key); ev.target.textContent = 'Copiée ✓'; } catch (e) { const i = $('#mt5KeyShow'); i.value = LIVE.key; i.select(); ev.target.textContent = 'Sélectionnée : Ctrl+C'; }
      setTimeout(() => { ev.target.textContent = 'Copier la clé'; }, 2500);
    }
    if (id === 'mt5Forget' && confirm('Oublier la clé sur cet appareil ? Notez-la avant si vous ne l\'avez pas ailleurs.')) {
      store.del('td.mt5key'); LIVE.key = ''; MAIN = null; OTHER = null; COMPTES = []; CHOIX = ''; GEN++; ['dk.main', 'dk.comptes', 'dk.compte'].forEach(k => store.del(k)); LIVE.data = null; LIVE.trades = []; LIVE.err = ''; SETUPS = []; TESTS.clear(); HIST = null; HIST_MERGED = null; renderAll();
    }
  });
  function initPrefs() { $('#pTp').value = String(PREF.tp); $('#pRisk').value = PREF.risk; }
  $('#pTp').addEventListener('change', e => { PREF.tp = num(e.target.value); savePref(); renderAll(); });
  $('#pRisk').addEventListener('change', e => { const v = num(e.target.value); if (v > 0) { PREF.risk = v; savePref(); renderAll(); } });

  /* ---------- Mes comptes : liste et fiche du compte suivi ---------- */
  let ficheDe = '', ficheMsg = '';
  function renderMesComptes(force) {
    const box = $('#comptesBody');
    if (!LIVE.key || !COMPTES.length) { box.innerHTML = '<p class="muted" style="margin:0">Vos comptes apparaîtront ici dès que MT5 aura envoyé une première donnée.</p>'; ficheDe = ''; return; }
    const cur = MAIN ? String(MAIN.login) : '', etat = c => { const s = Date.now() / 1000 - c.updated_at; return s < 120 ? '<span class="bull">en direct</span>' : 'il y a ' + (s > 172800 ? Math.floor(s / 86400) + ' jours' : dur(s * 1000)); };
    const liste = `<div class="comptes">${COMPTES.map(c => `<div class="cpt${c.login === cur ? ' on' : ''}" style="--cc:${typeCompte(c)[1]}"><div><b>${esc(nomCompte(c))}</b>${c.main ? ' <span title="compte principal">★</span>' : ''}<br><small class="muted">${esc(typeCompte(c)[0])} · n° ${esc(c.login)}</small></div><div class="r"><span class="mono">${fmtE(num(c.eq))}</span><br><small class="muted">${etat(c)}</small></div>${c.login === cur ? '<span class="muted">affiché</span>' : `<button class="btn small" data-compte="${esc(c.login)}">Voir</button>`}</div>`).join('')}</div>`;
    if ($('#cListe')) $('#cListe').innerHTML = liste;
    if (!force && ficheDe === cur && $('#cNom')) return;   // ne pas effacer une saisie en cours
    ficheDe = cur;
    const m = (MAIN && MAIN.meta) || {}, R = regles(), v = x => x != null && isFinite(num(x)) ? num(x) : '';
    box.innerHTML = `<div id="cListe">${liste}</div>` + (!MAIN ? '' : `
      <h3>Fiche de ${esc(nomCompte(MAIN))}</h3>
      <div class="fgrid">
        <label class="f">Nom<input type="text" id="cNom" maxlength="40" value="${esc(m.label || '')}" placeholder="${esc(nomCompte(Object.assign({}, MAIN, { meta: Object.assign({}, m, { label: '' }) })))}"></label>
        <label class="f">Type<select id="cType">${m.phase ? '' : '<option value="">À choisir</option>'}${Object.entries(TYPES).map(([k, t]) => `<option value="${k}"${m.phase === k ? ' selected' : ''}>${t[0]}</option>`).join('')}</select></label>
        <label class="f">Capital de départ<input type="number" id="cInit" min="0" step="1000" value="${v(m.init)}" placeholder="${v((MAIN.account || {}).init)}"></label>
        <label class="f">Début du suivi<input type="date" id="cStart" value="${esc(m.start || '')}"></label>
        <label class="f">Perte max / jour (%)<input type="number" id="cDaily" min="0" step="0.5" value="${v(R.daily)}"></label>
        <label class="f">Perte max totale (%)<input type="number" id="cMax" min="0" step="0.5" value="${v(R.max)}"></label>
        <label class="f">Objectif (%)<input type="number" id="cTarget" min="0" step="0.5" value="${v(R.target)}"></label>
      </div>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="cSave">Enregistrer</button>${MAIN.main ? '' : '<button class="btn" id="cMain">En faire mon compte principal ★</button>'}<span class="hint" id="cMsg" style="margin:0">${esc(ficheMsg)}</span></div>
      <p class="hint">0 = pas de limite, ou pas d'objectif. Le compte principal (★) est celui qui s'ouvre par défaut sur tous vos appareils. Sa donnée en direct passe avant celle des autres.</p>`) + `
      <h3>Ajouter un compte</h3>
      <p style="margin:0;font-size:14px">Connectez MT5 au nouveau compte avec DeskUS_Bridge et la <b>même clé</b> (bouton « Copier la clé »), sur cet ordinateur ou un autre. Le compte apparaît ici tout seul. Avec Desk Key 1.21, ses trades restent séparés des autres.</p>`;
    ficheMsg = '';
  }
  $('#comptesBody').addEventListener('change', e => {
    if (e.target.id !== 'cType' || !REGLES[e.target.value]) return;
    const R = REGLES[e.target.value]; $('#cDaily').value = R.daily; $('#cMax').value = R.max; $('#cTarget').value = R.target;
  });
  $('#comptesBody').addEventListener('click', async e => {
    if (!['cSave', 'cMain'].includes(e.target.id) || !MAIN) return;
    const main = e.target.id === 'cMain', login = String(MAIN.login), meta = { label: $('#cNom').value.trim(), start: $('#cStart').value, init: $('#cInit').value, daily: $('#cDaily').value, max: $('#cMax').value, target: $('#cTarget').value };
    if ($('#cType').value) meta.phase = $('#cType').value;
    if (main && !confirm(`Faire de « ${nomCompte(MAIN)} » votre compte principal ? L'autre compte reste consultable.`)) return;
    e.target.disabled = true; $('#cMsg').textContent = 'Enregistrement…';
    try {
      await rpc('desk_account_save', { p_key: LIVE.key, p_login: login, p_meta: main ? {} : meta, p_main: main });
      if (main) { COMPTES.forEach(c => { c.main = c.login === login; }); choisirCompte(login); return; }
      await loadMain(); ficheMsg = 'Enregistré ✓'; ficheDe = ''; renderAll();
    } catch (err) { e.target.disabled = false; $('#cMsg').textContent = 'Pas enregistré : ' + err.message; }
  });

  /* ================= Alertes et barre du haut ================= */
  function renderTop() {
    const pill = $('#pillMT5');
    if (!LIVE.key) { pill.hidden = true; $('#liveQuotes').textContent = ''; }
    else {
      pill.hidden = false;
      if (LIVE.err) setPill(pill, 'danger', 'MT5 · ' + (/Clé/.test(LIVE.err) ? 'clé inconnue' : 'hors ligne'));
      else if (!LIVE.data || !LIVE.data.updated_at) setPill(pill, 'warn', 'MT5 · en attente du robot');
      else if (liveOn()) setPill(pill, 'live', 'MT5 en direct');
      else setPill(pill, 'warn', 'MT5 · silencieux depuis ' + dur(liveAge() * 1000));
      $('#liveQuotes').innerHTML = PROFILES.filter((p, i) => PROFILES.findIndex(x => (x.symbols || [])[0] === (p.symbols || [])[0]) === i).map(p => { const q = quoteFor(p); return q && q.bid ? `${esc(p.id)} <b>${fmtP(q.bid)}</b>` : ''; }).filter(Boolean).join(' · ');
    }
    const out = [], ph = sessionPhase(new Date());
    if (LIVE.key) {
      if (LIVE.err) out.push(['danger', 'MT5 : ' + esc(LIVE.err)]);
      else if (LIVE.data && LIVE.data.updated_at && liveAge() > 90 && ['pre', 'open', 'entry', 'manage'].includes(ph.phase)) out.push(['warn', `Le robot MT5 n'envoie plus rien depuis ${dur(liveAge() * 1000)} : MT5 est-il ouvert et connecté ?`]);
      const dbl = autoDoubles(); vu(VUS.pont);
      if (dbl.length) out.push(['danger', `Desk Key est en AUTO sur deux ordinateurs (versions ${dbl.map(esc).join(' et ')}) : le même trade peut partir deux fois. Gardez AUTO : OUI sur un seul, et AUTO : NON sur l'autre.`]);
      else if (VUS.pont.size > 1) out.push(['warn', `Deux ordinateurs envoient des données (DeskUS_Bridge ${[...VUS.pont.keys()].sort().map(esc).join(' et ')}). Un seul suffit : retirez DeskUS_Bridge du portable.`]);
      if (MAIN && !MAIN.main) { const pr = COMPTES.find(c => c.main); out.push(['compte', `<span>Vous regardez <b>${esc(nomCompte(MAIN))}</b> (${esc(typeCompte(MAIN)[0])}), pas votre compte principal.</span>${pr ? ` <button class="btn small" data-compte="${esc(pr.login)}">Revenir à ${esc(nomCompte(pr))}</button>` : ''}`]); }
      if (MAIN_ERR && (OTHER || CHOIX || store.get('dk.main', ''))) out.push(['warn', 'Suivi du compte illisible pour le moment (' + esc(MAIN_ERR) + '). Vérifiez dans MT5 avant de vous fier aux marges.']);
      const calme = !MAIN || liveAge() > 120;   // compte suivi en direct : l'autre ordinateur ne gêne pas
      if (OTHER === '0' && calme) out.push(['warn', 'MT5 est ouvert mais pas connecté au courtier : les chiffres affichés sont les derniers connus.']);
      else if (OTHER && OTHER !== '0' && calme) { const o = COMPTES.find(c => c.login === OTHER); out.push(['warn', `MT5 envoie en ce moment un autre compte (${o ? esc(nomCompte(o)) : 'n° …' + esc(OTHER.slice(-3))}). Vous voyez la dernière donnée connue de ${MAIN ? esc(nomCompte(MAIN)) : 'votre compte'}.${o ? ` <button class="btn small" data-compte="${esc(o.login)}">Voir ${esc(nomCompte(o))}</button>` : ''}`]); }
      if (['open', 'entry'].includes(ph.phase)) PROFILES.forEach(p => { if (!todaySetup(p) && !pasInstalle(p) && !(MAIN && !MAIN.main && !SETUPS.some(x => x.profile === p.id && x.data.live && x.data.acc))) out.push(['warn', `Desk Key ne tourne pas sur ${esc(p.name)} : aucun setup reçu aujourd'hui.`]); });
      PROFILES.forEach(p => { const t = todaySetup(p), f = t && feuOf(t.data); if (f && f.rouge) out.push(['warn', `${esc(p.name)} sous feu rouge aujourd'hui (10 derniers setups ${fmtR(f.s)}) : ${f.on ? 'pas de trade, la règle est suivie à blanc' : 'feu désactivé dans Desk Key, prudence'}.`]); });
      const F = ftmoNumbers();
      if (F) {
        if (F.dayLeft <= 0) out.push(['danger', `Limite de perte du jour atteinte (${fmtE(F.dayLoss)} sur ${fmtE(F.dailyLimit)}).`]);
        else if (F.dayLeft < PREF.risk) out.push(['danger', `Il reste ${fmtE(F.dayLeft)} avant la limite FTMO du jour : moins d'un trade à ${fmtE(PREF.risk)}.`]);
        if (F.maxLeft < PREF.risk * 2) out.push(['danger', `Plus que ${fmtE(F.maxLeft)} avant la perte maximale FTMO.`]);
        (LIVE.data.positions || []).forEach(p => { if (!p.sl) out.push(['danger', `Position ${esc(p.sym)} ouverte sans stop loss.`]); });
      }
      PROFILES.forEach(p => { const st = seriesFor([p.id]); const v = verdict(st, p.stats && p.stats.expect); if (v[0] === 'bear') out.push(['danger', `${esc(p.name)} : ${esc(v[1])} (série ${st.cur}, creux ${fmtN(st.dd, 1)} R).`]); });
    }
    $('#alerts').innerHTML = out.map(([c, t]) => `<div class="alert ${c}">${t}</div>`).join('');
  }

  /* ================= Chargements ================= */
  async function loadProfiles() {
    try {
      const all = await rpc('desk_profiles_read', {});
      PROFILES = all.filter(p => !(p.rules && p.rules.combined));
      const c = all.find(p => p.rules && p.rules.combined); COMBINED = c ? c.stats : null;
      store.set('dk.profiles', PROFILES); store.set('dk.combined', COMBINED);
      $('#profilesInfo').textContent = 'Actifs suivis : ' + PROFILES.map(p => p.name).join(', ') + '.';
      renderAll();
    } catch (e) { /* on garde la copie locale */ }
  }
  async function loadSetups() {
    if (!LIVE.key) return;
    const g = GEN;
    try {
      sinceFor(LIVE.key + '|' + CHOIX);
      const first = !SINCE.setups;
      const r = await rpc('desk_setups_since', Object.assign({ p_key: LIVE.key, p_since: SINCE.setups, p_days: 400 }, CHOIX ? { p_login: CHOIX } : {}));
      if (g !== GEN) return;
      if (first) TESTS.clear();
      const got = (r && r.rows) || [], rows = splitTests(got);
      noterAuto(rows);
      if (first) SETUPS = rows;
      else if (rows.length) {
        const m = new Map(SETUPS.map(x => [x.profile + '|' + x.date, x]));
        rows.forEach(x => m.set(x.profile + '|' + x.date, x));
        SETUPS = [...m.values()].sort((a, b) => (b.date > a.date) - (b.date < a.date) || (a.profile > b.profile) - (a.profile < b.profile));
      }
      if (r && r.now) SINCE.setups = r.now;
      SETUPS_AT = Date.now();
      if (first || got.length) renderAll(); else renderLight();
    } catch (e) { /* nouvel essai */ }
  }
  async function loadEvents() {
    const t = nyToday(), to = new Date(Date.UTC(t.y, t.m - 1, t.d) + 10 * 86400000).toISOString().slice(0, 10);
    try { EVENTS = await rpc('desk_events_read', { p_from: t.str, p_to: to }) || []; if (active('jour')) renderNews(); } catch (e) { /* calendrier indisponible */ }
  }
  async function poll(force) {
    if (!LIVE.key || LIVE.busy) return;
    if (!force && document.hidden && LIVE.n % 4 !== 0) { LIVE.n++; return; }
    LIVE.busy = true; const g = GEN;
    try {
      sinceFor(LIVE.key + '|' + CHOIX);
      const full = force || !SINCE.trades;
      const d = await rpc('desk_read', { p_key: LIVE.key, p_trades: full, p_bars_after: 9e12 });
      if (g !== GEN) return;
      LIVE.readAt = Date.now(); LIVE.err = '';
      if (d.trades) { LIVE.trades = d.trades; delete d.trades; SINCE.trades = d.now || 0; }
      else if (LIVE.n % 10 === 0) {
        const t = await rpc('desk_trades_since', { p_key: LIVE.key, p_since: SINCE.trades });
        if (g !== GEN) return;
        if (t && t.trades && t.trades.length) {
          const m = new Map(LIVE.trades.map(x => [String(x.data && x.data.id), x]));
          t.trades.forEach(x => m.set(String(x.data && x.data.id), x));
          LIVE.trades = [...m.values()].sort((a, b) => ((b.data && b.data.tc) || 0) - ((a.data && a.data.tc) || 0));
        }
        if (t && t.now) SINCE.trades = t.now;
      }
      const A = d.account, vide = !!A && (!A.login || (!num(A.bal) && !num(A.eq)));
      const ailleurs = () => A && (vide || (MAIN && String(A.login) !== String(MAIN.login)));
      if (!MAIN || force || LIVE.n % 20 === 0) await loadMain(); else if (ailleurs()) await loadMain(true);
      if (g !== GEN) return;
      vu(VUS.pont, liveAgeOf(d) < 120 && A && MAIN && String(A.login) === String(MAIN.login) ? d.v : '');   // un autre ordinateur sur un autre compte est normal
      OTHER = null;
      if (ailleurs()) {
        OTHER = vide ? '0' : String(A.login);
        // l'âge se compte avec l'heure du serveur de cette lecture : une donnée ancienne ne passe jamais pour du direct
        d.account = MAIN ? MAIN.account : null; d.positions = MAIN ? MAIN.positions : []; d.updated_at = MAIN ? MAIN.updated_at : 0;
      } else if (A && !MAIN && (CHOIX || store.get('dk.main', '')) && (CHOIX || store.get('dk.main', '')) !== String(A.login)) {
        OTHER = String(A.login); d.account = null; d.positions = []; d.updated_at = 0;   // compte suivi illisible : ne pas montrer l'autre à sa place
      }
      LIVE.data = d;
      if (d.account && d.account.cur && d.account.cur !== CUR) { CUR = d.account.cur; store.set('td.cur', CUR); }
      if (Date.now() - SETUPS_AT > 10000) await loadSetups(); else renderLight();
    } catch (e) {
      if (g !== GEN) return;
      LIVE.err = /unknown key/.test(e.message) ? 'Clé inconnue : reconnectez MT5 dans Réglages.' : 'Service injoignable (' + e.message + ').';
      renderTop(); showOrTest();
    } finally { if (g === GEN) { LIVE.n++; LIVE.busy = false; } }
  }

  /* ================= Rendu ================= */
  let compteVu = '';
  const signeCompte = () => { const a = account() || {}; return [a.login, a.eq, a.bal, LIVE.trades.length, MAIN && MAIN.days && MAIN.days.length, MAIN && JSON.stringify(MAIN.meta), liveOn(), Math.floor(liveAge() / 60), a.init].join('|'); };
  function majCompte() {
    const pos = $$('#compteBody .tbl-wrap').map(x => x.scrollLeft); renderCompte(); compteVu = signeCompte();
    $$('#compteBody .tbl-wrap').forEach((x, i) => { if (pos[i]) x.scrollLeft = pos[i]; });
  }
  function renderLight() { renderComptes(); if (active('compte') && signeCompte() !== compteVu) majCompte(); renderTop(); if (active('jour')) { renderProfiles(); renderFtmo(); } if (active('reglages')) { renderMt5Settings(); renderMesComptes(); } }
  function renderAll() {
    renderTop(); renderComptes();
    if (active('jour')) { renderSession(); renderProfiles(); renderNews(); renderFtmo(); }
    if (active('compte')) majCompte();
    if (active('journal')) renderJournal();
    if (active('suivi')) renderSuivi();
    if (active('regles')) renderRules();
    if (active('reglages')) { renderMt5Settings(); renderMesComptes(); }
    if (active('simu') && window.DeskSim) window.DeskSim.show();
    if (active('risque') && window.DeskRisque) window.DeskRisque.show();
    showOrTest();
  }

  let rsz = 0; window.addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { if (active('compte')) renderCompte(); }, 250); });
  initPrefs();
  const savedTab = store.get('dk.tab', 'jour');
  if ($('#tab-' + savedTab)) showTab(savedTab); else renderAll();
  tickClock(); setInterval(tickClock, 1000);
  setInterval(() => { if (active('jour')) renderSession(); }, 30000);
  loadProfiles(); setInterval(loadProfiles, 30 * 60 * 1000);
  loadEvents(); setInterval(loadEvents, 30 * 60 * 1000);
  if (LIVE.key) { poll(true); loadSetups(); }
  setInterval(() => poll(false), 3000);
})();
