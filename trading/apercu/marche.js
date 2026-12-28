/* Desk US · aperçu : le marché, vu comme Desk Key le voit.
   Prix et bougies : le dernier envoi de MT5 (lecture « desk_read »), demandé seulement quand un écran ou une question en a besoin.
   Tendance et niveaux : les moteurs de la page Graphiques, graphiques/js/dkengine.js et levels.js, chargés tels quels après ce fichier.
   Avant l'heure du calcul de Desk Key, le sens d'un robot est calculé ici, sur les bougies du moment ; après, c'est celui que Desk Key a retenu.
   Aucun affichage : tout se teste dans Node. */
(function (racine) {
  'use strict';
  const AP = racine.AP, D = AP.d, E = D.E, { parts, zone, jourParis, heure, semaine, TZP } = AP.t;
  // les deux moteurs s'accrochent à « GR », l'objet de la page Graphiques : pour les calculs seuls, ce remplaçant vide suffit
  if (!racine.GR) racine.GR = { data: {}, emit() {}, on() {}, vues: [], ind: { register() {}, list: () => [] } };
  const G = racine.GR, H = 3600, H4 = 4 * H, JOUR = 86400, O = 1, HI = 2, LO = 3, C = 4;

  /* ================= Marchés ================= */
  const MARCHES = [
    { sym: 'US100.cash', nom: 'US100', le: 'l\'US100', profil: 'US100', k: 0 }, { sym: 'US500.cash', nom: 'SP500', le: 'le SP500', profil: 'SP500', k: 0 },
    { sym: 'UK100.cash', nom: 'FTSE', le: 'le FTSE', profil: 'UK100', k: 0 }, { sym: 'XAUUSD', nom: 'Or', le: 'l\'or', profil: 'XAUUSD', k: 1 }
  ];
  const marche = s => MARCHES.find(m => m.sym === s || m.nom === s);
  const arr = (m, v) => typeof v === 'number' && isFinite(v) && v > 0 ? Math.round(v * 10 ** m.k) / 10 ** m.k : undefined;   // l'or au dixième, les indices au point

  /* ================= Lecture ================= */
  const M = E.marche = { cle: '', q: {}, b: {}, at: 0, bat: 0, lu: 0 };
  let enVol = null;
  // max : âge accepté de la dernière lecture, en millisecondes. Les bougies ne reviennent que si MT5 en a envoyé de nouvelles. Rend true si une lecture a eu lieu.
  function charge(max) {
    if (M.cle !== E.cle) { Object.assign(M, { cle: E.cle, q: {}, b: {}, at: 0, bat: 0, lu: 0 }); enVol = null; }
    if (!E.cle) return Promise.resolve(false); if (enVol) return enVol; if (Date.now() - M.lu < max) return Promise.resolve(false);
    const cle = E.cle; M.lu = Date.now();
    const p = enVol = D.lire('desk_read', { p_key: cle, p_trades: false, p_bars_after: M.bat }).then(r => { if (M.cle === cle) note(r); }).catch(() => {}).then(() => { if (enVol === p) enVol = null; return M.cle === cle; });
    return p;
  }
  function note(r) { if (!r) return; M.q = r.quotes && !Array.isArray(r.quotes) ? r.quotes : {}; M.at = r.updated_at || 0; if (r.bars) { M.b = r.bars; M.bat = r.bars_updated_at || 0; } }
  const pret = () => M.cle === E.cle && MARCHES.some(m => (M.b[m.sym + '@H1'] || []).length > 30);
  // pour un écran : cinq minutes suffisent, sauf quand une bougie H1 vient de finir
  const suis = () => charge(Math.floor(D.maintenant() / 36e5) * 3600 > M.bat ? 3e4 : 3e5);
  const t0 = now => Math.floor(+now / 1000);
  const frais = now => t0(now) - M.at < 180;   // les prix gardés ici sont ceux du moment
  const datee = (t, now) => { const j = jourParis(t), a = jourParis(now); return (j === a ? '' : AP.f.passe(j, a) + ' ') + 'à ' + heure(t); };

  /* ================= Tendance H4, H1 =================
     tendance() rend le sens calculé par dkengine ; le reste explique ce sens et ne le décide pas. */
  // finies à l'heure t, et déjà finies quand MT5 les a envoyées
  const finies = (sym, u, secs, t) => { const b = M.b[sym + u] || []; let n = b.length; if (M.bat) t = Math.min(t, M.bat); while (n && b[n - 1][0] + secs > t) n--; return b.slice(0, n); };
  const h4De = h1 => G.dk.group(h1, H4, true);
  function tendance(a, secs, t) {
    const b = a.filter(x => x[0] + secs <= t).slice(-60), n = b.length; if (n < 30) return null;
    let e20 = b[0][C], e50 = e20; for (let i = 1; i < n; i++) { e20 = b[i][C] * (2 / 21) + e20 * (1 - 2 / 21); e50 = b[i][C] * (2 / 51) + e50 * (1 - 2 / 51); }
    const S = [], B = [], x = b[n - 1][C];
    for (let i = 2; i < n - 2; i++) {
      if (b[i][HI] > b[i - 1][HI] && b[i][HI] > b[i - 2][HI] && b[i][HI] >= b[i + 1][HI] && b[i][HI] >= b[i + 2][HI]) S.push(b[i][HI]);
      if (b[i][LO] < b[i - 1][LO] && b[i][LO] < b[i - 2][LO] && b[i][LO] <= b[i + 1][LO] && b[i][LO] <= b[i + 2][LO]) B.push(b[i][LO]);
    }
    const [s1, s0] = [S.at(-1), S.at(-2)], [b1, b0] = [B.at(-1), B.at(-2)], deux = s0 !== undefined && b0 !== undefined, m = (x > e50 ? 1 : -1) + (e20 > e50 ? 1 : -1);
    const forme = b1 !== undefined && x < b1 ? 'sous le dernier creux' : s1 !== undefined && x > s1 ? 'au-dessus du dernier sommet' : !deux ? 'pas assez de sommets' : s1 > s0 && b1 > b0 ? 'sommets et creux de plus en plus hauts' : s1 <= s0 && b1 <= b0 ? 'sommets et creux de plus en plus bas' : 'sommets et creux sans ordre';
    return { s: G.dk.trend(a, secs, t), forme, moyennes: m > 0 ? 'moyennes à la hausse' : m < 0 ? 'moyennes à la baisse' : 'moyennes partagées', sommet: s1, creux: b1 };
  }

  /* ================= Daily =================
     Prix du moment contre la moyenne des 10 dernières clôtures de séance, et cette moyenne contre celle d'il y a 5 séances.
     Les 10 dernières séances viennent des bougies H1, les plus anciennes des bougies Daily : MT5 n'envoie que 2 semaines de H1. */
  function daily(m, t) {
    const R = G.dk.PROF[m.profil], h1 = finies(m.sym, '@H1', H, t), d1 = M.b[m.sym + '@D1'] || [], px = prixA(m.sym, t), cl = []; if (!h1.length || !d1.length || !px) return null;
    for (const b of d1) {
      const j = G.dk.dateOf(b[0] + G.dk.srvOff(b[0])), w = semaine(j); if (!w || w === 6) continue;
      const c = G.dk.hours(R, j), z = c.t930 + 6.5 * H, o = Math.floor(c.t930 / H) * H; if (z > t) continue;   // séances finies seulement
      if (h1[0][0] > o) { cl.push(b[C]); continue; }
      const k = G.dk.lb(h1, o); if (k >= h1.length || h1[k][0] !== o) continue;   // jour sans séance
      cl.push(h1[G.dk.lb(h1, z) - 1][C]);
    }
    const n = cl.length; if (n < 15) return null;
    const moy = (i, k) => cl.slice(i, k).reduce((s, v) => s + v, 0) / 10, a = moy(n - 10, n), b = moy(n - 15, n - 5);
    return { s: px > a && a > b ? 1 : px < a && a < b ? -1 : 0, moyenne: a, dessus: px > a, monte: a > b };
  }
  function prixA(sym, t) { const b = finies(sym, '@M1', 60, t), h = b.length ? b : finies(sym, '@H1', H, t); return h.length ? h[h.length - 1][C] : 0; }
  // Or 5R : force de la tendance H1. Signe de la pente × R² de la droite passant par les 120 dernières clôtures
  function force(sym, t) {
    const y = finies(sym, '@H1', H, t).slice(-120).map(x => x[C]), n = y.length; if (n < 120) return NaN;
    const m = y.reduce((s, v) => s + v, 0) / n; let sx = 0, sxy = 0, sy = 0; y.forEach((v, i) => { const x = i - (n - 1) / 2; sx += x * x; sxy += x * (v - m); sy += (v - m) ** 2; });
    return sy > 0 ? Math.sign(sxy) * sxy * sxy / (sx * sy) : 0;
  }
  function lecture(m, t) { const h1 = finies(m.sym, '@H1', H, t); return { h4: tendance(h4De(h1), H4, t), h1: tendance(h1, H, t), d1: daily(m, t) }; }

  /* ================= Le sens que cherche un robot =================
     Mêmes règles que « Direction » dans Desk Key 1.21. sens : 1, -1, 0 (rien), 2 (les deux). */
  function sensDe(regle, x) {
    const { h4, h1, d1 } = x;
    if (regle === 'h4d1') return d1 === null ? [0, 'Daily pas encore calculable'] : !h4 ? [0, 'H4 sans tendance'] : d1 !== h4 ? [0, 'H4 et Daily pas d\'accord'] : [h4, ''];
    if (regle === 'h1eth4') return !h4 ? [0, 'H4 sans tendance'] : h1 !== h4 ? [0, 'H1 et H4 pas d\'accord'] : [h4, ''];
    if (regle === 'h4ouh1') return h4 && h1 && h4 !== h1 ? [0, 'H4 et H1 en conflit'] : h4 || h1 ? [h4 || h1, ''] : [0, 'H4 et H1 sans tendance'];
    if (regle === 'h4pas') return [h4 || 2, ''];
    return h4 ? [h4, ''] : [0, 'H4 sans tendance'];
  }
  // r : un robot de AP.d.vue(). null tant que les bougies ne sont pas là et que Desk Key n'a rien dit.
  function robot(r, now) {
    if (!pret()) return null;
    const R = G.dk.PROF[r.id], m = marche(r.sym), t = t0(now), c = G.dk.hours(R, jourParis(now)), v = x => x ? x.s : null;
    const base = { id: r.id, nom: r.nom, le: r.le, ferme: r.ferme, fini: !r.ferme && t >= c.tF, regle: R.tend, calcul: c.t925, fin: c.tF };
    if (R.o3) {
      // Desk Key la recalcule chaque minute ; 0 veut dire qu'il ne l'a pas envoyée
      const vif = force(r.sym, Math.min(t, c.tF)), dk = r.d && !r.muet && r.d.t5 ? r.d.t5 : NaN, f = isFinite(vif) && frais(now) ? vif : isFinite(dk) ? dk : vif; if (!isFinite(f)) return null;
      const s = Math.abs(f) >= R.t5 ? Math.sign(f) : 0; return { ...base, sens: s, raison: s ? '' : 'tendance H1 trop faible', force: f, seuil: R.t5, etat: 'direct' };
    }
    const cherche = R.tend === 'h4' || R.tend === 'h4pas' ? ['h4'] : R.tend === 'h4d1' ? ['h4', 'd1'] : ['h4', 'h1'], garde = x => Object.fromEntries(cherche.map(k => [k, x[k]]));
    // après l'heure du calcul, la valeur de Desk Key fait foi ; MT5 a 90 secondes pour l'envoyer
    if (t >= c.t925 + 90 && r.d && r.d.live && (!r.muet || r.recu >= c.t925)) {
      const x = { h4: r.d.h4 || 0, h1: r.d.h1 || 0, d1: r.d.d1 || 0 }, [s, raison] = sensDe(R.tend, x);
      const court = /^historique Daily/.test(r.d.raison || ''); return { ...base, sens: court ? 0 : s, raison: court ? r.d.raison : raison, ...garde(x), etat: 'definitif' };
    }
    const at = Math.min(t, c.t925), l = lecture(m, at), x = { h4: v(l.h4), h1: v(l.h1), d1: v(l.d1) }; if (x.h4 === null) return null;
    const [s, raison] = sensDe(R.tend, x); return { ...base, sens: s, raison, ...garde(x), etat: t < c.t925 ? 'provisoire' : 'calcule' };   // calculé ici : Desk Key n'a pas envoyé le sien
  }

  /* ================= Prix, plus hauts, plus bas, niveaux ================= */
  // à Paris : la nuit va de minuit à 6 h, comme dans la règle du FTSE matin
  function plage(sym, j, a, z) {
    const [y, mo, d] = j.split('-').map(Number), x = +zone(TZP, y, mo, d, a, 0) / 1000, w = +zone(TZP, y, mo, d, z, 0) / 1000, L = (M.b[sym] || []).filter(b => b[0] >= x && b[0] < w);
    return L.length ? { haut: Math.max(...L.map(b => b[HI])), bas: Math.min(...L.map(b => b[LO])) } : null;
  }
  function niveaux(m, t, prix) {
    const h1 = finies(m.sym, '@H1', H, t), L = G.levels.compute(h1, h4De, G.levels.DEF, Math.floor(t / H) * H).list.map(x => ({ v: x.v, tf: x.tf, n: x.n }));
    return { dessus: L.filter(x => x.v > prix).sort((a, b) => a.v - b.v).slice(0, 3), dessous: L.filter(x => x.v <= prix).sort((a, b) => b.v - a.v).slice(0, 3) };
  }
  function cours(m, now) {
    const t = t0(now), q = M.q[m.sym] || {}, prix = q.bid > 0 ? q.bid : prixA(m.sym, t); if (!(prix > 0)) return null;
    const j = jourParis(now), age = q.t > 0 ? t - q.t : Infinity;
    return { m, prix, t: q.t || 0, bouge: age < 600, var: q.pdc > 0 ? (prix / q.pdc - 1) * 100 : NaN, haut: q.hi, bas: q.lo, veille: { haut: q.pdh, bas: q.pdl, cloture: q.pdc }, nuit: plage(m.sym, j, 0, 6), niveaux: niveaux(m, t, prix) };
  }

  /* ================= En mots ================= */
  const MOT = s => s > 0 ? 'haussière' : s < 0 ? 'baissière' : 'neutre', SENS = s => s === 2 ? 'achats et ventes' : s > 0 ? 'achats' : 'ventes', dec = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const deux = v => Math.abs(v).toFixed(2).replace('.', ',');
  // « H4 haussière, H1 neutre », ou « H4 et Daily haussières ». L'Or 5R a sa propre mesure : une droite sur 120 bougies H1
  function mots(x) {
    if (x.force !== undefined) return `H1 sur 120 bougies ${MOT(x.force)}${x.sens ? '' : ', trop faible'} (${deux(x.force)}, il faut ${deux(x.seuil)})`;
    const L = [['H4', x.h4], ['H1', x.h1], ['Daily', x.d1]].filter(y => y[1] !== undefined && y[1] !== null);
    return L.length === 2 && L[0][1] === L[1][1] ? `${L[0][0]} et ${L[1][0]} ${MOT(L[0][1])}s` : L.map(y => `${y[0]} ${MOT(y[1])}`).join(', ');
  }
  // la ligne d'un robot : sa tendance, puis ce qu'il cherche
  function ligne(x) {
    if (!x || x.ferme || x.fini) return '';
    const quoi = x.sens ? SENS(x.sens) + (x.sens === 2 ? '' : ' seulement') : x.etat === 'definitif' ? 'rien aujourd\'hui' : 'rien pour l\'instant';
    const dit = x.force === undefined ? mots(x) : x.sens ? `H1 ${MOT(x.force)} sur 120 bougies` : `H1 trop faible, ${deux(x.force)} au lieu de ${deux(x.seuil)}`;
    return `${dit} : ${quoi}${x.etat === 'provisoire' ? `, à confirmer à ${heure(x.calcul)}` : ''}`;
  }
  // la réponse toute prête à « Quelle est la tendance ? »
  function reponse(S) {
    if (!pret()) return ''; const now = S.now, t = t0(now), liste = AP.f.liste;
    const dit = MARCHES.map(m => { const L = S.robots.filter(r => r.sym === m.sym), x = lecture(m, t); return L.length && L.every(r => r.ferme === 'Londres est fermé') ? '' : x.h4 && x.h1 ? `${m.nom} : ${mots({ h4: x.h4.s, h1: x.h1.s })}.` : ''; }).filter(Boolean).join('\n'); if (!dit) return '';
    const R = S.robots.map(r => robot(r, now)).filter(x => x && !x.ferme && !x.fini), de = f => R.filter(f).map(x => x.le), a = de(x => x.sens === 1), v = de(x => x.sens === -1), d = de(x => x.sens === 2), rien = R.filter(x => !x.sens), prov = de(x => x.etat === 'provisoire'), tous = R.every(x => x.etat === 'provisoire' || x.etat === 'direct');
    const quoi = [a.length && `des achats sur ${liste(a)}`, v.length && `des ventes sur ${liste(v)}`, d.length && `les deux sens sur ${liste(d)}`].filter(Boolean);
    const suite = [quoi.length && `Je cherche ${quoi.join(', et ')}.`, rien.length && `Rien sur ${liste(rien.map(x => x.le))} : ${rien.length > 1 ? 'la tendance ne suffit pas' : rien[0].raison}.`, prov.length && `C'est provisoire${tous ? '' : ' sur ' + liste(prov)} : le sens est fixé 5 minutes avant chaque séance.`].filter(Boolean).join(' ');
    return `${t - M.bat > 900 ? `Je ne reçois plus de prix, voici ce que j'avais ${datee(M.bat, now)}.\n` : ''}${dit}${suite ? '\n' + suite : ''}`;
  }

  /* ================= Pour Claude ================= */
  const signe = v => isFinite(v) ? (v < 0 ? '−' : '+') + dec(Math.abs(v)) + ' %' : undefined;
  function dire(m, x, tf) {   // « haussière : sommets et creux de plus en plus hauts, moyennes à la hausse. Annulée par une clôture H4 sous 27400 »
    if (!x) return undefined; const n = x.s > 0 ? x.creux : x.s < 0 ? x.sommet : undefined;
    return `${MOT(x.s)} : ${x.forme}, ${x.moyennes}.` + (x.s && n !== undefined ? ` Annulée au plus tard par une clôture ${tf} ${x.s > 0 ? 'sous' : 'au-dessus de'} ${arr(m, n)}` : !x.s && x.sommet && x.creux ? ` Dernier sommet ${arr(m, x.sommet)}, dernier creux ${arr(m, x.creux)}` : '');
  }
  // ce qui change au plus une fois par heure : transmis seulement quand ça bouge
  function tendances(S) {
    if (!pret()) return { indisponible: 'MT5 n\'a pas envoyé de bougies' }; const now = S.now;
    return {
      marches: MARCHES.map(m => { const x = lecture(m, t0(now)); return x.h4 && { actif: m.nom, H4: dire(m, x.h4, 'H4'), H1: dire(m, x.h1, 'H1'), Daily: x.d1 ? `${MOT(x.d1.s)} : prix ${x.d1.dessus ? 'au-dessus' : 'au-dessous'} de la moyenne des 10 dernières clôtures (${arr(m, x.d1.moyenne)}), qui ${x.d1.monte ? 'monte' : 'baisse'}` : undefined }; }).filter(Boolean),
      robots: S.robots.map(r => {
        const x = robot(r, now); if (!x) return { robot: r.nom, sens: 'inconnu' }; if (x.ferme) return { robot: r.nom, sens: 'aucun aujourd\'hui : ' + x.ferme };
        const calcul = x.fini ? 'fini de chercher pour aujourd\'hui' : x.etat === 'provisoire' ? `provisoire, Desk Key le fixe à ${heure(x.calcul)}` : x.etat === 'definitif' ? `fixé par Desk Key à ${heure(x.calcul)}, il ne change plus aujourd'hui` : x.etat === 'direct' ? `suivi en direct jusqu'à ${heure(x.fin)}` : `calculé par l'application pour ${heure(x.calcul)} : Desk Key n'a pas envoyé le sien`;
        return { robot: r.nom, sa_tendance: mots(x), sens_cherche: x.sens ? SENS(x.sens) : 'aucun : ' + x.raison, calcul };
      })
    };
  }
  // où en est le setup du jour, avec ses prix
  function figure(r) {
    const d = r.d, m = marche(r.sym), a = v => arr(m, v); if (!d || r.ferme || r.fini || r.muet) return undefined; const pre = d.pre && d.pre.hi > 0 ? { haut: a(d.pre.hi), bas: a(d.pre.lo) } : undefined, s = d.dir > 0 ? 'achat' : 'vente';
    if (!d.judas) return pre && { robot: r.nom, avant_seance: pre, liquidite_prise: 'pas encore' };
    return { robot: r.nom, avant_seance: pre, sens: r.id === 'XAUUSD3' ? s + ' : sens de la figure, pas de la tendance. Refusée si la tendance n\'est pas assez forte dans ce sens' : s, liquidite_prise: `à ${heure(d.judas.t)}${d.liq ? ', niveau ' + a(d.liq.px) : ''}, extrême ${a(d.judas.ext)}`, cassure: d.mss ? `à ${heure(d.mss.t)}, niveau ${a(d.mss.niveau)}` : 'pas encore', entree_a_50_pourcent: a(d.entry), stop: a(d.sl), entre: d.fill ? 'à ' + heure(d.fill) : undefined };
  }
  // ce qui bouge à chaque question
  function prix(S) {
    const now = S.now, L = MARCHES.map(m => cours(m, now)).filter(Boolean); if (!L.length) return { indisponible: 'MT5 n\'a pas envoyé de prix' };
    const niv = (m, X) => X.map(x => `${arr(m, x.v)} (${x.tf}${x.n > 1 ? ', touché ' + x.n + ' fois' : ''})`);
    return { fraicheur: frais(now) ? 'en direct' : `prix relevés ${datee(M.at, now)}, plus rien reçu depuis`, setups_en_cours: S.robots.map(figure).filter(Boolean), actifs: L.map(x => {
      const m = x.m, a = v => arr(m, v), l = x.haut - x.bas;
      return { actif: m.nom, prix: a(x.prix), marche: x.bouge ? 'ouvert' : x.t ? `dernier prix ${datee(x.t, now)}` : 'inconnu', depuis_la_cloture_d_avant: signe(x.var), seance: { haut: a(x.haut), bas: a(x.bas), milieu: a((x.haut + x.bas) / 2), le_prix_est: l > 0 ? x.prix > (x.haut + x.bas) / 2 ? 'dans le haut (premium)' : 'dans le bas (discount)' : undefined }, seance_d_avant: { haut: a(x.veille.haut), bas: a(x.veille.bas), cloture: a(x.veille.cloture) }, nuit_0h_6h: x.nuit ? { haut: a(x.nuit.haut), bas: a(x.nuit.bas) } : undefined, niveaux_au_dessus: niv(m, x.niveaux.dessus), niveaux_en_dessous: niv(m, x.niveaux.dessous) };
    }) };
  }

  /* ================= L'outil « bougies » ================= */
  const UNITES = { M1: ['@M1', 60], M5: ['@M5', 300], M15: ['', 900], H1: ['@H1', H], H4: ['@H1', H4], Daily: ['@D1', JOUR] }, MAX = 90;
  const pad = AP.t.pad, moment = (t, u) => { const p = parts(TZP, new Date(t * 1000)); return u === 'Daily' ? G.dk.dateOf(t + G.dk.srvOff(t)) : `${p.y}-${pad(p.m)}-${pad(p.d)} ${pad(p.h)}:${pad(p.mi)}`; };
  const instant = s => { const x = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?$/.exec(String(s).trim()); if (!x) throw new Error('jusqu_a : AAAA-MM-JJ HH:MM, heure de Paris'); return +zone(TZP, +x[1], +x[2], +x[3], x[4] ? +x[4] : 23, x[5] ? +x[5] : 59) / 1000; };
  function bougies(x, now) {
    const m = marche(x.actif), U = Object.hasOwn(UNITES, x.unite) && UNITES[x.unite], t = t0(now); if (!m) throw new Error('actif : ' + MARCHES.map(y => y.nom).join(', ')); if (!U) throw new Error('unite : ' + Object.keys(UNITES).join(', '));
    let b = M.b[m.sym + U[0]] || []; if (x.unite === 'H4') b = h4De(b); if (!b.length) throw new Error('MT5 n\'a pas envoyé ces bougies');
    const deb = b[0][0], fin = x.jusqu_a ? instant(x.jusqu_a) : Infinity, n = Math.min(MAX, Math.max(1, Math.round(+x.nombre) || 40)), jusquA = String(x.jusqu_a || '').trim().slice(0, 10);
    const L = b.filter(y => x.unite === 'Daily' && jusquA ? moment(y[0], 'Daily') <= jusquA : y[0] <= fin).slice(-n); if (!L.length) throw new Error(`rien avant le ${moment(deb, x.unite)} en ${x.unite}. Essaie une unité plus grande`);
    const p = v => v.toFixed(m.k + 1), haut = L.reduce((a, y) => y[HI] > a[HI] ? y : a), bas = L.reduce((a, y) => y[LO] < a[LO] ? y : a); let jour = '';
    // déséquilibres (FVG) : trois bougies finies, la première et la troisième ne se touchent pas. ouvert = le prix n'y est pas revenu en entier
    const tr = [], ok = L.filter(y => y[0] + U[1] <= t);
    for (let i = 1; i < ok.length - 1; i++) { const a = ok[i - 1], c = ok[i + 1], h = c[LO] > a[HI], v = c[HI] < a[LO]; if (!h && !v) continue; const z = h ? [a[HI], c[LO]] : [c[HI], a[LO]], reste = L.filter(y => y[0] > c[0]); if (!(h ? reste.some(y => y[LO] <= z[0]) : reste.some(y => y[HI] >= z[1]))) tr.push({ sens: h ? 'haussier' : 'baissier', de: +p(z[0]), a: +p(z[1]), bougie: moment(ok[i][0], x.unite) }); }
    // la tendance telle qu'elle était à l'heure demandée ; rien s'il n'y a pas assez de bougies avant pour la même mesure qu'aujourd'hui
    const avant = x.jusqu_a && fin < t && x.unite !== 'Daily' ? finies(m.sym, '@H1', H, fin) : [], h4 = h4De(avant), alors = (a, s, n) => a.length >= n ? MOT(tendance(a, s, fin).s) : 'pas assez de bougies pour la dire';
    return {
      actif: m.nom, unite: x.unite, tendance_a_cette_heure: avant.length ? { heure: moment(fin, x.unite), H4: alors(h4, H4, 60), H1: alors(avant, H, 60) } : undefined, disponible_depuis: moment(deb, x.unite), plus_haut: { prix: +p(haut[HI]), bougie: moment(haut[0], x.unite) }, plus_bas: { prix: +p(bas[LO]), bougie: moment(bas[0], x.unite) }, FVG_encore_ouverts: tr.slice(-5),
      colonnes: 'heure de Paris du début, ouverture, haut, bas, clôture', bougies: L.map(y => { const [d, h] = moment(y[0], x.unite).split(' '), tete = h ? (d !== jour ? d + ' ' : '') + h : d; jour = d; return `${tete} ${p(y[O])} ${p(y[HI])} ${p(y[LO])} ${p(y[C])}${y[0] + U[1] > t ? ' (en cours)' : ''}`; })
    };
  }

  AP.marche = { MARCHES, charge, suis, note, pret, frais, tendance, daily, force, lecture, robot, sensDe, cours, ligne, mots, reponse, tendances, prix, bougies };
  if (typeof module !== 'undefined' && module.exports) module.exports = AP;
})(typeof window !== 'undefined' ? window : globalThis);
