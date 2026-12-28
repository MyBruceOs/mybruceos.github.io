/* Desk US · aperçu : ce que dit l'agent.
   phrase(S) reçoit l'état d'un compte (AP.d.vue) et rend UNE phrase, la plus importante. Aucun affichage, aucun appel : tout se teste dans Node.
   Règles du ton : l'info, puis ce que ça change ; un chiffre ou une heure ; les mots du trader ; le même ton pour un gain et une perte ; jamais d'avis sur le marché. */
(function (racine) {
  'use strict';
  const AP = racine.AP = racine.AP || {}, D = AP.d, T = AP.t, { heure, duree, plus, semaine, JOURS, dateFr, jourParis } = T;

  /* ================= Écriture ================= */
  // espaces insécables à la française
  const f = s => String(s).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f').replace(/(\d) (?=[$€%hR](?![a-zà-ÿ]))/g, '$1\u00a0').replace(/h (?=\d\d(?!\d))/g, 'h\u00a0').replace(/ (?=[:?!»])/g, '\u00a0').replace(/« /g, '«\u00a0');
  const n = (v, d) => f(Math.abs(Math.round(v)).toString().replace(/\B(?=(\d{3})+$)/g, ' ')) + '\u00a0' + (d || '$');
  const sg = (v, d) => (Math.round(v) < 0 ? '−' : Math.round(v) > 0 ? '+' : '') + n(v, d);
  const dec = (v, k = 1) => { const x = Math.round(Math.abs(v) * 10 ** k) / 10 ** k; return (!x ? '' : v < 0 ? '−' : '+') + String(x).replace('.', ','); };
  const pz = (v, k = 2) => String(Math.round(v * 10 ** k) / 10 ** k).replace('.', ',');
  const pts = v => { const [a, b] = String(Math.round(v * 100) / 100).split('.'); return f(a.replace(/\B(?=(\d{3})+$)/g, ' ')) + (b ? ',' + b : ''); };
  const cl = v => v < 0 ? 'perte' : 'gain';
  const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
  const NB = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'], nb = v => NB[v] || String(v), pl = (v, a, b) => (v > 1 ? nb(v) : NB[v] || v) + ' ' + (v > 1 ? b : a);
  // Relief. Les deux fonctions reçoivent un texte déjà protégé (échappé) et n'y changent aucun mot.
  // val : dans une valeur, l'unité passe derrière le chiffre. relief : dans une phrase, les montants, les R, les % , les heures et les prix ressortent.
  const val = s => String(s).replace(/(\d)([\u00a0\u202f ])(k€|M€|k\$|M\$|[$€%R])(?![\wà-ÿ])/g, '$1<i class="u">$2$3</i>');
  const relief = s => String(s).replace(/(^|[^\w&#,\u202f−+])([+−]?\d{1,3}(?:\u202f\d{3})*(?:,\d+)?(?:\u00a0(?:k€|M€|[$€%R])(?![\wà-ÿ])|\u00a0h(?:\u00a0\d\d)?(?![\wà-ÿ]))|[+−]?\d{1,3}(?:\u202f\d{3})+(?:,\d+)?)/g, (_, x, y) => x + '<b class="c">' + y + '</b>');
  const liste = L => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1];
  // « à 14 h 30 », « demain à 8 h », « lundi à 8 h », « lundi 4 janvier à 8 h »
  const jourMot = (j, auj) => { const e = Math.round((Date.parse(j) - Date.parse(auj)) / 864e5); return e === 0 ? '' : e === 1 ? 'demain' : e < 7 ? JOURS[semaine(j)] : JOURS[semaine(j)] + ' ' + dateFr(j); };
  const quand = (j, t, auj) => ((jourMot(j, auj) + ' ') .trimStart() + 'à ' + heure(t));
  const passe = (j, auj) => { const e = Math.round((Date.parse(auj) - Date.parse(j)) / 864e5); return e === 0 ? 'aujourd\'hui' : e === 1 ? 'hier' : e < 7 ? JOURS[semaine(j)] : 'le ' + dateFr(j); };

  /* ================= Morceaux de phrases ================= */
  const nomsDe = L => liste([...new Set(L.map(r => r.le))]);
  const tousOuNoms = (L, n) => L.length === n && n > 1 ? `les ${nb(n)} robots` : nomsDe(L);
  // la prochaine fenêtre : une phrase courte, plusieurs robots s'ils commencent ensemble
  function suivante(S) {
    const p = S.prochaines[0]; if (!p) return null;
    const L = S.prochaines.filter(x => +x.f.deb === +p.f.deb);
    return { ...p, noms: nomsDe(L), qd: quand(p.date, p.f.deb, S.jour), auj: p.date === S.jour, min: (p.f.deb - S.now) / 6e4 };
  }
  const dans = m => m < 90 ? `dans ${Math.max(1, Math.round(m))} minute${Math.round(m) > 1 ? 's' : ''}` : null;
  // Londres ou New York fermé un jour de semaine
  function fermeture(j) {
    if (D.TOUT[j]) return `Les marchés sont fermés ${jourMotLe(j)} : c'est ${D.TOUT[j]}.`;
    if (D.LONDRES.includes(j) && semaine(j) % 6) return 'londres';
    return '';
  }
  const jourMotLe = j => JOURS[semaine(j)];
  function annonceClef(S) {
    const A = S.annonces.filter(a => a.t > S.now), o = D.sansOr5(S.jour);
    if (o) { const a = S.annonces.find(x => /CPI|NFP|Fed|emploi|inflation/i.test(x.nom)); return `C'est jour de ${o === 'Fed' ? 'décision de la Fed' : o}${a ? ', à ' + heure(a.t) : ''} : l'Or 5R ne trade pas.`; }
    if (!A.length) return '';
    return A.length === 1 ? `Une annonce aujourd'hui : ${A[0].nom}, à ${heure(A[0].t)}.` : `${maj(nb(A.length))} annonces aujourd'hui, la première à ${heure(A[0].t)} : ${A[0].nom}.`;
  }
  const sensMot = p => p.dir > 0 ? 'achat' : 'vente';
  const fermeA = t => `à ${heure(t)}`;

  /* ================= La phrase =================
     { id, alerte, dit, suite, b, d, court, q } : b = question du bouton, d = détail, court = version d'une ligne, q = [question, réponse] propre au moment */
  function phrase(S) {
    const $ = v => n(v, S.devise), $$ = v => sg(v, S.devise), L = S.L, now = S.now, R = S.robots, P = S.positions, s = suivante(S);
    const actifs = R.filter(r => !r.ferme && r.installe), restants = actifs.filter(r => now < r.f.fin), chercheurs = restants.filter(r => now >= r.f.deb && !(r.d && r.d.fini) && !r.trades.length && !r.positions.length);
    const proche = P.length > 0 || restants.some(r => r.f.deb - now < 3 * 36e5), muet = S.age > 120, depuis = S.c.updated_at ? new Date(S.c.updated_at * 1000) : null;
    // « depuis 3 h 45 » peut se lire comme une durée : on dit toujours « dernier signe à 3 h 45 »
    const vu = depuis ? 'dernier signe ' + (jourParis(depuis) === S.jour ? '' : passe(jourParis(depuis), S.jour) + ' ') + 'à ' + heure(depuis) : 'je n\'ai encore rien reçu';
    const prochainRob = restants.slice().sort((a, b) => a.f.deb - b.f.deb)[0];
    const debutMot = r => now >= r.f.deb ? `La fenêtre ${r.du} est ouverte jusqu'à ${heure(r.f.fin)}.` : `${maj(r.le)} commence à ${heure(r.f.deb)}${dans((r.f.deb - now) / 6e4) ? ', ' + dans((r.f.deb - now) / 6e4) : ''}.`;

    /* ---- 1. un problème ---- */
    if (S.err === 'service' && S.errDepuis && now - S.errDepuis > 6e4)
      return { id: 'service', alerte: true, dit: 'Je n\'arrive plus à lire tes données.', suite: `Ce que tu vois date de ${depuis ? heure(depuis) : 'tout à l\'heure'}. MT5 et Desk Key continuent sans moi.`, court: 'Lecture coupée',
        b: 'Que faire ?', d: 'Regarde ta connexion internet. Je réessaie toutes les 5 secondes, tu n\'as rien à relancer.' };
    if (muet && proche) {
      const sans = P.some(p => p.sansStop), autre = S.autre === '0';
      const suite = P.length ? (sans ? `Un trade est ouvert ${passeCourt(P)}, sans stop. Regarde MT5 maintenant.` : `Un trade est ouvert ${passeCourt(P)}. Son stop est chez ton courtier, il reste actif.`)
        : `${debutMot(prochainRob)} ${autre ? 'Reconnecte ton compte dans MT5.' : 'Regarde si le PC est allumé et si MT5 est ouvert.'}`;
      return { id: 'muet', alerte: true, dit: autre ? 'MT5 est ouvert, mais pas connecté à ton compte.' : `MT5 ne répond plus : ${vu}.`, suite, court: autre ? 'MT5 n\'est pas connecté au compte' : `MT5 ne répond plus, ${vu}`,
        b: 'Où regarder ?', d: autre ? 'Dans MT5, menu Fichier, puis « Connexion au compte de trading ». En bas à droite, tu dois voir un débit en kb/s, pas « Aucune connexion ».' : 'Dans l\'ordre : le PC est allumé, MT5 est ouvert, un débit en kb/s s\'affiche en bas à droite, et le bouton « Algo Trading » est vert. Après un redémarrage de MT5, rallume aussi AUTO sur chaque graphique.',
        q: ['Et si je ne suis pas devant le PC ?', P.length ? (sans ? 'Ouvre MT5 sur ton téléphone : tu peux voir la position, lui mettre un stop ou la fermer.' : 'Ouvre MT5 sur ton téléphone : tu y vois la position et son stop. L\'heure de sortie, elle, ne marchera que si le PC est rallumé.') : 'Alors les robots ne prendront rien. Tu rates peut-être un setup, mais le compte ne risque rien : aucune position n\'est ouverte.'] };
    }
    const nu = P.filter(p => p.sansStop);
    if (nu.length) return { id: 'sansstop', alerte: true, dit: `Ton trade sur ${nu[0].court} n'a pas de stop.`, suite: `Tant qu'il n'en a pas, Desk Key ne prend aucun autre trade. ${nu.length > 1 ? `${maj(nb(nu.length))} positions sont dans ce cas, à` : 'La position est à'} ${$$(nu.reduce((a, p) => a + p.pl, 0))} pour l'instant.`, court: `Trade sans stop sur ${nu[0].court}`,
      b: 'Pourquoi ça bloque ?', d: 'Sans stop, je ne peux pas calculer ce que tu risques, donc le garde-fou du jour ne peut pas te protéger. Dès que la position a un stop, ou qu\'elle est fermée, les robots reprennent.' };
    if (L && L.R.max > 0 && L.resteTotal <= 0) return { id: 'limite', alerte: true, dit: 'Le compte est sous la limite de FTMO.', suite: `La limite est à ${$(L.plancher)}, le compte est à ${$(S.eq)}.`, court: 'Sous la limite de FTMO', b: '', d: '' };
    if (L && L.R.daily > 0 && L.resteJour <= 0) return { id: 'limite', alerte: true, dit: 'La perte du jour dépasse la limite de FTMO.', suite: `Elle est de ${$(L.perteJour)}, la limite est à ${$(L.init * L.R.daily / 100)}.`, court: 'Limite du jour dépassée', b: '', d: '' };
    if (L && L.R.max > 0 && L.resteTotal < L.init * .03) return { id: 'limite', alerte: true, dit: `Il reste ${$(L.resteTotal)} avant la limite de FTMO.`, suite: `À ${$(L.plancher)}, le compte est fermé. ${L.moitie ? `Je suis déjà à la moitié du risque.` : ''}`.trim(), court: `${$(L.resteTotal)} avant la limite de FTMO`,
      b: 'Ça fait combien de trades ?', d: `Au risque actuel, une perte coûte environ ${$(risqueUn(S))}. Il reste donc ${pertesAvant(S)} avant la limite.` };
    if (L && L.R.daily > 0 && S.marge < L.init * .0025 && now < finJour(S) && !P.length) return { id: 'garde', alerte: false, dit: 'La journée est finie pour les robots.', suite: `Tu as perdu ${$(L.perteJour)} aujourd'hui : plus aucun trade jusqu'à minuit. Demain, la marge repart à ${$(L.garde)}.`, court: 'Garde-fou du jour atteint',
      b: 'Pourquoi si tôt ?', d: `FTMO ferme le compte à ${$(L.init * L.R.daily / 100)} de perte dans la journée. Le garde-fou s'arrête avant, à ${pz(D.GARDE)} %, pour qu'un stop mal rempli ne te fasse pas passer la ligne.` };
    const eteints = restants.filter(r => r.auto === false && !r.positions.length && !r.trades.length);
    if (eteints.length && eteints.some(r => r.f.deb - now < 3 * 36e5)) {
      const p = eteints.slice().sort((a, b) => a.f.deb - b.f.deb)[0], tous = eteints.length === restants.length && restants.length > 1;
      return { id: 'auto', alerte: true, dit: tous ? `AUTO est éteint sur ${restants.length === 6 ? 'les six robots' : 'tous les robots du jour'}.` : `AUTO est éteint sur ${nomsDe(eteints)}.`, suite: `${debutMot(p)} Comme ça, ${eteints.length > 1 ? 'aucun trade ne partira' : 'il ne prendra rien'}.`, court: tous ? 'AUTO est éteint sur tous les robots' : `AUTO est éteint sur ${nomsDe(eteints)}`,
        b: 'Comment le rallumer ?', d: 'Dans MT5, clique sur AUTO dans le panneau de Desk Key, un graphique après l\'autre : il doit afficher « AUTO : OUI ». Je ne peux pas le faire à ta place : je lis MT5, mais je ne le commande pas.',
        q: ['Pourquoi AUTO s\'éteint tout seul ?', 'C\'est voulu : à chaque démarrage de MT5, Desk Key attend ton accord avant de trader. Une mise à jour de Windows pendant la nuit suffit.'] };
    }
    // Desk Key envoie la séance du jour à minuit, heure de New York : passé ce moment, un robot sans rien est un robot absent
    const [aa, am, ad] = S.jour.split('-').map(Number), minuitNY = T.zone(T.TZN, aa, am, ad, 0, 0);
    const absents = !muet && now - minuitNY > 9e5 && T.jourNY(now) === S.jour ? restants.filter(r => !(r.d && r.d.live)) : [];
    if (absents.length && absents.some(r => r.f.deb - now < 3 * 36e5)) {
      const p = absents.slice().sort((a, b) => a.f.deb - b.f.deb)[0], tous = absents.length === restants.length && restants.length > 1;
      return { id: 'absent', alerte: true, dit: tous ? 'Aucun robot n\'a donné signe aujourd\'hui.' : `${maj(nomsDe(absents))} ${absents.length > 1 ? 'n\'ont' : 'n\'a'} rien envoyé aujourd'hui.`, suite: `${debutMot(p)} Regarde si Desk Key est bien sur ${absents.length > 1 ? 'les graphiques' : 'le graphique'}.`, court: tous ? 'Aucun robot n\'a donné signe' : `Rien reçu ${absents.length > 1 ? 'de ' + absents.length + ' robots' : absents[0].du}`,
        b: 'Où regarder ?', d: 'Sur le graphique en M1, le panneau de Desk Key doit s\'afficher en haut. S\'il n\'y est pas, glisse Desk Key dessus, coche « Autoriser le trading algorithmique », puis allume AUTO.' };
    }

    /* ---- 2. un trade est ouvert ---- */
    if (P.length === 1) {
      const p = P[0], w = p.robot ? D.fenetre(p.robot, S.jour) : null, lie = !!p.robot;
      const risque = p.risque > 0 ? `Je risque ${$(p.risque)}${p.vise > 0 ? ` pour en viser ${n(p.vise, S.devise)}` : ''}.` : `Au pire, ce trade garde ${$(Math.abs(p.risque))}.`;
      return { id: 'ouvert', alerte: false, dit: lie ? `J'ai ${p.dir > 0 ? 'acheté' : 'vendu'} ${p.court} à ${pts(p.po)}.` : `${maj(sensMot(p) === 'achat' ? 'un achat' : 'une vente')} est ${p.dir > 0 ? 'ouvert' : 'ouverte'} sur ${p.court}, à ${pts(p.po)}.`,
        suite: `Stop à ${pts(p.sl)}, ${p.tp > 0 ? `objectif à ${pts(p.tp)}` : 'sans objectif'}. ${lie ? risque : risque.replace('Je risque', 'Tu risques')}`, court: `${p.nom} ouvert`,
        b: lie ? 'Pourquoi ce trade ?' : 'D\'où vient ce trade ?', d: lie ? recitEntree(p) + (w ? ` Si rien ne se passe, je sors à ${heure(w.sortie)}.` : '') : 'Il n\'est relié à aucun robot : il a été pris à la main, ou je n\'ai pas reçu son setup. Il compte quand même dans ta marge du jour.',
        q: ['Je remonte le stop ?', p.robot === 'XAUUSD' ? 'Ta règle dit non : il ne bouge pas. Une seule exception, si le second trade d\'or part : Desk Key remonte alors le stop tout seul.' : lie ? 'Ta règle dit non : il ne bouge pas jusqu\'au bout. C\'est comme ça que le backtest a été fait.' : 'Ce trade n\'est pas à moi, donc je n\'ai pas de règle pour lui. Ceux des robots, eux, gardent leur stop jusqu\'au bout.'] };
    }
    if (P.length > 1) {
      const vise = P.reduce((a, p) => a + (p.vise > 0 ? p.vise : 0), 0);
      return { id: 'ouvert', alerte: false, dit: `${maj(nb(P.length))} trades sont ouverts : ${liste([...new Set(P.map(p => p.court))])}.`, suite: `Ensemble, ils risquent ${$(S.eng)}${vise ? ` pour en viser ${$(vise)}` : ''}. Il reste ${$(S.marge)} de marge pour la journée.`, court: `${P.length} trades ouverts`,
        b: 'Et si tous les stops sont touchés ?', d: `La journée finirait autour de ${$$(S.bal - L.debut - S.eng)}. ${L && L.R.daily > 0 ? `La limite du jour de FTMO est à ${$(L.init * L.R.daily / 100)}.` : ''}`.trim(),
        q: ['Je remonte les stops ?', 'Ta règle dit non : ils ne bougent pas jusqu\'au bout. C\'est comme ça que le backtest a été fait.'] };
    }

    /* ---- 3. le risque a changé aujourd'hui ---- */
    const plein = 1.35, rp = risquePct(S);
    if (L && L.moitie && !L.moitieHier) return { id: 'moitie', alerte: false, dit: `Risque divisé par deux.`, suite: `Le compte est à ${dec((S.bal / L.init - 1) * 100)} %. Je prends ${pz(rp)} % par trade, jusqu'à ce que le solde repasse au-dessus de ${$(L.seuil)}.`, court: 'Risque divisé par deux',
      b: 'Et maintenant ?', d: `${S.bilan.serie > 1 ? `${maj(nb(S.bilan.serie))} pertes de suite : dans le backtest, la pire série est de ${D.ensemble().pire}. ` : ''}Il reste ${$(L.resteTotal)} avant la limite totale de FTMO. C'est le réglage d'origine de Desk Key : si tu l'as changé dans MT5, je ne le vois pas.`,
      q: ['J\'arrête les robots ?', `Tu peux couper AUTO quand tu veux. Le risque est déjà réduit, et ta règle prévoit de tout arrêter à ${D.ensemble().alarme} pertes de suite. Si tu coupes, décide maintenant quand tu rallumes.`] };
    if (L && !L.moitie && L.moitieHier) return { id: 'normal', alerte: false, dit: 'Le risque revient à la normale.', suite: `Le solde est repassé au-dessus de ${$(L.seuil)}. Je reprends ${pz(rp)} % par trade.`, court: 'Risque revenu à la normale', b: '', d: '' };

    /* ---- 4. le résultat du jour ---- */
    const fin = s ? (s.auj ? `Je me tais jusqu'à ${s.noms}, ${s.qd}.` : `Prochaine fenêtre : ${s.noms}, ${s.qd}.`) : '';
    const vendredi = semaine(S.jour) === 5 && now >= finJour(S);
    if (S.auj.length && !vendredi) {
      const t = S.auj[S.auj.length - 1], jourTot = S.auj.reduce((a, x) => a + x.net, 0), dt = duree(t.tc - t.to), r = isFinite(t.r) ? `${dec(t.r).replace(/^\+/, '')} R en ${dt}` : `Ouvert ${dt}`;
      const apres = chercheurs.length ? `Je cherche encore sur ${nomsDe(chercheurs)}.` : fin;
      const suite = S.auj.length > 1 ? `Ta journée est à ${$$(jourTot)}, en ${pl(S.auj.length, 'trade', 'trades')}. ${apres}` : t.sortie === 'stop' ? `${dec(t.r)} R en ${dt}. ${apres}` : `${r}. ${apres}`;
      return { id: 'resultat', alerte: false, dit: t.sortie === 'objectif' ? `${maj(t.court)} a touché l'objectif : ${$$(t.net)}.` : t.sortie === 'stop' ? `Stop touché sur ${t.court} : ${$$(t.net)}.` : `Trade fermé sur ${t.court} : ${$$(t.net)}.`, suite, court: `${t.nom} : ${$$(t.net)}`,
        b: t.sortie === 'stop' && t.robot ? 'C\'était un mauvais trade ?' : 'Raconte-moi ce trade', d: t.sortie === 'stop' && t.robot ? `Non, il suivait la règle. ${recitEntree(t)} Dans le backtest, ${tauxPerte(t.robot)}, et la règle reste gagnante parce qu'un gain rapporte plus qu'une perte ne coûte.` : recit(t),
        q: ['Je peux prendre un trade à la main ?', `Oui, mais il comptera dans ta marge du jour : il te reste ${$(S.marge)}.`] };
    }

    /* ---- 5. la suite ---- */
    const we = semaine(S.jour) % 6 === 0;
    const offs = R.filter(r => r.installe && r.auto === false);
    const coupe = muet ? ` MT5 ne répond plus, ${vu} : rallume-le avant, avec AUTO.` : offs.length ? ` AUTO est éteint sur ${offs.length === R.length ? 'les six robots' : offs.length > 2 ? nb(offs.length) + ' robots' : nomsDe(offs)} : rallume-le avant.` : '';
    if (D.TOUT[S.jour] && !we) return { id: 'ferie', alerte: false, dit: 'Les marchés sont fermés aujourd\'hui.', suite: s ? `C'est ${D.TOUT[S.jour]}. Je reprends ${s.qd}, avec ${s.noms}.${coupe}` : '', court: 'Marchés fermés', b: '', d: '' };
    if (we || vendredi) {
      const W = S.semaine, net = W.reduce((a, t) => a + t.net, 0), g = W.filter(t => t.net > 0).length, ret = s ? `Je reprends ${s.qd}, avec ${s.noms}.${coupe}` : '';
      const lond = s && fermeture(s.date) === 'londres' ? ` Londres est fermé ${jourMot(s.date, S.jour)}, donc pas de FTSE.` : '';
      if (W.length) {
        const best = W.slice().sort((a, b) => Math.abs(b.net) - Math.abs(a.net))[0];
        return { id: 'bilan', alerte: false, dit: `Semaine à ${$$(net)}.`, suite: `${maj(pl(W.length, 'trade', 'trades'))}, ${g ? pl(g, 'gagnant', 'gagnants') : 'aucun gagnant'}. ${ret}`, court: `Semaine à ${$$(net)}`, semaine: true,
          b: 'C\'est normal ?', d: `Le backtest tourne à ${D.ensemble().gagnants} % de gagnants, donc environ deux sur cinq. ${S.bilan.n < 30 ? `Ce compte a ${pl(S.bilan.n, 'trade', 'trades')} : c'est trop peu pour juger, on en reparle à trente.` : `Sur ce compte, tu es à ${Math.round(S.bilan.pct)} % après ${S.bilan.n} trades.`}${W.length > 1 ? ` Le trade qui pèse le plus : ${best.nom}, ${$$(best.net)}.` : ''}`,
          q: ['Je change quelque chose pour la semaine prochaine ?', 'Rien à changer. Si tu redémarres le PC ce week-end, pense à rallumer AUTO sur les six graphiques.'] };
      }
      return { id: 'weekend', alerte: false, dit: we ? 'C\'est le week-end, les robots attendent.' : 'La semaine est finie, sans trade.', suite: (ret + (coupe ? '' : lond)).trim(), court: 'Week-end', b: S.trades.length ? '' : 'Et ce compte ?', d: S.trades.length ? '' : premier(S),
        q: ['J\'ai quelque chose à préparer ?', 'Seulement si tu redémarres le PC : AUTO s\'éteint à chaque démarrage de MT5, il faut le rallumer sur les six graphiques.'] };
    }
    const prets = actifs.filter(r => r.auto), avantTout = R.filter(r => !r.ferme).every(r => now < r.f.deb), lon = fermeture(S.jour) === 'londres';
    const ordre = R.find(r => r.d && r.d.ordre && r.d.entry > 0 && r.dedans);
    if (ordre) return { id: 'ordre', alerte: false, dit: `Un ordre attend sur ${ordre.court}, à ${pts(ordre.d.entry)}.`, suite: `Stop à ${pts(ordre.d.sl)}, risque ${$(ordre.usd)}. Si le prix n'y revient pas avant ${heure(ordre.f.fin)}, je l'annule.`, court: 'Un ordre attend', b: 'Pourquoi ce prix ?', d: 'C\'est la moitié du dernier mouvement, les 50 % du Fibo. La règle n\'entre que là, jamais plus haut ni plus bas.' };
    if (avantTout && s && s.auj) {
      const nbP = prets.length, bj = T.parts(T.TZP, now).h < 12 ? 'Bonjour. ' : '', dit = nbP && nbP === actifs.length ? `${bj}${nbP === 6 ? 'Les six robots sont prêts' : nbP === 1 ? `${maj(prets[0].le)} est prêt` : `${maj(nb(nbP))} robots sont prêts`}.` : bj.trim() || 'Rien à signaler.';
      const x = L && L.moitie ? `Le risque reste divisé par deux, sous ${$(L.seuil)}.` : lon ? 'Londres est fermé, donc pas de FTSE.' : annonceClef(S) || (D.NEWYORK.includes(S.jour) ? 'Wall Street est fermé aujourd\'hui, mais les robots cherchent quand même.' : '');
      return { id: 'matin', alerte: false, dit, suite: `${maj(s.noms)} ${/ et /.test(s.noms) ? 'commencent' : 'commence'} à ${heure(s.f.deb)}. ${coupe ? coupe.trim() : x}`.trim(), court: 'Prêt', b: annonceClef(S) && !L.moitie ? 'Je dois faire quelque chose ?' : 'La journée, heure par heure ?', d: annonceClef(S) && !L.moitie ? consigneAnnonce(S) : programme(S),
        q: ['Le marché va monter aujourd\'hui ?', 'Aucune idée, et je me méfie de ceux qui savent. Ce que je sais, c\'est à quelle heure je cherche, et combien je risque.'] };
    }
    if (chercheurs.length) return { id: 'cherche', alerte: false, dit: 'Rien à signaler.', suite: `${chercheurs.length > 3 ? `${maj(nb(chercheurs.length))} robots cherchent` : `Je cherche sur ${nomsDe(chercheurs)}`}, jusqu'à ${heure(Math.max(...chercheurs.map(r => +r.f.fin)) / 1000)}.`, court: 'Rien à signaler', b: 'Où ça en est ?', d: chercheurs.map(r => `${maj(r.le)} : ${etape(r)}`).join(' '), q: ['Pourquoi tu ne dis rien ?', 'Parce qu\'il n\'y a rien à dire. Si ça change, ça s\'affiche ici.'] };
    if (s && s.auj) return { id: 'rien', alerte: false, dit: 'Rien à signaler.', suite: `Prochaine fenêtre : ${s.noms}, ${s.qd}.`, court: 'Rien à signaler', b: R.some(r => r.fini && !r.ferme) ? 'Qu\'est-ce que j\'ai raté ?' : '', d: resumeJour(S), q: ['Pourquoi tu ne dis rien ?', 'Parce qu\'il n\'y a rien à dire. Si ça change, ça s\'affiche ici.'] };
    const lendemain = s && fermeture(s.date) === 'londres' ? ' Londres sera fermé, donc pas de FTSE.' : '';
    return { id: 'soir', alerte: false, dit: 'Journée finie, sans trade.', suite: `${s ? `Je reprends ${s.qd}, avec ${s.noms}.` : ''}${coupe || lendemain}`.trim(), court: 'Journée finie', b: 'Pourquoi aucun trade ?', d: resumeJour(S), q: ['C\'est normal, un jour sans trade ?', 'Oui. Dans le backtest, une journée sur trois passe sans trade.'] };
  }
  const passeCourt = P => P.length > 1 ? `sur ${liste([...new Set(P.map(p => p.court))])}` : `sur ${P[0].court}`;
  // le dernier robot du jour a fini de chercher
  const finJour = S => { const L = S.robots.filter(r => !r.ferme).map(r => +r.f.fin); return L.length ? Math.max(...L) : +S.now; };
  const risquePct = S => { const r = S.robots.find(x => x.id === 'US100' && x.pct > 0) || S.robots.find(x => x.pct > 0); return r ? r.pct : 1.35 / (S.L && S.L.moitie ? 2 : 1); };
  const risqueUn = S => S.bal * risquePct(S) / 100;
  const pertesAvant = S => { const k = Math.floor(S.L.resteTotal / risqueUn(S)); return k < 1 ? 'moins d\'une perte' : pl(k, 'perte', 'pertes') + ' de suite'; };
  const GAGNE = { US100: ['US100', 'win3', 36], SP500: ['SP500', 'win3', 41], XAUUSD: ['XAUUSD', 'win3', 45], UK100: ['UK100', 'win2', 48], UK100M: ['UK100M', 'winliq', 39], XAUUSD3: ['XAUUSD3', 'win5', 46] };
  const gagneDe = id => { const g = GAGNE[id]; if (!g) return 41; const p = D.E.profils.find(x => x.id === id); return p && p.stats && p.stats[g[1]] || g[2]; };
  const tauxPerte = id => `${D.robot(id).le} perd ${Math.round((100 - gagneDe(id)) / 10)} fois sur 10`;
  const premier = S => `Il n'a pas encore de trade. Son solde est de ${n(S.bal, S.devise)}, et les robots le suivent depuis le ${dateFr(S.debut)}.`;
  // ce que le robot a vu avant d'entrer
  function recitEntree(p) {
    const s = p.dir;
    if (p.robot === 'UK100M') return `Le prix est passé ${s < 0 ? 'au-dessus du haut' : 'sous le bas'} de la nuit, puis il a cassé nettement dans l'autre sens.`;
    if (p.robot === 'XAUUSD3') return `Tendance H1 ${s > 0 ? 'haussière' : 'baissière'}, liquidité prise, puis entrée au retour à 50 %.`;
    if (p.robot) return `Le prix a pris le ${s > 0 ? 'bas' : 'haut'} du pré-marché, il a cassé en M1, puis il est revenu à 50 %.`;
    return '';
  }
  function recit(t) {
    const dt = duree(t.tc - t.to), h = heure(t.tc);
    const fin = t.sortie === 'objectif' ? `Objectif touché en ${dt}.` : t.sortie === 'stop' ? `Stop touché en ${dt}.` : t.sl > 0 ? `Fermé à ${h}, avant le stop et l'objectif.` : `Fermé à ${h}, au bout de ${dt}.`;
    return ((t.robot ? recitEntree(t) : 'Ce trade n\'est relié à aucun robot.') + ' ' + fin + (t.sl > 0 ? '' : ' Il n\'avait pas de stop : je ne peux pas le compter en R.')).trim();
  }
  const ETAT = { avant: 'j\'attends la fenêtre.', judas: 'j\'attends que le prix aille chercher la liquidité.', cassure: 'la liquidité est prise, j\'attends la cassure.', pret: 'le setup est prêt, j\'attends le retour à 50 %.', rempli: 'le setup est parti.' };
  const etape = r => !r.d ? 'rien reçu pour l\'instant.' : r.d.fini ? bas(D.pourquoi(r.d)) : ETAT[r.d.etat] || 'je cherche.';
  const bas = s => /^[A-ZÀ-Ý][a-zà-ÿ' ]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;   // « H1 » et « MT5 » gardent leur majuscule
  // une ligne par robot qui a fini sans trade
  function resumeJour(S) {
    const L = S.robots.filter(r => r.fini && !r.ferme && !r.trades.length && !r.positions.length && r.d); if (!L.length) return 'Aucun robot n\'a encore fini de chercher.';
    return L.map(r => `${r.nom} : ${bas(D.pourquoi(r.d))}`).join(' ');
  }
  const programme = S => S.robots.filter(r => !r.ferme).sort((a, b) => a.f.deb - b.f.deb).map(r => `${r.nom} : ${heure(r.f.deb)} à ${heure(r.f.fin)}.`).join(' ');
  function consigneAnnonce(S) {
    const on = S.robots.filter(r => !r.ferme && r.protection).length, o = D.sansOr5(S.jour), liste2 = S.annonces.map(a => `${a.nom} à ${heure(a.t)}`).join(', ');
    return `${liste2}. ${o ? 'L\'Or 5R ne trade pas aujourd\'hui, c\'est sa règle. ' : ''}${on ? `La protection annonces est allumée sur ${on === 6 ? 'les six robots' : pl(on, 'robot', 'robots')} : aucun ordre deux minutes avant et après.` : 'La protection annonces est éteinte sur tes robots : c\'est toi qui décides de couper AUTO ou pas.'}`;
  }

  // la phrase affichée : un souci sur l'argent réel se voit aussi depuis la démo
  function agent(S, autres) {
    const A = phrase(S), X = (autres || []).filter(x => x.souci && !x.demo)[0];
    if (!A.alerte && S.demo && X) return { ...A, dit: `${maj(S.le)} va bien.`, suite: `Par contre, sur ${X.le} : ${X.souci.charAt(0).toLowerCase() === 'm' || /^AUTO/.test(X.souci) ? X.souci : bas(X.souci)}.`, voir: X.login, voirNom: X.le, b: '', d: '', id: 'ailleurs' };
    return A;
  }

  /* ================= Questions toutes prêtes : chaque réponse est calculée sur le compte affiché ================= */
  function questions(S, A) {
    const $ = v => n(v, S.devise), $$ = v => sg(v, S.devise), L = S.L, Q = [], add = (q, r) => { if (q && r && !Q.some(x => x[0] === q)) Q.push([q, r]); }, now = S.now, s = suivante(S);
    if (A.q) add(A.q[0], A.q[1]);
    if (L && L.R.daily > 0) add('Combien je peux encore perdre aujourd\'hui ?', S.marge <= 0 ? `Plus rien : le garde-fou bloque tout nouveau trade jusqu'à minuit. La limite de FTMO est ${$(L.resteJour)} plus loin.` : `${$(S.marge)}${S.eng > 0 ? `, en plus des ${$(S.eng)} déjà risqués sur ${liste([...new Set(S.positions.map(p => p.court))])}` : ''}. ${Math.round(L.place - L.garde) > 0 ? `La journée a commencé à ${$(L.garde)}, plus ce que tu as gagné.` : Math.round(L.place - L.garde) < 0 ? `La journée a commencé à ${$(L.garde)}, moins ce que tu as perdu.` : S.eng > 0 ? `Ça fait ${$(L.garde)} en tout, comme chaque jour.` : 'C\'est ta marge de chaque matin.'} Après, Desk Key refuse tout nouveau trade jusqu'à minuit.`);
    // les robots qui ont fini sans rien prendre, du plus récent au plus ancien
    S.robots.filter(r => r.fini && !r.ferme && r.d && !r.trades.length && !r.positions.length && S.jour >= S.debut).sort((a, b) => b.f.fin - a.f.fin).slice(0, 2).forEach(r => add(`Pourquoi rien sur ${r.le} ?`, D.pourquoi(r.d) + (r.d.etat === 'rempli' && !D.bloque(r.d) ? ' Le setup était valable, mais ce compte n\'a pas pris le trade.' : '')));
    const der = S.refus.filter(x => x.date < S.jour && x.genre === 'manque').pop();
    if (der && Date.parse(S.jour) - Date.parse(der.date) < 8 * 864e5) add('Il m\'a manqué un trade ?', `Oui : ${der.nom}, ${passe(der.date, S.jour)}. Le setup était valable, mais aucun trade n'est parti sur ce compte.`);
    if (S.bilan.serie >= 3) add(`${maj(nb(S.bilan.serie))} pertes de suite, c'est normal ?`, `Dans le backtest, la pire série est de ${D.ensemble().pire}. À ${D.ensemble().alarme}, ta règle est de tout arrêter et de regarder ce qui a changé.`);
    if (s) { const J = S.prochaines.filter(x => x.date === s.date); add('C\'est quand, la prochaine fenêtre ?', `${maj(s.qd)}, avec ${s.noms}. ${J.length > 1 ? `Ce jour-là, dans l'ordre : ${J.map(x => `${x.nom} à ${heure(x.f.deb)}`).join(', ')}.` : ''}`.trim()); }
    const incomplet = S.jour > D.LISTE_JUSQUA ? ' Ma liste n\'est plus complète depuis avril : vérifie aussi de ton côté.' : '';
    if (semaine(S.jour) % 6) add('Il y a une annonce aujourd\'hui ?', (S.annonces.length ? consigneAnnonce(S) : 'Je n\'en vois aucune aujourd\'hui.') + (incomplet || (S.annonces.length ? '' : ' Je connais le CPI, le NFP, la Fed, l\'ISM et la confiance des consommateurs, pas les autres.')));
    if (S.type === 'funded') { const v = S.vers.suite, pr = S.bal - L.init; add('Quand est-ce que je peux retirer ?', !v ? 'Quatorze jours après ton premier trade. Il n\'y en a pas encore eu : le compteur n\'a pas démarré.' : `${v.jours > 0 ? `À partir du ${dateFr(v.date)}, dans ${pl(v.jours, 'jour', 'jours')}` : `Tu peux déjà, depuis le ${dateFr(v.date)}`}. ${pr > 0 ? `Aujourd'hui, ta part serait de ${$(pr * .8)}.` : 'Mais pour l\'instant il n\'y a pas de gain à retirer.'}`); }
    if (L && L.R.max > 0) { const x = r => { let b = 100; for (let i = 0; i < D.ensemble().pire; i++) b *= 1 - r * (b <= 100 - D.FREIN ? .5 : 1) / 100; return 100 - b; }; add('Et si je passe à 2 % par trade ?', `C'est toi qui décides. Le backtest a connu ${D.ensemble().pire} pertes d'affilée : à 2 %, une série pareille coûte ${pz(x(2), 0)} % et FTMO ferme le compte à 10 %. À 1,35 %, elle coûte ${pz(x(1.35), 1)} % : ça passe de justesse, et seulement parce que le risque est divisé par deux en chemin.`); }
    return Q;
  }

  AP.f = { f, n, sg, dec, pz, pts, cl, maj, nb, pl, liste, quand, passe, jourMot, val, relief };
  AP.phrase = phrase; AP.agent = agent; AP.questions = questions; AP.recit = recit; AP.etape = etape; AP.suivante = suivante;
  AP.finJour = finJour; AP.risquePct = risquePct; AP.gagneDe = gagneDe; AP.programme = programme;
  if (typeof module !== 'undefined' && module.exports) module.exports = AP;
})(typeof window !== 'undefined' ? window : globalThis);
