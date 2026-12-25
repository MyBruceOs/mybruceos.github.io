/* Desk US · simulateur : challenge FTMO à plusieurs comptes, compte financé, compte propre.
   Données (02/12/2026) : résultat de chaque séance du compte tel qu'il se trade avec Desk Key 1.17 / 1.18, en R du risque de base :
   US100 (9:00 NY toute l'année, 3R, feu rouge), SP500 et or (10:00 NY l'hiver, 9:00 NY l'été, 3R ; feu rouge sur le SP500,
   second trade sur l'or), FTSE de l'après-midi (2R) et FTSE matin (liquidité externe, risque × 0,8) ; frais compris.
   35 mois de janvier 2024 au 25 novembre 2026. Les parcours sont tirés par blocs de mois.
   Tous les comptes d'un parcours vivent les mêmes séances : ce sont les mêmes trades.
   Risque : rc = challenge (phase 1), rp2 = phase 2 (0 = comme la phase 1), rf = compte financé. */
(function (root) {
  'use strict';
  const MONTHS = [[[0,0],[0.96,0],[0,0],[-0.96,-0.96],[0,0],[2.95,0],[-1.05,-1.05],[1.91,0],[0,0],[2.11,0],[0,0],[0,0],[-0.13,-1.58],[0.59,-1.05],[1.85,-1.09],[0,0],[0,0],[5.95,-0.89],[0,0],[0,0],[-1.05,-1.05],[1.6,0]],[[1.03,0],[0,0],[-3.22,-3.22],[-1.16,-1.16],[-1.08,-1.08],[1.72,0],[0,0],[2.95,0],[0,0],[0,0],[2.03,0],[-1.05,-1.05],[0.8,-1.05],[-2.87,-3.12],[0,0],[-1.05,-1.05],[0,0],[-0.67,-0.94],[-1.05,-1.05],[-1.1,-1.1],[-0.02,-1.93]],[[2.68,0],[-1.05,-1.05],[-2.13,-2.13],[-0.9,-0.9],[0.87,0],[0,0],[0.67,0],[0,0],[1.61,0],[0,0],[-1.05,-1.05],[0,0],[-0.17,-0.17],[-1.05,-1.05],[0,0],[0,0],[-1.05,-1.05],[1.54,-1.05],[2.04,0],[-1.05,-1.05]],[[-1.05,-1.05],[5.82,0],[-1.93,-1.93],[4.52,0],[0,0],[0,0],[4.8,0],[4.86,0],[0,0],[1.03,-0.88],[2.95,0],[0,0],[-0.54,-0.54],[1.31,0],[0,0],[-1.05,-1.05],[0,0],[-3.25,-3.25],[-2.18,-2.18],[2.95,0],[-2.1,-2.15],[0,0]],[[1.9,-1.05],[1.9,-1.05],[0.18,0],[0,0],[0,0],[0,0],[2.09,-1.05],[1.23,-1.05],[1.85,0],[-0.9,-0.9],[0,0],[1.0,-1.95],[0,0],[3.47,0],[4.15,0],[0,0],[2.95,0],[1.15,0],[1.9,-1.05],[-1.05,-1.05],[-0.1,-1.05],[2.95,0],[7.16,-0.92]],[[-1.05,-1.05],[-1.41,-2.14],[-1.05,-1.05],[4.02,0],[-1.07,-1.07],[1.9,-1.05],[2.17,0],[-0.86,-0.86],[0,0],[0,0],[-1.49,-2.1],[-2.1,-2.1],[-1.05,-1.05],[-2.1,-2.1],[0,0],[0.97,-0.88],[-2.1,-2.1],[5.9,0],[1.92,0],[-0.29,-1.05]],[[-2.1,-2.1],[-1.05,-1.05],[2.78,-0.17],[0,0],[2.57,0],[-1.95,-1.95],[-1.05,-1.05],[0,0],[1.23,0],[0,0],[4.28,0],[-1.05,-1.05],[-1.05,-1.05],[2.75,-0.2],[2.95,0],[-0.94,-0.94],[-1.05,-1.05],[0,0],[2.95,0],[-0.88,-0.88],[5.25,0],[0,0],[-2.1,-2.1]],[[0,0],[-0.84,-0.84],[0,0],[1.0,0],[1.2,0],[-1.05,-1.05],[-1.68,-1.97],[0,0],[1.68,0],[-1.05,-1.05],[1.51,0],[2.07,-0.88],[-1.05,-1.05],[-1.96,-1.96],[2.95,0],[-1.05,-1.05],[3.18,0],[-1.05,-1.05],[3.29,-0.03],[0,0],[0,0],[-0.28,-2.1]],[[-1.13,-1.13],[1.9,-1.05],[1.89,0],[1.53,-1.05],[4.85,-1.05],[0.74,-0.21],[5.68,0],[-1.05,-1.05],[0,0],[-1.9,-1.9],[-0.66,-2.1],[-1.05,-1.05],[0,0],[-1.05,-1.05],[-1.94,-1.94],[0.88,0],[0,0],[1.85,0],[-1.05,-1.05],[0,0],[1.93,0]],[[0,0],[-2.1,-2.1],[0,0],[-0.9,-0.9],[-0.06,-0.06],[1.86,0],[-1.05,-1.05],[-0.62,-2.0],[0,0],[-1.05,-1.05],[-0.86,-0.86],[-0.84,-0.84],[0,0],[3.03,-0.95],[0,0],[0,0],[-2.1,-2.1],[2.05,-1.05],[-2.05,-2.05],[0,0],[4.99,0],[-2.04,-2.1],[2.95,0]],[[-1.05,-1.05],[2.08,-0.87],[-0.93,-0.93],[1.04,-0.85],[-0.03,-1.94],[0,0],[-1.94,-1.94],[0.82,-1.05],[1.93,0],[-1.05,-1.05],[0.16,-0.97],[-1.89,-1.89],[-1.05,-1.05],[2.78,0],[0,0],[0,0],[-1.05,-1.05],[2.34,0],[0.9,0],[-1.05,-1.05],[-1.05,-1.05]],[[0,0],[0.98,0],[0,0],[2.95,0],[0,0],[0,0],[0,0],[0.8,0],[0,0],[1.53,0],[0,0],[-1.13,-1.13],[-1.05,-1.05],[1.0,0],[-1.05,-1.05],[0,0],[0,0],[0,0],[-0.94,-0.94],[0,0],[2.95,0]],[[-0.89,-0.89],[-1.05,-1.05],[0,0],[0.69,0],[0,0],[0,0],[0,0],[-1.1,-1.9],[1.35,0],[0,0],[0,0],[0,0],[0,0],[0,0],[-0.94,-0.94],[0,0],[2.95,0],[2.05,-1.05],[1.26,0],[-1.01,-1.05],[0,0],[-1.05,-1.05]],[[-1.05,-1.05],[0,0],[-0.86,-0.86],[-1.05,-1.05],[0,0],[0,0],[-2.2,-2.2],[0,0],[0,0],[1.08,0],[2.95,0],[0,0],[0.51,-1.05],[0,0],[0,0],[6.1,0],[2.95,0],[-1.05,-1.05],[-1.11,-1.11],[4.07,-1.05]],[[0,0],[0,0],[-2.94,-2.94],[3.17,0],[2.95,0],[0,0],[10.2,0],[0,0],[0,0],[-2.1,-2.1],[2.24,-1.95],[0,0],[-2.1,-2.1],[-0.94,-0.94],[0,0],[-0.92,-0.92],[0,0],[-1.05,-1.05],[0,0],[1.9,-1.05],[4.84,0]],[[-1.05,-1.05],[-0.87,-0.87],[1.9,-1.05],[2.95,0],[0,0],[0.06,-1.05],[-1.06,-1.06],[-1.05,-1.05],[2.54,-1.05],[-1.05,-1.05],[0,0],[2.07,-1.11],[-1.05,-1.05],[0,0],[-1.05,-1.05],[-0.14,-0.14],[-1.05,-1.05],[2.07,-0.88],[1.06,-1.05],[2.95,0],[-1.05,-1.05]],[[3.51,-1.05],[0,0],[0,0],[-0.91,-0.91],[-1.05,-1.05],[0,0],[0,0],[0.15,0],[0,0],[0,0],[-1.05,-1.05],[-0.23,-2.1],[-0.85,-0.85],[3.06,-1.05],[2.43,0],[0,0],[0,0],[0.87,-0.1],[-1.94,-1.94],[2.07,0],[1.3,0],[0,0]],[[0,0],[0,0],[0,0],[-1.05,-1.05],[0,0],[-1.05,-1.05],[0,0],[0,0],[0,0],[0,0],[0,0],[1.63,0],[0,0],[-0.93,-0.93],[0,0],[0,0],[1.4,0],[-0.89,-0.89],[-1.92,-1.92],[0,0],[-1.05,-1.05]],[[-1.05,-1.05],[0,0],[0.16,0],[-1.55,-1.55],[-1.05,-1.05],[4.8,0],[-0.1,-1.05],[-1.14,-1.14],[0,0],[1.39,-1.05],[0,0],[2.1,0],[1.35,0],[0,0],[0,0],[0,0],[0.27,-1.05],[-0.23,-0.23],[4.58,0],[0,0],[2.95,0],[1.79,0],[1.89,-1.06]],[[-0.25,-0.25],[0,0],[0,0],[0,0],[0,0],[0,0],[2.08,-0.87],[-1.05,-1.05],[3.92,0],[1.0,-0.88],[-0.86,-1.05],[0,0],[-1.43,-1.43],[0,0],[2.95,0],[-0.92,-0.92],[2.95,0],[2.95,0],[0,0],[1.34,0],[1.32,0]],[[0,0],[5.33,0],[0,0],[0,0],[0,0],[0,0],[4.39,0],[-1.05,-1.05],[0,0],[-1.11,-1.11],[0,0],[2.95,0],[-1.05,-1.05],[0,0],[0,0],[-0.98,-0.98],[0,0],[3.23,0],[-2.15,-2.15],[0,0],[2.65,0],[-1.05,-1.05]],[[0.06,-1.05],[-1.11,-1.11],[1.53,0],[3.55,-0.9],[0,0],[-1.05,-1.05],[-1.09,-1.09],[0,0],[-1.05,-1.05],[3.03,-0.91],[-0.5,-2.15],[-1.05,-1.05],[-1.05,-1.05],[-0.9,-0.9],[0,0],[0,0],[-1.05,-1.05],[-1.05,-1.05],[5.54,0],[-1.05,-1.05],[0,0],[-0.85,-0.85],[-0.88,-0.88]],[[0.6,-0.22],[-0.86,-0.86],[0,0],[0,0],[2.95,0],[1.61,0],[-0.69,-1.05],[0,0],[0,0],[-1.05,-1.05],[1.54,0],[0,0],[0,0],[1.88,0],[0,0],[0,0],[3.55,0],[0,0],[0,0],[0,0]],[[-0.04,-0.04],[0,0],[0,0],[-1.05,-1.05],[0,0],[0,0],[0,0],[0,0],[1.07,0],[-2.1,-2.1],[0,0],[0,0],[0,0],[2.95,0],[-1.93,-1.93],[-0.86,-0.86],[0,0],[0,0],[0,0],[0,0],[0.95,0],[1.96,0]],[[-1.05,-1.05],[-1.05,-1.05],[0,0],[1.25,0],[-1.93,-1.93],[5.18,0],[0,0],[-0.04,-0.04],[1.87,0],[3.87,0],[1.82,0],[0,0],[-1.01,-1.01],[-0.88,-0.88],[1.54,0],[0,0],[-0.89,-0.89],[0,0],[-1.05,-1.05],[6.23,-0.92],[2.09,-0.86]],[[0,0],[1.9,-1.05],[0,0],[3.23,-0.84],[0,0],[2.08,-0.87],[0,0],[1.04,0],[-1.05,-1.05],[2.94,0],[0,0],[0,0],[0,0],[-1.16,-1.16],[0,0],[0,0],[0,0],[-0.12,-1.22],[0,0],[-1.05,-1.05]],[[-1.05,-1.05],[0,0],[0,0],[0,0],[2.95,0],[1.46,-1.05],[1.62,0],[-1.05,-1.05],[0,0],[1.9,-1.05],[-2.99,-2.99],[6.03,0],[1.9,-1.05],[0,0],[1.9,-1.05],[-1.05,-1.05],[0,0],[0.3,0],[-1.89,-1.89],[-1.05,-1.05],[0,0],[-1.9,-1.9]],[[4.84,-1.06],[14.38,0],[-1.05,-1.05],[-1.08,-1.08],[0,0],[-0.85,-0.85],[0,0],[-1.05,-1.05],[1.79,0],[-1.12,-1.12],[0,0],[-0.9,-0.9],[0,0],[0,0],[-0.97,-0.97],[0,0],[0,0],[-2.1,-2.1],[-1.05,-1.05],[-0.88,-0.88],[-2.1,-2.1]],[[-1.05,-1.05],[0,0],[-0.65,-1.05],[1.69,-0.85],[0,0],[2.11,-0.84],[-1.05,-1.05],[-1.07,-1.07],[-1.05,-1.05],[4.95,0],[0.46,0],[-1.05,-1.05],[0.6,-0.84],[2.95,0],[-2.96,-2.96],[0,0],[2.95,0],[-1.05,-1.05],[0,0],[-2.1,-2.1],[2.06,-0.89]],[[1.31,0],[-0.02,-2.97],[-0.17,-2.1],[3.6,0],[0,0],[2.95,0],[-1.05,-1.05],[-1.12,-1.12],[-0.88,-0.88],[1.03,-0.92],[-1.19,-1.19],[0,0],[0,0],[0,0],[4.72,-1.05],[0,0],[4.84,0],[0,0],[0.56,-1.05],[0,0],[0,0],[5.9,0]],[[-1.05,-1.05],[0.9,0],[-0.88,-0.88],[-1.05,-1.05],[1.48,0],[8.69,-1.05],[-2.21,-2.21],[-0.85,-0.85],[0,0],[0,0],[1.52,0],[2.95,0],[0,0],[-1.05,-1.05],[-0.86,-0.86],[0,0],[0,0],[0,0],[1.91,0],[2.95,0],[0,0],[6.04,-1.05],[0.99,-1.96]],[[2.95,0],[-1.06,-1.06],[0,0],[0,0],[-0.86,-0.86],[1.9,-1.05],[0,0],[0.25,0],[0,0],[0,0],[1.01,-1.94],[-1.05,-1.05],[2.95,0],[1.07,0],[3.7,-0.92],[-1.13,-1.13],[-2.14,-2.14],[0,0],[-0.89,-0.89],[-2.1,-2.1],[0.93,0]],[[0,0],[1.07,0],[4.83,0],[1.88,0],[0,0],[0.51,0],[1.95,0],[0,0],[-0.87,-0.87],[0,0],[5.9,0],[-1.05,-1.05],[0,0],[-1.05,-1.05],[2.95,0],[3.67,0],[0,0],[0,0],[-2.99,-2.99],[1.06,0],[0,0],[0,0]],[[-1.05,-1.05],[0.35,-1.07],[0,0],[0,0],[0,0],[-1.13,-1.13],[-0.71,-1.05],[1.91,0],[-2.13,-2.13],[-1.05,-1.05],[0,0],[0,0],[0,0],[2.95,0],[-0.84,-0.84],[1.9,-1.05],[2.95,0],[-0.86,-0.86],[-0.86,-0.86],[-2.11,-2.11],[-1.92,-1.92],[-0.74,-0.74]],[[-3.33,-3.33],[-0.84,-0.84],[2.11,0],[0,0],[0.39,-1.05],[0,0],[0,0],[0,0],[0,0],[6.6,0],[0,0],[-1.05,-1.05],[0,0],[4.89,0],[-0.25,-1.05],[-0.84,-0.84],[2.95,0],[1.95,0]]];
  const DN = [], DG = [], DT = [], MS = [];
  MONTHS.forEach(mo => { MS.push([DN.length, mo.length]); mo.forEach(([n, g]) => { DN.push(n); DG.push(g); DT.push(n !== 0 || g !== 0 ? 1 : 0); }); });
  const WORST = Math.min(...DG);
  // Avantage gardé en réel (edge) : 1 = comme le backtest. En dessous, les gains des jours gagnants sont réduits
  // pour que le total des 35 mois soit multiplié par edge ; les pertes restent les mêmes (scénario prudent).
  const POS = DN.reduce((a, v) => a + (v > 0 ? v : 0), 0), TOT = DN.reduce((a, v) => a + v, 0), DNC = {};
  function dnFor(edge) {
    const e = edge == null || !isFinite(+edge) ? 1 : +edge;
    if (e >= 1) return DN;
    const key = e.toFixed(3);
    if (!DNC[key]) { const a = Math.max(0, (POS - (1 - e) * TOT) / POS); DNC[key] = DN.map(v => v > 0 ? v * a : v); }
    return DNC[key];
  }

  // FTMO 2-Step : taille du compte ($) et prix du challenge (€)
  const SIZES = [[10000, 89], [25000, 250], [50000, 345], [100000, 540], [200000, 1080]];
  const priceOf = size => { const s = SIZES.find(x => x[0] === size); return s ? s[1] : size * 0.0054; };

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // N parcours de T séances, faits de mois réels tirés au hasard
  function paths(N, T, seed) {
    const r = rng(seed), out = new Int32Array(N * T);
    for (let k = 0; k < N; k++) { let t = 0; while (t < T) { const [s, len] = MS[Math.floor(r() * MS.length)]; for (let i = 0; i < len && t < T; i++) out[k * T + t++] = s + i; } }
    return out;
  }

  const DEF = {
    budget: 1200,   // € disponibles pour acheter des challenges
    fx: 1.15,       // 1 € = fx $ (versements en $, challenges en €)
    split: 0.8,     // part des gains versée
    split2: 0.9,    // part après up4 versements mensuels de suite (plan d'évolution FTMO)
    up4: 0,         // 90 % après up4 versements mensuels de suite (règle simple, sans hausse de capital ; 0 = non)
    scale: false,   // plan d'évolution FTMO : tous les 4 mois, si +10 % et 2 versements, +25 % du capital de départ et 90 % (jusqu'à 2 M$)
    prime: false,   // statut Prime : 4 versements d'au moins 4 % sur un compte et aucun compte raté depuis 4 mois -> plafond primeCap, un challenge offert
    primeCap: 600000,
    supreme: false, // statut Supreme : 3 mois de Prime et 3 versements d'au moins 4 % -> plafond supremeCap, plus de perte du jour sur les comptes financés
    supremeCap: 1000000,
    rotate: false,  // toujours un compte financé au repos (le dernier financé) dès qu'il y en a au moins deux
    cycle1: 10,     // premier versement : 10 séances (14 jours) après le passage en compte financé
    cycle: 21,      // versements suivants : 21 séances (un mois) après le précédent
    d1: 1, d2: 2,   // séances d'attente FTMO après la phase 1, après la phase 2
    payWait: 0,     // séances sans trader après chaque demande de versement (contrôle FTMO : 1 à 2 jours ouvrés)
    cushion: 0,     // % laissé sur le compte financé à chaque versement
    roll: 0,        // 0 = coussin laissé avant partage ; 1 = report de gains FTMO (Reward Rollover) dès le début ; 2 = une fois le plafond financé
    slip: 0,        // pertes plus grosses qu'en backtest (0,05 = +5 %)
    cap: 400000,    // plafond FTMO : taille totale des comptes en cours ($)
    edge: 1,        // avantage gardé en réel (1 = comme le backtest, 0,5 = moitié du gain total)
    relaunch: true, // racheter un challenge après un échec ou un compte perdu
    stagger: false, // ouvrir le compte suivant seulement quand le précédent est financé
    n0: 1,          // comptes ouverts au départ (dans la limite du budget)
    keepCash: 0,    // réserve (€) : ne sert qu'à racheter un compte perdu, jamais à ouvrir un compte de plus
    accounts: [{ size: 100000, rc: 1.4, rf: 2.15 }] // un emplacement par compte ; au-delà de n0, ouverts avec les versements
  };

  // Un parcours. rec (facultatif) reçoit le net et le nombre de comptes financés à chaque fin de mois.
  function run(P, k, T, o, rec) {
    const A = o.accounts, M = A.length, S = [], DNx = dnFor(o.edge);
    for (let i = 0; i < M; i++) S.push({ ph: 0, eq: 0, days: 0, wait: 0, next: 0, fT: 0, start: 0, refunded: true, funded: false, bought: false, lostAt: -1, keep: 0 });
    let wallet = o.budget, fees = 0, paid = 0, bought = 0, fundedN = 0, lost = 0, firstPay = -1, noFund = 0, payMonth = 0, monthsNoPay = 0, gaps = 0, mi = 0;
    let capNow = o.cap, freeCh = 0, prime = -1, lastBreach = -1, scaled = 0, maxSize = 0, supreme = -1, primePays = 0, capAt = -1;
    const goal = Math.min(o.cap, A.reduce((x, a) => x + a.size, 0));   // allocation visée : capAt = première séance où elle est entièrement financée
    const ev = o.trace ? (t, type, i, x) => o.trace.push({ t, type, i, x }) : null;   // journal des événements (rejeu de l'histoire)
    const passT = [], relaunchT = [];
    // compte déjà financé au départ (a.owned) : il trade dès la première séance, son challenge est déjà payé et remboursé
    for (let i = 0; i < M; i++) if (A[i].owned) { Object.assign(S[i], { ph: 3, nextPay: (o.cycle1 || o.cycle) - 1, streak: 0, lastPay: -1, size: A[i].size, split90: false, wStart: 0, wPays: 0, wGain: 0, pc4: 0, funded: true, bought: true }); fundedN++; if (ev) ev(0, 'fund', i); }
    for (let t = 0; t < T; t++) {
      // 1. achats (début de séance)
      let used = 0; for (let i = 0; i < M; i++) if (S[i].ph !== 0) used += A[i].size;
      for (let i = 0; i < M; i++) {
        const s = S[i], a = A[i];
        if (s.ph !== 0) continue;
        if (s.bought && !o.relaunch) continue;
        if (!s.bought) {
          if (i >= o.n0 && paid <= 0) continue;                       // compte de réinvestissement : après un premier versement
          if (o.stagger && i > 0 && i < o.n0 && !S[i - 1].funded) continue; // décalé : après le financement du précédent
        }
        const free = freeCh > 0, pr = free ? 0 : (a.price || priceOf(a.size));   // Prime : un challenge offert
        if (wallet < pr || used + a.size > capNow) continue;
        if (!s.bought && i >= o.n0 && wallet - pr < o.keepCash) continue;
        wallet -= pr; fees += pr; bought++; used += a.size; if (free) freeCh--;
        s.ph = 1; s.eq = 0; s.days = 0; s.start = t; s.bought = true; s.paidPrice = pr; s.keep = 0; s.halt = 0;
        if (ev) ev(t, 'buy', i, pr);
      }
      // 2. la séance
      const d = P[k * T + t];
      if (o.onDay) o.onDay(DNx[d] + DG[d] * o.slip, DG[d] * (1 + o.slip), t);   // compte propre branché sur les mêmes séances
      let nf = 0, restIdx = -1;
      if (o.rotate) { let nF = 0, best = -1; for (let j = 0; j < M; j++) if (S[j].ph === 3) { nF++; if (best < 0 || S[j].fT > S[best].fT) best = j; } if (nF >= 2) restIdx = best; }
      for (let i = 0; i < M; i++) {
        const s = S[i], a = A[i];
        if (s.ph === 0) continue;
        if (s.ph === -1) { if (--s.wait <= 0) { s.ph = s.next; s.eq = 0; s.days = 0; if (s.ph === 3) { s.fT = t; s.nextPay = t + (o.cycle1 || o.cycle) - 1; s.streak = 0; s.lastPay = -1; s.size = a.size; s.split90 = false; s.wStart = t; s.wPays = 0; s.wGain = 0; s.pc4 = 0; s.refunded = false; s.funded = true; fundedN++; passT.push(t - s.start); if (ev) ev(t, 'fund', i); if (s.lostAt >= 0) { relaunchT.push(t - s.lostAt); s.lostAt = -1; } } } else continue; }
        if (s.ph === 3 && s.halt > 0) { s.halt--; nf++; continue; }   // versement en cours de contrôle
        // compte de secours (a.backup) : financé mais au repos tant qu'un autre compte financé trade
        let idle = false;
        if (s.ph === 3 && a.backup) for (let j = 0; j < M; j++) if (j !== i && !A[j].backup && S[j].ph === 3) { idle = true; break; }
        if (o.rotate && i === restIdx) idle = true;   // rotation : le dernier compte financé reste au repos
        if ((a.backup || o.rotate) && s.ph === 3 && idle !== !!s.idle) { s.idle = idle; if (ev) ev(t, idle ? 'rest' : 'wake', i); }
        if ((a.backup || o.rotate) && s.ph !== 3) s.idle = false;
        const r = s.ph === 3 ? (idle ? 0 : a.rf) : (s.ph === 2 && a.rp2 > 0 ? a.rp2 : a.rc), g = DG[d] * (1 + o.slip) * r, n = (DNx[d] + DG[d] * o.slip) * r;
        if ((g <= -5 && !(supreme >= 0 && s.ph === 3)) || s.eq + g <= -10) { lastBreach = t; if (s.ph === 3) { lost++; s.lostAt = t; } if (ev) ev(t, s.ph === 3 ? 'lost' : 'fail', i, { ph: s.ph, why: g <= -5 ? 'jour' : 'max' }); s.ph = 0; continue; }
        s.eq += n; s.days += DT[d]; if (s.ph === 3) s.wGain += n;
        if (s.ph === 1 && s.eq >= 10 && s.days >= 4) { s.ph = -1; s.next = 2; s.wait = o.d1; if (ev) ev(t, 'p1', i); }
        else if (s.ph === 2 && s.eq >= 5 && s.days >= 4) { s.ph = -1; s.next = 3; s.wait = o.d2; if (ev) ev(t, 'p2', i); if (o.d2 <= 0) { s.ph = 3; s.fT = t; s.nextPay = t + (o.cycle1 || o.cycle) - 1; s.streak = 0; s.lastPay = -1; s.size = a.size; s.split90 = false; s.wStart = t; s.wPays = 0; s.wGain = 0; s.pc4 = 0; s.refunded = false; s.funded = true; fundedN++; passT.push(t - s.start); if (ev) ev(t, 'fund', i); } }
        else if (s.ph === 3) {
          nf++;
          // versement dès que la date est passée et que le compte est au-dessus du coussin ; le suivant, un cycle plus tard
          const base = o.roll ? s.keep : o.cushion;   // en dessous : pas de versement
          if (t >= s.nextPay && s.eq > base) {
            s.nextPay = t + o.cycle; s.halt = o.payWait;
            // plan d'évolution FTMO : versements mensuels de suite (moins d'un mois et demi d'écart) ; au-delà de up4, part de split2
            s.streak = s.lastPay >= 0 && t - s.lastPay <= 31 ? s.streak + 1 : 1; s.lastPay = t;
            const sp = s.split90 || (o.up4 > 0 && s.streak > o.up4) ? Math.max(o.split, o.split2) : o.split;
            const pct = s.eq - base;
            // report de gains : la part FTMO est prise d'abord, puis le net reste sur le compte jusqu'à `cushion` % (un versement entièrement reporté ne compte pas comme versement)
            const ro = o.roll === 1 || (o.roll === 2 && capAt >= 0) ? Math.min(Math.max(o.cushion - s.keep, 0), pct * sp) : 0;
            if (ro > 0) { s.keep += ro; if (pct * sp - ro < 1e-9) { s.eq = s.keep; s.streak--; continue; } }
            s.pc4 = pct >= 4 ? s.pc4 + 1 : 0; s.wPays++;
            let p = (pct * sp - ro) * s.size / 100 / o.fx;
            const rb = !s.refunded ? (s.paidPrice != null ? s.paidPrice : (a.price || priceOf(a.size))) : 0;
            if (!s.refunded) { p += rb; s.refunded = true; }
            wallet += p; paid += p; payMonth += p; s.eq = o.roll ? s.keep : o.cushion; if (firstPay < 0) firstPay = t;
            if (ev) ev(t, 'pay', i, { p, rb });
            if (o.prime && prime < 0 && s.pc4 >= 4 && (lastBreach < 0 || t - lastBreach >= 84)) { prime = t; capNow = Math.max(capNow, o.primeCap); freeCh++; if (ev) ev(t, 'prime', i); }
            else if (prime >= 0 && pct >= 4) primePays++;
            if (o.supreme && supreme < 0 && prime >= 0 && t - prime >= 63 && primePays >= 3) { supreme = t; capNow = Math.max(capNow, o.supremeCap); if (ev) ev(t, 'supreme', i); }
          }
          // bilan du plan d'évolution tous les 4 mois (84 séances)
          if (o.scale && t - s.wStart >= 84) {
            if (s.wGain >= 10 && s.wPays >= 2 && s.eq >= 0) { s.size = Math.min(2e6, s.size + 0.25 * a.size); s.split90 = true; scaled++; if (s.size > maxSize) maxSize = s.size; if (ev) ev(t, 'scale', i, { size: s.size }); }
            s.wStart = t; s.wPays = 0; s.wGain = 0;
          }
        }
      }
      if (!nf) noFund++;
      if (capAt < 0) { let F = 0; for (let i = 0; i < M; i++) if (S[i].ph === 3) F += A[i].size; if (F >= goal) { capAt = t; if (ev) ev(t, 'cap', 0); } }
      // 3. fin de mois
      if (o.monthEnd ? o.monthEnd[t] : t % 21 === 20) {   // fin de mois (vrais mois du calendrier pour le rejeu)
        mi++;
        if (o.onMonth) { const take = o.onMonth(mi, wallet); if (take > 0) wallet -= Math.min(take, wallet); }   // répartition des versements
        if (payMonth <= 0) { monthsNoPay++; if (firstPay >= 0) gaps++; }
        if (rec) rec.push(wallet - o.budget, nf);
        payMonth = 0;
      }
    }
    let active = 0; for (const s of S) if (s.ph !== 0) active++;
    const minPrice = Math.min(...A.map(a => a.price || priceOf(a.size)));
    return { net: wallet - o.budget, fees, paid, bought, funded: fundedN, lost, firstPay, monthsNoPay, gaps, noFund: noFund / T, stuck: !active && wallet < minPrice, passT, relaunchT, prime, supreme, scaled, maxSize, capAt };
  }

  const q = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : NaN;
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  // N parcours de H mois : résumé + courbes mensuelles
  function sim(opt, H, N, seed) {
    const o = Object.assign({}, DEF, opt), T = H * 21, P = paths(N, T, seed || 7), R = [], curves = [];
    for (let k = 0; k < N; k++) { const rec = []; R.push(run(P, k, T, o, rec)); curves.push(rec); }
    const nets = R.map(r => r.net).sort((a, b) => a - b), fp = R.map(r => r.firstPay).filter(x => x >= 0).sort((a, b) => a - b);
    const pt = R.flatMap(r => r.passT).sort((a, b) => a - b), rl = R.flatMap(r => r.relaunchT).sort((a, b) => a - b);
    const med = [], lo = [], hi = [], fund = [];
    for (let m = 0; m < H; m++) { const c = curves.map(x => x[2 * m]).sort((a, b) => a - b); med.push(q(c, .5)); lo.push(q(c, .1)); hi.push(q(c, .9)); fund.push(mean(curves.map(x => x[2 * m + 1]))); }
    const F = R.reduce((a, r) => a + r.funded, 0), ca = R.map(r => r.capAt < 0 ? Infinity : r.capAt + 1).sort((a, b) => a - b);
    return {
      goal: Math.min(o.cap, o.accounts.reduce((x, a) => x + a.size, 0)), cap6: ca.filter(x => x <= 126).length / N, cap12: ca.filter(x => x <= 252).length / N, capMed: q(ca, .5), lostYear: mean(R.map(r => r.lost)) * 12 / H,
      o, H, N, mean: mean(nets), med: q(nets, .5), p10: q(nets, .1), p90: q(nets, .9), loss: nets.filter(x => x < 0).length / N,
      bought: mean(R.map(r => r.bought)), funded: F / N, lostShare: F ? R.reduce((a, r) => a + r.lost, 0) / F : 0,
      firstPay: q(fp, .5), neverPaid: 1 - fp.length / N, monthsNoPay: mean(R.map(r => r.monthsNoPay)), gaps: mean(R.map(r => r.gaps)),
      noFund: mean(R.map(r => r.noFund)), stuck: R.filter(r => r.stuck).length / N,
      passMed: q(pt, .5), pass2m: pt.length ? pt.filter(x => x <= 42).length / pt.length : NaN, relaunchMed: q(rl, .5),
      curve: { med, lo, hi, fund }
    };
  }

  // Challenge seul (une tentative) : réussite par phase et durée, à un risque donné
  function challenge(rc, N, seed, o2) {
    const o = Object.assign({}, DEF, o2), L = 1000, P = paths(N, L, seed || 11), DNx = dnFor(o.edge);
    let p1 = 0, p2 = 0, reach2 = 0; const tb = [];
    for (let k = 0; k < N; k++) {
      let ph = 1, eq = 0, days = 0, t0 = 0;
      for (let t = 0; t < L; t++) {
        const rr = ph === 2 && o.rp2 > 0 ? o.rp2 : rc, d = P[k * L + t], g = DG[d] * (1 + o.slip) * rr;   // rp2 : risque de la phase 2
        if (g <= -5 || eq + g <= -10) break;
        eq += (DNx[d] + DG[d] * o.slip) * rr; days += DT[d];
        if (ph === 1 && eq >= 10 && days >= 4) { p1++; reach2++; ph = 2; eq = 0; days = 0; t += o.d1; }
        else if (ph === 2 && eq >= 5 && days >= 4) { p2++; tb.push(t + 1 + o.d2 - t0); break; }
      }
    }
    tb.sort((a, b) => a - b);
    return { p1: p1 / N, p2: reach2 ? p2 / reach2 : NaN, both: p2 / N, med: q(tb, .5), p90: q(tb, .9), in2m: tb.filter(x => x <= 42).length / N };
  }

  // Compte propre : capital, risque en % (du solde si compose, sinon du capital de départ), retrait mensuel des gains
  function own(opt, H, N, seed) {
    const o = Object.assign({ capital: 10000, risk: 1, compound: true, withdraw: 0, slip: 0, edge: 1 }, opt), T = H * 21, P = paths(N, T, seed || 5), DNx = dnFor(o.edge);
    const fin = [], dd = [], wd = [], curves = [];
    for (let k = 0; k < N; k++) {
      let bal = o.capital, peak = bal, mdd = 0, out = 0, mStart = bal; const rec = [];
      for (let t = 0; t < T; t++) {
        const d = P[k * T + t], base = o.compound ? bal : o.capital, r = o.risk / 100;
        const low = bal + base * (DG[d] * (1 + o.slip)) * r; if (peak > 0) mdd = Math.min(mdd, low / peak - 1);
        bal += base * (DNx[d] + DG[d] * o.slip) * r; if (bal > peak) peak = bal;
        if (bal <= 0) { bal = 0; }
        if (t % 21 === 20) { if (o.withdraw > 0 && bal > mStart) { const w = (bal - mStart) * o.withdraw; bal -= w; out += w; if (peak > bal) peak = Math.max(bal, peak - w); } mStart = bal; rec.push(bal + out - o.capital); }
      }
      fin.push(bal); dd.push(mdd); wd.push(out); curves.push(rec);
    }
    const f = fin.slice().sort((a, b) => a - b), D = dd.slice().sort((a, b) => a - b), med = [], lo = [], hi = [];
    for (let m = 0; m < H; m++) { const c = curves.map(x => x[m]).sort((a, b) => a - b); med.push(q(c, .5)); lo.push(q(c, .1)); hi.push(q(c, .9)); }
    const tot = fin.map((b, i) => b + wd[i] - o.capital).sort((a, b) => a - b);
    return { o, H, finMed: q(f, .5), totMed: q(tot, .5), totP10: q(tot, .1), totP90: q(tot, .9), wdMed: q(wd.slice().sort((a, b) => a - b), .5), ddMed: q(D, .5), ddP10: q(D, .1), dd20: dd.filter(x => x <= -0.2).length / N, loss: tot.filter(x => x < 0).length / N, curve: { med, lo, hi } };
  }

  // Rejeu : les vrais mois dans l'ordre, à partir du mois `start` (0 = janvier 2024) ; après novembre 2026, retour en janvier 2024
  const MONTH0 = [2024, 1];
  function monthLabel(i) { const m = (MONTH0[1] - 1 + i) % 12, y = MONTH0[0] + Math.floor((MONTH0[1] - 1 + i) / 12); return ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][m] + ' ' + String(y).slice(2); }
  function pathFrom(start, H) {
    const months = [], ends = []; let T = 0;
    for (let j = 0; j < H; j++) { const mo = (start + j) % MS.length; months.push(mo); T += MS[mo][1]; }
    const P = new Int32Array(T), monthEnd = new Uint8Array(T), first = new Int32Array(H); let t = 0;
    months.forEach((mo, j) => { const [s0, len] = MS[mo]; first[j] = t; for (let i = 0; i < len; i++) P[t++] = s0 + i; monthEnd[t - 1] = 1; });
    return { P, T, monthEnd, months, first };
  }
  const ENGINE = { MONTHS, SIZES, priceOf, WORST, DEF, paths, run, sim, challenge, own, dnFor, pathFrom, monthLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = ENGINE;
  else root.DeskSimEngine = ENGINE;
})(typeof window !== 'undefined' ? window : this);

/* ================= Onglet « Simulateur » ================= */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  const E = window.DeskSimEngine;
  const $ = s => document.querySelector(s);
  const KEY = 'dk.sim';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { /* stockage indisponible */ } };
  // réglages par défaut : la stratégie proposée le 27/11/2026
  const DEF = { mode: 'ftmo', have: 0, roll: 'leave', keep: 0, pw: 0, budget: 1200, size0: 50000, n0: 1, stagger: 0, reinvest: 100000, cap: 400, relaunch: 1, rc: 1.25, rp2: 1, rc2: '', rf: 1.5, cushion: 5, backup: 'none', H: 12, cycle: 'ftmo', split: 80, up90: 'scale', stat: 'non', fx: 1.15, slip: 0, edge: 1, d1: 1, d2: 2,
    own: { capital: 10000, risk: 1, compound: 1, withdraw: 0, H: 12, slip: 0, edge: 1 },
    rp: { start: 0, H: 24, reserve: 10000, own: 70, target: 100000, ownRisk: 1, ownWd: 50 } };
  const saved = load();
  const ST = Object.assign({}, DEF, saved); ST.own = Object.assign({}, DEF.own, saved.own || {}); ST.rp = Object.assign({}, DEF.rp, saved.rp || {});
  if (!saved.v || saved.v < 2) { ST.cycle = 'ftmo'; ST.v = 2; }
  if (ST.v < 3) { ST.rc = 1.25; ST.rp2 = 1; ST.v = 3; }   // 02/12 : plan choisi, phase 1 à 1,25 % (FTSE matin 1 %), phase 2 à 1 %
  if (ST.up90 === 'ftmo') ST.up90 = 'scale';   // 28/11 : rythme FTMO (1er versement à 14 jours, puis mensuel)

  const nf = (v, d = 0) => isFinite(v) ? Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
  const eur = v => isFinite(v) ? (v < 0 ? '−' : '') + nf(Math.abs(v)) + ' €' : '—';
  const pc = v => isFinite(v) ? nf(v * 100) + ' %' : '—';
  const mo = s => isFinite(s) ? nf(s / 21, 1) + ' mois' : '—';
  const k = v => (v / 1000) + 'k';
  const k$ = v => Math.abs(v) >= 1000 ? nf(v / 1000, Math.abs(v) < 10000 ? 1 : 0) + ' k€' : nf(v) + ' €';
  const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1e-9)))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  const kpi = (label, val, sub, cls) => `<div class="kpi"><small>${label}</small><b class="${cls || ''}">${val}</b>${sub ? `<div class="hint" style="margin-top:2px">${sub}</div>` : ''}</div>`;

  function chart(box, H, med, lo, hi, fmt, tip) {
    const W = Math.max(300, box.clientWidth || 600), Ht = 200, pl = 66, pr = 14, pt = 10, pb = 24;
    let yMin = Math.min(0, ...(lo || med)), yMax = Math.max(1e-9, ...(hi || med));
    const st = nice((yMax - (yMin < -yMax / 8 ? yMin : 0)) / 4) || 1; yMax = Math.ceil(yMax / st - 1e-9) * st; if (yMin < -yMax / 8) yMin = Math.floor(yMin / st - 1e-9) * st;
    const X = m => pl + (W - pl - pr) * m / H, Y = v => pt + (Ht - pt - pb) * (yMax - v) / (yMax - yMin || 1);
    let g = '';
    for (let v = Math.ceil(yMin / st - 1e-9) * st; v <= yMax + st * 1e-6; v += st) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--faint)" font-family="var(--mono)">${fmt(Math.abs(v) < st / 1e6 ? 0 : v)}</text>`;
    for (let m = 0; m <= H; m += H > 12 ? 6 : 3) g += `<text x="${X(m)}" y="${Ht - 6}" text-anchor="middle" font-size="11" fill="var(--faint)" font-family="var(--mono)">${m} m</text>`;
    if (lo) g += `<path d="M${hi.map((v, m) => X(m) + ',' + Y(v)).join('L')}L${lo.map((v, m) => [m, v]).reverse().map(([m, v]) => X(m) + ',' + Y(v)).join('L')}Z" fill="rgba(228,162,74,.16)"/>`;
    g += `<path d="M${med.map((v, m) => X(m) + ',' + Y(v)).join('L')}" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
    g += `<circle cx="${X(H)}" cy="${Y(med[H])}" r="4" fill="var(--accent)"/>`;
    for (let m = 1; m <= H; m++) g += `<rect x="${X(m - 0.5)}" y="${pt}" width="${(W - pl - pr) / H}" height="${Ht - pt - pb}" fill="transparent"><title>${tip(m)}</title></rect>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${Ht}" width="100%" style="display:block" role="img">${g}</svg>`;
  }

  const BEST = {"n":4480,"res":{"12":{"set":{"size0":100000,"n0":1,"stagger":0,"reinvest":200000,"rc":1.5,"rp2":"","rf":1.5,"cushion":5,"backup":"none"},"mean":312239,"med":314210,"p10":118155,"p90":500905,"neverPaid":0.038,"firstPay":45,"bought":4.247,"funded":3.564,"lostShare":0.2165,"chal":{"p1":0.9598,"p2":0.9125,"both":0.8758,"med":29},"half":{"mean":89989,"med":68569,"p10":-1080,"neverPaid":0.2025},"plan":{"mean":263679,"med":259660,"p10":79041,"neverPaid":0.0035,"half":61849,"chal":0.9267}},"24":{"set":{"size0":50000,"n0":1,"stagger":0,"reinvest":100000,"rc":1.5,"rp2":"","rf":1.5,"cushion":5,"backup":"none"},"mean":1019443,"med":1012304,"p10":641577,"p90":1423881,"neverPaid":0.005,"firstPay":47,"bought":8.6195,"funded":7.2395,"lostShare":0.3448,"chal":{"p1":0.9598,"p2":0.9125,"both":0.8758,"med":29},"half":{"mean":329333,"med":321768,"p10":-1035,"neverPaid":0.08},"plan":{"mean":969938,"med":963243,"p10":586580,"neverPaid":0.0045,"half":300401,"chal":0.9267}},"36":{"set":{"size0":50000,"n0":1,"stagger":0,"reinvest":100000,"rc":1.5,"rp2":"","rf":1.5,"cushion":5,"backup":"none"},"mean":1975003,"med":1992996,"p10":1292232,"p90":2715084,"neverPaid":0.0085,"firstPay":46,"bought":10,"funded":8.566,"lostShare":0.4471,"chal":{"p1":0.9598,"p2":0.9125,"both":0.8758,"med":29},"half":{"mean":642091,"med":646630,"p10":-1035,"neverPaid":0.0765},"plan":{"mean":1914535,"med":1925565,"p10":1255906,"neverPaid":0.006,"half":611895,"chal":0.9267}}},"note":"Classement : gain net moyen sur 2 000 parcours ; à 1 % près, le réglage qui a le moins de parcours sans aucun versement. Sur les trois durées, le meilleur joue 1,5 % en challenge (phases 1 et 2, FTSE matin 1,2 %) et 1,5 % en compte financé, coussin de 5 %, sans compte au repos ; il démarre avec un 50k (un 100k si l'on ne regarde qu'une année). Ton plan (50k, 1,25 % puis 1 %, financé 1,5 %) gagne 3 à 5 % de moins sur 24 et 36 mois et 16 % de moins sur 12 mois, mais réussit le challenge plus souvent (93 % contre 88 %). Recherche du 02/12/2026 sur le compte à 5 graphiques ; les résultats futurs seront différents."};
  // ---------- comptes à partir des réglages ----------
  const rp2Of = s => { const x = parseFloat(String(s.rp2 == null ? '' : s.rp2).replace(',', '.')); return isFinite(x) && x > 0 ? x : 0; };   // 0 = comme la phase 1
  function accountsOf(s) {
    const acc = [], rc2 = parseFloat(String(s.rc2).replace(',', '.')), rp2 = rp2Of(s);
    if (+s.have > 0) acc.push({ size: +s.have, rc: s.rc, rp2, rf: s.rf, owned: true });   // compte déjà financé au départ
    for (let i = 0; i < s.n0; i++) acc.push({ size: s.size0, rc: i === 1 && isFinite(rc2) && rc2 > 0 ? rc2 : s.rc, rp2, rf: s.rf });
    if (+s.reinvest > 0) {
      const cap = Math.max(s.cap * 1000, s.stat === 'supreme' ? 1e6 : s.stat === 'prime' ? 6e5 : 0); let used = acc.reduce((a, x) => a + x.size, 0);   // au-delà de 400 k$ : comptes ouverts seulement avec Prime / Supreme
      while (used + +s.reinvest <= cap) { acc.push({ size: +s.reinvest, rc: s.rc, rp2, rf: s.rf }); used += +s.reinvest; }
      for (const [size] of E.SIZES.slice().reverse()) if (size < +s.reinvest && used + size <= cap) { acc.push({ size, rc: s.rc, rp2, rf: s.rf }); used += size; }
    }
    if (acc.length >= 2 && s.backup === 'last') acc[acc.length - 1].backup = true;
    if (acc.length >= 2 && s.backup === 'big') { let b = -1; acc.forEach((x, i) => { if (i > 0 && (b < 0 || x.size >= acc[b].size)) b = i; }); if (b > 0) acc[b].backup = true; }
    return acc;
  }
  const optOf = s => ({ budget: s.budget, fx: s.fx, split: s.split / 100, split2: 0.9, up4: s.up90 === 'up4' ? 4 : 0, scale: s.up90 === 'scale', prime: s.stat === 'prime' || s.stat === 'supreme', supreme: s.stat === 'supreme', rotate: s.backup === 'rotate', cycle1: s.cycle === 'ftmo' ? 10 : +s.cycle, cycle: s.cycle === 'ftmo' ? 21 : +s.cycle, d1: +s.d1, d2: +s.d2, payWait: Math.max(0, +s.pw || 0), cushion: +s.cushion, roll: s.roll === 'cap' ? 2 : s.roll === 'roll' ? 1 : 0, slip: +s.slip, edge: +s.edge, cap: s.cap * 1000, relaunch: !!+s.relaunch, stagger: !!+s.stagger, n0: +s.n0 + (+s.have > 0 ? 1 : 0), keepCash: Math.max(0, +s.keep || 0), accounts: accountsOf(s) });
  // situation du 25/12/2026 : un 50k financé, de quoi racheter 2 challenges, objectif 400 k$ (mt5/tests/methode_fibo/liquidite_bms/alloc*.py)
  const MINE = { mode: 'ftmo', have: 50000, budget: 1080, keep: 1080, pw: 2, size0: 100000, n0: 0, stagger: 0, reinvest: 100000, cap: 400, relaunch: 1, rc: 1.35, rp2: 1.35, rc2: '', rf: 1.35, cushion: 5, roll: 'cap', up90: 'scale', backup: 'none', stat: 'non', cycle: 'ftmo', split: 80, fx: 1.15, slip: 0, edge: 1, d1: 1, d2: 2 };

  // ---------- gabarit ----------
  const sizeOpts = E.SIZES.map(([s, p]) => `<option value="${s}">${k(s)} (${p} €)</option>`).join('');
  function build() {
    $('#simBody').innerHTML = `
<div class="card c12">
  <h2>Simulateur<span class="spacer"></span><div class="seg" id="smMode"><button data-m="ftmo">Challenge FTMO</button><button data-m="own">Compte propre</button></div></h2>
  <p class="muted" style="margin:0;font-size:14px">Des milliers de parcours faits des mois réels des 3 ans, tradés comme aujourd'hui avec Desk Key 1.17 / 1.18 sur 5 graphiques (US100, SP500 et or à 3R, feu rouge sur les indices, second trade sur l'or ; FTSE de l'après-midi à 2R ; FTSE matin à la liquidité externe avec un risque × 0,8 ; frais compris), remis dans le désordre. Le risque saisi est celui des 4 premiers graphiques ; le FTSE matin en prend 0,8 fois. Tous les comptes d'un parcours prennent les mêmes trades le même jour : plusieurs comptes au même risque gagnent et perdent ensemble.</p>
</div>
<div class="card c12" id="smMine">
  <h2>Ma situation : un 50k financé, 2 rachats possibles, objectif 400 k$</h2>
  <div class="stack" style="font-size:14px">
    <div><b>1 · Risque 1,35 %</b> par trade, sur le compte financé et en challenge (FTSE matin 1,08 %). La pire journée des 3 ans fait alors −4,5 % : sous la perte du jour de 5 %. À 1,5 % elle fait −5,0 %, à 1,75 % tous les comptes sautent le même jour.</div>
    <div><b>2 · Garder l'argent des 2 rachats (1 080 €) en réserve</b>, seulement pour remplacer un compte perdu. Les nouveaux challenges 100k sont payés par les versements (le premier dès 14 jours), un par un, jusqu'à 50k + 3 × 100k + 50k.</div>
    <div><b>3 · Une fois les 400 k$ financés</b> : reporter les premiers gains sur chaque compte jusqu'à +5 % (« Reward Rollover » de FTMO), puis tout retirer. Garder 10 000 € de caisse pour les rachats.</div>
    <div class="tbl-wrap sm-tbl"><table id="smMineT" style="min-width:0"><thead><tr><th>Desk Key seul</th><th>Backtest</th><th>Prudent *</th></tr></thead><tbody>
      <tr><td>400 k$ financés en 6 mois</td><td class="mono r-pos"><b>94 %</b></td><td class="mono"><b>66 %</b></td></tr>
      <tr><td>400 k$ financés en 12 mois</td><td class="mono r-pos">≈ 100 %</td><td class="mono">92 %</td></tr>
      <tr><td>Délai médian</td><td class="mono">2,8 mois</td><td class="mono">4,7 mois</td></tr>
      <tr><td>Gain net moyen, 12 mois</td><td class="mono">≈ 310 k€</td><td class="mono">≈ 110 k€</td></tr>
      <tr><td>Gain net moyen, 24 mois</td><td class="mono">≈ 960 k€</td><td class="mono">≈ 365 k€</td></tr>
      <tr><td>Comptes financés perdus par an</td><td class="mono">1,0</td><td class="mono">2,2</td></tr>
      <tr><td>Plus de compte ni d'argent</td><td class="mono">0,4 %</td><td class="mono">4,5 %</td></tr>
    </tbody></table></div>
    <p class="hint" style="margin:0">* Prudent : la moitié seulement de l'avantage du backtest. Les règles ont été choisies sur ces mêmes 3 ans : c'est la colonne à garder en tête. 4 000 parcours par colonne. Sans le report de gains : ≈ 300 et 800 k€, 3 comptes perdus par an. À confirmer avec le support FTMO avant de t'en servir : après un report, la perte max reste comptée sur le capital de départ.</p>
    <div class="row"><button class="btn small primary" id="smMineLoad">Charger ma situation dans le simulateur</button><a href="docs/strategie-financement.md" target="_blank" rel="noopener" style="font-size:13px">document complet</a></div>
  </div>
</div>
<div class="card c12" id="smBest">
  <h2>Les meilleures stratégies : 12, 24 et 36 mois</h2>
  <p class="muted" style="margin:0 0 8px;font-size:14px">Pour chaque durée, le réglage qui rapporte le plus en moyenne parmi ${BEST ? BEST.n : ''} essayés (taille et nombre de comptes au départ, réinvestissement, risque en phase 1, en phase 2 et en compte financé, coussin, compte au repos), avec ton budget de 1 200 € et les hypothèses de l'onglet : rythme FTMO, plan d'évolution, plafond 400 k$, sans Prime ni Supreme, avantage du backtest. 2 000 parcours par réglage. « Charger » met le réglage dans le simulateur ci-dessous.</p>
  <div class="tbl-wrap sm-tbl"><table id="smBestT"></table></div>
  <p class="hint" id="smBestNote"></p>
</div>
<details class="card c12" id="smPlan">
  <summary>Le plan de novembre : partir de zéro, jusqu'au compte propre</summary>
  <div class="stack" style="margin-top:12px;font-size:14px">
    <div><b>1 · Démarrage (1 200 €)</b> : un seul challenge 50k (345 €) : phase 1 à 1,25 % par trade (FTSE matin 1 %), phase 2 à 1 % ; les 855 € restants pour deux autres essais. Compte financé à 1,5 % (FTSE matin 1,2 % ; plan d'évolution FTMO : +25 % et 90 % tous les 4 mois), coussin de 5 % laissé à chaque versement (si FTMO l'autorise). Rien d'autre avant le premier versement (vers le 3e mois).</div>
    <div><b>2 · Montée en charge</b> : chaque versement va dans la caisse challenges ; dès qu'elle le permet, un challenge 100k aux mêmes risques, jusqu'à 400 k$ au total. Compte perdu ou challenge raté : racheter tout de suite. <b>Ne rien sortir de la caisse tant qu'elle n'a pas 10 000 €</b> (tous les comptes tombent ensemble : il faut pouvoir tout relancer plusieurs fois).</div>
    <div><b>3 · Compte propre</b> : chaque fin de mois, ce qui dépasse 10 000 € : 70 % sur le compte propre, 30 % pour toi, jusqu'à 100 000 € sur le compte propre. Ensuite, tout l'excédent FTMO est pour toi.</div>
    <div><b>4 · Retraits du compte propre</b> : risque 1 % du solde par trade (moins que sur FTMO : c'est ton argent). Le 1er du mois : si le compte est au-dessus de son plus haut, retirer 50 % de ce qui dépasse ; sinon ne rien retirer. Ne jamais toucher au capital déposé. Mettre de côté une part pour les impôts.</div>
    <div class="tbl-wrap sm-tbl"><table><thead><tr><th>Sur 3 ans (5 graphiques)</th><th>Avantage du backtest</th><th>Avantage réduit de moitié</th></tr></thead><tbody>
      <tr><td>Argent touché par toi</td><td class="mono">≈ 2 010 k€</td><td class="mono">≈ 546 k€</td></tr>
      <tr><td>Compte propre à la fin</td><td class="mono">≈ 352 k€</td><td class="mono">≈ 148 k€</td></tr>
      <tr><td>Mois sans revenu, 3e année</td><td class="mono">≈ 1 sur 12</td><td class="mono">≈ 4 sur 12</td></tr>
    </tbody></table></div>
    <div class="row"><button class="btn small primary" id="smPlanLoad">Charger ces réglages dans le simulateur</button><a href="docs/strategie-financement.md" target="_blank" rel="noopener" style="font-size:13px">document complet</a></div>
  </div>
</details>
<div class="c12 grid" id="smFtmo">
  <div class="card c5">
    <h2>Stratégie</h2>
    <h3 style="margin-top:0">Départ</h3>
    <div class="fgrid">
      <label class="f" title="Le compte trade dès la première séance ; son challenge est déjà payé">Compte déjà financé<select id="smHave"><option value="0">aucun</option><option value="25000">un 25k</option><option value="50000">un 50k</option><option value="100000">un 100k</option><option value="200000">un 200k</option></select></label>
      <label class="f">Budget pour les challenges (€)<input type="number" id="smBudget" min="0" step="50"></label>
      <label class="f">Taille des challenges du départ<select id="smSize0">${sizeOpts}</select></label>
      <label class="f" title="0 : tout le budget reste en réserve ; les challenges sont achetés avec le premier versement">Challenges achetés au départ<select id="smN0"><option value="0">0 (tout en réserve)</option><option>1</option><option>2</option><option>3</option><option>4</option></select></label>
      <label class="f" title="L'un après l'autre : le compte suivant est acheté quand le précédent devient financé">Ouverture des comptes du départ<select id="smStag"><option value="0">en même temps</option><option value="1">l'un après l'autre</option></select></label>
    </div>
    <h3>Ensuite</h3>
    <div class="fgrid">
      <label class="f">Réinvestir les versements<select id="smRe"><option value="0">non</option><option value="50000">oui, en 50k</option><option value="100000">oui, en 100k</option><option value="200000">oui, en 200k</option></select></label>
      <label class="f">Plafond FTMO (k$ au total)<input type="number" id="smCap" min="10" step="50"></label>
      <label class="f" title="Cet argent ne sert qu'à racheter un compte perdu ou un challenge raté ; les comptes en plus sont payés avec les versements">Réserve pour les rachats (€)<input type="number" id="smKeep" min="0" step="100"></label>
      <label class="f">Après un échec ou un compte perdu<select id="smRel"><option value="1">racheter</option><option value="0">ne pas racheter</option></select></label>
      <label class="f" title="Un compte financé ne trade pas tant que d'autres comptes financés tradent ; il prend le relais quand ils ont tous sauté. Rotation : dès qu'il y a au moins deux comptes financés, le dernier financé reste au repos">Compte de secours (au repos tant que les autres tradent)<select id="smBk"><option value="none">aucun</option><option value="rotate">toujours un compte au repos (rotation)</option><option value="last">le 50k (toujours le même)</option><option value="big">un 100k (toujours le même)</option></select></label>
    </div>
    <h3>Risque par trade</h3>
    <div class="fgrid">
      <label class="f">Challenge, phase 1 (%)<input type="number" id="smRc" min="0.1" max="5" step="0.05"></label>
      <label class="f">Challenge, phase 2 (%)<input type="number" id="smRp2" min="0.1" max="5" step="0.05" placeholder="comme la phase 1"></label>
      <label class="f">Challenge du 2e compte (%)<input type="number" id="smRc2" min="0.1" max="5" step="0.05" placeholder="identique"></label>
      <label class="f">Compte financé (%)<input type="number" id="smRf" min="0.1" max="5" step="0.05"></label>
      <label class="f">Coussin laissé sur le compte (%)<input type="number" id="smCush" min="0" max="30" step="1"></label>
      <label class="f" title="Report de gains FTMO (Reward Rollover, comptes 2-Step) : la part de 80 ou 90 % est calculée d'abord, puis le net reste sur le compte suivant au lieu d'être versé">Comment se fait le coussin<select id="smRoll"><option value="leave">laissé dès le début, avant partage</option><option value="roll">report de gains FTMO, dès le début</option><option value="cap">report de gains FTMO, une fois le plafond financé</option></select></label>
    </div>
    <h3>Hypothèses</h3>
    <div class="fgrid">
      <label class="f">Durée<select id="smH"><option value="12">12 mois</option><option value="24">24 mois</option><option value="36">36 mois</option></select></label>
      <label class="f">Versements<select id="smCycle"><option value="ftmo">1er à 14 jours, puis tous les mois (FTMO)</option><option value="10">tous les 14 jours</option><option value="21">tous les mois</option></select></label>
      <label class="f">Part des gains versée (%)<input type="number" id="smSplit" min="10" max="100" step="5"></label>
      <label class="f" title="Tous les 4 mois, si le compte a gagné au moins 10 % et fait au moins 2 versements : +25 % du capital de départ et part de 90 % (jusqu'à 2 M$)">Plan d'évolution FTMO<select id="smUp"><option value="scale">oui : +25 % et 90 % tous les 4 mois</option><option value="up4">seulement 90 % après 4 mois de versements</option><option value="non">non</option></select></label>
      <label class="f" title="Prime : 4 versements d'au moins 4 % sur un compte et aucun compte raté depuis 4 mois → plafond 600 k$ et un challenge offert. Supreme : 3 mois de Prime et 3 versements d'au moins 4 % → plafond 1 M$ et plus de perte du jour sur les comptes financés">Statut Prime / Supreme<select id="smStat"><option value="non">non</option><option value="prime">Prime (600 k$) si les conditions sont remplies</option><option value="supreme">Prime puis Supreme (1 M$)</option></select></label>
      <label class="f">1 € = … $<input type="number" id="smFx" min="0.5" max="2" step="0.01"></label>
      <label class="f">Pertes plus grosses qu'en backtest<select id="smSlip"><option value="0">non</option><option value="0.02">+2 %</option><option value="0.05">+5 %</option></select></label>
      <label class="f">Avantage gardé en réel<select id="smEdge"><option value="1">100 % (comme le backtest)</option><option value="0.75">75 %</option><option value="0.5">50 %</option></select></label>
      <label class="f">Attente FTMO après la phase 1 (séances)<input type="number" id="smD1" min="0" max="20" step="1"></label>
      <label class="f">Attente FTMO avant le compte financé (séances)<input type="number" id="smD2" min="0" max="20" step="1"></label>
      <label class="f" title="FTMO contrôle le compte 1 à 2 jours ouvrés après chaque demande de versement">Séances sans trader à chaque versement<input type="number" id="smPw" min="0" max="10" step="1"></label>
    </div>
    <div id="smWarn" class="stack" style="margin-top:12px"></div>
    <p class="hint">« Avantage gardé en réel » : les gains des jours gagnants sont réduits pour que le total des 3 ans soit multiplié par 75 % ou 50 % ; les pertes restent les mêmes (scénario prudent : en réel, une règle réglée sur le passé rapporte souvent moins). Prix FTMO 2-Step (en €) ; versement des gains en $, converti en €. Rythme FTMO : premier versement 14 jours après le passage en compte financé, puis un par mois (versé dès que la date est passée et que le compte est au-dessus du coussin). Plan d'évolution FTMO : tous les 4 mois, si le compte a gagné au moins 10 % et fait au moins 2 versements, +25 % du capital de départ et part de 90 % (jusqu'à 2 M$ ; un compte perdu repart de zéro). Prime / Supreme : plafond 600 k$ puis 1 M$, comptes supplémentaires de 100k ouverts seulement avec le statut (conditions lues sur des sources tierces, à vérifier chez FTMO). Le prix du challenge est remboursé avec le premier versement de chaque compte financé. Un challenge n'est racheté que si la caisse (budget + versements reçus) le permet. Avec « réinvestir », de nouveaux challenges sont achetés dès le premier versement reçu, tant que la caisse et le plafond le permettent.</p>
  </div>
  <div class="card c7">
    <h2>Résultat<span class="spacer"></span><span class="hint" id="smInfo" style="margin:0;text-transform:none;letter-spacing:0"></span></h2>
    <div class="verdict" id="smVerdict" style="margin-top:0"></div>
    <div class="res" id="smKpi"></div>
    <h3>Gain encaissé net, cumulé (versements reçus − challenges payés)</h3>
    <div id="smChart"></div>
    <p class="hint" style="margin-top:2px">Ligne : parcours médian · zone : de 1 parcours sur 10 à 9 sur 10.</p>
    <h3>Comptes financés en même temps (moyenne)</h3>
    <div id="smChart2"></div>
  </div>
  <div class="card c12 rp" id="smRp">
    <div class="rp-head">
      <div class="rp-title"><h2>Rejouer l'histoire</h2><div class="rp-period" id="rpPeriod"></div></div>
      <div class="rp-ctl">
        <label class="rp-pick">Départ<select id="rpStart">${Array.from({ length: E.MONTHS.length }, (_, i) => `<option value="${i}">${E.monthLabel(i)}</option>`).join('')}</select></label>
        <button class="btn small" id="rpRand" title="Tirer un autre mois de départ">🎲 Au hasard</button>
        <div class="seg rp-seg" id="rpH" role="group" aria-label="Durée"><button data-h="12">12 mois</button><button data-h="24">24 mois</button><button data-h="36">36 mois</button></div>
      </div>
    </div>
    <p class="rp-sub" id="rpSum"></p>
    <div class="rp-kpis" id="rpKpi"></div>
    <div class="rp-grid">
      <div class="rp-box">
        <h3>Répartition de l'argent</h3>
        <p class="hint" style="margin:0 0 10px">Chaque fin de mois, l'argent versé par FTMO remplit d'abord la caisse challenges ; ce qui dépasse est partagé entre le compte propre et toi, jusqu'à l'objectif du compte propre ; ensuite, tout est pour toi. Les curseurs agissent en direct.</p>
        <label class="rp-sl"><span>Caisse challenges gardée</span><b id="rpResV"></b><input type="range" id="rpRes" min="0" max="20000" step="500"></label>
        <label class="rp-sl"><span>Partage de l'excédent</span><b id="rpOwnV"></b><input type="range" id="rpOwn" min="0" max="100" step="5"></label>
        <label class="rp-sl"><span>Objectif du compte propre</span><b id="rpTargetV"></b><input type="range" id="rpTarget" min="0" max="300000" step="10000"></label>
        <label class="rp-sl"><span>Risque du compte propre</span><b id="rpRiskV"></b><input type="range" id="rpRisk" min="0.25" max="2" step="0.25"></label>
        <label class="rp-sl"><span>Retraits du compte propre</span><b id="rpWdV"></b><input type="range" id="rpWd" min="0" max="100" step="10"></label>
      </div>
      <div class="rp-box">
        <h3>Où va l'argent sur la période</h3>
        <div id="rpFlow"></div>
        <h3 style="margin-top:18px">Les caisses <span class="rp-at" id="rpAt"></span></h3>
        <input type="range" id="rpScrub" min="1" max="12" step="1" class="rp-scrub" aria-label="Mois affiché">
        <div id="rpBuckets"></div>
        <div id="rpMiles" class="rp-miles"></div>
      </div>
    </div>
    <h3 style="margin-top:18px">Frise : les comptes et l'argent, mois par mois</h3>
    <div id="rpTl"></div>
    <div class="rp-legend"><span><i style="background:rgba(228,162,74,.8)"></i>challenge</span><span><i style="background:var(--bull)"></i>compte financé</span><span><i style="background:#1f4a3b"></i>compte au repos (secours)</span><span><i style="background:#fff;width:2px"></i>versement</span><span><b style="color:var(--accent)">▲</b> plan d'évolution (+25 %)</span><span><b style="color:var(--bear)">✕</b> raté / perdu</span><span><i style="background:var(--c-fee)"></i>challenges achetés</span><span><i style="background:var(--c-cash)"></i>caisse</span><span><i style="background:var(--c-own)"></i>compte propre</span><span><i style="background:var(--c-me)"></i>pour toi (FTMO)</span><span><i style="background:var(--c-wd)"></i>pour toi (compte propre)</span></div>
    <details style="margin-top:12px"><summary class="hint" style="cursor:pointer;margin:0">Mois par mois : événements et où va l'argent</summary><div class="tbl-wrap sm-tbl" style="margin-top:8px"><table id="rpTab"></table></div></details>
  </div>
  <div class="card c12">
    <h2>Comparer des stratégies<span class="spacer"></span><button class="btn small primary" id="smCmp">Comparer</button></h2>
    <p class="muted" style="margin:0 0 8px;font-size:14px">Mêmes risques, budget et hypothèses que ci-dessus ; seuls les comptes changent. Clique une ligne pour la charger dans les réglages.</p>
    <div class="tbl-wrap sm-tbl"><table id="smCmpT"><tbody><tr><td class="muted">Clique « Comparer » (quelques secondes).</td></tr></tbody></table></div>
  </div>
  <div class="card c12">
    <h2>Quel risque choisir ?<span class="spacer"></span><button class="btn small primary" id="smRk">Comparer les risques</button></h2>
    <p class="muted" style="margin:0 0 8px;font-size:14px">Mêmes comptes, budget et hypothèses que ci-dessus ; le risque change partout à la fois (compte financé, phase 1 et phase 2). Clique une ligne pour la charger.</p>
    <div class="tbl-wrap sm-tbl"><table id="smRkT"><tbody><tr><td class="muted">Clique « Comparer les risques » (quelques secondes).</td></tr></tbody></table></div>
    <p class="hint">« Pertes +5 % » : le même calcul avec des pertes un peu plus grosses qu'en backtest (glissement, frais). Un risque dont le gain s'effondre dans cette colonne est trop près de la perte du jour.</p>
  </div>
  <div class="card c12">
    <h2>Challenge seul : réussite et durée selon le risque</h2>
    <div class="tbl-wrap sm-tbl"><table id="smChT"></table></div>
    <p class="hint">Une tentative : phase 1 (+10 %) puis phase 2 (+5 %) juste après, au moins 4 jours de trading par phase, perte du jour 5 % et perte max 10 % du capital de départ, attentes FTMO comprises. « En 2 mois » : parmi les tentatives réussies, part finie en 42 séances ou moins. La phase 2 enchaîne sur la phase 1 dans le temps : sur nos 35 mois, elle réussit 2 à 3 points de moins que si elle commençait un mois pris au hasard.</p>
  </div>
</div>
<div class="c12 grid" id="smOwn" hidden>
  <div class="card c5">
    <h2>Compte propre</h2>
    <div class="fgrid">
      <label class="f">Capital (€)<input type="number" id="soCap" min="100" step="500"></label>
      <label class="f">Risque par trade (%)<input type="number" id="soRisk" min="0.1" max="10" step="0.1"></label>
      <label class="f">Risque calculé sur<select id="soComp"><option value="1">le solde (intérêts composés)</option><option value="0">le capital de départ</option></select></label>
      <label class="f">Retirer chaque mois (% des gains du mois)<input type="number" id="soWd" min="0" max="100" step="10"></label>
      <label class="f">Durée<select id="soH"><option value="12">12 mois</option><option value="24">24 mois</option><option value="36">36 mois</option></select></label>
      <label class="f">Pertes plus grosses qu'en backtest<select id="soSlip"><option value="0">non</option><option value="0.02">+2 %</option><option value="0.05">+5 %</option></select></label>
      <label class="f">Avantage gardé en réel<select id="soEdge"><option value="1">100 % (comme le backtest)</option><option value="0.75">75 %</option><option value="0.5">50 %</option></select></label>
    </div>
    <p class="hint">Pas de règle de prop firm : pas de perte du jour ni de perte max. Le risque d'un trade est un pourcentage du solde du début de séance (ou du capital de départ). Les retraits se font en fin de mois, sur le gain du mois.</p>
  </div>
  <div class="card c7">
    <h2>Résultat</h2>
    <div class="verdict" id="soVerdict" style="margin-top:0"></div>
    <div class="res" id="soKpi"></div>
    <h3>Gain cumulé (solde + retraits − capital)</h3>
    <div id="soChart"></div>
    <p class="hint" style="margin-top:2px">Ligne : parcours médian · zone : de 1 parcours sur 10 à 9 sur 10.</p>
  </div>
</div>`;
    bind();
    paintBest();
  }

  // ---------- liens formulaire <-> réglages ----------
  const F = { smHave: 'have', smKeep: 'keep', smPw: 'pw', smRoll: 'roll', smBudget: 'budget', smSize0: 'size0', smN0: 'n0', smStag: 'stagger', smRe: 'reinvest', smCap: 'cap', smRel: 'relaunch', smBk: 'backup', smRc: 'rc', smRp2: 'rp2', smRc2: 'rc2', smRf: 'rf', smCush: 'cushion', smH: 'H', smCycle: 'cycle', smSplit: 'split', smUp: 'up90', smStat: 'stat', smFx: 'fx', smSlip: 'slip', smEdge: 'edge', smD1: 'd1', smD2: 'd2' };
  const FO = { soCap: 'capital', soRisk: 'risk', soComp: 'compound', soWd: 'withdraw', soH: 'H', soSlip: 'slip', soEdge: 'edge' };
  const RPF = { rpStart: 'start', rpRes: 'reserve', rpOwn: 'own', rpTarget: 'target', rpRisk: 'ownRisk', rpWd: 'ownWd' };
  function fillRp() {
    for (const [id, key] of Object.entries(RPF)) $('#' + id).value = ST.rp[key];
    document.querySelectorAll('#rpH button').forEach(b => b.classList.toggle('on', +b.dataset.h === +ST.rp.H));
    sliderLabels();
  }
  function sliderLabels() {
    const r = ST.rp;
    $('#rpResV').textContent = eur(r.reserve);
    $('#rpOwnV').innerHTML = `<span style="color:var(--c-own)">${nf(r.own)} % compte propre</span> · <span style="color:var(--c-me)">${nf(100 - r.own)} % pour toi</span>`;
    $('#rpTargetV').textContent = r.target > 0 ? eur(r.target) + ', puis tout pour toi' : 'aucun (partage permanent)';
    $('#rpRiskV').textContent = nf(r.ownRisk, 2) + ' % par trade';
    $('#rpWdV').textContent = nf(r.ownWd) + ' % des gains au-dessus du plus haut';
  }
  function readRp() { for (const [id, key] of Object.entries(RPF)) { const n = parseFloat(String($('#' + id).value).replace(',', '.')); if (isFinite(n)) ST.rp[key] = n; } ST.rp.start = Math.max(0, Math.min(E.MONTHS.length - 1, ST.rp.start | 0)); save(); sliderLabels(); }
  function fill() {
    for (const [id, key] of Object.entries(F)) $('#' + id).value = ST[key];
    for (const [id, key] of Object.entries(FO)) $('#' + id).value = ST.own[key];
    fillRp();
    document.querySelectorAll('#smMode button').forEach(b => b.classList.toggle('on', b.dataset.m === ST.mode));
    $('#smFtmo').hidden = ST.mode !== 'ftmo'; $('#smOwn').hidden = ST.mode !== 'own';
  }
  function read() {
    const v = id => { const x = $('#' + id).value; if (id === 'smRc2' || id === 'smRp2' || id === 'smCycle' || id === 'smBk' || id === 'smUp' || id === 'smStat' || id === 'smRoll') return x; const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : null; };
    for (const [id, key] of Object.entries(F)) { const x = v(id); if (x !== null) ST[key] = x; }
    for (const [id, key] of Object.entries(FO)) { const x = v(id); if (x !== null) ST.own[key] = x; }
    ST.n0 = Math.max(+ST.have > 0 ? 0 : 1, Math.min(4, ST.n0 | 0)); $('#smN0').value = ST.n0; ST.rc = Math.max(0.1, ST.rc); ST.rf = Math.max(0.1, ST.rf); ST.cushion = Math.max(0, ST.cushion); ST.cap = Math.max(10, ST.cap);
    save();
  }
  let tm = 0;
  function bind() {
    document.querySelectorAll('#smMode button').forEach(b => b.onclick = () => { ST.mode = b.dataset.m; save(); fill(); compute(); });
    document.querySelectorAll('#smFtmo input, #smFtmo select, #smOwn input, #smOwn select').forEach(el => el.addEventListener('change', () => { read(); clearTimeout(tm); tm = setTimeout(compute, 120); }));
    $('#smCmp').onclick = compare;
    $('#smRk').onclick = compareRisk;
    $('#smRkT').addEventListener('click', ev => { const tr = ev.target.closest('tr[data-r]'); if (!tr) return; ST.rf = ST.rc = ST.rp2 = +tr.dataset.r; ST.rc2 = ''; save(); fill(); compute(); $('#smFtmo').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#smMineLoad').onclick = () => { Object.assign(ST, MINE); save(); fill(); compute(); $('#smFtmo').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    $('#rpRand').onclick = () => { let n; do { n = Math.floor(Math.random() * E.MONTHS.length); } while (n === +ST.rp.start && E.MONTHS.length > 1); ST.rp.start = n; save(); fillRp(); replay(true); };
    $('#rpStart').addEventListener('change', () => { readRp(); replay(true); });
    document.querySelectorAll('#rpH button').forEach(b => b.onclick = () => { ST.rp.H = +b.dataset.h; save(); fillRp(); replay(true); });
    let raf = 0;
    document.querySelectorAll('.rp-sl input').forEach(el => el.addEventListener('input', () => { readRp(); cancelAnimationFrame(raf); raf = requestAnimationFrame(() => replay(false, true)); }));
    $('#rpScrub').addEventListener('input', () => { if (RPD) { RPD.at = +$('#rpScrub').value - 1; drawBuckets(); drawTimeline(); } });
    $('#smPlanLoad').onclick = () => { Object.assign(ST, { mode: 'ftmo', have: 0, roll: 'leave', keep: 0, pw: 0, budget: 1200, size0: 50000, n0: 1, stagger: 0, reinvest: 100000, cap: 400, relaunch: 1, rc: 1.25, rp2: 1, rc2: '', rf: 1.5, cushion: 5, up90: 'scale', backup: 'none' }); save(); fill(); compute(); $('#smFtmo').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    $('#smCmpT').addEventListener('click', ev => { const tr = ev.target.closest('tr[data-i]'); if (!tr || !LAST_CMP) return; Object.assign(ST, LAST_CMP[+tr.dataset.i].set); save(); fill(); compute(); $('#simBody').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }

  // ---------- meilleures stratégies (recherche du 02/12/2026, assets/sim.js : BEST) ----------
  function paintBest() {
    if (!BEST) { $('#smBest').hidden = true; return; }
    const Hs = [12, 24, 36], B = Hs.map(h => BEST.res[h]);
    const startTxt = x => `${x.n0} × ${k(x.size0)}${x.n0 > 1 ? (x.stagger ? ", l'un après l'autre" : ' en même temps') : ''}`;
    const reTxt = x => +x.reinvest > 0 ? `réinvestir en ${k(+x.reinvest)}` : 'pas de réinvestissement';
    const riskTxt = x => `${nf(x.rc, 2)} % puis ${nf(x.rp2 > 0 ? x.rp2 : x.rc, 2)} %`;
    const row = (lab, f, cls) => `<tr><td>${lab}</td>${B.map(b => `<td class="mono${cls ? ' ' + cls : ''}">${f(b)}</td>`).join('')}</tr>`;
    $('#smBestT').innerHTML = `<thead><tr><th></th>${Hs.map(h => `<th>${h} mois</th>`).join('')}</tr></thead><tbody>
      ${row('Comptes au départ', b => startTxt(b.set))}
      ${row('Ensuite', b => reTxt(b.set))}
      ${row('Challenge : phase 1 puis phase 2', b => riskTxt(b.set))}
      ${row('Compte financé', b => nf(b.set.rf, 2) + ' %')}
      ${row('Coussin · compte au repos', b => `${nf(b.set.cushion)} % · ${b.set.backup === 'rotate' ? 'oui' : 'non'}`)}
      ${row('<b>Gain net moyen</b>', b => `<b>${k$(b.mean)}</b>`, 'r-pos')}
      ${row('Médiane', b => k$(b.med))}
      ${row('1 parcours sur 10, au pire', b => k$(b.p10))}
      ${row('Aucun versement', b => pc(b.neverPaid))}
      ${row('1er versement (médiane)', b => mo(b.firstPay))}
      ${row('Challenges achetés · comptes perdus', b => `${nf(b.bought, 1)} · ${pc(b.lostShare)}`)}
      ${row('Challenge réussi (les 2 phases)', b => pc(b.chal.both))}
      ${row('Avec la moitié de l\'avantage', b => `${k$(b.half.mean)} · aucun versement ${pc(b.half.neverPaid)}`)}
      ${row('Ton plan (1,25 % puis 1 %, même durée)', b => `${k$(b.plan.mean)} · challenge ${pc(b.plan.chal)}`)}
      <tr><td></td>${Hs.map(h => `<td><button class="btn small primary" data-best="${h}">Charger</button></td>`).join('')}</tr></tbody>`;
    $('#smBestNote').innerHTML = BEST.note;
    document.querySelectorAll('#smBestT [data-best]').forEach(btn => btn.onclick = () => {
      const h = +btn.dataset.best; Object.assign(ST, { mode: 'ftmo', H: h, have: 0, roll: 'leave', keep: 0, pw: 0, rc2: '', stat: 'non', up90: 'scale', cycle: 'ftmo', split: 80, cap: 400, relaunch: 1, budget: 1200, fx: 1.15, slip: 0, edge: 1, d1: 1, d2: 2 }, BEST.res[h].set);
      save(); fill(); compute(); $('#smFtmo').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // ---------- calculs ----------
  function warnings(o) {
    const w = [], p0 = E.priceOf(ST.size0), buy = Math.min(ST.n0, Math.floor(ST.budget / p0));
    if (ST.n0 < 1) w.push(['', `Les ${eur(ST.budget)} restent en réserve : les comptes en plus attendent les versements.`]);
    else if (buy < 1) w.push(['danger', `Le budget (${eur(ST.budget)}) n'achète pas un challenge de ${k(ST.size0)} (${eur(p0)}).`]);
    else if (buy < ST.n0) w.push(['warn', `Le budget n'achète que ${buy} compte(s) au départ ; les autres attendront un versement.`]);
    if (ST.n0 * ST.size0 + +ST.have > ST.cap * 1000) w.push(['warn', 'Les comptes du départ dépassent le plafond FTMO : seuls ceux qui tiennent sous le plafond sont ouverts.']);
    const rmax = Math.max(ST.rf, ST.rc, rp2Of(ST));
    if (rmax * -E.WORST >= 5) w.push(['danger', `Au-dessus de ${nf(5 / -E.WORST, 2)} %, la pire journée des 3 ans (${nf(E.WORST, 2)} R, plusieurs graphiques au stop le même jour) dépasse la perte du jour de 5 % : le compte est perdu.`]);
    else if (rmax * -E.WORST >= 4.5) w.push(['warn', `À ${nf(rmax, 2)} %, la pire journée des 3 ans (${nf(E.WORST, 2)} R) ferait −${nf(rmax * -E.WORST, 1)} % : juste sous la perte du jour de 5 %. Une journée un peu plus dure (jamais vue en 3 ans, donc absente de la simulation) ferait perdre le compte.`]);
    if (+ST.cushion > 0 && ST.roll !== 'leave') w.push(['', `Report de gains FTMO : ${ST.roll === 'cap' ? 'une fois tout le plafond financé, ' : ''}les premiers gains nets restent sur chaque compte jusqu'à +${nf(ST.cushion)} %, puis tout est versé ; la marge avant la perte max passe à ${nf(10 + +ST.cushion)} %, la perte du jour reste à 5 %. À confirmer avec le support FTMO : la perte max reste comptée sur le capital de départ après un report.`]);
    else if (+ST.cushion > 0) w.push(['', `Coussin de ${nf(ST.cushion)} % : versements seulement au-dessus de +${nf(ST.cushion)} %, marge de ${nf(10 + +ST.cushion)} % avant la perte max une fois le coussin constitué ; la perte du jour reste à 5 %. FTMO le permet par le « Reward Rollover », mais après avoir pris sa part : choisis « report de gains FTMO » pour le calcul exact.`]);
    $('#smWarn').innerHTML = w.map(([c, t]) => `<div class="alert ${c}">${t}</div>`).join('');
  }
  const goalTxt = r => `${nf(r.goal / 1000)} k$ financés en même temps : <b>${pc(r.cap6)}</b> des parcours en 6 mois${r.H >= 12 ? `, <b>${pc(r.cap12)}</b> en 12 mois` : ''}.`;
  function compute() {
    if (ST.mode === 'own') return computeOwn();
    const o = optOf(ST), H = +ST.H, t0 = performance.now();
    warnings(o);
    const r = E.sim(o, H, 2000, 7), c = E.challenge(ST.rc, 6000, 11, { slip: o.slip, d1: o.d1, d2: o.d2, edge: o.edge, rp2: rp2Of(ST) });
    $('#smInfo').textContent = `2 000 parcours · ${Math.round(performance.now() - t0)} ms`;
    $('#smVerdict').innerHTML = `En ${H} mois, <b class="${r.mean >= 0 ? 'bull' : 'bear'}">${eur(r.mean)}</b> encaissés nets en moyenne (médiane ${eur(r.med)}). Aucun versement dans <b>${pc(r.neverPaid)}</b> des parcours (challenges ratés ou comptes perdus avant le premier versement, puis budget épuisé). Premier versement vers <b>${mo(r.firstPay)}</b> (médiane). ${goalTxt(r)}`;
    $('#smKpi').innerHTML = [
      kpi('Gain net moyen', eur(r.mean), `médiane ${eur(r.med)}`, r.mean >= 0 ? 'bull' : 'bear'),
      kpi('1 parcours sur 10, au pire', eur(r.p10), `9 sur 10 sous ${eur(r.p90)}`, r.p10 >= 0 ? '' : 'bear'),
      kpi('Aucun versement', pc(r.neverPaid), `sans compte ni caisse à la fin : ${pc(r.stuck)}`),
      kpi('1er versement', mo(r.firstPay), 'médiane'),
      kpi(`${nf(r.goal / 1000)} k$ financés`, isFinite(r.capMed) ? mo(r.capMed) : 'pas atteint', `médiane · en 6 mois ${pc(r.cap6)} · en 12 mois ${pc(r.cap12)}`),
      kpi('Mois sans versement', nf(r.monthsNoPay, 1) + ' / ' + H, `dont ${nf(r.gaps, 1)} après le 1er`),
      kpi('Sans compte financé', pc(r.noFund), 'part du temps'),
      kpi('Challenges achetés', nf(r.bought, 1), `${nf(r.funded, 1)} comptes financés`),
      kpi('Comptes financés perdus', nf(r.lostYear, 1) + ' / an', `${pc(r.lostShare)} des financés · retour au financé : ${mo(r.relaunchMed)}`),
      kpi('Challenge réussi', pc(c.both), `phase 1 ${pc(c.p1)} · phase 2 ${pc(c.p2)}`),
      kpi('Challenge en 2 mois', pc(c.both ? c.in2m / c.both : NaN), `des réussis · médiane ${mo(c.med)}`)
    ].join('');
    const cv = r.curve, z = [0];
    chart($('#smChart'), H, z.concat(cv.med), z.concat(cv.lo), z.concat(cv.hi), v => (Math.abs(v) >= 1000 ? nf(v / 1000) + ' k' : nf(v)) + ' €', m => `Mois ${m} : médiane ${eur(cv.med[m - 1])} · 1 sur 10 ${eur(cv.lo[m - 1])} · 9 sur 10 ${eur(cv.hi[m - 1])}`);
    chart($('#smChart2'), H, z.concat(cv.fund), null, null, v => nf(v, 1), m => `Mois ${m} : ${nf(cv.fund[m - 1], 2)} compte(s) financé(s) en moyenne`);
    challengeTable(o);
    replay(true);
  }
  let CT_KEY = '';
  function challengeTable(o) {
    const key = [o.slip, o.d1, o.d2, o.edge, ST.rc, rp2Of(ST)].join('|'); if (key === CT_KEY) return; CT_KEY = key;
    const risks = [1, 1.2, 1.4, 1.5, 1.6, 1.8, 2, 2.2, 2.5]; if (!risks.includes(+ST.rc)) { risks.push(+ST.rc); risks.sort((a, b) => a - b); }
    const rows = risks.map(rc => { const c = E.challenge(rc, 5000, 11, { slip: o.slip, d1: o.d1, d2: o.d2, edge: o.edge, rp2: rp2Of(ST) }); return `<tr${rc === +ST.rc ? ' style="background:rgba(228,162,74,.12)"' : ''}><td class="mono">${nf(rc, 2)} %</td><td class="mono">${pc(c.p1)}</td><td class="mono">${pc(c.p2)}</td><td class="mono"><b>${pc(c.both)}</b></td><td class="mono">${mo(c.med)}</td><td class="mono">${mo(c.p90)}</td><td class="mono">${pc(c.both ? c.in2m / c.both : NaN)}</td></tr>`; }).join('');
    $('#smChT').innerHTML = `<thead><tr><th>Risque phase 1${rp2Of(ST) ? ` (phase 2 à ${nf(rp2Of(ST), 2)} %)` : ''}</th><th>Phase 1</th><th>Phase 2</th><th>Les deux</th><th>Durée médiane</th><th>9 sur 10 avant</th><th>En 2 mois</th></tr></thead><tbody>${rows}</tbody>`;
  }

  // ---------- rejeu de l'histoire ----------
  let RPD = null, RPPREV = null;   // données du dernier rejeu ; résultat précédent (écarts affichés quand un curseur bouge)
  function replay(newPeriod, fromSlider) {
    const H = +ST.rp.H || 12, rp = ST.rp, pf = E.pathFrom(+rp.start, H), trace = [], M = [];
    const own = { bal: 0, hwm: 0 };
    const o = Object.assign({}, E.DEF, optOf(ST), { trace, monthEnd: pf.monthEnd });
    o.onDay = dn => { if (own.bal > 0) own.bal = Math.max(0, own.bal * (1 + dn * rp.ownRisk / 100)); };
    o.onMonth = (m, wallet) => {
      let toOwn = 0, toMe = 0, wd = 0;
      const ex = wallet - rp.reserve;
      if (ex > 0) { const full = rp.target > 0 && own.bal >= rp.target; toOwn = full ? 0 : ex * rp.own / 100; toMe = ex - toOwn; own.bal += toOwn; own.hwm += toOwn; }
      if (own.bal > own.hwm) { wd = (own.bal - own.hwm) * rp.ownWd / 100; own.bal -= wd; own.hwm = own.bal; }
      M.push({ cash: wallet - toOwn - toMe, toOwn, toMe, wd, own: own.bal });
      return toOwn + toMe;
    };
    E.run(pf.P, 0, pf.T, o, null);
    const monthOf = t => { let j = 0; while (j + 1 < H && pf.first[j + 1] <= t) j++; return j; };
    const pays = new Array(H).fill(0), fees = new Array(H).fill(0);
    for (const e of trace) { if (e.type === 'pay') pays[monthOf(e.t)] += e.x.p; else if (e.type === 'buy') fees[monthOf(e.t)] += e.x; }
    let cm = 0; const cumMe = M.map(x => (cm += x.toMe + x.wd));
    const L = j => E.monthLabel(pf.months[j]);
    const first = f => { for (let j = 0; j < H; j++) if (f(j)) return j; return -1; };
    const capE = trace.find(e => e.type === 'cap'), fundE = trace.find(e => e.type === 'fund'), payE = trace.find(e => e.type === 'pay');
    const miles = {
      fund: fundE ? monthOf(fundE.t) : -1, pay: payE ? monthOf(payE.t) : -1,
      cash: rp.reserve > 0 ? first(j => M[j].cash >= rp.reserve - 1) : -1,
      ownStart: first(j => M[j].toOwn > 0),
      ownFull: rp.target > 0 ? first(j => M[j].own >= rp.target) : -1,
      me: first(j => M[j].toMe + M[j].wd > 0),
      prime: (e => e ? monthOf(e.t) : -1)(trace.find(e => e.type === 'prime')), supreme: (e => e ? monthOf(e.t) : -1)(trace.find(e => e.type === 'supreme'))
    };
    const tot = {
      me: cumMe[H - 1] || 0, meF: M.reduce((a, x) => a + x.toMe, 0), wd: M.reduce((a, x) => a + x.wd, 0), dep: M.reduce((a, x) => a + x.toOwn, 0),
      pay: pays.reduce((a, b) => a + b, 0), fee: fees.reduce((a, b) => a + b, 0), cash: M[H - 1].cash, own: M[H - 1].own,
      zero: M.filter(x => x.toMe + x.wd <= 0).length,
      buy: trace.filter(e => e.type === 'buy').length, fund: trace.filter(e => e.type === 'fund').length, lost: trace.filter(e => e.type === 'lost').length, scaleN: trace.filter(e => e.type === 'scale').length
    };
    const prev = fromSlider && RPD ? RPD.tot : (newPeriod ? null : RPPREV);
    RPD = { pf, H, trace, M, pays, fees, cumMe, monthOf, L, miles, tot, acc: o.accounts, at: H - 1, prev };
    RPPREV = prev;
    const sc = $('#rpScrub'); sc.max = H; sc.value = H;
    const wrapAt = pf.months.findIndex((mo, j) => j > 0 && mo === 0);
    $('#rpPeriod').textContent = (wrapAt > 0 ? `${L(0)} → ${L(wrapAt - 1)} ↺ ${L(wrapAt)} → ${L(H - 1)}` : `${L(0)} → ${L(H - 1)}`) + ` · ${H} mois`;
    $('#rpPeriod').title = wrapAt > 0 ? 'Les données s\'arrêtent en novembre 2026 : la suite reprend en janvier 2024' : '';
    $('#rpSum').innerHTML = (miles.fund >= 0 ? `1er compte financé en <b>${L(miles.fund)}</b>, 1er versement en <b>${miles.pay >= 0 ? L(miles.pay) : '—'}</b>. ` : '<b>Aucun challenge réussi</b> sur la période. ')
      + `${tot.buy} challenge(s) acheté(s), ${tot.fund} compte(s) financé(s), ${tot.lost} perdu(s).`
      + (capE ? ` Tous les comptes prévus financés en <b>${L(monthOf(capE.t))}</b>.` : '')
      + (tot.scaleN ? ` ${tot.scaleN} hausse(s) de capital (plan d'évolution).` : '')
      + (miles.prime >= 0 ? ` <b style="color:var(--accent)">Prime</b> en ${L(miles.prime)}.` : '') + (miles.supreme >= 0 ? ` <b style="color:var(--accent)">Supreme</b> en ${L(miles.supreme)}.` : '');
    drawKpis(); drawFlow(); drawBuckets(); drawTimeline(); drawTable();
  }
  function delta(v, pv, money, inverse) {
    if (pv == null || !isFinite(pv)) return '';
    const d = v - pv; if (Math.abs(d) < (money ? 1 : 0.05)) return '<span class="rp-d">=</span>';
    const good = inverse ? d < 0 : d > 0;
    return `<span class="rp-d ${good ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${money ? eur(Math.abs(d)) : nf(Math.abs(d), 0)}</span>`;
  }
  function drawKpis() {
    const { tot, prev, H } = RPD, P = prev || {};
    const box = (cls, label, val, sub, d) => `<div class="rp-k ${cls}"><small>${label}</small><b>${val}</b>${d || ''}<em>${sub}</em></div>`;
    $('#rpKpi').innerHTML = [
      box('me', 'Pour toi', eur(tot.me), `FTMO ${eur(tot.meF)} · compte propre ${eur(tot.wd)}`, delta(tot.me, P.me, true)),
      box('own', 'Compte propre', eur(tot.own), `${eur(tot.dep)} déposés`, delta(tot.own, P.own, true)),
      box('cash', 'Caisse challenges', eur(tot.cash), `objectif ${eur(ST.rp.reserve)}`, delta(tot.cash, P.cash, true)),
      box('', 'Mois sans revenu', `${tot.zero} / ${H}`, 'mois sans rien pour toi', delta(tot.zero, P.zero, false, true)),
      box('', 'Comptes', `${tot.fund} financés`, `${tot.buy} challenges achetés · ${tot.lost} perdus`, '')
    ].join('');
  }
  function stack(parts, total) {
    const t = Math.max(1, total);
    return `<div class="rp-bar">${parts.filter(p => p.v > 0.5).map(p => `<i style="width:${(100 * p.v / t).toFixed(2)}%;background:${p.c}" title="${p.n} : ${eur(p.v)}"></i>`).join('')}</div>`
      + `<div class="rp-bar-leg">${parts.map(p => `<span><i style="background:${p.c}"></i>${p.n} <b>${eur(p.v)}</b> <em>${nf(100 * p.v / t)} %</em></span>`).join('')}</div>`;
  }
  function drawFlow() {
    const { tot } = RPD, inflow = ST.budget + tot.pay, gain = tot.own + tot.wd - tot.dep;
    $('#rpFlow').innerHTML =
      `<div class="rp-flow-t">Versé par FTMO <b>${eur(tot.pay)}</b> <span class="muted">+ budget de départ ${eur(ST.budget)}</span></div>`
      + stack([{ n: 'challenges achetés', v: tot.fee, c: 'var(--c-fee)' }, { n: 'caisse à la fin', v: tot.cash, c: 'var(--c-cash)' }, { n: 'vers le compte propre', v: tot.dep, c: 'var(--c-own)' }, { n: 'pour toi', v: tot.meF, c: 'var(--c-me)' }], inflow)
      + `<div class="rp-flow-t" style="margin-top:12px">Compte propre : ${eur(tot.dep)} déposés, <b class="${gain >= 0 ? 'bull' : 'bear'}">${gain >= 0 ? '+' : '−'}${eur(Math.abs(gain))}</b> de gains</div>`
      + stack([{ n: 'sur le compte à la fin', v: tot.own, c: 'var(--c-own)' }, { n: 'retiré pour toi', v: tot.wd, c: 'var(--c-wd)' }], tot.own + tot.wd);
  }
  function gauge(label, color, v, target, note) {
    const pct = target > 0 ? Math.min(100, 100 * v / target) : 0, full = target > 0 && v >= target - 1;
    return `<div class="rp-g"><div class="rp-g-h"><span>${label}</span><b>${eur(v)}</b>${target > 0 ? `<em>/ ${eur(target)}${full ? ' · <span style="color:var(--bull)">pleine</span>' : ''}</em>` : ''}</div>`
      + `<div class="rp-g-bar"><i style="width:${pct.toFixed(1)}%;background:${color}"></i></div>${note ? `<div class="hint" style="margin:3px 0 0">${note}</div>` : ''}</div>`;
  }
  function drawBuckets() {
    const { M, at, L, cumMe, miles, tot, H } = RPD, x = M[at], rp = ST.rp;
    const meF = M.slice(0, at + 1).reduce((a, y) => a + y.toMe, 0), wdC = M.slice(0, at + 1).reduce((a, y) => a + y.wd, 0);
    $('#rpAt').textContent = at === H - 1 ? `à la fin (${L(at)})` : `fin ${L(at)}`;
    $('#rpBuckets').innerHTML =
      gauge('1 · Caisse challenges', 'var(--c-cash)', x.cash, rp.reserve, x.cash >= rp.reserve - 1 ? 'pleine : l\'excédent part vers le compte propre et toi' : 'se remplit en premier (rachats de challenges)')
      + gauge('2 · Compte propre', 'var(--c-own)', x.own, rp.target, rp.target > 0 && x.own >= rp.target ? 'objectif atteint : l\'excédent FTMO est tout pour toi' : `reçoit ${nf(rp.own)} % de l'excédent`)
      + gauge('3 · Pour toi (cumulé)', 'var(--c-me)', cumMe[at], Math.max(1, tot.me), `FTMO ${eur(meF)} · retraits du compte propre ${eur(wdC)}`).replace(/<em>.*?<\/em>/, '');
    const ml = [
      ['Compte financé', miles.fund, 'var(--bull)'], ['Premier versement', miles.pay, 'var(--accent)'], ['Caisse pleine', miles.cash, 'var(--c-cash)'],
      ['Le compte propre commence', miles.ownStart, 'var(--c-own)'], ['Compte propre à l\'objectif', miles.ownFull, 'var(--c-own)'], ['Premier euro pour toi', miles.me, 'var(--c-me)']
    ].concat(ST.stat !== 'non' ? [['Statut Prime (600 k$)', miles.prime, 'var(--accent)']] : []).concat(ST.stat === 'supreme' ? [['Statut Supreme (1 M$)', miles.supreme, 'var(--accent)']] : []);
    $('#rpMiles').innerHTML = ml.map(([n, j, c]) => `<div class="${j >= 0 && j <= at ? '' : 'off'}"><i style="background:${c}"></i>${n}<b>${j >= 0 ? L(j) : 'non atteint'}</b></div>`).join('');
  }
  function drawTimeline() {
    const { pf, H, trace, M, pays, fees, cumMe, monthOf, acc, at } = RPD, rp = ST.rp;
    const box = $('#rpTl'), W = Math.max(320, box.clientWidth || 800), narrow = W < 600, lw = narrow ? 70 : 128, rw = 8;
    const colW = (W - lw - rw) / H, xm = j => lw + j * colW;
    const xt = t => { const j = monthOf(t), len = (j + 1 < H ? pf.first[j + 1] : pf.T) - pf.first[j]; return xm(j) + colW * (t - pf.first[j]) / len; };
    const lab = i => `C${i + 1} · ${k(acc[i].size)}${acc[i].backup ? ' ⛑' : ''}`;
    const used = [...new Set(trace.filter(e => e.type === 'buy' || e.type === 'fund').map(e => e.i))].sort((a, b) => a - b);
    const laneH = narrow ? 16 : 20, gap = 5, top = 22;
    let y = top, g = '';
    const stepL = narrow ? (H <= 12 ? 3 : 6) : (H <= 12 ? 1 : H <= 24 ? 2 : 3);
    for (let j = 0; j < H; j++) {
      if (j % 2 === 0) g += `<rect x="${xm(j)}" y="${top - 4}" width="${colW}" height="9999" fill="rgba(255,255,255,.025)"/>`;
      if (j % stepL === 0) g += `<text x="${xm(j) + 2}" y="12" font-size="${narrow ? 9 : 10}" fill="var(--faint)" font-family="var(--mono)">${E.monthLabel(pf.months[j])}</text>`;
      if (j > 0 && pf.months[j] === 0) g += `<line x1="${xm(j)}" x2="${xm(j)}" y1="${top - 6}" y2="9999" stroke="var(--accent)" stroke-dasharray="3 3"/><text x="${xm(j) + 3}" y="${top - 8}" font-size="10" fill="var(--accent)">↺</text>`;
    }
    const section = t => { y += 10; g += `<text x="4" y="${y + 10}" font-size="10" letter-spacing=".08em" fill="var(--faint)">${t}</text>`; y += 14; };
    section('COMPTES');
    for (const i of used) {
      g += `<text x="4" y="${y + laneH - 5}" font-size="${narrow ? 10 : 12}" fill="var(--muted)">${lab(i)}</text><rect x="${lw}" y="${y}" width="${W - lw - rw}" height="${laneH}" rx="3" fill="rgba(255,255,255,.03)"/>`;
      let st = null, t0 = 0;
      const seg = (a, b, kind, tip) => { const x0 = xt(a), x1 = Math.max(x0 + 2, b >= pf.T ? W - rw : xt(b)); g += `<rect x="${x0}" y="${y + 2}" width="${x1 - x0}" height="${laneH - 4}" rx="3" fill="${kind === 'f' ? 'var(--bull)' : 'rgba(228,162,74,.8)'}"><title>${tip}</title></rect>`; };
      for (const e of trace.filter(e => e.i === i)) {
        if (e.type === 'buy') { st = 'c'; t0 = e.t; }
        else if (e.type === 'fund') { if (st === 'c') seg(t0, e.t, 'c', `${lab(i)} : challenge`); st = 'f'; t0 = e.t; }
        else if (e.type === 'fail' || e.type === 'lost') { seg(t0, e.t, st === 'f' ? 'f' : 'c', `${lab(i)} : ${st === 'f' ? 'compte financé' : 'challenge'}`); g += `<text x="${xt(e.t)}" y="${y + laneH - 4}" text-anchor="middle" font-size="${laneH - 4}" font-weight="700" fill="var(--bear)">✕<title>${lab(i)} : ${e.type === 'lost' ? 'compte perdu' : 'challenge raté'} (${E.monthLabel(pf.months[monthOf(e.t)])})</title></text>`; st = null; }
      }
      if (st) seg(t0, pf.T, st === 'f' ? 'f' : 'c', `${lab(i)} : ${st === 'f' ? 'compte financé' : 'challenge en cours'}`);
      if (acc[i].backup || ST.backup === 'rotate') {
        let r0 = null; const rest = (a, b) => { const x0 = xt(a), x1 = Math.max(x0 + 2, b >= pf.T ? W - rw : xt(b)); g += `<rect x="${x0}" y="${y + 2}" width="${x1 - x0}" height="${laneH - 4}" rx="3" fill="rgba(16,18,22,.62)"><title>${lab(i)} : au repos (ne trade pas)</title></rect>`; };
        for (const e of trace.filter(e => e.i === i)) { if (e.type === 'rest') r0 = e.t; else if ((e.type === 'wake' || e.type === 'lost') && r0 != null) { rest(r0, e.t); r0 = null; } }
        if (r0 != null) rest(r0, pf.T);
      }
      for (const e of trace.filter(e => e.i === i && e.type === 'pay')) g += `<rect x="${xt(e.t) - 1}" y="${y + 3}" width="2" height="${laneH - 6}" fill="#fff"><title>${lab(i)} : versement ${eur(e.x.p)}</title></rect>`;
      for (const e of trace.filter(e => e.i === i && e.type === 'scale')) g += `<text x="${xt(e.t)}" y="${y + laneH - 4}" text-anchor="middle" font-size="${laneH - 6}" font-weight="700" fill="var(--accent)">▲<title>${lab(i)} : plan d'évolution, le compte passe à ${k(e.x.size)} et la part à 90 % (${E.monthLabel(pf.months[monthOf(e.t)])})</title></text>`;
      y += laneH + gap;
    }
    if (!used.length) { g += `<text x="${lw}" y="${y + 12}" font-size="12" fill="var(--muted)">aucun compte</text>`; y += laneH + gap; }
    // où va l'argent chaque mois (barres empilées)
    section('OÙ VA L\'ARGENT CHAQUE MOIS');
    const bh = narrow ? 64 : 84, cashIn = M.map((x, j) => Math.max(0, x.cash - (j ? M[j - 1].cash : ST.budget)));
    const parts = j => [[fees[j], 'var(--c-fee)', 'challenges achetés'], [cashIn[j], 'var(--c-cash)', 'mis en caisse'], [M[j].toOwn, 'var(--c-own)', 'vers le compte propre'], [M[j].toMe, 'var(--c-me)', 'pour toi (FTMO)'], [M[j].wd, 'var(--c-wd)', 'pour toi (compte propre)']];
    const mx = Math.max(1, ...M.map((_, j) => parts(j).reduce((a, p) => a + p[0], 0)));
    g += `<text x="4" y="${y + 12}" font-size="10" fill="var(--faint)" font-family="var(--mono)">max ${k$(mx)}</text>`;
    for (let j = 0; j < H; j++) {
      let yy = y + bh; const tip = `${E.monthLabel(pf.months[j])} : ` + parts(j).filter(p => p[0] > 0.5).map(p => `${p[2]} ${eur(p[0])}`).join(' · ');
      for (const [v, c] of parts(j)) { if (v <= 0.5) continue; const h = Math.max(1.5, (bh - 4) * v / mx); yy -= h; g += `<rect x="${xm(j) + colW * 0.14}" y="${yy}" width="${colW * 0.72}" height="${h}" fill="${c}"><title>${tip}</title></rect>`; }
    }
    g += `<line x1="${lw}" x2="${W - rw}" y1="${y + bh}" y2="${y + bh}" stroke="var(--line)"/>`; y += bh;
    // caisses (courbes avec objectif en pointillés)
    const curve = (name, vals, color, target, tipf) => {
      section(name);
      const h = narrow ? 44 : 54, mx2 = Math.max(1, target || 0, ...vals) * 1.05, Y = v => y + h - (h - 4) * Math.max(0, v) / mx2;
      g += `<text x="4" y="${y + 12}" font-size="10" fill="var(--faint)" font-family="var(--mono)">max ${k$(Math.max(...vals, 0))}</text>`;
      if (target > 0) g += `<line x1="${lw}" x2="${W - rw}" y1="${Y(target)}" y2="${Y(target)}" stroke="${color}" stroke-dasharray="4 4" opacity=".55"/><text x="${W - rw - 2}" y="${Y(target) - 3}" text-anchor="end" font-size="9" fill="${color}" opacity=".85">objectif ${k$(target)}</text>`;
      const pts = vals.map((v, j) => [xm(j) + colW, Y(v)]);
      g += `<path d="M${lw},${y + h} L${pts.map(p => p.join(',')).join(' L')} L${xm(H - 1) + colW},${y + h} Z" fill="${color}" opacity=".14"/><path d="M${lw},${Y(j0(vals))} L${pts.map(p => p.join(',')).join(' L')}" fill="none" stroke="${color}" stroke-width="2"/>`;
      pts.forEach((p, j) => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="2.4" fill="${color}"><title>${tipf(j, vals[j])}</title></circle>`; });
      g += `<line x1="${lw}" x2="${W - rw}" y1="${y + h}" y2="${y + h}" stroke="var(--line)"/>`; y += h;
    };
    const j0 = vals => 0;
    const Lm = j => E.monthLabel(pf.months[j]);
    curve('1 · CAISSE CHALLENGES', M.map(x => x.cash), 'var(--c-cash)', rp.reserve, (j, v) => `${Lm(j)} : caisse ${eur(v)}`);
    curve('2 · COMPTE PROPRE', M.map(x => x.own), 'var(--c-own)', rp.target, (j, v) => `${Lm(j)} : compte propre ${eur(v)}`);
    curve('3 · POUR TOI (CUMULÉ)', cumMe, 'var(--c-me)', 0, (j, v) => `${Lm(j)} : ${eur(v)} pour toi depuis le départ`);
    for (const e of trace.filter(e => e.type === 'prime' || e.type === 'supreme')) { const xs = xt(e.t); g += `<line x1="${xs}" x2="${xs}" y1="${top - 4}" y2="${y}" stroke="var(--accent)" stroke-width="1.5" opacity=".8"/><text x="${xs + 3}" y="${top + 6}" font-size="10" font-weight="700" fill="var(--accent)">${e.type === 'prime' ? 'PRIME' : 'SUPREME'}<title>${e.type === 'prime' ? 'Statut Prime : plafond 600 k$, un challenge offert' : 'Statut Supreme : plafond 1 M$, plus de perte du jour'}</title></text>`; }
    // repère du mois affiché par le curseur des caisses
    const xa = xm(at) + colW;
    g += `<line x1="${xa}" x2="${xa}" y1="${top - 4}" y2="${y}" stroke="var(--fg)" stroke-width="1" opacity=".45"/>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${y + 6}" width="100%" style="display:block" role="img" aria-label="Frise du rejeu">${g.replace(/9999/g, String(y))}</svg>`;
  }
  function drawTable() {
    const { trace, M, pays, fees, monthOf, acc, L, H } = RPD;
    const G = Array.from({ length: H }, () => ({ buy: [], p1: [], p2: [], fund: [], pay: new Map(), fail: [], lost: [], rest: [], wake: [], scale: [], prime: [], supreme: [], cap: [] }));
    for (const e of trace) {
      const j = monthOf(e.t), n = `C${e.i + 1}`, gj = G[j];
      if (e.type === 'pay') { const c = gj.pay.get(n) || { p: 0, rb: 0 }; c.p += e.x.p; c.rb += e.x.rb; gj.pay.set(n, c); }
      else if (e.type === 'buy') gj.buy.push(`${n} ${k(acc[e.i].size)} (${eur(e.x)})`);
      else if (e.type === 'fail') gj.fail.push(`${n} (${e.x.why === 'jour' ? 'perte du jour' : 'perte max'}, phase ${e.x.ph})`);
      else if (e.type === 'lost') gj.lost.push(`${n} (${e.x.why === 'jour' ? 'perte du jour' : 'perte max'})`);
      else if (e.type === 'scale') gj.scale.push(`${n} → ${k(e.x.size)}`);
      else gj[e.type].push(n);
    }
    const evs = G.map(gj => [
      gj.cap.length ? `<b style="color:var(--accent)">Plafond financé</b> : tous les comptes prévus sont financés en même temps` : '',
      gj.prime.length ? '<b style="color:var(--accent)">Statut Prime</b> : plafond 600 k$, un challenge offert' : '', gj.supreme.length ? '<b style="color:var(--accent)">Statut Supreme</b> : plafond 1 M$, plus de perte du jour' : '',
      gj.scale.length ? `<b style="color:var(--accent)">Plan d'évolution</b> : ${gj.scale.join(', ')} (part 90 %)` : '',
      gj.buy.length ? `<b>Achat</b> : ${gj.buy.join(', ')}` : '', gj.p1.length ? `Phase 1 réussie : ${gj.p1.join(', ')}` : '', gj.p2.length ? `Phase 2 réussie : ${gj.p2.join(', ')}` : '',
      gj.fund.length ? `<b style="color:var(--bull)">Financé</b> : ${gj.fund.join(', ')}` : '',
      gj.pay.size ? `Versements : ${[...gj.pay].map(([n, c]) => `${n} ${eur(c.p)}${c.rb ? ` (dont remb. ${eur(c.rb)})` : ''}`).join(', ')}` : '',
      gj.fail.length ? `<b style="color:var(--bear)">Challenge raté</b> : ${gj.fail.join(', ')}` : '', gj.lost.length ? `<b style="color:var(--bear)">Compte perdu</b> : ${gj.lost.join(', ')}` : '',
      gj.wake.length ? `<b style="color:var(--info)">Secours en action</b> : ${gj.wake.join(', ')}` : '', gj.rest.length ? `Secours au repos : ${gj.rest.join(', ')}` : ''
    ].filter(Boolean));
    $('#rpTab').innerHTML = `<thead><tr><th>Mois</th><th>Événements</th><th>Versé par FTMO</th><th>Challenges achetés</th><th>Pour toi (FTMO)</th><th>Vers compte propre</th><th>Retrait compte propre</th><th>Caisse</th><th>Compte propre</th></tr></thead><tbody>`
      + M.map((x, j) => `<tr><td class="mono">${L(j)}</td><td style="min-width:240px;font-size:13px">${evs[j].join('<br>') || '<span class="muted">—</span>'}</td><td class="mono">${pays[j] ? eur(pays[j]) : '—'}</td><td class="mono">${fees[j] ? eur(fees[j]) : '—'}</td><td class="mono ${x.toMe > 0 ? 'r-pos' : ''}">${x.toMe ? eur(x.toMe) : '—'}</td><td class="mono">${x.toOwn ? eur(x.toOwn) : '—'}</td><td class="mono ${x.wd > 0 ? 'r-pos' : ''}">${x.wd ? eur(x.wd) : '—'}</td><td class="mono">${eur(x.cash)}</td><td class="mono">${eur(x.own)}</td></tr>`).join('') + '</tbody>';
  }

  // ---------- comparaison ----------
  let LAST_CMP = null;
  function compare() {
    read();
    const base = { stagger: 0, reinvest: 0, rc2: '', backup: 'none' };
    const P = +ST.have > 0 ? [
      ['Tout en réserve, puis réinvestir en 100k', { size0: 100000, n0: 0, reinvest: 100000 }],
      ['Tout en réserve, puis réinvestir en 50k', { size0: 50000, n0: 0, reinvest: 50000 }],
      ['Tout en réserve, puis réinvestir en 200k', { size0: 200000, n0: 0, reinvest: 200000 }],
      ['1 × 100k tout de suite, puis 100k', { size0: 100000, n0: 1, reinvest: 100000 }],
      ['2 × 100k tout de suite, puis 100k', { size0: 100000, n0: 2, reinvest: 100000 }],
      ['1 × 50k tout de suite, puis 100k', { size0: 50000, n0: 1, reinvest: 100000 }],
      ['2 × 50k tout de suite, puis 100k', { size0: 50000, n0: 2, reinvest: 100000 }],
      ['Garder seulement le compte financé', { size0: 100000, n0: 0, reinvest: 0 }],
      ['Tout en réserve, puis 100k, toujours un compte au repos', { size0: 100000, n0: 0, reinvest: 100000, backup: 'rotate' }]
    ] : [
      ['1 × 200k d\'un coup', { size0: 200000, n0: 1 }],
      ['2 × 100k d\'un coup', { size0: 100000, n0: 2 }],
      ['3 × 50k d\'un coup', { size0: 50000, n0: 3 }],
      ['2 × 100k l\'un après l\'autre', { size0: 100000, n0: 2, stagger: 1 }],
      ['Double challenge 2 × 100k (le 2e à 2,2 %)', { size0: 100000, n0: 2, rc2: 2.2 }],
      ['1 × 200k, puis réinvestir en 200k', { size0: 200000, n0: 1, reinvest: 200000 }],
      ['2 × 100k, puis réinvestir en 100k', { size0: 100000, n0: 2, reinvest: 100000 }],
      ['3 × 50k, puis réinvestir en 50k', { size0: 50000, n0: 3, reinvest: 50000 }],
      ['1 × 100k + réserve, puis réinvestir en 100k', { size0: 100000, n0: 1, reinvest: 100000 }],
      ['1 × 50k + réserve, puis réinvestir en 100k', { size0: 50000, n0: 1, reinvest: 100000 }],
      ['Idem, avec le dernier 50k en compte de secours', { size0: 50000, n0: 1, reinvest: 100000, backup: 'last' }],
      ['Idem, avec un 100k en compte de secours', { size0: 50000, n0: 1, reinvest: 100000, backup: 'big' }],
      ['Idem, toujours un compte au repos (rotation)', { size0: 50000, n0: 1, reinvest: 100000, backup: 'rotate' }],
      ['Double challenge 2 × 50k (le 2e à 2,2 %), puis réinvestir en 100k', { size0: 50000, n0: 2, rc2: 2.2, reinvest: 100000 }]
    ];
    const H = +ST.H, out = []; let i = 0;
    $('#smCmp').disabled = true;
    const step = () => {
      const [name, set] = P[i], s = Object.assign({}, ST, base, set), r = E.sim(optOf(s), H, 1500, 7);
      out.push({ name, set: Object.assign({}, base, set), r });
      $('#smCmpT').innerHTML = `<tbody><tr><td class="muted">Calcul ${i + 1} / ${P.length}…</td></tr></tbody>`;
      if (++i < P.length) setTimeout(step, 0); else { LAST_CMP = out; paintCmp(out, H); $('#smCmp').disabled = false; }
    };
    setTimeout(step, 0);
  }
  // mêmes comptes, risque différent : gain, plafond financé, comptes perdus, et tenue avec des pertes un peu plus grosses
  function compareRisk() {
    read();
    const RR = [...new Set([0.75, 1, 1.25, 1.35, 1.5, 1.75, 2, 2.5, +ST.rf])].sort((a, b) => a - b), H = +ST.H, out = []; let i = 0;
    $('#smRk').disabled = true;
    const step = () => {
      const x = RR[i], s = Object.assign({}, ST, { rf: x, rc: x, rp2: x, rc2: '' }), S = (d) => E.sim(Object.assign(optOf(s), d), H, 1200, 7);
      out.push({ x, r: S({}), l: S({ slip: +ST.slip + 0.05 }), h: S({ edge: +ST.edge * 0.5 }) });
      $('#smRkT').innerHTML = `<tbody><tr><td class="muted">Calcul ${i + 1} / ${RR.length}…</td></tr></tbody>`;
      if (++i < RR.length) return setTimeout(step, 0);
      $('#smRk').disabled = false;
      const top = Math.max(...out.map(o => Math.abs(o.r.mean)), 1), bg = v => ` style="background:rgba(${v >= 0 ? '63,182,139' : '224,96,96'},${(0.05 + 0.3 * Math.min(1, Math.abs(v) / top)).toFixed(2)})"`;
      const day = x => x * (1 + +ST.slip) * -E.WORST, dc = v => v >= 5 ? 'r-neg' : v >= 4.75 ? '' : 'r-pos';
      $('#smRkT').innerHTML = `<thead><tr><th>Risque</th><th>Pire journée des 3 ans</th><th>${nf(out[0].r.goal / 1000)} k$ financés en 6 mois</th><th>Gain net moyen (${H} mois)</th><th>1 sur 10, au pire</th><th>Avec pertes +5 %</th><th>Avec la moitié de l'avantage</th><th>Comptes perdus par an</th><th>Plus rien à la fin</th></tr></thead><tbody>`
        + out.map(({ x, r, l, h }) => `<tr data-r="${x}" class="jrow"${x === +ST.rf ? ' style="outline:1px solid var(--accent);outline-offset:-1px"' : ''}><td class="mono"><b>${nf(x, 2)} %</b></td><td class="mono ${dc(day(x))}">−${nf(day(x), 1)} %${day(x) >= 5 ? ' ✕' : ''}</td><td class="mono">${pc(r.cap6)}</td><td class="mono"${bg(r.mean)}><b>${eur(r.mean)}</b></td><td class="mono">${eur(r.p10)}</td><td class="mono"${bg(l.mean)}>${eur(l.mean)}</td><td class="mono"${bg(h.mean)}>${eur(h.mean)}</td><td class="mono">${nf(r.lostYear, 1)}</td><td class="mono">${pc(r.stuck)}</td></tr>`).join('') + '</tbody>';
    };
    setTimeout(step, 0);
  }
  function paintCmp(out, H) {
    const best = out.reduce((a, b) => b.r.mean > a.r.mean ? b : a);
    const rows = out.map((x, i) => { const r = x.r; return `<tr data-i="${i}" class="jrow"${x === best ? ' style="background:rgba(63,182,139,.10)"' : ''}><td>${x.name}</td><td class="mono ${r.mean >= 0 ? 'r-pos' : 'r-neg'}"><b>${eur(r.mean)}</b></td><td class="mono">${eur(r.med)}</td><td class="mono">${eur(r.p10)}</td><td class="mono">${pc(r.neverPaid)}</td><td class="mono">${mo(r.firstPay)}</td><td class="mono">${r.goal >= 400000 ? pc(r.cap6) : '—'}</td><td class="mono">${nf(r.monthsNoPay, 1)}</td><td class="mono">${nf(r.bought, 1)}</td></tr>`; }).join('');
    $('#smCmpT').innerHTML = `<thead><tr><th>Stratégie</th><th>Gain net moyen</th><th>Médiane</th><th>1 sur 10</th><th>Aucun versement</th><th>1er versement</th><th>400 k$ financés en 6 mois</th><th>Mois sans versement (/${H})</th><th>Challenges</th></tr></thead><tbody>${rows}</tbody>`;
  }

  // ---------- compte propre ----------
  function computeOwn() {
    const s = ST.own, H = +s.H, r = E.own({ capital: s.capital, risk: s.risk, compound: !!+s.compound, withdraw: s.withdraw / 100, slip: +s.slip, edge: +s.edge }, H, 2000, 5);
    $('#soVerdict').innerHTML = `En ${H} mois, gain médian <b class="${r.totMed >= 0 ? 'bull' : 'bear'}">${eur(r.totMed)}</b> (${pc(r.totMed / s.capital)} du capital) ; 1 parcours sur 10 sous ${eur(r.totP10)}. Pire baisse médiane ${pc(-r.ddMed)}, et 1 parcours sur 10 voit une baisse de ${pc(-r.ddP10)} ou plus.`;
    $('#soKpi').innerHTML = [
      kpi('Gain médian', eur(r.totMed), pc(r.totMed / s.capital) + ' du capital', r.totMed >= 0 ? 'bull' : 'bear'),
      kpi('1 parcours sur 10, au pire', eur(r.totP10), `9 sur 10 sous ${eur(r.totP90)}`, r.totP10 >= 0 ? '' : 'bear'),
      kpi('Retiré (médiane)', eur(r.wdMed), `solde final médian ${eur(r.finMed)}`),
      kpi('Pire baisse (médiane)', pc(-r.ddMed), `1 sur 10 : ${pc(-r.ddP10)} ou plus`),
      kpi('Baisse de 20 % ou plus', pc(r.dd20), 'des parcours'),
      kpi('Finir perdant', pc(r.loss), 'des parcours')
    ].join('');
    const cv = r.curve, z = [0];
    chart($('#soChart'), H, z.concat(cv.med), z.concat(cv.lo), z.concat(cv.hi), v => (Math.abs(v) >= 1000 ? nf(v / 1000) + ' k' : nf(v)) + ' €', m => `Mois ${m} : médiane ${eur(cv.med[m - 1])} · 1 sur 10 ${eur(cv.lo[m - 1])} · 9 sur 10 ${eur(cv.hi[m - 1])}`);
  }

  let built = false, rz = 0;
  function show() { if (!built) { build(); fill(); built = true; setTimeout(compute, 30); } }
  window.addEventListener('resize', () => { if (!built) return; clearTimeout(rz); rz = setTimeout(() => { if (!$('#tab-simu').classList.contains('active')) return; compute(); if (LAST_CMP) paintCmp(LAST_CMP, +ST.H); }, 250); });
  window.DeskSim = { show };
})();
