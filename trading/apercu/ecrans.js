/* Desk US · aperçu : les écrans. Ils affichent AP.d.vue(compte) et la phrase de AP.agent. Rien ici n'écrit dans la base. */
(function () {
  'use strict';
  const AP = window.AP, D = AP.d, T = AP.t, E = D.E, { f, n, sg, dec, pz, pts, cl, maj, nb, pl, liste, quand, val, relief } = AP.f, { heure, jourParis, plus, semaine, nomJour, dateFr, JOURS } = T;
  const $ = i => document.getElementById(i), PROPRE = 'propre';
  // tout texte passe par ici : espaces à la française, et jamais de HTML venu des données
  const e = s => f(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // le même texte, en relief : enRelief pour une phrase, W pour une valeur seule
  const enRelief = s => relief(e(s)), W = s => val(e(s)), rangV = s => /\d/.test(s) ? 'val' : 'mot';

  /* ================= Repères ================= */
  // backtest, R par mois : somme des cinq graphiques, frais déduits, sans l'Or 5R (étude du 2 décembre 2026)
  const BT = [[14.9, -4.3, 2.8, 16.1, 33.4, 2.6, 10.8, 6.7, 12.4, 1, .3, 6.7], [3, 12.4, 17.7, 7.9, 8.3, -4.2, 17.3, 13.8, 12, .6, 9.3, .5], [16.5, 7.9, 7.2, 10.2, 4.7, 23.3, 20.3, 4.9, 18.3, -3.8, 13.1, null]];
  const NM = ['Janv.', 'Févr.', 'Mars', 'Avril', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
  const ICO = { accueil: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', trades: '<path d="M7 4v4m0 8v4M5 8h4v8H5zM17 3v3m0 7v5M15 6h4v7h-4z"/>', agent: '<path d="M2.5 18a13 13 0 0 1 19 0"/><circle cx="12" cy="8.5" r="2.6" fill="currentColor" stroke="none"/>', compte: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l11-3v3M16 13.500h.01"/>', simuler: '<path d="M3 14c6 0 8-8 18-9M3 14c6 0 9-2 18-2M3 14c6 0 9 4 18 5"/>', reglages: '<path d="M4 8h9m5 0h2M4 16h3m5 0h8"/><circle cx="15.500" cy="8" r="2.300"/><circle cx="9.500" cy="16" r="2.300"/>' };
  const NAV = [['accueil', 'Accueil'], ['trades', 'Trades'], ['agent', 'Agent'], ['compte', 'Compte'], ['simuler', 'Simuler'], ['reglages', 'Réglages']];

  /* ================= Ce que tu regardes ================= */
  const V = { vue: 'accueil', propre: false, detail: !!D.garde.lire('ap.detail', false), ouvert: false, tout: false, periode: 'jours', filtre: 'tous', jour: '', zoom: '', long: false, etape: 0, aide: false, pose: '', essaye: false };
  let S = null, A = null, AUTRES = [], dernier = '', anim = 0, soleil = null, appui = false, attente = false;
  const phrases = () => { AUTRES = E.ordre.filter(l => l !== E.login).map(l => { const c = E.V[l], t = D.typeDe(c); return { login: l, nom: D.nomDe(c), le: (D.TYPES[t] || [])[2] || 'l\'autre compte', demo: t === 'demo', souci: E.err ? '' : D.souci(l, D.maintenant()) }; }); };
  const finance = () => E.ordre.find(l => D.typeDe(E.V[l]) === 'funded') || E.ordre.find(l => E.V[l].main) || E.ordre[0];

  /* ================= Morceaux ================= */
  const lg = (a, b, c = '') => `<div class="ligne"><span>${e(a)}</span><b class="${rangV(b)} ${c}">${W(b)}</b></div>`;
  // une ligne de robot : m = la marque de son état (cherche, position, gain, perte, alerte, fini, ou rien)
  const ligne = (nom, etat, v, c = '', m = '', p = false, t = '') => `<li${p ? ' class="passe"' : ''}><i class="et ${m}"></i><b>${e(nom)}</b><span class="dit2 num">${enRelief(etat)}${t ? `<em>${enRelief(t)}</em>` : ''}</span>${v ? `<span class="v ${rangV(v)} ${c}">${W(v)}</span>` : ''}</li>`;
  const tete = (dit, suite) => `<p class="dit num">${e(dit)}</p>${suite ? `<p class="suite num">${enRelief(suite)}</p>` : ''}`;
  const borne = v => Math.max(0, Math.min(100, v));
  function rail(p, prix) {
    const r = Math.abs(p.pe - p.sl), g = Math.abs(p.tp - p.pe), t = r + g, x = r + (prix - p.pe) * p.dir;
    return `style="--e:${borne(r / t * 100)}%;--p:${borne(x / t * 100)}%"><div class="prix haute num"><span>Entrée <b>${pts(p.pe)}</b></span></div><div class="rail"><i></i><u></u></div><div class="prix num"><span>Stop<b>${pts(p.sl)}</b></span><span>Objectif<b>${pts(p.tp)}</b></span></div>`;
  }
  const railOk = (pe, sl, tp, dir) => sl > 0 && tp > 0 && (pe - sl) * dir > 0 && (tp - pe) * dir > 0;

  /* ================= L'état d'un robot, en quelques mots ================= */
  function etat(r) {
    const p = r.positions[0], t = r.trades[r.trades.length - 1], now = S.now;
    if (p) return ['En position depuis ' + heure(p.to), sg(p.pl, S.devise), cl(p.pl), 0];
    if (t) return [`${{ objectif: 'Objectif touché', stop: 'Stop touché', autre: 'Fermé' }[t.sortie]} à ${heure(t.tc)}`, sg(t.net, S.devise), cl(t.net), 3];
    if (r.ferme) return [r.ferme, '', '', 6];
    if (!r.installe) return ['Pas installé sur ce compte', '', '', 7];
    if (r.auto === false && now < r.f.fin) return ['AUTO éteint', 'À rallumer', 'alerte', 1];
    if (r.dedans) return [r.d && r.d.ordre && r.d.entry > 0 ? 'Ordre posé à ' + pts(r.d.entry) : r.d && r.d.fini ? D.pourquoi(r.d) : `Cherche jusqu'à ${heure(r.f.fin)}`, '', '', r.d && r.d.fini ? 5 : 1];
    if (r.avant) { const m = Math.max(1, Math.round((r.f.deb - now) / 6e4)); return [m <= 90 ? `Commence dans ${m < 60 ? m + ' min' : '1 h' + (m > 60 ? ' ' + String(m - 60).padStart(2, '0') : '')}` : `Attend sa fenêtre, ${heure(r.f.deb)} à ${heure(r.f.fin)}`, '', '', 2]; }
    return [r.d ? D.pourquoi(r.d) : 'Rien reçu aujourd\'hui', '', '', 5];
  }
  // hors séance, la liste montre le prochain jour de bourse
  function journee() {
    const w = semaine(S.jour) % 6 === 0, s = S.prochaines[0];
    if (A.semaine) return { titre: 'La semaine', L: S.semaine.slice().reverse().map(t => ligne(t.nom, `${maj(JOURS[semaine(t.date)])}, ${heure(t.tc)}${isFinite(t.r) ? ', ' + dec(t.r) + ' R' : ''}`, sg(t.net, S.devise), cl(t.net), cl(t.net))) };
    if ((w || S.robots.every(r => r.ferme)) && s) return { titre: maj(nomJour(s.date)), L: D.ROBOTS.map(r => { const x = D.ferme(r.id, s.date), q = D.fenetre(r.id, s.date); return { k: x ? 1e15 : +q.deb, h: ligne(r.nom, x || `${heure(q.deb)} à ${heure(q.fin)}`, '', '', x ? 'fini' : '', !!x) }; }).sort((a, b) => a.k - b.k).map(x => x.h) };
    return { titre: 'La journée', L: S.robots.map(r => ({ r, x: etat(r) })).sort((a, b) => a.x[3] - b.x[3] || (a.x[3] < 3 ? a.r.f.deb - b.r.f.deb : b.r.f.fin - a.r.f.fin)).map(({ r, x }) => ligne(r.nom, x[0], x[1], x[2], r.positions[0] ? 'position' : x[2] || (x[3] === 1 ? 'cherche' : x[3] >= 5 ? 'fini' : ''), x[3] >= 5, r.installe && !r.fini && !r.positions.length && !r.trades.length ? AP.marche.ligne(AP.marche.robot(r, S.now)) : '')) };
  }

  /* ================= Accueil ================= */
  function soldes() {   // le solde, trade après trade, en repartant d'aujourd'hui vers le début ; un versement est remis à sa place
    const P = [{ b: S.bal }]; let b = S.bal, sorties = S.vers.sorties.slice();
    for (let i = S.trades.length - 1; i >= 0; i--) { while (sorties.length && sorties[sorties.length - 1].date > S.trades[i].date) { b += sorties.pop().usd; P.unshift({ b }); } b -= S.trades[i].net; P.unshift({ b }); }
    return P.map(x => x.b);
  }
  function accueil() {
    const L = S.L, $$ = v => sg(v, S.devise), n$ = v => n(v, S.devise), fait = S.bal - L.debut, daily = L.R.daily > 0, larg = daily ? borne(S.marge / L.garde * 100) : 0, le = daily ? borne(S.eng / L.garde * 100) : 0, J = journee(), voirTout = V.tout || J.L.length <= 3 || A.semaine;
    return `<div class="accueil"><section class="parole">${tete(A.dit, A.suite)}
 <div class="actes">${A.voir ? `<button class="acte fort" id="voir" data-cpt="${e(A.voir)}">Voir ${e(A.voirNom)}</button>` : ''}${A.id === 'auto' || A.id === 'absent' ? '<button class="acte fort" id="reparer">Le faire avec moi</button>' : ''}${A.b ? `<button class="acte" id="pq" aria-expanded="${V.ouvert}">${e(A.b)}</button>` : ''}</div>
 ${V.ouvert && A.b ? `<p class="detail num">${enRelief(A.d)}</p>` : ''}</section>
 <div class="ciel"><svg id="ciel" role="img" aria-label="${e(`La journée de 7 h à 22 h. Il est ${heure(S.now)}. ${plages().length ? 'Les robots cherchent de ' + plages().map(([a, b]) => heure(a) + ' à ' + heure(b)).join(' et de ') + '.' : 'Aucune fenêtre aujourd\'hui.'}`)}"></svg></div>
 <section class="bloc solde"><span class="doux">Solde</span><div class="gros num">${val(n$(S.bal))}</div>
 <p class="num" style="margin-top:8px">${Math.abs(fait) >= .5 ? `<b class="val ${cl(fait)}">${val($$(fait))}</b> <span class="doux">aujourd'hui</span>` : '<span class="doux">Pas encore de résultat aujourd\'hui</span>'}</p>
 ${S.trades.length ? `<div class="courbe"><svg id="courbe" role="img" aria-label="${e(`Solde, trade après trade, depuis le ${dateFr(S.trades[0].date)}`)}"></svg></div>` : '<p class="doux" style="margin:14px 0 22px">Ta courbe commencera ici, au premier trade.</p>'}
 ${daily ? `<div class="ligne"><span>Marge du jour</span><b class="val">${val(n$(S.marge))}</b></div><div class="barre"><i style="width:${larg}%"></i>${S.eng > 0 ? `<i style="width:${le}%"></i>` : ''}</div>
 <small class="num">${enRelief(S.eng > 0 ? `En rayé, les ${n$(S.eng)} déjà risqués.` : 'À zéro, Desk Key refuse tout nouveau trade jusqu\'à minuit.')}</small>` : ''}</section>
 ${S.positions.length ? `<section class="bloc trade">${S.positions.map(p => { const q = { pe: p.po, sl: p.sl, tp: p.tp, dir: p.dir }; return `<div class="fiche" ${railOk(p.po, p.sl, p.tp, p.dir) ? rail(q, p.pc).replace('>', `><div class="ligne"><b>${e(p.nom)} <span class="doux">${p.dir > 0 ? 'achat' : 'vente'}</span></b><b class="val ${cl(p.pl)}">${val($$(p.pl))}</b></div>`) : `><div class="ligne"><b>${e(p.nom)} <span class="doux">${p.dir > 0 ? 'achat' : 'vente'}</span></b><b class="val ${cl(p.pl)}">${val($$(p.pl))}</b></div><p class="num doux" style="margin-top:8px">Entrée ${pts(p.po)}, stop ${p.sl > 0 ? pts(p.sl) : 'aucun'}, objectif ${p.tp > 0 ? pts(p.tp) : 'aucun'}</p>`}</div>`; }).join('')}</section>` : ''}
 <section class="bloc jour"><h3>${e(J.titre)}</h3><ul class="robots">${(voirTout ? J.L : J.L.slice(0, 3)).join('')}</ul>${J.L.length > 3 && !A.semaine ? `<button class="plus" id="plus" aria-expanded="${V.tout}">${V.tout ? 'Voir moins' : 'Voir les six robots'}</button>` : ''}</section></div>`;
  }
  // les heures de recherche du jour, regroupées
  function plages() {
    const L = S.robots.filter(r => !r.ferme).map(r => [+r.f.deb, +r.f.fin]).sort((a, b) => a[0] - b[0]), R = [];
    for (const [a, b] of L) { const d = R[R.length - 1]; if (d && a <= d[1]) d[1] = Math.max(d[1], b); else R.push([a, b]); }
    return R.map(([a, b]) => [new Date(a), new Date(b)]);
  }
  const hd = t => { const p = T.parts(T.TZP, t); return p.h + p.mi / 60; };
  const mix = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - p) + parseInt(b.substr(i, 2), 16) * p).toString(16).padStart(2, '0')).join('');
  // lumière : bleu pâle le matin, presque blanche à midi, mauve le soir
  const lumiere = t => t < 13 ? mix('#8dbdff', '#e8eeff', Math.max(0, (t - 7) / 6)) : mix('#e8eeff', '#b093ff', Math.min(1, (t - 13) / 8));
  function ciel() {
    const s = $('ciel'); if (!s || !S) return; const W = s.clientWidth, H = s.clientHeight; if (W < 120 || H < 40) return;
    const t = Math.max(7, Math.min(22, soleil)), c = A.alerte ? '#ffb347' : lumiere(t), fl = Math.min(H * .3, W * .17), R = (W * W / 4 + fl * fl) / (2 * fl), cy = H - fl - 44 + R, X = v => 26 + (Math.max(7, Math.min(22, v)) - 7) / 15 * (W - 52), Y = x => cy - Math.sqrt(R ** 2 - (x - W / 2) ** 2);
    const arc = (a, b) => { const x1 = X(a), x2 = X(b); return `M${x1} ${Y(x1)}A${R} ${R} 0 0 1 ${x2} ${Y(x2)}`; }, sx = X(t), sy = Y(sx), P = plages().map(([a, b]) => [hd(a), hd(b), heure(a), heure(b)]);
    let der = -99; const et = P.flatMap(p => [[p[0], p[2]], [p[1], p[3]]]).filter(([v]) => { const x = X(v); if (x - der < 52) return false; der = x; return true; });
    s.innerHTML = `<defs><radialGradient id="halo" gradientUnits="userSpaceOnUse" cx="${sx}" cy="${sy}" r="${Math.min(W * .62, H * 1.1)}"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset=".12" stop-color="${c}" stop-opacity=".55"/><stop offset=".4" stop-color="${c}" stop-opacity=".16"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
 <radialGradient id="bord" gradientUnits="userSpaceOnUse" cx="${sx}" cy="${sy}" r="${W * .6}"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".12"/></radialGradient><linearGradient id="fondu" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
 <rect width="${W}" height="${H}" fill="url(#halo)"/><rect width="${W}" height="${H * .62}" fill="url(#fondu)"/><circle cx="${W / 2}" cy="${cy}" r="${R}" fill="#000"/><circle cx="${W / 2}" cy="${cy}" r="${R}" fill="none" stroke="url(#bord)" stroke-width="1.5"/>
 ${P.map(([a, b]) => `<path d="${arc(a, b)}" fill="none" stroke="#fff" stroke-opacity="${soleil >= a && soleil <= b ? 1 : soleil > b ? .28 : .55}" stroke-width="4" stroke-linecap="round"/>`).join('')}
 ${et.map(([v, l]) => `<text x="${X(v)}" y="${Y(X(v)) + 24}" text-anchor="middle">${f(l)}</text>`).join('')}<circle cx="${sx}" cy="${sy}" r="7.500" fill="#fff"/>`;
  }
  function courbe() {
    const s = $('courbe'); if (!s) return; const W = s.clientWidth, H = s.clientHeight, d = soldes(), o = S.L.init, lo = Math.min(...d, o), hi = Math.max(...d, o), x = i => i / (d.length - 1) * (W - 8), y = v => 6 + (hi - v) / (hi - lo || 1) * (H - 12);
    s.innerHTML = `<path d="M0 ${y(o)}H${W}" stroke="#4a4e5e" stroke-dasharray="2 5"/><path d="M${d.map((v, i) => x(i) + ' ' + y(v)).join('L')}" fill="none" stroke="#f3f4f8" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(d.length - 1)}" cy="${y(d[d.length - 1])}" r="4.500" fill="#f3f4f8"/>`;
  }

  /* ================= Trades ================= */
  const court$ = v => (Math.round(v) < 0 ? '−' : '+') + (Math.abs(v) >= 999.5 ? pz(Math.abs(v) / 1000, 1) + 'k' : String(Math.round(Math.abs(v))));
  function trades() {
    const L = S.trades, B = S.bilan, d = S.devise, enR = !B.sansR, val = t => enR ? t.r : t.net, som = X => X.reduce((a, t) => a + val(t), 0), mot = v => enR ? dec(v) : court$(v), s = S.prochaines[0], ref = S.refus;
    const vu = ref.filter(x => x.genre !== 'rien'), joursDe = j => ref.filter(x => x.date === j);
    // six semaines au plus, du lundi au vendredi
    const lundi = j => plus(j, semaine(j) ? 1 - semaine(j) : -6), prem = [S.debut, ...L.slice(0, 1).map(t => t.date)].sort()[0], fin = lundi(S.jour); let sem = []; for (let j = lundi(prem); j <= fin; j = plus(j, 7)) sem.push(j); sem = sem.slice(-6);
    const cal = ['L', 'M', 'M', 'J', 'V'].map(x => `<span>${x}</span>`).join('') + sem.flatMap(w => [0, 1, 2, 3, 4].map(k => plus(w, k))).map((j, i) => {
      const jt = L.filter(t => t.date === j), v = som(jt), dd = +j.slice(8), nj = dd === 1 || i === 0 ? `${dd === 1 ? '1er' : dd} ${NM[+j.slice(5, 7) - 1].toLowerCase()}` : dd;
      if (j < prem || j > S.jour) return `<i class="hors">${nj}</i>`; const r = joursDe(j); if (!jt.length && !r.length) return `<i>${nj}</i>`;
      return `<button data-j="${j}" aria-pressed="${V.jour === j}" class="${jt.length ? cl(v) : ''}" style="--f:${Math.round(16 + Math.min(1, Math.abs(v) / (enR ? 3 : S.L.init * .04)) * 40)}%" aria-label="${e(nomJour(j) + (jt.length ? ', ' + (enR ? dec(v) + ' R' : sg(v, d)) : r.some(x => x.genre === 'manque') ? ', trade manqué' : ', aucun trade'))}">${nj}${jt.length ? `<b class="num">${mot(v)}</b>` : ''}</button>`;
    }).join('');
    const choisis = L.filter(t => V.jour ? t.date === V.jour : V.filtre === 'tous' || V.filtre === 'gagnants' && t.net > 0 || V.filtre === 'perdants' && t.net < 0).reverse();
    // une ligne par semaine, avec son total, quand la liste montre tous les trades
    const parSem = V.filtre === 'tous' && !V.jour, titreSem = w => w === fin ? 'Cette semaine' : w === plus(fin, -7) ? 'La semaine dernière' : 'Semaine du ' + dateFr(w), semTete = w => { const v = som(L.filter(t => lundi(t.date) === w)); return `<li class="sem"><span>${e(titreSem(w))}</span><b class="val ${Math.abs(v) < .005 ? 'doux' : cl(v)}">${W(enR ? dec(v) + ' R' : sg(v, d))}</b></li>`; };
    let semLue = '';
    let li = V.filtre === 'refuses' && !V.jour ? '' : (V.long ? choisis : choisis.slice(0, 6)).map(t => {
      const w = lundi(t.date), neuve = parSem && w !== semLue ? semTete(semLue = w) : '';
      const id = String(t.id), o = V.zoom === id, ok = railOk(t.pi, t.sl, t.tp, t.dir);
      return neuve + `<li><button class="rang" data-t="${e(id)}" aria-expanded="${o}"><b>${e(t.nom)} <span class="doux">${t.dir > 0 ? 'achat' : 'vente'}</span></b><span class="num">${e(maj(nomJour(t.date)) + ', ' + heure(t.to))}</span><span class="v num ${cl(t.net)}">${isFinite(t.r) ? W(dec(t.r) + ' R') : val(sg(t.net, d))}<small>${isFinite(t.r) ? sg(t.net, d) : 'sans stop'}</small></span></button>${o ? `<div class="zoom">${ok ? `<div class="fiche" ${rail({ pe: t.pi, sl: t.sl, tp: t.tp, dir: t.dir }, t.px)}</div>` : ''}<p class="num">${enRelief(AP.recit(t))}</p><p class="note num">${e(`Entré à ${pts(t.pi)}, sorti à ${pts(t.px)}${t.net !== t.pl ? `, frais ${n(t.pl - t.net, d)}` : ''}.`)}</p></div>` : ''}</li>`;
    }).join('');
    const reste = V.filtre === 'refuses' && !V.jour ? 0 : choisis.length;
    if (V.jour || V.filtre === 'refuses') li += (V.jour ? joursDe(V.jour) : vu.slice(-40)).slice().reverse().map(x => `<li><div class="rang" style="display:block"><b>${e(x.nom)}</b> <span>${x.genre === 'manque' ? 'manqué' : x.genre === 'refus' ? 'refusé' : 'rien'}, ${e(nomJour(x.date))}</span><p class="num" style="color:var(--texte)">${enRelief(x.texte)}</p></div></li>`).join('');
    if (!li) li = `<li><p class="doux" style="padding:12px 0">${e(V.jour || V.filtre === 'gagnants' || V.filtre === 'perdants' ? 'Rien ici.' : V.filtre === 'refuses' ? 'Aucun setup refusé pour l\'instant.' : 'Le premier trade s\'affichera ici, avec son stop, son objectif et son résultat.')}</p></li>`;
    const t1 = L.length ? L[0].date : S.debut, dit = !L.length ? 'Aucun trade pour l\'instant.' : enR ? `${dec(B.r)} R en ${pl(B.n, 'trade', 'trades')}.` : `${sg(B.net, d)} en ${pl(B.n, 'trade', 'trades')}.`;
    const suite = !L.length ? `Les robots suivent ce compte depuis le ${dateFr(S.debut)}. ${s ? `Le prochain trade peut partir ${quand(s.date, s.f.deb, S.jour)}.` : ''}` : `${maj(pl(B.gagnants, 'gagnant', 'gagnants'))}, ${pl(B.perdants, 'perdant', 'perdants')} depuis le ${dateFr(t1)}.${B.sansR ? ` ${maj(pl(B.sansR, 'trade n\'avait', 'trades n\'avaient'))} pas de stop : je compte tout en ${d === '$' ? 'dollars' : 'euros'}.` : ''}${S.positions.length ? ` ${maj(pl(S.positions.length, 'trade est ouvert', 'trades sont ouverts'))}.` : ''}`;
    return `<div class="ecran"><header>${tete(dit, suite)}</header>
 <section class="g"><div><div class="tete"><h3>${V.periode === 'jours' ? `Tes journées, en ${enR ? 'R' : d}` : 'Mois par mois, en R'}</h3><div class="seg" role="group" aria-label="Période">${[['jours', 'Jours'], ['mois', 'Mois']].map(([i, l]) => `<button data-per="${i}" aria-pressed="${V.periode === i}">${l}</button>`).join('')}</div></div>${V.periode === 'jours' ? `<div class="cal">${cal}</div>` : mois(L)}</div></section>
 <section class="d"><div><h3>${V.jour ? e(maj(nomJour(V.jour))) : 'Tes trades'}</h3><div class="puces">${V.jour ? '<button data-f="tous">Voir tous les jours</button>' : [['tous', 'Tous'], ['gagnants', 'Gagnants'], ['perdants', 'Perdants'], ['refuses', 'Refusés']].map(([i, l]) => `<button data-f="${i}" aria-pressed="${V.filtre === i}">${l}</button>`).join('')}</div><ul class="liste">${li}</ul>${reste > 6 ? `<button class="plus" id="long" aria-expanded="${V.long}">${V.long ? 'Voir moins' : 'Voir les ' + reste}</button>` : ''}</div></section></div>`;
  }
  function mois(L) {
    const an = S.jour.slice(0, 4), R = L.filter(t => t.date.slice(0, 4) === an && isFinite(t.r)), toi = NM.map((_, i) => { const x = R.filter(t => +t.date.slice(5, 7) === i + 1); return x.length ? x.reduce((a, t) => a + t.r, 0) : null; }), cols = [...BT, toi], plat = BT.flat().filter(v => v !== null);
    const cel = v => v === null ? '<td></td>' : `<td class="${cl(v)}" style="--f:${Math.round(14 + Math.min(1, Math.abs(v) / 20) * 42)}%">${dec(v)}</td>`;
    return `<table class="mois num"><thead><tr><th></th><th>2024</th><th>2025</th><th>2026</th><th>${S.demo ? 'Démo' : 'Toi'}, ${an}</th></tr></thead><tbody>${NM.map((x, i) => `<tr><th scope="row">${x}</th>${cols.map(c => cel(c[i])).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total</th>${cols.map((c, i) => `<td>${i === 3 && !R.length ? '' : dec(c.reduce((a, v) => a + (v || 0), 0))}</td>`).join('')}</tr></tfoot></table>
 <p class="note num">${e(`Les trois premières colonnes sont le backtest : ${plat.filter(v => v < 0).length} mois perdants sur ${plat.length}, frais déduits, sans l'Or 5R ajouté après.${S.bilan.sansR ? ' Les trades sans stop ne sont pas comptés en R.' : ''}`)}</p>`;
  }

  /* ================= Agent ================= */
  function agent() {
    // la discussion garde ce que tu écris : seuls la phrase et les questions se redessinent autour d'elle
    const Q = V.q = AP.questions(S, A).filter(q => !AP.discussion.dejaDit(q[0], q[1]));
    if (dernier !== 'agent') { dernier = 'agent'; $('vue').innerHTML = '<div class="agent"><header id="adit"></header><div id="parle"></div><div class="questions" id="toutes"></div></div>'; ro.disconnect(); AP.discussion.monte($('parle'), 'agent'); }
    pose($('adit'), tete(A.dit, A.suite));
    pose($('toutes'), `${Q.length ? '<h3>Réponses toutes prêtes</h3>' : ''}${Q.map((q, i) => `<button data-q="${i}">${e(q[0])}</button>`).join('')}<small>${Q.length ? 'Chaque réponse est calculée sur ce compte.' : 'Tu as fait le tour des réponses toutes prêtes.'}</small>`);
  }

  /* ================= Compte ================= */
  // ce que la règle a fait sur un setup terminé, en R
  function regleR(id, d) { const r = d.res || {}, k = id === 'UK100M' ? 'liq' : id === 'UK100' ? '2' : id === 'XAUUSD3' ? '5' : '3', v = d.s2 && d.s2.etat === 'rempli' ? Number(d.s2.t1) + Number(d.s2.r) : Number(r[k]); return isFinite(v) ? v : NaN; }
  function compte() {
    const L = S.L, o = L.init, d = S.devise, n$ = v => n(v, d), pr = S.bal - o, B = S.bilan, X = D.ensemble(), v = S.vers.suite, ouvert = S.positions.length > 0, ftmo = L.R.max > 0;
    let dit, suite;
    if (S.type === 'funded') {
      if (!v) { dit = Math.abs(pr) < 1 ? 'Le compte est à son départ.' : `Le compte est à ${sg(pr, d)}.`; suite = 'Le premier versement arrive 14 jours après ton premier trade. Il n\'y en a pas encore eu.'; }
      else if (v.jours > 0) { dit = `${v.premier ? 'Premier versement' : 'Prochain versement'} le ${dateFr(v.date)}.`; suite = pr > 0 ? `C'est dans ${pl(v.jours, 'jour', 'jours')}. Aujourd'hui, ta part serait de ${n$(pr * .8)}.` : `C'est dans ${pl(v.jours, 'jour', 'jours')}. Pour l'instant, ${pr < -.5 ? `le compte est ${n$(-pr)} sous son départ` : 'il n\'y a pas de gain à retirer'}.`; }
      else if (pr <= 0) { dit = 'Pas de versement pour l\'instant.'; suite = `Le compte est ${n$(-pr)} sous son départ. Il reste ${n$(L.resteTotal)} avant la limite de FTMO.`; }
      else if (ouvert) { dit = `Versement : attends la fin ${S.positions.length > 1 ? 'des trades' : 'du trade'}.`; suite = `Tu as ${n$(pr * .8)} à prendre, mais FTMO veut un compte sans position ouverte.`; }
      else { dit = `Un versement est possible : ${n$(pr * .8)} pour toi.`; suite = `Si tu le prends, le compte revient à ${n$(o)}, et ta marge totale passe de ${n$(L.resteTotal)} à ${n$(o * L.R.max / 100)}.`; }
    } else if (S.demo) { dit = `La démo est à ${sg(pr, d)}.`; suite = 'De l\'argent fictif : elle sert à vérifier les robots avant le compte financé.'; }
    else if (L.R.target > 0) { const but = o * (1 + L.R.target / 100) - S.bal; dit = but > 0 ? `Il manque ${n$(but)} pour réussir.` : 'L\'objectif est atteint.'; suite = `L'objectif est à ${n$(o * (1 + L.R.target / 100))}, soit +${pz(L.R.target)} %.`; }
    else { dit = `Le compte est à ${sg(pr, d)}.`; suite = `Départ à ${n$(o)}.`; }
    const hi = Math.max(o * 1.012, S.bal + o * .012), lo = o * (1 - L.R.max / 100) - o * .012, haut = Math.round(Math.max(340, Math.min(520, (hi - lo) / o * 2600))), p = x => borne((hi - x) / (hi - lo) * 100), niv = [[o, 'Ton départ', ''], [L.seuil, L.moitie ? 'Risque à moitié, actif' : 'Risque à moitié', L.moitie ? 'on' : ''], [o * (1 - D.PALIER2 / 100), '0,65 % à la main', S.bal <= o * (1 - D.PALIER2 / 100) ? 'on' : ''], [L.plancher, S.demo ? 'La démo est perdue' : 'FTMO ferme le compte', 'fin']];
    const ech = ftmo ? `<div><h3>Où tu en es</h3><div class="echelle num" style="height:${haut}px"><div class="tube"><i style="--h:${p(Math.min(S.bal, o))}%;--b:${100 - p(L.plancher)}%"></i><i class="${pr >= 0 ? 'plusv' : 'moinsv'}" style="--h:${p(Math.max(S.bal, o))}%;--b:${100 - p(Math.min(S.bal, o))}%"></i></div>${niv.map(([x, t, c]) => `<div class="niv ${c}" style="top:${p(x)}%"><b>${val(n$(x))}</b><span>${e(t)}</span></div>`).join('')}<div class="moi-ici" style="top:${p(S.bal)}%">${val(n$(S.bal))}</div></div></div>` : '';
    // une limite : ce qu'il reste, en chiffre et en barre. Ambre sous un quart
    const lim = (t, x, tot) => `<div class="lim ${x < tot * .25 ? 'bas' : ''}"><div class="ligne"><span>${e(t)}</span><b class="val">${val(n$(x))}</b></div><div class="barre"><i style="width:${borne(x / tot * 100)}%"></i></div></div>`;
    const limites = ftmo ? `<div><h3>Ce qu'il te reste</h3>${lim('Aujourd\'hui, avant l\'arrêt de Desk Key', S.marge, L.garde)}${L.R.daily > 0 ? lim('Aujourd\'hui, avant la limite de FTMO', L.resteJour, o * L.R.daily / 100) : ''}${lim('En tout, avant la limite de FTMO', L.resteTotal, o * L.R.max / 100)}</div>` : '';
    const versement = S.type === 'funded' ? `<div><h3>Le versement</h3><p class="part num ${pr >= 1 ? 'gain' : 'doux'}">${val(n$(Math.max(0, pr * .8)))}</p><p class="doux">Ta part aujourd'hui, 80 % du gain</p><div class="lignes num" style="margin-top:18px">${lg(v && !v.premier ? 'Prochain versement' : 'Premier versement', v ? (v.jours > 0 ? 'Le ' : 'Depuis le ') + dateFr(v.date) : '14 jours après le premier trade')}${S.vers.retire > 0 ? lg('Déjà versé, ta part', n$(S.vers.retire * .8)) : ''}</div><p class="note">Avant de demander : ferme tes positions, puis retire les ordres en attente.</p></div>` : '';
    const liés = S.trades.filter(t => t.robot), manq = S.refus.filter(x => x.genre === 'manque'), mR = manq.map(x => regleR(x.robot, x.data)).filter(isFinite).reduce((a, x) => a + x, 0), seuls = S.trades.length - liés.length;
    const regle = `<div><h3>${S.demo ? 'La démo' : 'Toi'}, contre ta règle</h3><div class="lignes num">${lg('Trades pris par les robots', String(liés.length))}${lg('Setups manqués', manq.length ? `${manq.length}, soit ${dec(mR)} R` : '0')}${lg('Trades hors robots', String(seuls))}</div><p class="note">${e(seuls ? 'Hors robots : pris à la main, ou sans lien envoyé par Desk Key.' : 'Un setup qui part pendant qu\'AUTO est éteint s\'affiche ici, avec ce qu\'il a coûté.')}</p></div>`;
    const duel = (t, a, b, x, y, max) => `<div class="duel"><b>${t}</b><div class="num"><span>${S.demo ? 'Démo' : 'Toi'}</span><u style="--l:${borne(Math.max(0, x) / max * 100)}%${x > 0 ? '' : ';visibility:hidden'}"></u><span>${val(a)}</span></div><div class="num bt"><span>Backtest</span><u style="--l:${y / max * 100}%"></u><span>${val(b)}</span></div></div>`;
    const contre = `<div><h3>${S.demo ? 'La démo' : 'Toi'}, contre le backtest</h3>${B.n ? duel('Trades gagnants', f(Math.round(B.pct) + ' %'), f(X.gagnants + ' %'), B.pct, X.gagnants, 100) + (B.nR ? duel('Gain moyen par trade', f(dec(B.moyR, 2) + ' R'), f(dec(X.moyR, 2) + ' R'), B.moyR, X.moyR, Math.max(.7, B.moyR || 0)) : '') : `<div class="lignes num">${lg('Trades gagnants dans le backtest', X.gagnants + ' %')}${lg('Gain moyen par trade', dec(X.moyR, 2) + ' R')}</div>`}<div class="duel"><div class="ligne" style="display:flex"><b style="font-weight:500">Pertes de suite</b><b class="val ${B.serie >= X.alarme ? 'alerte' : ''}">${B.serie || 0}<i class="u"> sur ${X.alarme}</i></b></div><span class="doux">${e(`À ${X.alarme}, ta règle est de tout arrêter et de regarder.`)}</span></div><p class="note num">${e(B.n < 30 ? `${maj(B.n ? pl(B.n, 'trade', 'trades') : 'aucun trade')} : c'est trop peu pour juger. On compare vraiment à trente.` : `Sur ${B.n} trades.`)}${B.sansR ? e(` ${maj(pl(B.sansR, 'trade sans stop ne compte', 'trades sans stop ne comptent'))} pas dans le gain moyen.`) : ''}</p></div>`;
    return `<div class="ecran"><header>${tete(dit, suite)}</header><section class="g">${ech}${limites}${versement}</section><section class="d">${S.demo ? face() : ''}${regle}${contre}</section></div>`;
  }
  // la démo à côté du financé, depuis que le financé existe
  function face() {
    const l = finance(), F = l && l !== S.login ? D.vue(l, S.now) : null; if (!F) return '';
    const deb = F.debut, A1 = F.trades.filter(t => t.date >= deb), B1 = S.trades.filter(t => t.date >= deb), com = A1.filter(a => B1.some(b => (a.robot && a.robot === b.robot && a.date === b.date) || (a.sym === b.sym && Math.abs(a.to - b.to) < 1800))).length, r = X => X.filter(t => isFinite(t.r)).reduce((x, t) => x + t.r, 0);
    if (!A1.length && !B1.length) return `<div><h3>Démo contre financé</h3><p class="doux">${e(`Rien à comparer pour l'instant : aucun trade sur les deux comptes depuis le ${dateFr(deb)}.`)}</p></div>`;
    return `<div><h3>Démo contre financé, depuis le ${e(dateFr(deb))}</h3><div class="lignes num">${lg('Trades en commun', `${com} sur ${A1.length}`)}${lg('Financé', dec(r(A1)) + ' R', cl(r(A1)))}${lg('Démo', dec(r(B1)) + ' R', cl(r(B1)))}${lg('Écart', dec(r(B1) - r(A1)) + ' R')}</div></div>`;
  }

  /* ================= Réglages ================= */
  const frais = () => S.age <= 120;
  function morceaux() {
    const L = S.L, o = L.init, d = S.devise, n$ = v => n(v, d), R = S.robots, off = R.filter(r => r.installe && r.auto === false), on = R.filter(r => r.auto), prot = R.filter(r => r.protection).length, ftmo = L.R.max > 0, abs = R.filter(r => !r.installe), vers = [...new Set(R.map(r => r.version).filter(Boolean))];
    const li = (a, b, c, x = '', pt = '') => `<li><div class="rang"><b>${e(a)}</b><span class="num">${enRelief(b)}</span><span class="v num ${rangV(c)} ${pt ? '' : x}">${W(c)}${pt ? `<small class="${x}">${e(pt)}</small>` : ''}</span></div></li>`;
    const vu = S.age < 60 ? 'à l\'instant' : 'il y a ' + T.duree(S.age);
    const dit = !frais() ? 'MT5 ne répond plus.' : off.length ? `AUTO est éteint sur ${off.length === 6 ? 'les six robots' : liste(off.map(r => r.le))}.` : L.moitie ? 'Le risque est à la moitié.' : on.length ? 'Rien à régler.' : 'Aucun robot branché.';
    const suite = !frais() ? `Dernière donnée ${vu}. Ce qui suit peut avoir changé.` : off.length ? 'Rien ne partira sur ces graphiques tant qu\'il n\'est pas rallumé dans MT5.' : L.moitie ? `Il remonte tout seul quand le solde repasse au-dessus de ${n$(L.seuil)}.` : on.length ? `AUTO est allumé sur ${on.length === 6 ? 'les six robots' : pl(on.length, 'robot', 'robots')}.${abs.length ? ` ${maj(pl(abs.length, 'robot n\'est', 'robots ne sont'))} pas sur ce compte.` : ''}` : 'Desk Key n\'a encore rien envoyé pour ce compte.';
    return { tete: tete(dit, suite), g: `<div><h3>Tes robots, et le risque par trade</h3><ul class="liste">${R.map(r => { const j = r.f; return li(r.nom, `${heure(j.deb)} à ${heure(j.fin)}`, r.installe && isFinite(r.pct) ? pz(r.pct) + ' %' : '—', r.auto === false ? 'alerte' : r.auto === true ? 'allume' : '', !r.installe ? 'Pas installé' : r.auto === true ? 'AUTO allumé' : r.auto === false ? 'AUTO éteint' : 'Pas vu aujourd\'hui'); }).join('')}</ul>
 <button class="bouton" id="pose" style="margin-top:14px">${off.length ? 'Rallumer AUTO avec moi' : 'Installer un robot avec moi'}</button></div>
 <div><h3>La liaison avec MT5</h3><ul class="liste">${li('Dernière donnée reçue', S.age < 60 ? 'La page se met à jour toutes les 5 secondes' : 'MT5 est peut-être fermé', maj(vu), S.age > 120 ? 'alerte' : '')}${vers.length ? li('Desk Key', 'Version vue sur tes graphiques', vers.join(', ')) : ''}</ul></div>`, d: `${ftmo ? `<div><h3>Tes protections</h3><ul class="liste">${li('Risque divisé par deux', 'Sous ' + n$(L.seuil), L.moitie ? 'Actif' : 'En veille', L.moitie ? 'alerte' : '')}${li('Garde-fou du jour', `${pz(D.GARDE)} %, soit ${n$(L.garde)}`, S.marge < o * .0025 ? 'Atteint' : 'En veille', S.marge < o * .0025 ? 'alerte' : '')}${li('Protection annonces', prot ? 'Aucun ordre 2 min avant et après' : 'Tu vérifies les annonces toi-même', prot === R.length ? 'Allumée' : prot ? `Sur ${prot} robots` : 'Éteinte')}${li('Second palier, à la main', `Sous ${n$(o * (1 - D.PALIER2 / 100))}, passe à 0,65 %`, S.bal <= o * (1 - D.PALIER2 / 100) ? 'À faire' : 'Rappel', S.bal <= o * (1 - D.PALIER2 / 100) ? 'alerte' : '')}</ul><p class="note">Les deux premières suivent les réglages d'origine de Desk Key 1.21. Si tu les as changés dans MT5, je ne le vois pas.</p></div>` : ''}`, fin: `<div><h3>Ma façon de parler</h3><ul class="liste"><li><button class="inter" role="switch" id="detail" aria-checked="${V.detail}">Montrer le détail sans que tu le demandes<i></i></button></li></ul><p class="note">Sur ton téléphone, c'est toujours Desk Key qui t'écrit. Cet aperçu n'envoie aucun message.</p></div>
 <div><h3>Le reste</h3><ul class="liste"><li><a class="rang seul" href="../"><b>Ton site actuel</b><span>Journal complet, règles, simulateur détaillé</span></a></li><li><a class="rang seul" href="../../graphiques/"><b>Graphiques</b><span>Les bougies et les setups</span></a></li></ul></div>` };
  }
  function reglages() {
    // la case de la clé garde ce que tu colles : le reste se redessine autour d'elle
    if (dernier !== 'reglages') { dernier = 'reglages'; $('vue').innerHTML = '<div class="ecran"><header id="rdit"></header><section class="g" id="rg"></section><section class="d"><div class="suiv" id="rd"></div><div id="rcle"></div><div class="suiv" id="rfin"></div></section></div>'; ro.disconnect(); }
    const h = morceaux(); pose($('rdit'), h.tete); pose($('rg'), h.g); pose($('rd'), h.d); pose($('rfin'), h.fin); AP.cle.monte($('rcle'));
  }

  /* ================= Installer un robot, pas à pas ================= */
  function installer() {
    const r = S.robots.find(x => x.id === V.pose) || S.robots.find(x => x.auto === false) || S.robots.find(x => x.id === 'US100'); V.pose = r.id;
    const ok = frais() && r.auto === true, fini = V.etape >= 5 || (V.etape === 4 && ok);
    const P = [['Ouvre MT5 et connecte ton compte.', 'En bas à droite, tu dois voir un débit en kb/s, pas « Aucune connexion ».', 'Menu Fichier, puis « Connexion au compte de trading ». Prends le numéro, le mot de passe et le serveur dans ton espace FTMO.'],
      [`Ouvre le graphique ${r.sym}, en M1.`, 'Regarde bien « M1 » en haut : c\'est l\'oubli le plus fréquent.', `Si ${r.sym} n'est pas dans la liste, clic droit dans « Observation du marché », puis « Tout afficher ».`],
      ['Glisse Desk Key sur le graphique.', r.profil ? `Coche « Autoriser le trading algorithmique ». Dans les paramètres, à la ligne « Profil », choisis « ${r.profil} », puis OK.` : 'Coche « Autoriser le trading algorithmique », puis OK. Les réglages sont déjà les bons.', 'Desk Key se trouve dans la fenêtre « Navigateur », dossier Expert Advisors. S\'il n\'y est pas, il n\'a pas été compilé.'],
      ['Allume « Algo Trading ».', 'Le bouton est en haut de MT5. Il doit être vert.', 'S\'il redevient rouge tout seul, ferme MT5, rouvre-le, et recommence cette étape.'],
      ['Allume AUTO sur le graphique.', V.essaye ? `Je ne le vois pas encore sur ${r.le}. Dès que Desk Key me l'envoie, cette page passe toute seule à la suite.` : 'Sans lui, Desk Key te montre les trades mais ne les prend pas. Dès que je le vois allumé, je passe à la suite.', 'Le bouton AUTO est dans le panneau de Desk Key, sur le graphique : il doit afficher « AUTO : OUI ». Panneau replié ? Clique sur son titre pour l\'ouvrir.']];
    const p = P[Math.min(V.etape, 4)], autres = S.robots.filter(x => x.auto === false), q = r.ferme ? '' : r.avant ? ` Il cherche de ${heure(r.f.deb)} à ${heure(r.f.fin)}.` : r.dedans ? ` Il cherche jusqu'à ${heure(r.f.fin)}.` : ' Sa fenêtre est passée pour aujourd\'hui.';
    return `<div class="ecran pose"><button class="retour" id="retour">Retour aux réglages</button>
 <label class="champ"><span>Robot</span><select id="quel" class="large">${S.robots.map(x => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${e(x.nom)}</option>`).join('')}</select></label>
 <div class="etapes" role="img" aria-label="${fini ? 5 : V.etape} étapes faites sur 5">${P.map((_, i) => `<i class="${fini || i < V.etape ? 'ok' : ''}"></i>`).join('')}</div>
 <div>${tete(fini ? `AUTO est allumé sur ${r.le}.` : p[0], fini ? (autres.length ? `Il reste ${liste(autres.map(x => x.le))}.` : `Desk Key ${r.version || '1.21'}, risque à ${isFinite(r.pct) ? pz(r.pct) : '1,35'} %.${q}`) : p[1])}
 <div class="actes">${fini ? `${autres.length ? '<button class="bouton plein" id="suivant">Robot suivant</button>' : ''}<button class="bouton ${autres.length ? '' : 'plein'}" id="retour2">Terminer</button>` : `<button class="bouton plein" id="fait">${V.etape === 4 && V.essaye ? 'Regarder encore' : 'C\'est fait'}</button><button class="bouton" id="bloque" aria-expanded="${V.aide}">Je suis bloqué</button>`}</div>${V.aide && !fini ? `<p class="detail num">${enRelief(p[2])}</p>` : ''}</div></div>`;
  }

  /* ================= Compte propre, tous les comptes, pas de clé ================= */
  const PAS = [['Choisis un courtier avec MT5', 'Il doit avoir l\'US100, le SP500, le FTSE et l\'or, avec des spreads proches de ceux de FTMO.'], ['Installe un MT5 à part', 'Un MT5 par compte. Mets-y DeskUS_Bridge avec la même clé que tes autres comptes.'], ['Il arrive tout seul ici', 'Dès la première donnée reçue, il s\'ajoute à la liste. Son type et ses limites se règlent sur ton site actuel.']];
  function propre() {
    const A2 = { accueil: ['Ton compte propre n\'est pas encore ouvert.', 'Il s\'affichera ici tout seul, dès que MT5 m\'enverra sa première donnée.'], trades: ['Aucun trade.', 'Ceux du compte propre s\'afficheront ici, à part de ceux des autres comptes.'], agent: ['Je n\'ai rien à te dire sur ce compte.', 'Il n\'est pas encore ouvert. Pose-moi tes questions depuis le financé ou la démo.'], compte: ['Trois étapes pour le brancher.', 'Rien ne change sur tes autres comptes pendant ce temps.'], reglages: ['Aucun robot branché.', 'Le compte n\'est pas encore ouvert.'] }[V.vue === 'installer' ? 'reglages' : V.vue], c = V.vue === 'compte';
    return `<div class="ecran pose"><header>${tete(A2[0], A2[1])}${c ? '' : '<div class="actes"><button class="bouton" id="brancher">Comment le brancher</button></div>'}</header>${c ? `<ol class="liste pas" style="list-style:none;margin:0;padding:0">${PAS.map(x => `<li><div><b>${e(x[0])}</b><span>${e(x[1])}</span></div></li>`).join('')}</ol><div><h3>Ce qui reste à décider</h3><p class="doux">Le risque par trade, et quand tu retires. Tant que ce n'est pas décidé, je n'affiche aucun palier.</p><button class="bouton" id="essayer" style="margin-top:16px">Essayer dans le simulateur</button></div>` : ''}${V.vue === 'reglages' ? '<div id="rcle"></div>' : ''}</div>`;
  }
  const aPropre = () => E.ordre.some(l => D.typeDe(E.V[l]) === 'perso');
  function etatCompte(l) { const s = E.err ? '' : D.souci(l, D.maintenant()); if (s) return [s, 'alerte']; const X = D.vue(l); if (!X) return ['Rien reçu', '']; const on = X.robots.filter(r => r.auto).length; return [`${X.demo ? 'Argent fictif, ' : ''}${on ? on + ' robots sur 6' : 'aucun robot allumé'}`, '']; }
  function rangCompte(l, classe) {
    const c = E.V[l], X = D.vue(l), [t, k] = etatCompte(l), j = X ? X.bal - X.L.debut : 0;
    const v = X ? `<span class="v num">${val(n(X.bal, X.devise))}<small class="${Math.abs(j) >= .5 ? cl(j) : 'doux'}">${Math.abs(j) >= .5 ? sg(j, X.devise) + (classe === 'rang' ? ' aujourd\'hui' : '') : 'Rien aujourd\'hui'}</small></span>` : '';
    return classe === 'rang' ? `<li><button class="rang" data-cpt="${e(l)}"><b>${e(D.nomDe(c))}</b><span class="num"${k ? ' style="color:var(--alerte)"' : ''}>${e(t)}</span>${v}</button></li>` : `<button class="cpt" data-cpt="${e(l)}" ${l === E.login && !V.propre && V.vue !== 'tous' ? 'aria-current="true"' : ''}><i class="pt" style="--c:${(D.TYPES[D.typeDe(c)] || [0, '#a6aabb'])[1]}"></i><b>${e(D.nomDe(c))}</b><span class="num ${k}">${e(t)}</span>${v}</button>`;
  }
  function tous() {
    const L = E.ordre.map(l => D.vue(l)).filter(Boolean), reel = L.filter(x => !x.demo), fict = L.filter(x => x.demo), F = reel[0], tot = reel.reduce((a, x) => a + x.bal - x.L.init, 0), d = (F || L[0] || {}).devise || '$';
    const ex = x => x.eng > 0 ? x.eng : x.bal * AP.risquePct(x) / 100, ouv = L.some(x => x.eng > 0);
    return `<div class="ecran"><header>${tete(!reel.length ? 'Aucun compte en argent réel.' : Math.abs(tot) < 1 ? `${maj(reel.length > 1 ? 'tes comptes réels sont à leur' : F.le + ' est à son')} départ.` : `${maj(reel.length > 1 ? 'tes comptes réels sont' : F.le + ' est')} à ${sg(tot, d)}.`, fict.length ? 'La démo ne compte pas dans ce total.' : '')}</header>
 <section class="g"><div><h3>Argent réel</h3><ul class="liste">${reel.map(x => rangCompte(x.login, 'rang')).join('')}${aPropre() ? '' : `<li><button class="rang" data-cpt="${PROPRE}"><b>Compte propre</b><span>Pas encore ouvert</span></button></li>`}</ul></div>${fict.length ? `<div><h3>Argent fictif</h3><ul class="liste">${fict.map(x => rangCompte(x.login, 'rang')).join('')}</ul></div>` : ''}</section>
 <section class="d"><div><h3>Une perte les touche ensemble</h3><p>${e(ouv ? 'Si les stops des trades ouverts sont touchés :' : 'Tes comptes prennent les mêmes trades. Si le prochain touche son stop :')}</p><div class="lignes num" style="margin-top:14px">${L.map(x => lg(x.nom, sg(-ex(x), x.devise), 'perte')).join('')}</div>${aPropre() ? '' : '<p class="note">Le jour où tu ouvres le compte propre, sa perte s\'ajoutera ici à celle du financé.</p>'}</div></section></div>`;
  }
  function sansCle() {
    const m = E.err === 'cle', s = E.err === 'service';
    return `<div class="ecran pose"><header>${tete(m ? 'Ta clé n\'est plus reconnue.' : s ? 'Je n\'arrive pas à lire tes données.' : E.cle ? 'Je lis ton compte.' : 'Je ne trouve pas ta clé ici.', m ? 'Ouvre ton site actuel, et vérifie la clé MT5 dans les réglages. Cette page la reprendra toute seule.' : s ? 'Regarde ta connexion internet. Je réessaie toutes les 5 secondes.' : E.cle ? 'C\'est l\'affaire de quelques secondes.' : 'Ouvre ton site actuel dans ce navigateur, et entre ta clé MT5 dans les réglages. Cette page la reprendra toute seule.')}${m || !E.cle ? '<div class="actes"><a class="bouton plein" href="../">Ouvrir mon site</a></div>' : ''}</header></div>`;
  }

  /* ================= Assemblage ================= */
  function entete() {
    const t = V.vue === 'tous', c = E.V[E.login], ty = c ? D.typeDe(c) : '', a = !t && AUTRES.some(x => x.souci), nom = t ? 'Tous mes comptes' : V.propre ? 'Compte propre' : c ? D.nomDe(c) : 'Desk US';
    const h = `${t || !c ? '' : `<i class="pt" style="--c:${V.propre ? '#b093ff' : (D.TYPES[ty] || [0, '#a6aabb'])[1]}"></i>`}<b>${e(nom)}</b>${a ? '<i class="avis"></i>' : ''}${c ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>' : ''}`;
    if ($('qui').dataset.h !== h) { $('qui').dataset.h = h; $('qui').innerHTML = h; $('qui').setAttribute('aria-label', nom + (c ? ', changer de compte' : '') + (a ? '. Un souci sur un autre compte' : '')); }
    $('qui').disabled = !c; $('bandeau').hidden = t || V.propre || ty !== 'demo';
    const m = D.maintenant(); $('heure').textContent = f(maj(JOURS[semaine(jourParis(m))]) + ', ' + heure(m));
    const nav = NAV.map(([i, l]) => `<button data-v="${i}" ${i === V.vue || V.vue === 'installer' && i === 'reglages' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[i]}</svg>${l}</button>`).join('');
    if ($('nav').dataset.v !== V.vue) { $('nav').dataset.v = V.vue; $('nav').innerHTML = nav; }
    const titre = V.vue === 'tous' ? 'Tous mes comptes' : (NAV.find(x => x[0] === V.vue) || ['', 'Réglages'])[1]; document.title = titre + ' · Desk US, aperçu';
  }
  // remplace le contenu d'une zone, seulement s'il change, sans perdre l'endroit où tu es
  function pose(z, h) {
    if (z.dernier === h) return;
    const a = document.activeElement, sel = a && z.contains(a) ? a.id ? '#' + a.id : ['cpt', 'per', 'j', 'f', 't', 'q'].map(k => a.dataset[k] !== undefined ? `[data-${k}="${CSS.escape(a.dataset[k])}"]` : '').find(Boolean) : '';
    z.dernier = h; z.innerHTML = h; if (sel) { const x = z.querySelector(sel); if (x) x.focus({ preventScroll: true }); }
  }
  const VUES = { accueil, trades, compte, installer, tous };
  function dessine(force) {
    if (appui && !force) { attente = true; return; }
    phrases(); S = E.login ? D.vue(E.login) : null; A = S ? AP.agent(S, AUTRES) : null; entete();
    if (V.vue === 'simuler') { if (dernier !== 'simuler') { dernier = 'simuler'; AP.simu.simuler(); } return; }   // le simulateur se redessine lui-même
    if (V.vue === 'agent' && S && !V.propre) return agent(); if (V.vue === 'reglages' && S && !V.propre) return reglages();
    const html = !S ? sansCle() : V.propre && V.vue !== 'tous' ? propre() : VUES[V.vue]();
    if (html !== dernier) {
      dernier = html; $('vue').dernier = ''; pose($('vue'), html);
      ro.disconnect(); if ($('ciel')) ro.observe($('ciel'));
    }
    if ($('rcle')) AP.cle.monte($('rcle'));
    if (S && V.vue === 'accueil' && !V.propre) { const t = hd(S.now); if (soleil === null) soleil = t; if (Math.abs(t - soleil) > .01) glisse(t); else { soleil = t; ciel(); } courbe(); }
    // une phrase nouvelle est lue à voix haute une seule fois
    const p = A ? A.dit + ' ' + A.suite : ''; if (A && V.vue === 'accueil' && $('annonce').dataset.id !== A.id + A.dit) { $('annonce').dataset.id = A.id + A.dit; $('annonce').textContent = p; }
  }
  function glisse(b) {
    cancelAnimationFrame(anim); const a = soleil; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { soleil = b; ciel(); return; }
    const t0 = performance.now(), pas = t => { const p = Math.min(1, (t - t0) / 800); soleil = a + (b - a) * (1 - (1 - p) ** 3); ciel(); if (p < 1) anim = requestAnimationFrame(pas); }; anim = requestAnimationFrame(pas);
  }
  const ro = new ResizeObserver(() => { ciel(); courbe(); });

  /* ================= Gestes ================= */
  const vise = s => { const x = document.querySelector(s); if (x) x.focus({ preventScroll: true }); };
  function haut() { window.scrollTo(0, 0); }
  function neuf() { Object.assign(V, { ouvert: V.detail, tout: false, filtre: 'tous', jour: '', zoom: '', long: false }); }
  function va(q) {
    if (q === 'tous') V.vue = 'tous';
    else {
      const p = q === PROPRE; V.propre = p; if (V.vue === 'tous') V.vue = 'accueil'; if (V.vue === 'installer') V.vue = 'reglages';
      if (!p) { D.choisir(q); const i = D.capital(E.V[q]), t = [10000, 25000, 50000, 100000, 200000].includes(i) ? i : 50000; AP.simu.repart({ ftmo: 1, taille: t, depart: 'finance' }); } else AP.simu.repart({ ftmo: 0 });
      D.garde.noter('ap.propre', p); if (dernier === 'simuler' || dernier === 'agent') dernier = '';
    }
    neuf(); soleil = null; dessine(true); haut();
  }
  function versVue(v) { V.vue = v; V.etape = 0; V.aide = V.essaye = false; dessine(true); haut(); }
  function ouvreListe() {
    const L = [...E.ordre].sort((a, b) => (D.typeDe(E.V[a]) === 'demo') - (D.typeDe(E.V[b]) === 'demo')), reel = L.filter(l => D.typeDe(E.V[l]) !== 'demo'), dem = L.filter(l => D.typeDe(E.V[l]) === 'demo');
    $('choixl').innerHTML = reel.map(l => rangCompte(l, 'cpt')).join('') + (aPropre() ? '' : `<button class="cpt" data-cpt="${PROPRE}" ${V.propre && V.vue !== 'tous' ? 'aria-current="true"' : ''}><i class="pt" style="--c:#b093ff"></i><b>Compte propre</b><span>Pas encore ouvert</span></button>`) + dem.map(l => rangCompte(l, 'cpt')).join('') + `<hr><button class="cpt" data-cpt="tous" ${V.vue === 'tous' ? 'aria-current="true"' : ''} style="min-height:52px;grid-template-columns:minmax(0,1fr)"><b>Tous mes comptes</b></button>`;
    const d = $('choix'), b = $('qui').getBoundingClientRect(), large = innerWidth >= 600; d.style.left = large ? b.left + 'px' : ''; d.style.top = large ? Math.min(b.bottom + 8, Math.max(8, innerHeight - 430)) + 'px' : ''; document.documentElement.style.overflow = 'hidden'; d.showModal();
  }
  $('qui').addEventListener('click', ouvreListe);
  $('retourfin').addEventListener('click', () => { const l = finance(); if (l) { va(l); vise('#qui'); } });
  $('choix').addEventListener('click', ev => { const b = ev.target.closest('[data-cpt]'); if (b) { $('choix').close(); va(b.dataset.cpt); } else if (ev.target === $('choix')) { const c = $('choix').getBoundingClientRect(); if (ev.clientY < c.top || ev.clientY > c.bottom || ev.clientX < c.left || ev.clientX > c.right) $('choix').close(); } });
  $('choix').addEventListener('close', () => { document.documentElement.style.overflow = ''; vise('#qui'); });
  $('nav').addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (!b) return; versVue(b.dataset.v); vise('.nav [aria-current]'); });
  $('vue').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; const SIMU = AP.simu, i = b.id;
    if (V.vue === 'simuler') { if (SIMU.clicPlan(b)) return; if (b.dataset.s) { const c = b.dataset.s, v = b.dataset.val; SIMU.choisir(c, isNaN(+v) ? v : +v); vise(`[data-s="${c}"][data-val="${v}"]`); } return; }
    if (b.dataset.cpt) { va(b.dataset.cpt); vise('#qui'); }
    else if (b.dataset.per) { V.periode = b.dataset.per; dessine(true); }
    else if (b.dataset.q) { const [q, r] = V.q[+b.dataset.q]; AP.discussion.ajoute(q, r); $('annonce').textContent = r; dessine(true); vise('#toutes button'); }
    else if (b.dataset.j) { V.jour = V.jour === b.dataset.j ? '' : b.dataset.j; V.zoom = ''; V.filtre = 'tous'; dessine(true); }
    else if (b.dataset.f) { V.filtre = b.dataset.f; V.jour = V.zoom = ''; V.long = false; dessine(true); }
    else if (b.dataset.t) { V.zoom = V.zoom === b.dataset.t ? '' : b.dataset.t; dessine(true); }
    else if (i === 'pq') { V.ouvert = !V.ouvert; dessine(true); }
    else if (i === 'plus') { V.tout = !V.tout; dessine(true); }
    else if (i === 'long') { V.long = !V.long; dessine(true); }
    else if (i === 'detail') { V.detail = V.ouvert = !V.detail; D.garde.noter('ap.detail', V.detail); dessine(true); }
    else if (i === 'brancher') { versVue('compte'); vise('#qui'); }
    else if (i === 'essayer') { versVue('simuler'); vise('#qui'); }
    else if (i === 'pose' || i === 'reparer') { const x = S.robots.find(r => r.auto === false && S.now < r.f.fin) || S.robots.find(r => r.auto === false); V.pose = x ? x.id : i === 'reparer' ? (S.robots.find(r => r.installe && !(r.d && r.d.live) && !r.ferme) || { id: '' }).id : ''; V.vue = 'installer'; V.etape = x ? 4 : i === 'reparer' ? 1 : 0; V.aide = V.essaye = false; dessine(true); haut(); vise('#fait'); }
    else if (i === 'retour' || i === 'retour2') { versVue('reglages'); vise('#pose'); }
    else if (i === 'suivant') { V.pose = S.robots.find(r => r.auto === false).id; V.etape = 4; V.essaye = false; dessine(true); vise('#fait'); }
    else if (i === 'fait') { if (V.etape < 4) V.etape++; else { V.essaye = true; D.tour(true); } V.aide = false; dessine(true); vise('#fait, #retour2'); }
    else if (i === 'bloque') { V.aide = !V.aide; dessine(true); }
  });
  let tempo = 0;
  $('vue').addEventListener('input', ev => {
    const x = ev.target, U = AP.simu; if (x.id === 'quel') { V.pose = x.value; V.etape = Math.min(V.etape, 4); V.essaye = false; dessine(true); return; }
    if (V.vue !== 'simuler') return; if (x.id === 'scrub') return U.lit(+x.value); if (U.glissePlan(x)) return; const c = x.dataset.r; if (!c) return; const v = +x.value; if (c === 'capital' && !(v >= 500 && v <= 1e6)) return; U.SIM[c] = v; U.etiq(); clearTimeout(tempo); tempo = setTimeout(U.calcule, 60);
  });
  const surBarre = ev => { const z = ev.target.closest('#bzone'); if (!z) return -1; const c = z.getBoundingClientRect(), k = AP.simu.PL().r.M.length; return Math.min(k - 1, Math.max(0, Math.floor((ev.clientX - c.left) / c.width * k))); };
  let moisVu = -1;
  $('vue').addEventListener('pointermove', ev => { if (V.vue !== 'simuler' || AP.simu.SIM.mode !== 'plan' || ev.pointerType === 'touch') return; const i = surBarre(ev); if (i !== moisVu) { moisVu = i; AP.simu.lireMois(i); } });
  $('vue').addEventListener('click', ev => { if (V.vue === 'simuler' && AP.simu.SIM.mode === 'plan') { const i = surBarre(ev); if (i >= 0) AP.simu.ouvreMois(i, true); } });
  // la page ne se redessine pas sous ton doigt
  addEventListener('pointerdown', () => { appui = true; }, true);
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => { setTimeout(() => { appui = false; if (attente) { attente = false; dessine(); } }, 0); }, true);

  /* ================= Pour la discussion ================= */
  AP.contexte = () => ({ S, A, propre: V.propre, ecran: V.vue === 'tous' ? 'Tous mes comptes' : (NAV.find(x => x[0] === V.vue) || ['', 'Installer les robots'])[1], etat, BT });
  AP.versVue = versVue;
  AP.surDiscussion = () => { if (V.vue === 'agent') { dessine(true); if (!document.activeElement || document.activeElement === document.body) vise('#toutes button'); } };

  /* ================= Le vrai compte dans le simulateur ================= */
  AP.simu.compte = () => {
    if (!S || V.propre || !S.trades.length || S.L.R.max <= 0 || S.vers.retire > 0) return null;   // après un versement, le solde ne se compare plus au départ
    let k = 0; for (let j = S.trades[0].date; j <= S.jour; j = plus(j, 1)) if (semaine(j) % 6 && !D.TOUT[j]) k++;
    return { solde: S.bal, init: S.L.init, demo: S.demo, seances: Math.max(1, k) };
  };

  /* ================= Départ ================= */
  function lireCle() { const c = D.garde.lire('td.mt5key', '') || ''; if (c !== E.cle) { E.cle = c; E.gen++; E.occupe = false; E.err = ''; if (!c) { E.login = ''; E.V = {}; E.ordre = []; E.trades = new Map(); E.tDepuis = 0; E.pret = false; } E.n = 0; } }
  AP.surLecture = () => { dessine(); if (E.pret && !E.err && !document.hidden && !V.propre && ['accueil', 'agent'].includes(V.vue)) AP.marche.suis().then(x => { if (x) dessine(); }); };   // la tendance, sur les deux écrans qui la montrent
  addEventListener('storage', ev => { if (ev.key === 'td.mt5key' || ev.key === null) { lireCle(); D.tour(true); dessine(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lireCle(); D.tour(true); dessine(); } });
  V.ouvert = V.detail; V.propre = !!D.garde.lire('ap.propre', false); lireCle(); E.login = String(D.garde.lire('ap.compte', '') || '');
  if (V.propre) AP.simu.repart({ ftmo: 0 });
  dessine(true); D.tour(true);
  let k = 0; setInterval(() => { k++; if (E.err === 'cle' && k % 12) return; D.tour(); }, 5000);   // clé refusée : une seule tentative par minute
  setInterval(() => { if (!document.hidden) dessine(); }, 15000);
})();
