/* Desk US · onglet « Or test » : journal du robot or (pullback de tendance, XAUUSD M1), à part des actifs de Desk Key.
   Trois sources : le backtest (assets/ortest-data.js, jusqu'au 20/11/2026), les signaux envoyés par le robot MT5 (DeskUS_RobotOr 1.01,
   table desk_setups, profil XAUPB) et les trades réellement pris par le robot en démo. Rien d'ici n'entre dans le Journal, le Suivi ou les totaux. */
(function () {
  'use strict';
  const ID = 'XAUPB', BT = window.DKOrTest || [];
  let LIVE = [], OPEN = null, ready = false, HAS_KEY = false, RISK = 1000, LOADED = false, ERR = '';
  const F = { per: '90', src: 'all' };
  const $ = s => document.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => v == null || v === '' ? NaN : Number(v);
  const fmt = (v, d) => isFinite(v) ? v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
  const R = v => isFinite(v) ? (v > 0 ? '+' : '') + fmt(v, 1).replace('-', '−') + ' R' : '—';
  const M = v => isFinite(v) ? (v > 0 ? '+' : '') + fmt(v, 0).replace('-', '−') + ' $' : '—';
  const P = v => `<span class="mono">${fmt(num(v), 2)}</span>`;
  const cls = v => v > 0 ? 'bull' : v < 0 ? 'bear' : '';
  const FD = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: '2-digit' });
  const FH = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const FM = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' });
  const FI = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });   // le robot date ses jours à l'heure de Paris
  const day = t => FD.format(new Date(t * 1000)), hm = t => FH.format(new Date(t * 1000)), month = t => FM.format(new Date(t * 1000)).slice(0, 7);
  const dur = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
  const side = d => `<span class="tag ${d > 0 ? 'bull' : 'bear'}">${d > 0 ? 'Achat' : 'Vente'}</span>`;

  // Le robot remplace le backtest à partir de son premier jour envoyé : jamais deux fois le même trade.
  function trades() {
    const out = [], seen = new Set();
    LIVE.forEach(row => (Array.isArray(row.data.trades) ? row.data.trades : []).forEach(t => {
      if (!isFinite(num(t.t)) || seen.has(t.t)) return;
      seen.add(t.t); out.push(Object.assign({}, t, { src: t.reel ? 'pris' : row.data.live ? 'direct' : 'histo' }));
    }));
    const first = out.reduce((a, t) => Math.min(a, t.t), Infinity);
    BT.forEach(t => { if (t.t < first - 3600) out.push(Object.assign({}, t, { src: 'backtest' })); });
    return out.sort((a, b) => b.t - a.t);
  }
  function filtered() {
    const min = F.per === 'all' ? 0 : Date.now() / 1000 - Number(F.per) * 86400;
    return trades().filter(t => t.t >= min && (F.src === 'all' || (F.src === 'robot' ? t.src !== 'backtest' : t.src === 'pris')));
  }
  function stats(rows) {
    const done = rows.filter(t => !t.ouvert).slice().sort((a, b) => a.t - b.t);
    let eq = 0, pk = 0, dd = 0, cur = 0, ls = 0, w = 0;
    done.forEach(t => { const r = num(t.r) || 0; eq += r; pk = Math.max(pk, eq); dd = Math.min(dd, eq - pk); if (r > 0) { w++; cur = 0; } else ls = Math.max(ls, ++cur); });
    return { n: done.length, eq, dd, ls, w };
  }
  const kpi = (l, v, c, sub) => `<div class="kpi"><small>${l}</small><b class="${c || ''}">${v}</b>${sub ? `<div class="muted" style="font-size:12px;margin-top:2px">${sub}</div>` : ''}</div>`;
  const step = (ok, t, txt) => `<div class="step ${ok === true ? 'ok' : ''}"><b>${ok === true ? '✓' : ok === false ? '○' : '·'}</b><div>${t}<small>${txt}</small></div></div>`;

  function robotCard() {
    if (!HAS_KEY) return '<p class="muted" style="margin:0">Connectez MT5 (onglet Réglages) pour recevoir les trades du robot. En attendant, le journal montre le backtest.</p>';
    const row = LIVE.slice().sort((a, b) => (b.date > a.date) - (b.date < a.date))[0];
    if (!row && !LOADED) return `<p class="muted" style="margin:0">${esc(ERR || 'Chargement des trades du robot…')}</p>`;
    if (!row) return '<p class="muted" style="margin:0">Rien reçu du robot pour l\'instant. Installez le <a href="mt5/DeskUS_RobotOr.mq5" download>robot or 1.01</a> sur XAUUSD M1 en démo : il envoie ses 30 derniers jours au démarrage, puis chaque trade en direct.</p>';
    const d = row.data, today = row.date === FI.format(new Date());
    const head = `<p class="muted" style="margin:0 0 4px">Robot ${esc(d.v)} · ${d.auto ? 'AUTO activé' : 'AUTO coupé (il montre sans trader)'} · ${d.tendance > 0 ? 'tendance H1 haussière : achats seulement' : d.tendance < 0 ? 'tendance H1 baissière : ventes seulement' : 'pas de tendance H1 nette'}${d.nfp ? ' · <b>jour de NFP, pas de trade</b>' : ''} · dernier changement reçu ${day(row.at)} à ${hm(row.at)}</p>`;
    if (!today) return head + '<p class="muted" style="margin:0">Le robot n\'a rien envoyé aujourd\'hui.</p>';
    const p = d.prep, late = p && Date.now() / 1000 > num(p.creux) + 3660;
    if (!p) return head + '<p style="margin:0">Aucun trade en préparation.</p>';
    if (p.bloque || late) return head + `<p style="margin:0">Pas de trade en vue : ${esc(p.bloque || 'plus d\'une heure depuis le creux')}.</p>`;
    const a = p.d > 0;
    return head + `<p style="margin:8px 0 0;font-size:17px"><b class="${p.pret ? (a ? 'bull' : 'bear') : ''}">${p.pret ? 'Prêt' : 'En préparation'} : ${a ? 'achat' : 'vente'} possible avant ${hm(num(p.creux) + 3660)}</b></p><div class="steps">
      ${step(true, 'Zone H4 touchée', `${P(p.niv)} à ${hm(p.creux)}`)}
      ${step(!!p.mm, 'Retour au-delà de la moyenne mobile 100 en M1', p.mm ? 'fait' : 'attendu')}
      ${step(!!p.choch, 'CHoCH', `clôture ${a ? 'au-dessus de' : 'sous'} ${P(p.casse)}`)}
      ${step(!!p.pret, 'Petit repli', p.pret ? 'fait' : 'attendu')}
      ${p.e ? step(false, 'Entrée', `clôture M1 ${a ? 'au-dessus de' : 'sous'} ${P(p.e)} · stop ${P(p.sl)} · objectif ${P(p.tp)}`) : ''}</div>`;
  }
  function monthGrid(all) {
    const by = {}; all.filter(t => !t.ouvert).forEach(t => { const k = month(t.t); by[k] = (by[k] || 0) + (num(t.r) || 0); });
    const now = month(Date.now() / 1000), years = [...new Set(Object.keys(by).map(k => k.slice(0, 4)))].sort();
    const ML = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const sh = v => `background:${v >= 0 ? 'rgba(63,182,139,' : 'rgba(229,83,75,'}${(0.1 + 0.55 * Math.min(1, Math.abs(v) / 8)).toFixed(2)})`;
    const s1 = v => (v > 0 ? '+' : '') + fmt(v, 1).replace('-', '−');
    return `<div class="tbl-wrap"><table class="hm"><thead><tr><th scope="col"></th>${ML.map(m => `<th scope="col">${m}</th>`).join('')}<th scope="col">Année</th></tr></thead><tbody>${years.map(y => {
      let tot = 0;
      const c = ML.map((_, i) => { const k = y + '-' + String(i + 1).padStart(2, '0'), v = by[k]; if (v == null) return `<td class="na">${k > now ? '' : '–'}</td>`; tot += v; return `<td style="${sh(v)}">${s1(v)}</td>`; }).join('');
      return `<tr><th scope="row">${y}</th>${c}<td class="tot">${s1(tot)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }
  const SRC = { backtest: ['range', 'backtest'], histo: ['range', 'recalculé'], direct: ['bull', 'signal en direct'], pris: ['mt5', 'pris par le robot'] };
  const OUT = { stop: 'stop touché', objectif: 'objectif 3R touché', heure: 'fermé à l\'heure de fin' };
  function detail(t) {
    const a = t.d > 0, risk = Math.abs(t.e - t.sl), q = t.reel;
    return `<tr class="jdetail"><td colspan="10"><div class="steps">
      ${step(true, a ? '1. Creux sur une zone H4' : '1. Sommet sur une zone H4', `zone ${P(t.niv)}, touchée à ${hm(t.creux)}`)}
      ${t.choch ? step(true, '2. CHoCH', `clôture ${a ? 'au-dessus' : 'en dessous'} de ${P(t.casse)} à ${hm(t.choch)}`) : ''}
      ${step(true, '3. Petit repli puis entrée', `bougie M1 clôturée ${a ? 'au-dessus du dernier plus haut' : 'sous le dernier plus bas'} à ${hm(t.t)}, ${Math.round((t.t - t.creux) / 60)} min après le ${a ? 'creux' : 'sommet'}`)}
      ${step(null, 'Ordre', `entrée ${P(t.e)} · stop ${P(t.sl)} · risque ${fmt(risk, 1)} $ · objectif ${P(t.tp)}`)}
      ${step(null, 'Sortie de la règle', t.ouvert ? 'trade encore ouvert' : `${OUT[t.motif] || ''} à ${hm(t.fin)} · ${R(num(t.r))} (spread et commission déduits)`)}
      ${q ? step(null, 'Trade du robot en démo', `${fmt(num(q.vol), 2)} lot · entrée ${P(q.px)}${q.out ? ` · sortie ${P(q.out)} · ${R(num(q.r))} · ${M(num(q.net))}` : ' · position ouverte'}`) : ''}
    </div></td></tr>`;
  }
  function render() {
    if (!ready) return;
    const all = trades(), rows = filtered(), s = stats(rows), rob = stats(all.filter(t => t.src === 'direct' || t.src === 'pris'));
    const real = rows.filter(t => t.reel && t.reel.out), net = real.reduce((x, t) => x + (num(t.reel.net) || 0), 0), rr = real.reduce((x, t) => x + (num(t.reel.r) || 0), 0);
    $('#otRobot').innerHTML = robotCard();
    $('#otKpis').innerHTML = kpi('Trades terminés', s.n) + kpi('Gagnants', s.n ? fmt(100 * s.w / s.n, 0) + ' %' : '—') + kpi('Résultat de la règle', R(s.eq), cls(s.eq), `${M(s.eq * RISK)} à ${fmt(RISK, 0)} $ par trade`)
      + kpi('Plus gros creux', R(s.dd), '', s.ls + ' pertes de suite au pire') + kpi('Résultat réel en démo', real.length ? M(net) : '—', real.length ? cls(net) : '', real.length ? `${R(rr)} sur ${real.length} trade${real.length > 1 ? 's' : ''}` : 'aucun trade fermé par le robot');
    $('#otTest').innerHTML = rob.n ? `Depuis le début du test en direct : <b>${rob.n} trade${rob.n > 1 ? 's' : ''}, ${R(rob.eq)}</b>. Repère : 5 à 7 trades par mois ; comptez sur la moitié du backtest, soit environ +1,3 R par mois.` : 'Le test en direct n\'a pas encore de trade terminé. Repère : 5 à 7 trades par mois ; comptez sur la moitié du backtest, soit environ +1,3 R par mois.';
    $('#otGrid').innerHTML = monthGrid(all);
    $('#otTable').innerHTML = rows.length ? `<thead><tr><th>Date</th><th>Heure</th><th>Sens</th><th>Entrée</th><th>Stop</th><th>Objectif</th><th>Durée</th><th>Règle</th><th>Réel</th><th>Source</th></tr></thead><tbody>${rows.map(t => {
      const r = num(t.r), q = t.reel, c = SRC[t.src];
      return `<tr class="jrow" data-t="${Number(t.t)}" tabindex="0"><td class="mono">${day(t.t)}</td><td class="mono">${hm(t.t)}</td><td>${side(t.d)}</td><td>${P(t.e)}</td><td>${P(t.sl)}</td><td>${P(t.tp)}</td>
        <td>${t.ouvert ? 'en cours' : dur(Math.max(1, Math.round((t.fin - t.t) / 60)))}</td><td class="${r > 0 ? 'r-pos' : 'r-neg'}">${R(r)}${t.ouvert ? ' …' : ''}</td>
        <td>${q ? (q.out ? `<span class="${num(q.net) >= 0 ? 'r-pos' : 'r-neg'}">${R(num(q.r))} · ${M(num(q.net))}</span>` : 'en cours') : ''}</td><td><span class="tag ${c[0]}">${c[1]}</span></td></tr>` + (OPEN === Number(t.t) ? detail(t) : '');
    }).join('')}</tbody>` : '<tbody><tr><td class="muted">Aucun trade sur cette période.</td></tr></tbody>';
  }
  function build() {
    $('#ortestBody').innerHTML = `
      <div class="card c12"><h2>Robot or · en test<span class="spacer"></span><span class="tag D">démo, à part de vos actifs</span></h2><div id="otRobot"></div></div>
      <div class="card c12"><h2>Journal de l'or, nouvelle règle<span class="spacer"></span>
        <select id="otPer" class="mini" aria-label="Période"><option value="30">30 jours</option><option value="90">90 jours</option><option value="365">1 an</option><option value="all">Depuis 2024</option></select>
        <select id="otSrc" class="mini" aria-label="Source"><option value="all">Robot et backtest</option><option value="robot">Robot seulement</option><option value="pris">Trades pris en démo</option></select>
        <button class="btn small" id="otCsv">Export CSV</button></h2>
        <div id="otKpis" class="res" style="margin-top:0"></div><p class="hint" id="otTest"></p>
        <div class="tbl-wrap" style="margin-top:12px"><table id="otTable"></table></div>
        <p class="hint">Touchez un trade pour voir chaque règle. Ces trades ne comptent ni dans le Journal, ni dans le Suivi, ni dans les totaux des autres actifs. L'argent gagné ou perdu par le robot bouge quand même le solde de votre compte MT5 : « Mon compte » le montre sur une ligne à part.</p></div>
      <div class="card c12"><h2>Mois par mois, en R</h2><div id="otGrid"></div><p class="hint">Règle jouée à 3R, spread et commission déduits, sans les jours de NFP. Backtest jusqu'à novembre 2026, puis le robot. La règle a été réglée sur ces mêmes années : le vrai résultat sera sans doute plus bas.</p></div>
      <div class="card c12"><h2>La règle</h2><div class="steps">
        ${step(null, 'Tendance H1', 'prix du bon côté de la moyenne mobile 100, et moyenne qui penche dans le même sens. Achats en hausse, ventes en baisse.')}
        ${step(null, '1. Creux sur une zone H4', 'le repli touche un ancien plus haut ou plus bas H4 de moins de 60 jours.')}
        ${step(null, '2. CHoCH', 'le prix clôture au-delà du dernier sommet M1 et repasse la moyenne mobile 100 en M1.')}
        ${step(null, '3. Petit repli puis entrée', 'une bougie M1 clôture au-delà du dernier plus haut, une heure au plus après le creux.')}
        ${step(null, 'Stop et objectif', 'stop 0,5 $ derrière le creux, objectif 3R, sortie à 22:00 Paris au plus tard.')}
        ${step(null, 'Horaires', '8:00 à 20:00 Paris, sauf 13:00 à 14:30. Un trade à la fois, aucun trade les jours de NFP.')}</div>
        <p class="hint">Pour les ventes, tout est inversé.</p></div>`;
    $('#otPer').value = F.per; $('#otSrc').value = F.src;
    $('#otPer').addEventListener('change', e => { F.per = e.target.value; render(); });
    $('#otSrc').addEventListener('change', e => { F.src = e.target.value; render(); });
    const toggle = tr => { const t = Number(tr.dataset.t); OPEN = OPEN === t ? null : t; render(); const n = document.querySelector(`#otTable tr[data-t="${t}"]`); if (n) n.focus({ preventScroll: true }); };
    $('#otTable').addEventListener('click', e => { const tr = e.target.closest('tr.jrow'); if (tr) toggle(tr); });
    $('#otTable').addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const tr = e.target.closest('tr.jrow'); if (tr) { e.preventDefault(); toggle(tr); } });
    $('#otCsv').addEventListener('click', () => {
      const head = ['date', 'entree_heure', 'sens', 'entree', 'stop', 'objectif', 'zone_h4', 'creux', 'choch', 'sortie', 'motif', 'regle_R', 'reel_R', 'reel_net', 'source'];
      const v = x => x == null || (typeof x === 'number' && !isFinite(x)) ? '' : String(x).replace(/[;\n"]/g, ' ');
      const lines = filtered().map(t => [day(t.t), hm(t.t), t.d > 0 ? 'achat' : 'vente', t.e, t.sl, t.tp, t.niv, hm(t.creux), t.choch ? hm(t.choch) : '', t.ouvert ? '' : hm(t.fin), t.motif, t.ouvert ? '' : t.r, t.reel && t.reel.r, t.reel && t.reel.net, SRC[t.src][1]].map(v).join(';'));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + head.join(';') + '\n' + lines.join('\n')], { type: 'text/csv' })); a.download = 'desk-us-or-test.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    ready = true;
  }
  function show(rows, opt) { LIVE = (rows || []).filter(r => r && r.data); HAS_KEY = !!(opt && opt.key); RISK = (opt && Number(opt.risk)) || 1000; LOADED = !!(opt && opt.loaded); ERR = (opt && opt.err) || ''; if (!ready) build(); render(); }
  window.DeskOrTest = { ID, show };
})();
