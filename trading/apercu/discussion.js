/* Desk US · aperçu : la discussion avec l'agent.
   Les questions toutes prêtes sont calculées ici. Une question libre part vers le service « desk-agent » avec ce que la page affiche (jamais le numéro de compte)
   et ce que MT5 envoie du marché : tendance, prix, niveaux ;
   Claude répond, et demande au besoin des calculs que cette page fait elle-même. Rien n'est enregistré : tout s'efface à la fermeture.
   La discussion envoyée ne fait que s'allonger : l'API refuse qu'un message passé soit modifié. */
(function () {
  'use strict';
  const AP = window.AP, D = AP.d, E = D.E, { f, n, dec, relief } = AP.f, { heure, jourParis, plus, nomJour, duree } = AP.t, SIM = AP.simu.SIM, { PRIX, GESTION, melange, suite, avec, jouer, chemin, rangTirage, histo, faits, eu, seu, rond, pz } = AP.simu.moteur;
  const SERVICE = 'https://xakrdapoxthvvqpyjuji.supabase.co/functions/v1/desk-agent';
  const e = s => f(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const r2 = v => isFinite(v) && v !== null ? Math.round(v * 100) / 100 : undefined, ar = v => Math.round(v);

  /* ================= Ce que Claude reçoit ================= */
  const sens = d => d > 0 ? 'achat' : 'vente', SORTIE = { objectif: 'objectif touché', stop: 'stop touché', autre: 'fermé avant' }, GENRE = { refus: 'refusé par la règle', manque: 'manqué : valable, mais aucun trade parti', rien: 'rien ne s\'est présenté' };
  const robotDe = t => t.robot ? D.robot(t.robot).nom : 'sans robot';
  const ligneTrade = t => ({ jour: t.date, de: heure(t.to), a: heure(t.tc), duree: duree(t.tc - t.to), actif: D.actif(t.sym).nom, robot: robotDe(t), sens: sens(t.dir), entree: t.pi, stop: t.sl > 0 ? t.sl : 'aucun', sortie: t.px, R: r2(t.r), resultat: r2(t.net), fin: SORTIE[t.sortie] });
  const bilan = T => { const b = D.bilan(T); return { trades: b.n, gagnants: b.gagnants, perdants: b.perdants, resultat: r2(b.net), total_R: r2(b.r), R_moyen: r2(b.moyR), sans_stop_donc_sans_R: b.sansR || undefined }; };
  const groupe = (T, cle) => { const G = {}; for (const t of T) (G[cle(t)] = G[cle(t)] || []).push(t); return G; };
  function unCompte(x) {
    const L = x.L, v = x.vers.suite, gain = x.bal - L.init;
    return {
      nom: x.nom, argent: x.demo ? 'fictif' : 'réel', monnaie: x.devise, depart: r2(L.init), solde: r2(x.bal), solde_avec_les_positions: r2(x.eq), aujourd_hui: r2(x.bal - L.debut),
      ...(L.R.daily > 0 ? { marge_du_jour: r2(x.marge), deja_risque_sur_les_positions: r2(x.eng), reste_avant_la_limite_FTMO_du_jour: r2(L.resteJour), reste_avant_la_limite_FTMO_totale: r2(L.resteTotal), seuil_du_risque_divise_par_deux: r2(L.seuil), risque_divise_par_deux_en_ce_moment: L.moitie } : {}),
      risque_par_trade_en_pourcent: r2(AP.risquePct(x)), suivi_depuis: x.debut, depuis_le_debut: { ...bilan(x.trades), pertes_de_suite_en_cours: x.bilan.serie },
      ...(x.type === 'funded' ? { versement: v ? { possible_a_partir_du: v.date, dans_jours: Math.max(0, v.jours), sa_part_aujourd_hui: r2(Math.max(0, gain) * .8), deja_retire: r2(x.vers.retire) } : 'le compteur de 14 jours démarre au premier trade' } : {}),
      liaison_MT5: x.age < 120 ? 'à jour' : x.age === Infinity ? 'rien reçu' : 'muette, dernier envoi ' + nomJour(jourParis((x.now / 1000 - x.age) * 1000)) + ' à ' + heure(x.now / 1000 - x.age),
      positions_ouvertes: x.positions.map(p => ({ actif: D.actif(p.sym).nom, robot: robotDe(p), sens: sens(p.dir), entree: p.po, stop: p.sl > 0 ? p.sl : 'aucun', objectif: p.tp > 0 ? p.tp : 'aucun', prix: p.pc, resultat: r2(p.pl), R: r2(p.r), risque: r2(p.risque), vise: r2(p.vise), depuis: heure(p.to) }))
    };
  }
  const CLES = { ftmo: ['ftmo', v => typeof v === 'boolean' ? +v : null], compte_depart: ['depart', v => ['challenge', 'finance'].includes(v) ? v : null], taille_dollars: ['taille', v => PRIX.some(p => p[0] === v) ? v : null], scaling: ['scaling', v => typeof v === 'boolean' ? +v : null], rachat: ['rachat', v => typeof v === 'boolean' ? +v : null], nouveaux_comptes: ['nouveaux', v => typeof v === 'boolean' ? +v : null],
    reserve_euros: ['reserve', v => borne(v, 0, 10000)], part_compte_propre: ['part', v => borne(v, 0, 100)], risque_ftmo: ['risque', v => borne(v, .5, 2.5)], risque_compte_propre: ['risqueP', v => borne(v, .25, 2.5)], retrait_compte_propre: ['retrait', v => borne(v, 0, 100)],
    capital_propre_euros: ['capital', v => borne(v, 500, 1e6)], ajout_mensuel_euros: ['ajout', v => borne(v, 0, 3000)], gestion: ['g', v => GESTION.some(g => g[0] === v) ? v : null], avantage: ['avantage', v => [.5, .75, 1].includes(v) ? v : null], duree_mois: ['duree', v => [12, 24, 36].includes(v) ? v : null] };
  const OUINON = ['ftmo', 'scaling', 'rachat', 'nouveaux'], borne = (v, a, b) => typeof v !== 'number' || !isFinite(v) ? null : Math.min(b, Math.max(a, v));
  const plan = () => { const o = {}; for (const [k, [c]] of Object.entries(CLES)) o[k] = OUINON.includes(c) ? !!SIM[c] : SIM[c]; if (SIM.g === 'perso') o.gestion_perso = `risque divisé par ${SIM.div} sous −${SIM.seuil} %`; o.mois_changes_a_la_main = Object.entries(SIM.mois).map(([i, m]) => ({ numero: +i + 1, part_compte_propre: m.part, retrait_compte_propre: m.retrait, ajout_euros: m.ajout, perte_des_comptes: m.perte })); return o; };
  const moisDe = Z => Z.melange ? melange(Z.graine, Z.duree) : suite(Z.dep, Z.duree);
  function bilanSimu(Z, det) {
    const L = moisDe(Z), dn = avec(Z.avantage), r = jouer(chemin(L), Z, dn, 1), q = rangTirage(Z, Z.duree, dn, r.gagne);
    return { ce_tirage: { pour_lui: ar(r.poche), par_mois_en_moyenne: ar(r.poche / Z.duree), compte_propre_a_la_fin: ar(r.solde), pire_creux_du_compte_propre_en_pourcent: +r.creux.toFixed(1), mois_sans_rien: r.vide, comptes_perdus: r.perdus, fait_mieux_que_x_pourcent_des_tirages: ar(q.mieux * 100) },
      tous_les_tirages: { pour_lui: { mauvais_1_sur_10: ar(q.poche[0]), milieu: ar(q.poche[1]), bon_1_sur_10: ar(q.poche[2]) }, pour_lui_par_mois_au_milieu: ar(q.poche[1] / Z.duree), compte_propre_a_la_fin: { mauvais_1_sur_10: ar(q.solde[0]), milieu: ar(q.solde[1]), bon_1_sur_10: ar(q.solde[2]) }, pire_creux_du_compte_propre_en_pourcent: { milieu: +q.creux[1].toFixed(1), un_cas_sur_10: +q.creux[0].toFixed(1) }, mois_sans_rien_au_milieu: q.vide[1], au_moins_un_compte_perdu_en_pourcent_des_tirages: ar(q.perte * 100) },
      ...(det ? { mois: r.M.map((y, i) => ({ numero: i + 1, comme: histo(L[i]), pour_lui: ar(y.moi + y.retrait), vers_compte_propre: ar(y.propre), compte_propre: ar(y.solde), faits: faits(y).join(', ') || undefined })) } : {}) };
  }
  // l'état, en parties : seules celles qui ont changé depuis la dernière question repartent
  function parties() {
    const C = AP.contexte(), S = C.S, j = S.jour, T = S.trades, R = S.refus.filter(x => x.genre !== 'rien'), P = {}, carte = [...fil].reverse().find(x => x.carte);
    P.moment = { maintenant: `${nomJour(j, true)}, ${heure(S.now)} à Paris`, date: j, ecran: C.ecran, compte_affiche: C.propre ? 'Compte propre, pas encore ouvert' : S.nom, message_affiche: C.propre ? undefined : (C.A.dit + ' ' + C.A.suite).trim() };
    P.tendances = AP.marche.tendances(S); P.marche = AP.marche.prix(S);
    P.comptes = E.ordre.map(l => D.vue(l, S.now)).filter(Boolean).map(unCompte);
    P.robots = { compte: S.nom, liste: S.robots.map(r => { const x = C.etat(r); return { nom: r.nom, cherche_aujourd_hui: r.ferme ? 'non : ' + r.ferme : `de ${heure(r.f.deb)} à ${heure(r.f.fin)}`, etat: x[0] + (x[1] ? ', ' + x[1] : ''), AUTO: r.auto === null ? 'inconnu' : r.auto ? 'allumé' : 'éteint', risque_en_pourcent: r2(r.pct), risque_en_argent: r2(r.usd), protection_annonces: r.protection === null || r.protection === undefined ? undefined : !!r.protection, feu_rouge: r.feu && r.feu.rouge && r.feu.actif || undefined }; }) };
    P.derniers_trades = { compte: S.nom, liste: T.slice(-12).map(ligneTrade), par_mois: Object.fromEntries(Object.entries(groupe(T, t => t.date.slice(0, 7))).map(([m, L]) => [m, bilan(L)])) };
    P.derniers_setups_sans_trade = { compte: S.nom, liste: R.slice(-10).map(x => ({ jour: x.date, robot: x.nom, genre: GENRE[x.genre], pourquoi: x.texte })) };
    P.agenda = { prochaines_fenetres: S.prochaines.slice(0, 6).map(x => `${x.nom} : ${nomJour(x.date)}, ${heure(x.f.deb)} à ${heure(x.f.fin)}`), annonces: Array.from({ length: 8 }, (_, k) => plus(j, k)).flatMap(d => D.annonces(d).map(a => `${nomJour(d)}, ${heure(a.t)} : ${a.nom}`)), annonces_connues: 'CPI, NFP, Fed, ISM et confiance des consommateurs seulement' };
    P.regles = E.profils.filter(p => D.robot(p.id)).map(p => { const s = p.stats || {}, x = s.expect || {}; return { robot: D.robot(p.id).nom, regle: (p.rules || {}).items, backtest: { periode: s.period, trades: s.trades, gagnants_en_pourcent: AP.gagneDe(p.id), R_moyen: x.meanR, pire_serie_de_pertes: s.ls, tout_arreter_a_x_pertes_de_suite: x.lsAlarm } }; });
    const X = D.ensemble(), M = C.BT; P.backtest_des_cinq_graphiques = { sans: 'l\'Or 5R', gagnants_en_pourcent: X.gagnants, R_moyen: X.moyR, pire_serie_de_pertes: X.pire, tout_arreter_a_x_pertes_de_suite: X.alarme, R_par_mois: { 2024: M[0], 2025: M[1], 2026: M[2] } };
    P.simulateur = { reglages: plan(), tirage: SIM.melange ? 'mois mélangés' : 'à partir de ' + histo(SIM.dep), ta_derniere_proposition: carte ? carte.carte.fait ? 'appliquée' : 'pas appliquée' : undefined, ...(C.ecran === 'Simuler' ? bilanSimu(SIM, true) : { resultat: 'outil essayer, avec reglages vide' }) };
    return P;
  }

  /* ================= Les calculs que Claude peut demander ================= */
  function traduit(R) {   // je ne garde que les réglages connus, dans les limites des curseurs
    if (!R || typeof R !== 'object' || Array.isArray(R)) throw new Error('reglages doit être un objet'); const o = {}, inconnus = [];
    for (const [k, v] of Object.entries(R)) { if (k === 'mois' || k === 'effacer_mois') continue; const c = Object.hasOwn(CLES, k) && CLES[k]; if (!c) { inconnus.push(k); continue; } const x = c[1](v); if (x === null) throw new Error('valeur refusée pour ' + k); o[c[0]] = x; }
    if (inconnus.length) throw new Error('réglage inconnu : ' + inconnus.join(', '));
    if (R.mois !== undefined && !Array.isArray(R.mois)) throw new Error('mois doit être une liste');
    if ((R.mois && R.mois.length) || R.effacer_mois) {
      const m = R.effacer_mois ? {} : { ...SIM.mois }, H = o.duree || SIM.duree;
      for (const x of R.mois || []) {
        const i = +(x || {}).numero - 1; if (!(Number.isInteger(i) && i >= 0 && i < H)) throw new Error('numero de mois entre 1 et ' + H); const y = { ...(m[i] || {}) };
        for (const [a, b, h] of [['part_compte_propre', 'part', 100], ['retrait_compte_propre', 'retrait', 100], ['ajout_euros', 'ajout', 3000]]) if (x[a] !== undefined && x[a] !== null) { const v = borne(x[a], 0, h); if (v === null) throw new Error('valeur refusée pour ' + a); y[b] = v; }
        if (x.perte_des_comptes) y.perte = true; if (Object.keys(y).length) m[i] = y;
      }
      o.mois = m;
    }
    return o;
  }
  const simple = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  function historique(x) {
    const l = x.compte ? E.ordre.find(k => simple(D.nomDe(E.V[k])) === simple(x.compte)) : E.login; if (!l) throw new Error('compte inconnu. Comptes : ' + E.ordre.map(k => D.nomDe(E.V[k])).join(', '));
    for (const k of ['du', 'au']) if (x[k] !== undefined && !/^\d{4}-\d\d-\d\d$/.test(x[k])) throw new Error(k + ' doit être une date AAAA-MM-JJ');
    if (x.robot && x.robot !== 'sans robot' && !D.ROBOTS.some(r => r.nom === x.robot)) throw new Error('robot inconnu. Robots : ' + D.ROBOTS.map(r => r.nom).join(', '));
    const dans = d => (!x.du || d >= x.du) && (!x.au || d <= x.au), entete = { compte: D.nomDe(E.V[l]), du: x.du, au: x.au, actif: x.actif, robot: x.robot }, MAX = 40;
    if (x.quoi === 'trades') {
      const T = D.tradesDe(E.V[l]).filter(t => dans(t.date) && (!x.robot || robotDe(t) === x.robot) && (!x.actif || D.actif(t.sym).nom === x.actif) && (!x.resultat || (x.resultat === 'gagnants' ? t.net > 0 : t.net < 0)));
      const par = cle => Object.fromEntries(Object.entries(groupe(T, cle)).map(([k, L]) => [k, bilan(L)]));
      return { ...entete, total: bilan(T), par_actif: par(t => D.actif(t.sym).nom), par_robot: par(robotDe), par_jour_de_la_semaine: par(t => nomJour(t.date).split(' ')[0]), trades: T.slice(-MAX).map(ligneTrade), lignes_non_montrees: Math.max(0, T.length - MAX) };
    }
    if (x.quoi === 'setups_sans_trade') {
      const R = D.refusDe(E.V[l]).filter(y => dans(y.date) && (!x.robot || y.nom === x.robot) && (!x.actif || D.actif(D.robot(y.robot).sym).nom === x.actif) && (!x.genre || y.genre === x.genre));
      return { ...entete, limite: 'les 60 derniers jours seulement', nombre: R.length, par_genre: Object.fromEntries(Object.entries(groupe(R, y => GENRE[y.genre])).map(([k, L]) => [k, L.length])), setups: R.slice(-MAX).map(y => ({ jour: y.date, robot: y.nom, genre: GENRE[y.genre], pourquoi: y.texte })), lignes_non_montrees: Math.max(0, R.length - MAX) };
    }
    throw new Error('quoi : trades ou setups_sans_trade');
  }
  const ATTENTE = { essayer: 'Je lance le simulateur…', historique: 'Je relis ton historique…', bougies: 'Je regarde les bougies…', proposer: 'Je prépare une proposition…' };
  function execute(b, it) {
    const x = b.input && typeof b.input === 'object' ? b.input : {};
    try {
      let r;
      if (b.name === 'essayer') r = bilanSimu({ ...SIM, ...traduit(x.reglages) }, x.mois_par_mois === true);
      else if (b.name === 'historique') r = historique(x);
      else if (b.name === 'bougies') r = AP.marche.bougies(x, AP.contexte().S.now);
      else if (b.name === 'proposer') {
        const o = traduit(x.reglages); for (const c in o) if (JSON.stringify(o[c]) === JSON.stringify(SIM[c])) delete o[c]; if (!Object.keys(o).length) throw new Error('ces réglages sont déjà ceux du plan');
        it.carte = { o, fait: false }; r = 'Proposition affichée. Il décide.';
      } else throw new Error('outil inconnu');
      return { type: 'tool_result', tool_use_id: b.id, content: typeof r === 'string' ? r : JSON.stringify(r) };
    } catch (err) { return { type: 'tool_result', tool_use_id: b.id, is_error: true, content: String(err.message || err) }; }
  }

  /* ================= L'échange avec le service ================= */
  // fil = ce qui est affiché ; api = la discussion envoyée ; vus = l'état déjà transmis ; passes = échanges affichés que Claude n'a pas encore lus
  let fil = [], api = [], vus = {}, passes = [], enCours = null, pret = !!D.garde.lire('ap.parler', false), cleVue = '', luA = 0, info = null, muet = false;
  const PANNES = { cle: 'Ta clé MT5 n\'est pas reconnue. Vérifie-la dans les réglages de ton site.', pret: 'L\'agent n\'a pas de clé Claude. Elle se pose dans Réglages.', reglages: 'La discussion n\'est pas branchée pour l\'instant.', jour: 'Tu as atteint la limite du jour : 60 questions. Ça repart à minuit, et les questions toutes prêtes marchent toujours.', mois: 'Le plafond de 10 $ du mois est atteint. Ça repart le 1er, et les questions toutes prêtes marchent toujours.',
    credits: 'Ton crédit Claude est épuisé. Il se recharge sur la console Claude.', cle_ia: 'Claude refuse ta clé. Change-la dans Réglages.', charge: 'Claude reçoit trop de demandes en ce moment. Réessaie dans une minute.', refus: 'Claude n\'a pas voulu répondre à ça. Pose ta question autrement.', long: 'Je n\'ai pas réussi à finir ce calcul. Pose ta question plus simplement.', vide: 'La réponse est arrivée vide.', service: 'La réponse n\'est pas arrivée. Regarde ta connexion, puis réessaie.' };
  const REJOUER = ['charge', 'vide', 'service'], panne = m => Object.assign(new Error(m), { motif: PANNES[m] ? m : 'service' });
  const neuve = () => { api = []; vus = {}; passes = fil.filter(x => x.r && !x.err && x !== (enCours || {}).it).slice(-4); };
  async function appel(messages, it, c) {
    let r, g; const veille = () => { clearTimeout(c.minuterie); c.minuterie = setTimeout(() => { c.lent = true; c.abort(); }, 1e5); }; veille();
    r = await fetch(SERVICE, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cle: E.cle, fil: messages }) });
    if (!r.ok) { let m = ''; try { m = (await r.json()).erreur; } catch (x) { /* pas de détail */ } throw panne(m); }
    g = r.body.getReader(); const d = new TextDecoder(); let tampon = '', fin = null; it.r = '';
    for (;;) {
      const { value, done } = await g.read(); if (done) break; veille(); tampon += d.decode(value, { stream: true });
      for (let k; (k = tampon.indexOf('\n\n')) >= 0;) {
        const x = JSON.parse(tampon.slice(0, k).replace(/^data: /, '')); tampon = tampon.slice(k + 2);
        if (x.t === 'texte') { it.r += x.x; montre(it); } else if (x.t === 'outil') { it.attente = ATTENTE[x.nom] || it.attente; it.r = ''; montre(it); } else if (x.t === 'fin') fin = x; else if (x.t === 'erreur') throw panne(x.motif);
      }
    }
    if (!fin) throw panne('service'); return fin;
  }
  async function tour(it, c) {
    await Promise.race([AP.marche.charge(15000), new Promise(ok => setTimeout(ok, 8000))]);   // les prix du moment ; sans eux, l'agent répond quand même et le dit
    if (c.signal.aborted) throw new DOMException('', 'AbortError');
    if (api.length > 60 || JSON.stringify(api).length > 2e5) neuve();
    const P = parties(), neufs = {}, dits = passes.slice(); for (const k in P) { const t = JSON.stringify(P[k]); if (k === 'moment' || vus[k] !== t) neufs[k] = P[k]; }
    const texte = `<etat>\n${JSON.stringify(neufs)}\n</etat>\n${dits.length ? `<deja_dit>\n${dits.map(x => `${x.compte} · Lui : ${x.q}\nToi : ${x.r}`).join('\n')}\n</deja_dit>\n` : ''}<question>\n${it.q}\n</question>`;
    let messages = [...api, { role: 'user', content: [{ type: 'text', text: texte }] }];
    for (let k = 0; k < 6; k++) {
      const x = await appel(messages, it, c), outils = x.contenu.filter(b => b.type === 'tool_use');
      if (x.stop === 'tool_use' && outils.length) {
        it.attente = ATTENTE[outils[0].name] || 'Je calcule…'; it.r = ''; montre(it); await new Promise(ok => setTimeout(ok, 30));   // la phrase d'attente s'affiche avant le calcul
        messages = [...messages, { role: 'assistant', content: x.contenu }, { role: 'user', content: outils.map(b => execute(b, it)) }]; it.attente = 'Je réfléchis…'; dessineFil(); continue;
      }
      if (x.stop === 'refusal') throw panne('refus');
      if (outils.length || !it.r.trim()) throw panne(x.stop === 'max_tokens' ? 'long' : 'vide');
      if (x.stop !== 'end_turn') { it.r = it.r.trim() + ' (réponse coupée)'; passes.push(it); return; }
      api = [...messages, { role: 'assistant', content: x.contenu }]; for (const p in P) vus[p] = JSON.stringify(P[p]); passes = passes.filter(p => !dits.includes(p)); return;
    }
    throw panne('long');
  }
  async function demande(q) {
    q = String(q).trim().slice(0, 1000); if (!q || enCours || !AP.contexte().S) return;
    const it = { q, r: '', compte: nomVu(), attente: 'Je réfléchis…', libre: true }, c = enCours = new AbortController(); c.it = it; fil.push(it); dessineFil(); vise(it);
    try { try { await tour(it, c); } catch (x) { if (x.motif !== 'discussion') throw x; delete it.carte; neuve(); await tour(it, c); } }   // une discussion que l'API ne veut plus continuer repart à neuf, sans rien te demander
    catch (x) {
      const t = it.r.trim(); delete it.carte;
      if (x.name === 'AbortError' && !c.lent) { it.r = t ? t + ' (arrêtée)' : 'Arrêté.'; it.err = !t; if (t) passes.push(it); }
      else { it.motif = PANNES[x.motif] ? x.motif : 'service'; it.err = true; it.r = PANNES[it.motif]; if (['pret', 'reglages'].includes(it.motif)) branche(false); if (!x.motif && x.name !== 'TypeError' && x.name !== 'AbortError') console.warn('discussion', x); }
    }
    clearTimeout(c.minuterie); if (enCours === c) enCours = null; if (!fil.includes(it)) return;
    dessineFil(); const a = document.getElementById('annonce'); if (a) a.textContent = it.r;
  }

  /* ================= À l'écran ================= */
  const nomVu = () => { const C = AP.contexte(); return C.propre ? 'Compte propre' : C.S ? C.S.nom : ''; };
  const joli = t => t.replace(/\*\*|`/g, '').replace(/\d{5,}|\d{4}(?=[ \u00a0\u202f]?[€$])/g, x => x.replace(/\B(?=(\d{3})+$)/g, ' ')).trim();
  const el = (t, c, h) => { const x = document.createElement(t); if (c) x.className = c; if (h !== undefined) x.innerHTML = h; return x; };
  const noeud = el('div', 'ia', '<h3>Demande à l\'agent</h3><div class="fil"></div><div class="questions"></div><div class="sans"><p>Pour me poser tes propres questions, il me faut ta clé Claude.</p><button type="button" class="bouton plein">Brancher l\'agent</button></div><form class="poser"><textarea id="ia-q" rows="1" maxlength="1000" placeholder="Ta question" aria-label="Ta question" enterkeyhint="send"></textarea><button class="bouton plein" id="ia-ok"></button></form><p class="note"><span></span> <button type="button" class="plus" id="vider">Effacer la discussion</button></p>');
  const [titre, zone, sugg, sans, poser, note] = noeud.children, champ = poser.firstChild, envoi = poser.lastChild, vider = note.lastChild;
  let ou = '';
  const IDEES = () => SIM.ftmo ? ['Je veux 2 000 € par mois, c\'est jouable ?', 'Et si je perds mes comptes au 3e mois ?', 'Plutôt 50 % ou 70 % vers mon compte propre ?'] : ['Avec 200 € ajoutés chaque mois, ça change quoi ?', 'Je retire tout, ou la moitié ?', 'Quel est le pire creux à prévoir ?'];
  function montre(it) { if (!it.el) return; it.el.className = 'bulle lui num' + (it.r && !it.err ? '' : ' attend'); it.el.innerHTML = relief(e(it.r ? joli(it.r) : it.attente || '')); }
  function dessineFil() {
    const court = ou === 'simuler', L = court ? fil.slice(-2) : fil, vu = nomVu(); let avant = vu; zone.textContent = '';
    if (court && fil.length > 2) { const b = el('button', 'plus', 'Voir toute la discussion'); b.type = 'button'; b.onclick = () => AP.versVue('agent'); zone.append(b); }
    for (const it of L) {
      if (it.compte !== avant) zone.append(el('p', 'dequi', e(it.compte))); avant = it.compte;
      zone.append(el('div', 'bulle moi', e(it.q))); it.el = el('div'); montre(it); zone.append(it.el); if (it.carte) zone.append(carte(it));
      if (REJOUER.includes(it.motif) && !enCours && it === fil[fil.length - 1]) { const b = el('button', 'bouton', 'Réessayer'); b.onclick = () => { fil = fil.filter(x => x !== it); demande(it.q); }; zone.append(b); }
    }
    if (['pret', 'cle_ia'].includes((fil[fil.length - 1] || {}).motif) && !enCours) { const b = el('button', 'bouton', 'Voir la clé'); b.type = 'button'; b.onclick = versCle; zone.append(b); }
    const libre = fil.some(x => x.libre); titre.hidden = !court; sugg.hidden = !(court && !libre);
    sugg.innerHTML = sugg.hidden ? '' : IDEES().map(t => `<button type="button">${e(t)}</button>`).join('');
    poser.hidden = !pret; sans.hidden = pret || court || !info; envoi.textContent = enCours ? 'Arrêter' : 'Envoyer'; envoi.classList.toggle('plein', !enCours);
    note.firstChild.textContent = pret ? 'C\'est Claude qui répond, avec les chiffres de cette page. Il peut se tromper : vérifie avant de décider.' : ''; vider.hidden = !fil.length || court; note.hidden = !pret && vider.hidden;
    noeud.hidden = court && !pret; const p = document.getElementById('parler'); if (p) p.hidden = !pret;
  }
  const vise = it => { if (it.el && noeud.isConnected) it.el.previousSibling.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  const NOMS = { ftmo: 'Règles FTMO', depart: 'Compte au départ', taille: 'Taille du compte', scaling: 'Scaling', rachat: 'Racheter un compte perdu', nouveaux: 'Ajouter des comptes', reserve: 'Réserve', part: 'Vers ton compte propre', risque: 'Risque chez FTMO', risqueP: 'Risque du compte propre', retrait: 'Retrait des gains', capital: 'Capital de départ', ajout: 'Ajout chaque mois', g: 'Gestion du risque', avantage: 'Avantage en réel', duree: 'Durée' };
  const dire = (c, v) => OUINON.includes(c) ? v ? 'oui' : 'non' : c === 'depart' ? v === 'challenge' ? 'en challenge' : 'financé' : c === 'taille' ? n(v) : ['reserve', 'capital', 'ajout'].includes(c) ? eu(v) : c === 'g' ? GESTION.find(g => g[0] === v)[1].toLowerCase() : c === 'avantage' ? v === 1 ? 'backtest' : v * 100 + ' %' : c === 'duree' ? v + ' mois' : pz(v) + ' %';
  const duMois = m => m ? [m.perte && 'comptes perdus', m.part !== undefined && m.part + ' % au compte propre', m.retrait !== undefined && 'retrait ' + m.retrait + ' %', m.ajout !== undefined && eu(m.ajout) + ' ajoutés'].filter(Boolean).join(', ').replace(/^./, x => x.toUpperCase()) : '';
  // la proposition : ce qui change, et ce que ça donne sur le tirage affiché
  function carte(it) {
    const c = it.carte, d = el('div', 'carte', `<h4>${c.fait ? 'Appliqué au simulateur' : 'Ma proposition'}</h4>`);
    if (!c.fait) {
      const L = Object.entries(c.o).flatMap(([k, v]) => { if (k !== 'mois') return [[NOMS[k], dire(k, v), 'Avant : ' + dire(k, SIM[k])]]; const g = [...new Set([...Object.keys(v), ...Object.keys(SIM.mois)])].filter(j => JSON.stringify(v[j]) !== JSON.stringify(SIM.mois[j])); return g.length > 3 ? [['Mois changés', g.map(j => +j + 1).join(', ')]] : g.map(j => ['Au mois ' + (+j + 1), duMois(v[j]) || 'Comme les autres']); });
      const Z = { ...SIM, ...c.o }, x = jouer(chemin(moisDe(Z)), Z, avec(Z.avantage), 0), y = jouer(chemin(moisDe(SIM)), SIM, avec(SIM.avantage), 0), meme = Z.duree === SIM.duree;
      for (const [k, t] of [['poche', 'Pour toi'], ['solde', 'Compte propre']]) { const v = x[k] - y[k]; L.push([t + ', sur ce tirage', eu(rond(x[k])), meme ? Math.abs(v) < 1 ? 'Pareil' : seu(Math.sign(v) * rond(Math.abs(v))) : '']); } c.l = L;
    }
    d.append(el('div', 'lignes num', c.l.map(([a, b, x]) => `<div class="ligne"><span>${e(a)}</span><b class="${/\d/.test(b) ? 'val' : 'mot'}">${AP.f.val(e(b))}${x ? `<small>${e(x)}</small>` : ''}</b></div>`).join('')));
    const a = el('div', 'actes'), b = el('button', 'bouton' + (c.fait ? '' : ' plein'), c.fait ? 'Annuler' : 'Appliquer'); b.disabled = !!enCours; a.append(b); d.append(a);
    b.onclick = () => { if (c.fait) { AP.simu.applique(c.avant, 'annule'); c.fait = false; } else { c.avant = AP.simu.applique(c.o, 'agent' + fil.indexOf(it)); c.fait = true; } if (ou === 'simuler') AP.simu.simuler(); else dessineFil(); const z = it.el.nextSibling && it.el.nextSibling.querySelector('.bouton'); if (z) z.focus({ preventScroll: true }); };
    if (c.fait && ou !== 'simuler') { const v = el('button', 'bouton', 'Voir le plan'); v.onclick = () => AP.versVue('simuler'); a.append(v); }
    return d;
  }
  for (const t of ['click', 'input']) noeud.addEventListener(t, ev => ev.stopPropagation());   // l'écran autour n'a pas à réagir à ces gestes
  const taille = () => { champ.style.height = 'auto'; champ.style.height = Math.min(champ.scrollHeight + 2, 180) + 'px'; };
  function envoie() { if (enCours) return; const q = champ.value; if (!q.trim()) return champ.focus(); champ.value = ''; taille(); if (matchMedia('(pointer:coarse)').matches) champ.blur(); demande(q); }
  poser.addEventListener('submit', ev => { ev.preventDefault(); if (enCours) enCours.abort(); else envoie(); });
  champ.addEventListener('input', taille);
  champ.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); envoie(); } });
  sugg.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) demande(b.textContent); });
  vider.addEventListener('click', () => { if (enCours) enCours.abort(); fil = []; api = []; vus = {}; passes = []; dessineFil(); AP.surDiscussion(); if (pret) champ.focus({ preventScroll: true }); });

  // le service est-il branché, et avec quelle clé ? Le champ n'apparaît que si oui. info = ce que le service en dit (jamais la clé elle-même)
  const versCle = () => { AP.versVue('reglages'); AP.cle.montre(); };
  sans.lastChild.addEventListener('click', versCle);
  function branche(v) { pret = v; D.garde.noter('ap.parler', v); }
  function recu(x, change) { info = x; muet = false; luA = Date.now(); cleVue = E.cle; branche(x.pret === true); if (change) { if (enCours) enCours.abort(); neuve(); } dessineFil(); AP.cle.dessine(); }   // clé changée : Claude ne reconnaît pas la discussion d'une autre clé, elle repart à neuf
  async function service(corps) {
    const k = E.cle, r = await fetch(SERVICE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cle: k, ...corps }) }), x = await r.json();
    if (E.cle !== k) throw new Error('la clé MT5 a changé'); if (!r.ok) throw Object.assign(new Error(x.erreur), { motif: x.erreur }); return x;
  }
  async function verifie(force) {
    if (!E.cle) return; if (cleVue !== E.cle) { if (cleVue) { fil = []; neuve(); } info = null; cleVue = E.cle; luA = 0; }   // une autre clé MT5, une autre personne : rien de l'ancienne ne reste
    if (Date.now() - luA < (force ? 3e3 : pret ? 36e5 : 6e4)) return; luA = Date.now();
    try { recu(await service({ verifie: true })); } catch (x) { if (x.motif === 'cle') { info = null; branche(false); dessineFil(); } else { muet = true; luA = Date.now() - (pret ? 36e5 : 6e4) + 2e4; } AP.cle.dessine(); }   // pas de réseau : on garde le dernier état connu, et on réessaie 20 s plus tard
  }
  AP.discussion = {
    monte(z, vue) { ou = vue; if (noeud.parentNode !== z) z.append(noeud); dessineFil(); taille(); verifie(); },
    dejaDit: (q, r) => { const c = nomVu(); return fil.some(x => x.q === q && x.compte === c && (x.r === r || !/tendance/.test(q))); },   // la tendance se redemande dès qu'elle a changé
    ajoute(q, r) { const it = { q, r, compte: nomVu() }; fil.push(it); passes.push(it); dessineFil(); vise(it); },
    montre() { poser.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); champ.focus({ preventScroll: true }); },
    info: () => info, muet: () => muet, service, recu, verifie,
    essais: { parties, historique, traduit, etat: () => ({ fil, api, vus, passes, pret }) }
  };
})();
