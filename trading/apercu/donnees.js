/* Desk US · aperçu : lecture des données et calculs.
   Cette page LIT, elle n'écrit rien : seules les six lectures de LECTURES peuvent partir vers la base, tout autre appel est refusé ici.
   Les calculs viennent de trading/assets/app.js (limites FTMO, versements, résultat en R) : mêmes chiffres que le site.
   Sans affichage : tout est utilisable dans Node pour les tests. */
(function (racine) {
  'use strict';
  const AP = racine.AP = racine.AP || {};

  /* ================= Heures ================= */
  const TZP = 'Europe/Paris', TZN = 'America/New_York', formats = {};
  function parts(tz, d) {
    const f = formats[tz] || (formats[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
    const o = {}; for (const p of f.formatToParts(d)) o[p.type] = p.value;
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute };
  }
  function zone(tz, y, m, d, h, mi) {
    const g = Date.UTC(y, m - 1, d, h, mi || 0), p = parts(tz, new Date(g));
    return new Date(g - (Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - g));
  }
  const pad = v => String(v).padStart(2, '0');
  const date = v => v instanceof Date ? v : new Date(v * 1000);
  const jourDe = (tz, v) => { const p = parts(tz, date(v)); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
  const jourParis = v => jourDe(TZP, v), jourNY = v => jourDe(TZN, v);
  const plus = (j, n) => new Date(Date.parse(j + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
  const semaine = j => new Date(j + 'T12:00Z').getUTCDay();   // 0 = dimanche
  const heure = v => { const p = parts(TZP, date(v)); return p.h + ' h' + (p.mi ? ' ' + pad(p.mi) : ''); };
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const nomJour = (j, an) => { const [y, m, d] = j.split('-').map(Number); return `${JOURS[semaine(j)]} ${d === 1 ? '1er' : d} ${MOIS[m - 1]}${an ? ' ' + y : ''}`; };
  const dateFr = j => { const [, m, d] = j.split('-').map(Number); return `${d === 1 ? '1er' : d} ${MOIS[m - 1]}`; };
  const duree = s => { const m = Math.max(0, Math.round(s / 60)); return m < 1 ? 'moins d\'une minute' : m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + pad(m % 60) : '') : Math.floor(m / 1440) + (m < 2880 ? ' jour' : ' jours'); };

  /* ================= Robots et fenêtres (mêmes heures que Desk Key 1.21) ================= */
  const ROBOTS = [
    { id: 'UK100M', nom: 'FTSE matin', le: 'le FTSE du matin', du: 'du FTSE du matin', court: 'le FTSE', sym: 'UK100.cash', profil: 'FTSE matin', londres: true },
    { id: 'XAUUSD3', nom: 'Or 5R', le: 'l\'Or 5R', du: 'de l\'Or 5R', court: 'l\'or', sym: 'XAUUSD', profil: 'Or 5R' },
    { id: 'US100', nom: 'US100', le: 'l\'US100', du: 'de l\'US100', court: 'l\'US100', sym: 'US100.cash', profil: '' },
    { id: 'UK100', nom: 'FTSE après-midi', le: 'le FTSE de l\'après-midi', du: 'du FTSE de l\'après-midi', court: 'le FTSE', sym: 'UK100.cash', profil: '', londres: true },
    { id: 'SP500', nom: 'SP500', le: 'le SP500', du: 'du SP500', court: 'le SP500', sym: 'US500.cash', profil: '' },
    { id: 'XAUUSD', nom: 'Or', le: 'l\'or', du: 'de l\'or', court: 'l\'or', sym: 'XAUUSD', profil: '' }
  ];
  const robot = id => ROBOTS.find(r => r.id === id) || null;
  const SYMS = [[/^(UK100|FTSE)/i, 'FTSE', 'le FTSE'], [/^(US100|NAS100|USTEC)/i, 'US100', 'l\'US100'], [/^(US500|SPX)/i, 'SP500', 'le SP500'], [/^(XAU|GOLD)/i, 'Or', 'l\'or']];
  const actif = s => { const x = SYMS.find(q => q[0].test(s || '')); return x ? { nom: x[1], court: x[2] } : { nom: String(s || '?'), court: String(s || 'cet actif') }; };

  // jours où l'or s'arrête plus tôt (même liste que FerieUS dans Desk Key)
  function ferieUS(j) {
    const [, m, d] = j.split('-').map(Number), w = semaine(j), n = Math.floor((d - 1) / 7) + 1;
    if (w === 1 && ((m === 1 && n === 3) || (m === 2 && n === 3) || (m === 5 && d > 24) || (m === 9 && n === 1))) return true;
    if (m === 11 && ((w === 4 && n === 4) || (w === 5 && d >= 23 && d <= 29))) return true;
    if (m === 6 && (d === 19 || (d === 18 && w === 5) || (d === 20 && w === 1))) return true;
    if (m === 7 && (d === 4 || (d === 3 && w === 5) || (d === 5 && w === 1))) return true;
    return m === 12 && d === 24;
  }
  const eteUS = j => { const [y, m, d] = j.split('-').map(Number); return zone(TZN, y, m, d, 12).getUTCHours() === 16; };
  function fenetre(id, j) {
    const [y, m, d] = j.split('-').map(Number), N = (h, mi) => zone(TZN, y, m, d, h, mi), P = (h, mi) => zone(TZP, y, m, d, h, mi);
    let f;
    if (id === 'UK100M') f = { deb: P(8), fin: P(12), sortie: P(17, 30) };
    else if (id === 'XAUUSD3') { const c = ferieUS(j); f = { deb: N(8, 30), fin: N(c ? 12 : 14), sortie: c ? N(12, 45) : new Date(Math.min(P(22), N(16, 40))) }; }
    else { const o = id === 'US100' || id === 'UK100' || eteUS(j) ? 9 : 10; f = { deb: N(o), fin: N(o + (id === 'XAUUSD' ? 2 : 1)), sortie: N(o + 3) }; }   // US100 et FTSE : 9:00 NY toute l'année ; SP500 et or : 10:00 NY l'hiver, 9:00 l'été
    const t = PLUS_TOT[j] && PLUS_TOT[j][(robot(id) || {}).sym];
    if (t) { const [h, mi] = t.split(':').map(Number), x = P(h, mi); if (x < f.sortie) f.sortie = x; f.coupe = x; }
    return f;
  }

  /* ================= Jours fermés =================
     Londres : page « business days » du London Stock Exchange (2027). New York : communiqué NYSE du 22/12/2026 (2027).
     Fin 2026 : « Trading Update » de FTMO du 25/12/2026 (UK100 fermé le 28/12, ferme à 13 h 50 Paris le 31/12, tout fermé le 01/01). */
  const LONDRES = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28'];
  const NEWYORK = ['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24'];
  const TOUT = { '2026-12-25': 'Noël', '2027-01-01': 'le Nouvel An', '2027-03-26': 'le Vendredi saint' };
  const PLUS_TOT = { '2026-12-31': { 'UK100.cash': '13:50' } };
  // '' = le robot peut travailler ce jour-là ; sinon la raison, en quelques mots
  function ferme(id, j) {
    const w = semaine(j), r = robot(id) || {};
    if (w === 0 || w === 6) return 'Week-end';
    if (TOUT[j]) return 'Marché fermé';
    if (r.londres && LONDRES.includes(j)) return 'Londres est fermé';
    const f = fenetre(id, j); if (f.coupe && f.coupe <= f.deb) return `Le FTSE ferme à ${heure(f.coupe)}`;
    if (id === 'XAUUSD3') { const a = sansOr5(j); if (a) return `Jour de ${a === 'Fed' ? 'décision de la Fed' : a}`; }
    return '';
  }

  /* ================= Annonces =================
     Or 5R : pas de trade les jours de CPI, de NFP et de Fed (dates de Desk Key 1.21). Liste complète jusqu'en mars 2027. */
  const O3 = { CPI: ['2027-01-13', '2027-02-11', '2027-03-10', '2027-07-14', '2027-08-11'], NFP: ['2027-01-08', '2027-02-05', '2027-03-05', '2027-04-02', '2027-07-02', '2027-08-06'], Fed: ['2027-01-27', '2027-03-17', '2027-04-28', '2027-06-09', '2027-07-28', '2027-09-15', '2027-11-17'] };
  const LISTE_JUSQUA = '2027-03-31', HEURE_O3 = { CPI: [8, 30], NFP: [8, 30], Fed: [14, 0] }, VU_O3 = { CPI: /CPI|inflation/i, NFP: /NFP|emploi/i, Fed: /\bFed\b|FOMC/i };
  function sansOr5(j) { for (const k in O3) if (O3[k].includes(j)) return k; const e = E.evts.find(x => x.date === j && Object.values(VU_O3).some(r => r.test(x.name))); return e ? Object.keys(VU_O3).find(k => VU_O3[k].test(e.name)) : ''; }
  function annonces(j) {
    const [y, m, d] = j.split('-').map(Number), L = E.evts.filter(x => x.date === j).map(x => { const [h, mi] = String(x.time).split(':').map(Number); return { nom: x.name, t: zone(TZN, y, m, d, h, mi) }; });
    for (const k in O3) if (O3[k].includes(j) && !L.some(x => VU_O3[k].test(x.nom))) L.push({ nom: k === 'Fed' ? 'Décision de la Fed' : k, t: zone(TZN, y, m, d, ...HEURE_O3[k]) });
    return L.sort((a, b) => a.t - b.t);
  }

  /* ================= Service ================= */
  const URL_SB = 'https://xakrdapoxthvvqpyjuji.supabase.co', CLE_SB = 'sb_publishable_Hzn2bTrae-TflG_HCzLVWg_QYF4l0ec';   // clé publique par conception
  const LECTURES = ['desk_profiles_read', 'desk_account_read', 'desk_read', 'desk_trades_since', 'desk_setups_since', 'desk_events_read'];
  async function lire(fn, args) {
    if (!LECTURES.includes(fn)) throw new Error('cet aperçu ne fait que lire : ' + fn);
    const r = await fetch(`${URL_SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CLE_SB }, body: JSON.stringify(args || {}) });
    const t = await r.text(); let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { /* texte brut */ }
    if (!r.ok) throw new Error((b && (b.message || b.hint)) || 'HTTP ' + r.status);
    return b;
  }
  const garde = {
    lire(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } },
    noter(k, v) { if (!/^ap\./.test(k)) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }   // jamais les clés du site
  };

  /* ================= État =================
     V : un compte par numéro {login, main, meta, account, positions, days, updated_at, setups:Map, depuis} */
  const E = { cle: '', login: '', V: {}, ordre: [], trades: new Map(), tDepuis: 0, profils: [], evts: [], err: '', decalage: 0, autre: null, pret: false, n: 0, gen: 0, occupe: false };
  const maintenant = () => new Date(Date.now() + E.decalage);
  const compte = l => E.V[l] || (E.V[l] = { login: l, main: false, meta: {}, account: null, positions: [], days: [], updated_at: 0, setups: new Map(), depuis: 0 });
  function noterCompte(r) {
    if (!r) return null;
    if (r.now) E.decalage = r.now * 1000 - Date.now();
    if (Array.isArray(r.accounts)) { E.ordre = r.accounts.map(a => String(a.login)); r.accounts.forEach(a => { const c = compte(String(a.login)); c.main = !!a.main; c.meta = a.meta || {}; if (!c.account) { c.account = { login: a.login, bal: a.bal, eq: a.eq, init: a.init, cur: a.cur }; c.updated_at = a.updated_at || 0; } }); }
    if (!r.login) return null;
    const c = compte(String(r.login));
    c.main = r.main !== false; c.meta = r.meta || {}; c.account = r.account || null; c.positions = Array.isArray(r.positions) ? r.positions : []; c.updated_at = r.updated_at || 0;
    if (r.days) c.days = r.days.slice().sort((a, b) => a.date < b.date ? -1 : 1);
    if (!E.ordre.includes(c.login)) E.ordre.push(c.login);
    return c;
  }
  function noterSetups(l, r) { const c = compte(l); ((r && r.rows) || []).forEach(x => { if (x.profile !== 'XAUPB') c.setups.set(x.profile + '|' + x.date, x); }); if (r && r.now) c.depuis = r.now; }
  function noterTrades(r) { ((r && r.trades) || []).forEach(x => { if (x.data) E.trades.set(String(x.data.id), x.data); }); if (r && r.now) E.tDepuis = r.now; }

  async function tour(force) {
    if (!E.cle || E.occupe) return; if (!force && typeof document !== 'undefined' && document.hidden) return;
    E.occupe = true; const g = E.gen, k = { p_key: E.cle };
    try {
      const n = E.n++, complet = force || !E.pret || n % 12 === 0;
      const r = await lire('desk_account_read', Object.assign({}, k, E.login ? { p_login: E.login } : {}, complet ? {} : { p_light: true })); if (g !== E.gen) return;
      const c = noterCompte(r);
      if (!c) { if (E.login && r) { E.login = ''; garde.noter('ap.compte', ''); E.n = 0; } E.pret = true; E.err = ''; return; }   // compte choisi introuvable : retour au principal
      const l = E.login || c.login; E.login = l;
      const travaux = [];
      if (complet) E.ordre.filter(x => x !== l).forEach(x => travaux.push(lire('desk_account_read', Object.assign({ p_login: x, p_light: true }, k)).then(noterCompte)));
      if (complet || n % 2 === 0) travaux.push(lire('desk_setups_since', Object.assign({ p_since: c.depuis, p_days: 60, p_login: l }, k)).then(x => noterSetups(l, x)));
      if (complet) E.ordre.filter(x => x !== l).forEach(x => travaux.push(lire('desk_setups_since', Object.assign({ p_since: compte(x).depuis, p_days: 60, p_login: x }, k)).then(y => noterSetups(x, y))));
      if (!E.tDepuis) travaux.push(lire('desk_read', Object.assign({ p_trades: true, p_bars_after: 9e12 }, k)).then(x => { noterTrades(x); noterAutre(x, c); }));
      else if (n % 4 === 0 || force) travaux.push(lire('desk_trades_since', Object.assign({ p_since: E.tDepuis }, k)).then(noterTrades));
      if (E.tDepuis && age(c, maintenant()) > 60 && n % 3 === 0) travaux.push(lire('desk_read', Object.assign({ p_trades: false, p_bars_after: 9e12 }, k)).then(x => noterAutre(x, c)));
      if (!E.profils.length || n % 360 === 0) travaux.push(lire('desk_profiles_read', {}).then(x => { E.profils = x || []; }));
      if (!E.evtsLus || n % 360 === 0) { const j = jourNY(maintenant()); travaux.push(lire('desk_events_read', { p_from: j, p_to: plus(j, 14) }).then(x => { E.evts = x || []; E.evtsLus = true; })); }
      const res = await Promise.allSettled(travaux); if (g !== E.gen) return;
      const rate = res.find(x => x.status === 'rejected'); if (rate) throw rate.reason;
      if (age(c, maintenant()) <= 60) E.autre = null;
      E.pret = true; E.err = '';
    } catch (e) {
      if (g !== E.gen) return;
      E.err = /unknown key/.test(e.message) ? 'cle' : 'service'; if (E.err === 'service' && !E.errDepuis) E.errDepuis = maintenant();
    } finally { if (g === E.gen) { E.occupe = false; if (!E.err) E.errDepuis = null; if (AP.surLecture) AP.surLecture(); } }
  }
  // le dernier envoi de MT5, quel que soit le compte : dit si MT5 est ouvert sans courtier, ou sur un autre compte
  function noterAutre(d, c) {
    const a = d && d.account, frais = d && d.updated_at && d.now - d.updated_at < 90; E.autre = null;
    if (!a || !frais) return;
    if (!a.login || (!Number(a.bal) && !Number(a.eq))) E.autre = '0'; else if (String(a.login) !== c.login) E.autre = String(a.login);
  }
  function choisir(l) { if (l === E.login) return; E.login = l; garde.noter('ap.compte', l); E.gen++; E.occupe = false; E.n = 1; E.autre = null; compte(l); tour(true); }

  /* ================= Calculs (repris du site) ================= */
  const REGLES = { challenge: { daily: 5, max: 10, target: 10 }, verification: { daily: 5, max: 10, target: 5 }, funded: { daily: 5, max: 10, target: 0 }, demo: { daily: 5, max: 10, target: 0 }, perso: { daily: 0, max: 0, target: 0 } };
  const TYPES = { funded: ['Compte financé', '#f3f4f8', 'le financé'], challenge: ['Challenge', '#ffd479', 'le challenge'], verification: ['Vérification', '#ffd479', 'la vérification'], demo: ['Démo', '#8dbdff', 'la démo'], perso: ['Compte propre', '#b093ff', 'le compte propre'] };
  const nb = v => { const x = parseFloat(v); return isFinite(x) ? x : NaN; };
  const typeDe = c => TYPES[c && c.meta && c.meta.phase] ? c.meta.phase : 'inconnu';
  const nomDe = c => { const t = typeDe(c), base = TYPES[t] ? TYPES[t][0] : 'Compte', memes = E.ordre.filter(l => typeDe(E.V[l]) === t).length, i = capital(c); return base + (memes > 1 && i ? ' ' + Math.round(i / 1000) + 'k' : ''); };
  const capital = c => { const i = nb(c.meta && c.meta.init); if (i > 0) return i; const a = c.account || {}; return a.init > 0 ? a.init : a.bal > 0 ? a.bal : 0; };
  function regles(c) { const m = c.meta || {}, R = Object.assign({ phase: typeDe(c), init: capital(c) }, REGLES[m.phase] || REGLES.demo); ['daily', 'max', 'target'].forEach(k => { if (m[k] != null && nb(m[k]) >= 0) R[k] = nb(m[k]); }); return R; }
  const age = (c, now) => c && c.updated_at ? now / 1000 - c.updated_at : Infinity;
  const GARDE = 4.6, FREIN = 3, PALIER2 = 6;   // réglages d'origine de Desk Key 1.21 : le réglage exact de MT5 n'est pas envoyé
  function limites(c, now) {
    const a = c.account; if (!a) return null;
    const R = regles(c), init = R.init, vieux = a.t > 0 && jourParis(a.t) < jourParis(now);   // donnée d'hier : la perte du jour est repartie de zéro à minuit
    const debut = vieux ? a.bal : isFinite(a.day_pl) ? a.bal - a.day_pl : (a.day_start || a.bal);
    const perteJour = Math.max(0, debut - a.eq), plancher = init * (1 - R.max / 100);
    return { R, init, debut, perteJour, resteJour: R.daily > 0 ? init * R.daily / 100 - perteJour : NaN, plancher, resteTotal: R.max > 0 ? a.eq - plancher : NaN,
      jour: a.eq - debut, garde: R.daily > 0 ? init * GARDE / 100 : NaN, place: R.daily > 0 ? init * GARDE / 100 + a.bal - debut : NaN, seuil: init * (1 - FREIN / 100), moitie: R.max > 0 && a.bal <= init * (1 - FREIN / 100) + .005, moitieHier: R.max > 0 && debut <= init * (1 - FREIN / 100) + .005 };
  }
  // versements : ce qui manque au capital envoyé par MT5 a été retiré ; premier versement 14 jours après le premier trade, puis un mois après chaque versement
  function versements(c, trades, now) {
    const init = capital(c), auj = jourParis(now), sorties = []; let dep = init;
    c.days.forEach(d => { const v = nb(d.init); if (!(v > 0)) return; if (dep - v >= 1) sorties.push({ date: d.date, usd: dep - v }); dep = v; });
    const cur = nb((c.account || {}).init); if (cur > 0 && dep - cur >= 1) sorties.push({ date: auj, usd: dep - cur });
    const t1 = Math.min(...trades.map(t => t.to || t.tc), ...c.positions.map(p => nb(p.to)).filter(v => v > 0)); let suite = null;
    if (sorties.length || isFinite(t1)) {
      const [y, m, d] = (sorties.length ? sorties[sorties.length - 1].date : jourParis(t1)).split('-').map(Number);
      const x = sorties.length ? new Date(Date.UTC(y, m, Math.min(d, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))) : new Date(Date.UTC(y, m - 1, d + 14));
      suite = { date: x.toISOString().slice(0, 10), premier: !sorties.length, jours: Math.round((x - Date.parse(auj)) / 864e5) };
    }
    return { sorties, retire: sorties.reduce((s, x) => s + x.usd, 0), suite };
  }
  const enR = t => t.sl > 0 && Math.abs(t.pi - t.sl) > 0 ? (t.px - t.pi) * t.dir / Math.abs(t.pi - t.sl) : NaN;
  const feu = d => d && d.feu ? { rouge: d.feu.c === 'rouge', s: nb(d.feu.s), n: nb(d.feu.n), actif: d.feu.on !== false } : null;
  const bloque = d => { const x = feu(d); return !!(x && x.rouge && x.actif); };

  // trades clôturés d'un compte, du plus ancien au plus récent ; robot = null si le trade n'est relié à aucun setup
  function liens(c) { const m = new Map(); c.setups.forEach(x => { for (const k of ['pris', 'pris2']) if (x.data[k]) m.set(String(x.data[k].id), { robot: x.profile, setup: x.data, date: x.date, second: k === 'pris2' }); }); return m; }
  function tradesDe(c) {
    const L = liens(c);
    return [...E.trades.values()].filter(t => t && String(t.acc) === c.login && isFinite(t.tc)).sort((a, b) => a.tc - b.tc).map(t => {
      const l = L.get(String(t.id)) || {}, r = enR(t), a = actif(t.sym), b = l.robot ? robot(l.robot) : null;
      return Object.assign({}, t, { net: nb(t.net) || 0, r, robot: l.robot || null, setup: l.setup || null, date: jourParis(t.tc), nom: b ? b.nom : a.nom, court: b ? b.court : a.court, sortie: sortieDe(t, r) });
    });
  }
  const sortieDe = (t, r) => { const e = Math.abs(t.pi - t.sl); return t.tp > 0 && (t.px - t.tp) * t.dir >= -(t.sl > 0 ? e * .06 : 0) ? 'objectif' : t.sl > 0 && r <= -.9 ? 'stop' : 'autre'; };
  // valeur d'un point pour un lot : lue sur la position, sinon sur un trade déjà fermé du même actif, sinon valeur habituelle chez FTMO
  function valeur(sym, p) {
    const de = (x, prix) => { const e = (prix - (x.po || x.pi)) * x.dir * x.vol; return Math.abs(x.pl) >= 20 && Math.abs(e) > 0 ? x.pl / e : NaN; };
    let v = p ? de(p, p.pc) : NaN; if (v > 0) return v;
    for (const t of [...E.trades.values()].sort((a, b) => b.tc - a.tc)) if (t.sym === sym) { v = de(t, t.px); if (v > 0) return v; }
    return /^XAU|^GOLD/i.test(sym) ? 100 : /^UK100/i.test(sym) ? 1.27 : 1;
  }
  function positionsDe(c) {
    const L = liens(c);
    return c.positions.map(p => {
      const l = L.get(String(p.id)) || {}, b = l.robot ? robot(l.robot) : null, a = actif(p.sym), k = valeur(p.sym, p) * p.vol;
      return Object.assign({}, p, { robot: l.robot || null, setup: l.setup || null, nom: b ? b.nom : a.nom, court: b ? b.court : a.court, sansStop: !(p.sl > 0), risque: p.sl > 0 ? (p.po - p.sl) * p.dir * k : NaN, vise: p.tp > 0 ? (p.tp - p.po) * p.dir * k : NaN, r: p.sl > 0 ? (p.pc - p.po) * p.dir / Math.abs(p.po - p.sl) : NaN });
    });
  }

  /* ================= Pourquoi un robot n'a rien pris, en mots simples ================= */
  const h2 = s => String(s).replace(/(\d{1,2}):(\d\d)/g, (_, a, b) => +a + ' h' + (b === '00' ? '' : ' ' + b)).replace(/ Paris/g, '');
  function pourquoi(d) {
    const i = d.raison || d.info || '', x = r => r.exec(i); let m;
    if (bloque(d)) return 'Feu rouge : ses 10 derniers setups perdent, au total.';
    if (d.etat === 'ignore') return `Prix revenu à 50 %${d.fill ? ' à ' + heure(d.fill) : ''}, avant la fenêtre.`;
    if (d.etat === 'expire') return 'Setup trouvé, mais le prix n\'est pas revenu à 50 % à temps.';
    if ((m = x(/jour d'annonce : (.+)/))) return `Jour de ${m[1] === 'Fed' ? 'décision de la Fed' : m[1]} : cette règle ne trade pas ce jour-là.`;
    if ((m = x(/^(H1|H4) et (H1|H4|Daily) (pas d'accord|en conflit)/))) return `${m[1]} et ${m[2]} ne vont pas dans le même sens.`;
    if (x(/H4 et H1 sans tendance|H1 et H4 sans tendance/)) return 'Ni le H4 ni le H1 n\'ont de tendance.';
    if (x(/H4 sans tendance/)) return 'Le H4 n\'a pas de tendance.';
    if (x(/H4 contre le trade/)) return 'Le H4 allait contre le trade.';
    if ((m = x(/cassure trop molle : \+?([\d.,]+) pts, il faut ([\d.,]+)/))) return `Cassure trop faible : ${m[1]} points, il en faut ${m[2]}.`;
    if ((m = x(/liquidité externe à ([\d.,]+)R seulement \(il faut ([\d.,]+)R/))) return `L'objectif était à ${m[1]} R seulement, il faut au moins ${m[2]} R.`;
    if ((m = x(/premier retour à (\d+:\d+).*refusé : (.*)/))) return `Retour à 50 % à ${h2(m[1])}, mais ${/déséquilibre dans la jambe/.test(m[2]) ? 'sans déséquilibre dans la jambe' : /pas de déséquilibre/.test(m[2]) ? 'sans déséquilibre, et d\'un seul coup' : 'd\'un seul coup : la règle veut deux temps'}.`;
    if ((m = x(/extrême du Judas à (\d+:\d+)/))) return `Le Judas s'est formé à ${h2(m[1])}, trop tôt pour la règle.`;
    if ((m = x(/cassure refusée : \+?([\d.,]+) pts, il faut ([\d.,]+)/))) return `Cassure trop faible : ${m[1]} points, il en faut ${m[2]}.`;
    if (x(/range asiatique incomplet|pas de bougies/)) return 'Le marché était fermé.';
    if ((m = x(/pas de cassure valide avant (\d+:\d+)/))) return `Pas de cassure nette avant ${h2(m[1])}.`;
    if ((m = x(/pas de retour à 50 % valable avant (\d+:\d+)/))) return `Pas de retour à 50 % valable avant ${h2(m[1])}.`;
    if (i) return h2(i.charAt(0).toUpperCase() + i.slice(1)).replace(/\.?$/, '.');
    return d.judas ? 'Liquidité prise, mais pas de cassure ensuite.' : 'Le prix n\'est allé chercher aucune liquidité.';
  }
  // refus = la règle a dit non ; rien = rien ne s'est présenté ; pas pris = setup valable, sans trade sur ce compte
  const genre = d => d.etat === 'rempli' ? (d.pris ? 'pris' : bloque(d) ? 'refus' : 'manque') : d.etat === 'pas_de_trade' || d.etat === 'ignore' || /^cassure refusée/.test(d.info || '') ? 'refus' : 'rien';
  function refusDe(c) {
    const deb = (c.meta && c.meta.start) || '0000', T = tradesDe(c), P = c.positions;
    return [...c.setups.values()].filter(x => x.date >= deb && robot(x.profile) && !['Week-end', 'Marché fermé', 'Londres est fermé'].includes(ferme(x.profile, x.date)) && x.data.fini).map(x => {
      let g = genre(x.data); const s = (robot(x.profile) || {}).sym;
      if (g === 'manque' && (!x.data.live || T.some(t => t.sym === s && Math.abs(t.to - x.data.fill) < 1800) || P.some(p => p.sym === s && Math.abs(p.to - x.data.fill) < 1800))) g = 'pris';   // un trade du même actif est parti à ce moment : ce n'est pas un trade manqué
      return { date: x.date, robot: x.profile, nom: robot(x.profile).nom, genre: g, texte: g === 'manque' ? 'Setup valable, mais aucun trade sur ce compte.' : pourquoi(x.data), data: x.data };
    }).filter(x => x.genre !== 'pris').sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  }

  /* ================= Tout ce que l'agent et les écrans ont besoin de savoir ================= */
  function robotsDe(c, now, T, P, L) {
    const j = jourParis(now), muet = age(c, now) > 120;
    return ROBOTS.map(b => {
      const f = fenetre(b.id, j), x = c.setups.get(b.id + '|' + j), d = x ? x.data : null, non = ferme(b.id, j), ici = P.filter(p => p.robot === b.id), faits = T.filter(t => t.robot === b.id && t.date === j);
      const der = d && d.rUsd > 0 ? d : (([...c.setups.values()].filter(y => y.profile === b.id && y.data.rUsd > 0).sort((p, q) => p.date < q.date ? 1 : -1)[0]) || {}).data || null;
      const auto = d ? (d.live ? !!d.auto : null) : null, solde = (c.account || {}).bal || 0;
      const pct = der ? der.rUsd / solde * 100 : NaN;
      return { ...b, f, d, recu: x && x.at || 0, ferme: non, auto, dernier: der, version: (d || der || {}).v || '', pct: L && L.moitie ? pct / 2 : pct, usd: der ? der.rUsd / (L && L.moitie ? 2 : 1) : NaN, protection: der ? der.protection : null, feu: feu(d || der),
        avant: now < f.deb, dedans: now >= f.deb && now < f.fin, fini: now >= f.fin || !!(d && d.fini), positions: ici, trades: faits, installe: [...c.setups.values()].some(y => y.profile === b.id && y.data.live), muet };
    });
  }
  // les prochaines fenêtres, à partir de maintenant
  function prochaines(now, max) {
    const L = []; let j = jourParis(now);
    for (let k = 0; k < 12 && L.length < (max || 6); k++, j = plus(j, 1)) ROBOTS.filter(b => !ferme(b.id, j)).map(b => ({ ...b, date: j, f: fenetre(b.id, j) })).filter(x => x.f.deb > now).sort((a, b) => a.f.deb - b.f.deb).forEach(x => L.push(x));
    return L.slice(0, max || 6);
  }
  function bilan(T) {
    const n = T.length, g = T.filter(t => t.net > 0).length, avecR = T.filter(t => isFinite(t.r)); let serie = 0; for (let i = n - 1; i >= 0 && T[i].net < 0; i--) serie++;
    return { n, gagnants: g, perdants: T.filter(t => t.net < 0).length, net: T.reduce((s, t) => s + t.net, 0), r: avecR.reduce((s, t) => s + t.r, 0), nR: avecR.length, sansR: n - avecR.length, moyR: avecR.length ? avecR.reduce((s, t) => s + t.r, 0) / avecR.length : NaN, pct: n ? g / n * 100 : NaN, serie };
  }
  function vue(l, now) {
    const c = E.V[l]; if (!c || !c.account) return null; now = now || maintenant();
    const L = limites(c, now), T = tradesDe(c), P = positionsDe(c), j = jourParis(now), w = semaine(j), lundi = plus(j, w ? 1 - w : -6), R = robotsDe(c, now, T, P, L);
    const eng = P.reduce((s, p) => s + (p.risque > 0 ? p.risque : 0), 0);
    return { now, jour: j, c, login: l, nom: nomDe(c), type: typeDe(c), le: (TYPES[typeDe(c)] || [])[2] || 'ce compte', demo: typeDe(c) === 'demo', devise: (c.account.cur || 'USD') === 'EUR' ? '€' : '$', age: age(c, now), autre: E.autre, err: E.err, errDepuis: E.errDepuis,
      bal: c.account.bal, eq: c.account.eq, L, trades: T, positions: P, eng, marge: isFinite(L.place) ? Math.max(0, L.place - eng) : NaN, robots: R,
      auj: T.filter(t => t.date === j), semaine: T.filter(t => t.date >= lundi), lundi, prochaines: prochaines(now, 8), annonces: annonces(j), vers: versements(c, T, now), bilan: bilan(T), refus: refusDe(c), debut: c.meta && c.meta.start || (c.days[0] || {}).date || j };
  }
  // un souci, en une ligne : pour les autres comptes et la liste des comptes
  function souci(l, now) {
    const S = vue(l, now); if (!S) return '';
    const A = AP.phrase ? AP.phrase(S) : null; return A && A.alerte ? A.court : '';
  }
  const ensemble = () => { const p = E.profils.find(x => x.rules && x.rules.combined), s = (p && p.stats) || {}, x = s.expect || {}; return { gagnants: s.win3 || 41, moyR: x.meanR || .46, alarme: x.lsAlarm || 13, pire: s.ls || 12 }; };

  AP.t = { parts, zone, pad, jourParis, jourNY, plus, semaine, heure, nomJour, dateFr, duree, JOURS, MOIS, TZP, TZN };
  AP.d = { E, ROBOTS, robot, actif, fenetre, ferme, ferieUS, annonces, sansOr5, LONDRES, NEWYORK, TOUT, LISTE_JUSQUA, LECTURES, lire, garde, maintenant, tour, choisir, noterCompte, noterSetups, noterTrades, noterAutre, compte, nomDe, typeDe, TYPES, capital, regles, limites, versements, enR, feu, bloque, tradesDe, positionsDe, valeur, pourquoi, genre, refusDe, prochaines, bilan, vue, souci, ensemble, age, GARDE, FREIN, PALIER2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = AP;
})(typeof window !== 'undefined' ? window : globalThis);
