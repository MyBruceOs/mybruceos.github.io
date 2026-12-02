/* Desk US · onglet « Risque » : quel risque par trade pour réussir le challenge FTMO, phase par phase, et les mois forts et faibles de chaque actif.
   Données figées de l'étude du 2 décembre 2026 (backtest 2024 – 25 nov. 2026, R par trade frais déduits ; docs/backtests.md, sections 4 septuagies et 4 unseptuagies).
   Challenge simulé : 20 000 parcours faits de mois réels tirés au hasard (phase 1 +10 %, phase 2 +5 %, perte max 10 %, perte du jour 5 %, 4 séances minimum).
   Départs réels : un challenge démarré à chaque séance de 2024 à 2026, joué sur les vraies séances qui suivent. */
(function () {
  'use strict';
  const D = {"risk":[["Aujourd'hui (sans FTSE matin)",[["tout à 1 %",[97.4,96.1,93.6,51]],["tout à 1,25 %",[93.0,93.6,87.1,42]],["tout à 1,5 %",[91.3,93.3,85.3,36],"avant"],["1,5 % puis 1 % en phase 2",[91.5,97.2,88.9,41]]]],["Avec le FTSE matin, même risque partout",[["tout à 1 %",[99.1,93.7,92.8,41]],["tout à 1,25 %",[97.8,92.3,90.3,32]],["tout à 1,5 %",[87.0,87.3,75.9,28]]]],["Avec le FTSE matin, risque par actif",[["1,5 %, FTSE matin 1 %",[95.1,91.1,86.7,29]],["1,5 %, les deux FTSE 1 %",[96.1,92.6,89.0,29]],["or 1,5 %, indices 1,25 %, FTSE 1 %",[96.7,91.4,88.4,33]],["1,25 %, FTSE matin 1 %",[97.9,92.7,90.7,34]]]],["Avec le FTSE matin, risque par phase",[["phase 1 à 1,5 % (matin 1 %), phase 2 à 1 %",[95.2,94.6,90.0,32]],["phase 1 à 1,25 % (matin 1 %), phase 2 à 1 %",[97.8,94.4,92.3,36],"choisi"],["phase 1 à 1,5 % (matin 1 %), phase 2 à 1,25 % (matin 1 %)",[95.2,92.9,88.4,30]]]]],"starts":[["Avant : tout à 1,5 %, sans FTSE matin",[55,61,51,52,98,94,100,95,76,100,100,100],81,"avant"],["Sans FTSE matin, 1,5 % puis 1 %",[65,66,79,59,100,94,100,100,90,100,100,100],87,""],["FTSE matin, tout à 1,5 %",[86,79,84,64,86,75,100,100,58,65,91,95],81,""],["FTSE matin, 1,5 % (matin 1 %) puis 1 %",[94,82,83,69,98,86,100,100,68,84,100,100],88,""],["Choisi : 1,25 % (matin 1 %) puis 1 %",[100,92,81,72,100,98,100,100,72,94,100,100],92,"choisi"]],"assets":[{"k":"US100","lab":"US100 (3R, feu rouge)","scale":8,"col":"#5b9cf0","m":{"2024-01":7.1,"2024-02":-2.3,"2024-03":-1.1,"2024-04":0.9,"2024-05":15.6,"2024-06":1.7,"2024-07":8.1,"2024-08":3.0,"2024-09":7.4,"2024-10":2.7,"2024-11":-4.2,"2024-12":-1.1,"2025-01":-0.2,"2025-02":5.7,"2025-03":4.7,"2025-04":5.5,"2025-05":-3.2,"2025-09":-1.1,"2025-10":-4.2,"2026-01":-3.2,"2026-03":4.4,"2026-04":-0.2,"2026-05":5.3,"2026-06":4.1,"2026-07":1.7,"2026-08":4.7,"2026-09":6.8,"2026-10":-1.2,"2026-11":-0.2},"n":{"2024-01":9,"2024-02":6,"2024-03":1,"2024-04":3,"2024-05":8,"2024-06":6,"2024-07":11,"2024-08":6,"2024-09":6,"2024-10":6,"2024-11":4,"2024-12":3,"2025-01":4,"2025-02":6,"2025-03":7,"2025-04":10,"2025-05":3,"2025-09":1,"2025-10":4,"2026-01":3,"2026-03":6,"2026-04":4,"2026-05":7,"2026-06":6,"2026-07":6,"2026-08":5,"2026-09":5,"2026-10":5,"2026-11":4},"w":{"2024-01":6,"2024-02":1,"2024-03":0,"2024-04":1,"2024-05":6,"2024-06":2,"2024-07":5,"2024-08":3,"2024-09":4,"2024-10":2,"2024-11":0,"2024-12":1,"2025-01":1,"2025-02":3,"2025-03":3,"2025-04":4,"2025-05":0,"2025-09":0,"2025-10":0,"2026-01":0,"2026-03":3,"2026-04":1,"2026-05":4,"2026-06":3,"2026-07":2,"2026-08":3,"2026-09":3,"2026-10":1,"2026-11":1}},{"k":"SP500","lab":"SP500 (3R, feu rouge)","scale":8,"col":"#3fb68b","m":{"2024-02":-0.1,"2024-03":-1.1,"2024-04":4.9,"2024-05":3.1,"2024-06":-1.3,"2024-07":-2.1,"2024-08":3.8,"2024-09":2.8,"2024-10":0.3,"2024-11":2.1,"2024-12":5.9,"2025-01":-2.1,"2025-02":-1.6,"2025-03":-0.9,"2025-11":0.5,"2025-12":1.8,"2026-01":2.3,"2026-02":-2.1,"2026-03":0.9,"2026-04":-2.1,"2026-05":4.3,"2026-06":1.9,"2026-07":1.9,"2026-08":1.9,"2026-09":4.9,"2026-10":0.9,"2026-11":4.4},"n":{"2024-02":1,"2024-03":1,"2024-04":3,"2024-05":3,"2024-06":5,"2024-07":2,"2024-08":4,"2024-09":5,"2024-10":2,"2024-11":5,"2024-12":2,"2025-01":2,"2025-02":4,"2025-03":3,"2025-11":2,"2025-12":6,"2026-01":3,"2026-02":2,"2026-03":3,"2026-04":2,"2026-05":5,"2026-06":2,"2026-07":2,"2026-08":2,"2026-09":3,"2026-10":3,"2026-11":2},"w":{"2024-02":0,"2024-03":0,"2024-04":2,"2024-05":2,"2024-06":1,"2024-07":0,"2024-08":2,"2024-09":2,"2024-10":1,"2024-11":2,"2024-12":2,"2025-01":0,"2025-02":1,"2025-03":1,"2025-11":1,"2025-12":3,"2026-01":2,"2026-02":0,"2026-03":1,"2026-04":0,"2026-05":3,"2026-06":1,"2026-07":1,"2026-08":1,"2026-09":2,"2026-10":1,"2026-11":2}},{"k":"OR","lab":"Or (3R, second trade)","scale":8,"col":"#e4a24a","m":{"2024-01":6.1,"2024-02":-3.7,"2024-03":-3.9,"2024-04":9.6,"2024-05":5.1,"2024-06":-1.0,"2024-07":7.2,"2024-08":0.3,"2024-09":-6.3,"2024-10":-2.2,"2024-11":-2.0,"2025-01":1.5,"2025-03":-0.2,"2025-04":-3.1,"2025-05":3.5,"2025-06":-4.2,"2025-07":8.3,"2025-08":13.6,"2025-09":8.9,"2025-10":8.7,"2025-11":8.0,"2025-12":0.9,"2026-01":9.1,"2026-02":9.4,"2026-03":1.5,"2026-04":3.8,"2026-05":2.6,"2026-06":-0.2,"2026-07":12.3,"2026-08":4.7,"2026-09":0.2,"2026-10":2.2,"2026-11":0.5},"n":{"2024-01":5,"2024-02":6,"2024-03":8,"2024-04":10,"2024-05":11,"2024-06":11,"2024-07":7,"2024-08":8,"2024-09":10,"2024-10":11,"2024-11":4,"2025-01":4,"2025-03":5,"2025-04":5,"2025-05":10,"2025-06":4,"2025-07":13,"2025-08":10,"2025-09":8,"2025-10":11,"2025-11":8,"2025-12":4,"2026-01":5,"2026-02":8,"2026-03":9,"2026-04":4,"2026-05":8,"2026-06":4,"2026-07":4,"2026-08":7,"2026-09":4,"2026-10":3,"2026-11":5},"w":{"2024-01":3,"2024-02":2,"2024-03":2,"2024-04":6,"2024-05":6,"2024-06":5,"2024-07":4,"2024-08":5,"2024-09":1,"2024-10":4,"2024-11":1,"2025-01":4,"2025-03":2,"2025-04":1,"2025-05":5,"2025-06":0,"2025-07":7,"2025-08":7,"2025-09":5,"2025-10":6,"2025-11":6,"2025-12":2,"2026-01":4,"2026-02":5,"2026-03":4,"2026-04":2,"2026-05":4,"2026-06":1,"2026-07":4,"2026-08":4,"2026-09":3,"2026-10":2,"2026-11":2}},{"k":"FTSE aprem","lab":"FTSE après-midi (2R)","scale":6,"col":"#c084fc","m":{"2024-01":0.8,"2024-02":-0.7,"2024-03":-1.1,"2024-04":1.2,"2024-05":1.9,"2024-06":1.6,"2024-07":1.2,"2024-08":0.7,"2024-09":3.8,"2024-10":0.7,"2024-11":7.6,"2024-12":-1.1,"2025-02":-2.3,"2025-03":1.9,"2025-04":-3.4,"2025-05":3.0,"2025-06":1.6,"2025-07":3.6,"2025-08":1.4,"2025-09":-0.4,"2025-10":-1.8,"2025-11":1.9,"2026-01":5.6,"2026-03":-0.2,"2026-04":-3.3,"2026-05":-2.1,"2026-06":3.5,"2026-07":0.5,"2026-08":-3.3,"2026-09":4.9,"2026-10":-3.2,"2026-11":5.8},"n":{"2024-01":2,"2024-02":6,"2024-03":1,"2024-04":7,"2024-05":1,"2024-06":4,"2024-07":1,"2024-08":3,"2024-09":2,"2024-10":2,"2024-11":4,"2024-12":1,"2025-02":2,"2025-03":1,"2025-04":4,"2025-05":2,"2025-06":1,"2025-07":7,"2025-08":2,"2025-09":3,"2025-10":4,"2025-11":1,"2026-01":3,"2026-03":3,"2026-04":3,"2026-05":2,"2026-06":5,"2026-07":5,"2026-08":3,"2026-09":3,"2026-10":6,"2026-11":3},"w":{"2024-01":1,"2024-02":2,"2024-03":0,"2024-04":3,"2024-05":1,"2024-06":2,"2024-07":1,"2024-08":1,"2024-09":2,"2024-10":1,"2024-11":4,"2024-12":0,"2025-02":0,"2025-03":1,"2025-04":0,"2025-05":2,"2025-06":1,"2025-07":4,"2025-08":1,"2025-09":1,"2025-10":1,"2025-11":1,"2026-01":3,"2026-03":1,"2026-04":0,"2026-05":0,"2026-06":3,"2026-07":2,"2026-08":0,"2026-09":3,"2026-10":1,"2026-11":3}},{"k":"FTSE matin","lab":"FTSE matin (liquidité externe)","scale":8,"col":"#ff69b4","m":{"2024-01":0.9,"2024-02":2.5,"2024-03":10.0,"2024-04":-0.5,"2024-05":7.7,"2024-06":1.6,"2024-07":-3.6,"2024-08":-1.1,"2024-09":4.7,"2024-10":-0.5,"2024-11":-3.2,"2024-12":3.0,"2025-01":3.8,"2025-02":10.6,"2025-03":12.2,"2025-04":8.9,"2025-05":5.0,"2025-06":-1.6,"2025-07":5.4,"2025-08":-1.2,"2025-09":4.6,"2025-10":-2.1,"2025-11":-1.1,"2025-12":-2.2,"2026-01":2.7,"2026-02":0.6,"2026-03":0.6,"2026-04":12.0,"2026-05":-5.4,"2026-06":14.0,"2026-07":3.9,"2026-08":-3.1,"2026-09":1.5,"2026-10":-2.5,"2026-11":2.6},"n":{"2024-01":4,"2024-02":6,"2024-03":5,"2024-04":3,"2024-05":6,"2024-06":4,"2024-07":4,"2024-08":6,"2024-09":6,"2024-10":7,"2024-11":9,"2024-12":4,"2025-01":6,"2025-02":4,"2025-03":6,"2025-04":5,"2025-05":6,"2025-06":4,"2025-07":4,"2025-08":6,"2025-09":3,"2025-10":7,"2025-11":1,"2025-12":2,"2026-01":9,"2026-02":6,"2026-03":4,"2026-04":6,"2026-05":5,"2026-06":7,"2026-07":7,"2026-08":5,"2026-09":4,"2026-10":5,"2026-11":4},"w":{"2024-01":2,"2024-02":3,"2024-03":4,"2024-04":1,"2024-05":3,"2024-06":2,"2024-07":0,"2024-08":2,"2024-09":3,"2024-10":1,"2024-11":2,"2024-12":3,"2025-01":3,"2025-02":3,"2025-03":2,"2025-04":3,"2025-05":3,"2025-06":1,"2025-07":3,"2025-08":2,"2025-09":2,"2025-10":2,"2025-11":0,"2025-12":0,"2026-01":3,"2026-02":2,"2026-03":1,"2026-04":2,"2026-05":0,"2026-06":4,"2026-07":3,"2026-08":1,"2026-09":2,"2026-10":1,"2026-11":1}}]};
  const COLORS = { 'US100': '#3b82f6', 'SP500': '#f59e0b', 'OR': '#eab308', 'FTSE aprem': '#a855f7', 'FTSE matin': '#ec4899' };
  const YEARS = ['2024', '2025', '2026'];
  const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const ML = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const PLAN = { p1: 1.25, matin: 1.0 };   // plan choisi en phase 1 : 1,25 % par trade, FTSE matin 1 % (coefficient 0,8 de Desk Key)

  // arrondi « au plus proche, la moitié vers le haut » (56,5 → 57), virgule française
  const rnd = (v, d) => { const m = Math.pow(10, d); return Math.sign(v) * Math.floor(Math.abs(v) * m + 0.5 + 1e-9) / m; };
  const fr = (v, d, sign) => { const x = rnd(v, d); return (sign && x > 0 ? '+' : '') + (x === 0 ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−'); };
  const pct = (v, d) => fr(v, d == null ? 0 : d, false) + ' %';
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const nb = t => String(t).replace(/ %/g, '\u00a0%');   // « 1 % » ne se coupe pas en fin de ligne

  // case colorée : vert si positif, rouge si négatif, plus foncé quand c'est fort
  const shade = (v, scale) => { const a = Math.min(1, Math.abs(v) / scale); return (v >= 0 ? 'rgba(63,182,139,' : 'rgba(229,83,75,') + (0.1 + 0.55 * a).toFixed(2) + ')'; };
  const cell = (v, scale, txt) => v == null ? '<td class="na">–</td>' : `<td style="background:${shade(v, scale)}">${txt != null ? txt : fr(v, 1, true)}</td>`;

  // grille mois × année (une ligne par année, puis la moyenne des années)
  function grid(month, scale, unit) {
    const u = unit || '';
    let rows = '';
    for (const y of YEARS) {
      const vals = MONTHS.map(m => month[y + '-' + m]);
      const tot = vals.filter(v => v != null);
      rows += `<tr><th scope="row">${y}</th>${vals.map(v => cell(v, scale, v == null ? null : fr(v, 1, true) + u)).join('')}<td class="tot">${tot.length ? fr(tot.reduce((s, x) => s + x, 0), 0, true) + u : '–'}</td></tr>`;
    }
    const avg = MONTHS.map(m => { const xs = YEARS.map(y => month[y + '-' + m]).filter(v => v != null); return xs.length ? mean(xs) : null; });
    rows += `<tr class="avg"><th scope="row">Moyenne</th>${avg.map(v => cell(v, scale, v == null ? null : fr(v, 1, true) + u)).join('')}<td class="tot"></td></tr>`;
    return `<div class="tbl-wrap"><table class="hm"><thead><tr><th scope="col"></th>${ML.map(m => `<th scope="col">${m}</th>`).join('')}<th scope="col">Année</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function planCard() {
    const rec = D.risk[3][1].find(r => r[2] === 'choisi')[1], cur = D.risk[0][1].find(r => r[2] === 'avant')[1];
    const st = D.starts.find(s => s[3] === 'choisi');
    return `<div class="card c12 rk-plan">
      <h2>Le plan choisi</h2>
      <div class="rp-kpis">
        <div class="rp-k me"><small>Phase 1 (+10 %)</small><b>1,25&nbsp;%</b><em>par trade · FTSE matin 1&nbsp;%</em></div>
        <div class="rp-k own"><small>Phase 2 (+5 %)</small><b>1&nbsp;%</b><em>par trade, sur tous les actifs</em></div>
        <div class="rp-k me"><small>Réussite du challenge</small><b>${pct(rec[2])}</b><em>phase 1 ${pct(rec[0], 1)} · phase 2 ${pct(rec[1], 1)}</em></div>
        <div class="rp-k cash"><small>Délai médian</small><b>${rec[3]} séances</b><em>jusqu'au compte financé</em></div>
        <div class="rp-k cash"><small>Départs réels 2024 – 2026</small><b>${pct(st[2])}</b><em>avant : ${pct(D.starts[0][2])} (1,5&nbsp;% partout, sans FTSE matin)</em></div>
      </div>
      <h3>Dans Desk Key</h3>
      <div class="steps">
        <div class="step"><b>1</b><div>Phase 1 : <b>RISQUE = 1,25 % du capital de départ</b> sur chaque graphique (en montant : 1&nbsp;250&nbsp;$ pour un compte de 100&nbsp;000&nbsp;$). <small>Le graphique FTSE matin applique tout seul son coefficient × 0,8 : il risque 1&nbsp;%. Rien d'autre à régler.</small></div></div>
        <div class="step"><b>2</b><div>Phase 2 : <b>RISQUE = 1 %</b> partout (1&nbsp;000&nbsp;$ pour 100&nbsp;000&nbsp;$). <small>Sur le graphique FTSE matin, mettre « Coefficient de risque de ce graphique » à <b>1</b> : la simulation joue la phase 2 à 1&nbsp;% sur tous les actifs. Laissé à 0 (× 0,8), le FTSE matin risquerait 0,8&nbsp;%.</small></div></div>
        <div class="step"><b>3</b><div>Le reste ne change pas : 3R sur l'US100, le SP500 et l'or (feu rouge sur les indices, second trade sur l'or), 2R sur le FTSE de l'après-midi, liquidité externe sur le FTSE matin.</div></div>
      </div>
      <p class="hint">Avant ce plan : 1,5&nbsp;% partout sans le FTSE matin, ${pct(cur[2], 1)} de réussite en ${cur[3]} séances. Ajouter le FTSE matin à 1,5&nbsp;% ferait tomber la réussite à ${pct(D.risk[1][1][2][1][2], 1)} : c'est la taille du risque qui protège, pas des pauses.</p>
    </div>`;
  }

  function avisCard() {
    return `<div class="card c12">
      <h2>Mon avis</h2>
      <ol class="rk-list">
        <li><b>Le FTSE du matin ne se joue pas à 1,5 %.</b> Tout à 1,5 %, la réussite tombe à 76 % : trop de journées à 4 ou 5 trades. Avec lui, il faut baisser le risque, et c'est payant.</li>
        <li><b>Le plan choisi : phase 1 à 1,25 % (FTSE matin à 1 %), phase 2 à 1 %.</b> 92 % de réussite au tirage, 92 % sur les challenges réellement démarrés à chaque date, en 34 à 36 séances. Avant : 85 % en 36.</li>
        <li><b>Plus offensif, si besoin : phase 1 à 1,5 % (FTSE matin à 1 %), phase 2 à 1 %.</b> 88 à 90 % en 32 séances. La phase 2 ne demande que +5 % avec la même marge de 10 % : la jouer plus petit ne coûte presque rien en temps et sauve 2 à 4 challenges sur 100.</li>
        <li><b>L'hiver n'est plus un problème avec le FTSE du matin.</b> Avant, à 1,5 %, un challenge démarré entre janvier et avril réussissait une fois sur deux à deux fois sur trois. Avec le FTSE du matin et le plan choisi, 8 à 10 fois sur 10. Les départs les plus durs deviennent avril et septembre (7 sur 10).</li>
        <li><b>Chaque actif a son année, et c'est la force du compte.</b> 2024 : les indices. 2025 : l'or et le FTSE du matin, pendant que les indices calent. 2026 : tous. D'un mois à l'autre, les actifs ne vont presque jamais ensemble (corrélations entre −0,25 et +0,30).</li>
      </ol>
    </div>`;
  }

  function riskCard() {
    let body = '';
    for (const [g, items] of D.risk) {
      body += `<tr class="grp"><th colspan="5" scope="colgroup">${g}</th></tr>`;
      for (const [lab, s, cls] of items) {
        const tag = cls === 'choisi' ? ' <span class="tag bull">choisi</span>' : cls === 'avant' ? ' <span class="tag range">avant</span>' : '';
        body += `<tr class="${cls || ''}"><td>${nb(lab)}${tag}</td><td class="mono"><b>${pct(s[2], 1)}</b></td><td class="mono">${s[3]}<span class="rk-unit"> séances</span></td><td class="mono rk-ph">${pct(s[0], 1)}</td><td class="mono rk-ph">${pct(s[1], 1)}</td></tr>`;
      }
    }
    return `<div class="card c12">
      <h2>1. Le risque et la réussite du challenge</h2>
      <p class="hint" style="margin:0 0 8px">Challenge FTMO en deux phases : phase 1 +10 %, phase 2 +5 %, perte maximale 10 %, perte du jour 5 %. 20&nbsp;000 parcours faits de mois réels tirés au hasard. « Phase 2 » : réussite de la phase 2 une fois la phase 1 passée. Délai : séances jusqu'au compte financé.</p>
      <div class="tbl-wrap"><table class="rk-risk"><thead><tr><th scope="col">Risque par trade</th><th scope="col">Réussite</th><th scope="col">Délai médian</th><th scope="col" class="rk-ph">Phase 1</th><th scope="col" class="rk-ph">Phase 2</th></tr></thead><tbody>${body}</tbody></table></div>
      <p class="hint">Le risque « par actif » fait mieux que le même risque partout à 1,5 %, mais à peine mieux que 1,25 % partout. Ce qui compte, c'est surtout le risque total des jours chargés : le pire jour du compte réunit 4 pertes.</p>
    </div>`;
  }

  function startsCard() {
    const pc = v => { if (v == null) return '<td class="na">–</td>'; const d = v - 85, a = Math.min(1, Math.abs(d) / 20); return `<td style="background:${d >= 0 ? 'rgba(63,182,139,' : 'rgba(229,83,75,'}${(0.08 + 0.55 * a).toFixed(2)})">${v}</td>`; };
    const rows = D.starts.map(([lab, mo, tot, cls]) => `<tr class="${cls || ''}"><th scope="row">${nb(lab)}</th>${mo.map(pc).join('')}<td class="tot">${pct(tot)}</td></tr>`).join('');
    return `<div class="card c12">
      <h2>2. Selon le mois où vous démarrez</h2>
      <p class="hint" style="margin:0 0 8px">Ici, pas de tirage : un challenge démarré à chaque séance réelle de 2024 à 2026, joué sur les vraies séances qui suivent. Pourcentage de challenges réussis (phase 1 et phase 2). Vert au-dessus de 85 %, rouge en dessous.</p>
      <div class="tbl-wrap"><table class="hm rk-starts"><thead><tr><th scope="col">Challenge démarré en…</th>${ML.map(m => `<th scope="col">${m}</th>`).join('')}<th scope="col">Tous</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="hint">Environ 60 départs par mois, mais qui se chevauchent : un mois ne compte que 3 hivers, 3 printemps, etc. C'est une tendance, pas une certitude.</p>
    </div>`;
  }

  // le compte entier, en % du capital, au risque de la phase 1 (simple somme des R, sans les limites FTMO)
  function accountCard() {
    const m = {};
    for (const a of D.assets) {
      const w = a.k === 'FTSE matin' ? PLAN.matin : PLAN.p1;
      for (const [k, v] of Object.entries(a.m)) m[k] = (m[k] || 0) + v * w;
    }
    return `<div class="card c12">
      <h2>3. Le compte, mois par mois</h2>
      <p class="hint" style="margin:0 0 8px">Les cinq graphiques ensemble, en % du capital, au risque de la phase 1 (1,25 % par trade, FTSE matin 1 %). Simple somme des trades du mois, risque fixe sur le capital de départ, sans les arrêts du challenge : un mois à +10 % atteint à lui seul l'objectif de la phase 1.</p>
      ${grid(m, 12, ' %')}
    </div>`;
  }

  function assetsCard() {
    const figs = D.assets.map(a => {
      const sub = YEARS.map(y => {
        let n = 0, w = 0;
        for (const [k, v] of Object.entries(a.n)) if (k.slice(0, 4) === y) n += v;
        for (const [k, v] of Object.entries(a.w)) if (k.slice(0, 4) === y) w += v;
        return `${y} : ${n} trades, ${n ? Math.round(100 * w / n) : 0} % gagnants`;
      }).join(' · ');
      return `<figure class="rk-heat"><figcaption><span class="dotc" style="background:${COLORS[a.k] || 'var(--accent)'}"></span><b>${a.lab}</b><small>${sub}</small></figcaption>${grid(a.m, a.scale)}</figure>`;
    }).join('');
    return `<div class="card c12">
      <h2>4. Actif par actif, mois par mois</h2>
      <p class="hint" style="margin:0 0 4px">R du mois frais déduits, chaque actif à son objectif. « – » : aucun trade ce mois-là (feu rouge, pas de setup, ou décembre 2026 pas encore joué).</p>
      ${figs}
    </div>`;
  }

  function notesCard() {
    return `<div class="card c12">
      <h2>5. Ce que je remarque</h2>
      <ul class="rk-list">
        <li><b>Les cinq setups ont presque le même rendement par trade</b> : de +0,43 à +0,50 R, sauf le FTSE de l'après-midi (+0,32 R). Aucun n'est un « petit » actif : ils diffèrent par la fréquence et le taux de gagnants (39 % pour le FTSE du matin, 51 % pour l'or).</li>
        <li><b>2025 est l'année des indices faibles</b> : US100 +7 R, SP500 −2 R, FTSE après-midi +6 R. Ce sont l'or (+46 R) et le FTSE du matin (+42 R) qui la portent. Sans eux, 2025 serait une année à +11 R.</li>
        <li><b>Octobre est faible sur le compte les trois années</b> : le FTSE du matin y perd chaque année, l'US100 et le FTSE de l'après-midi deux fois sur trois ; l'or sauve 2025. Trois octobres, c'est peu pour une règle, mais c'est un mois à aborder sans précipitation.</li>
        <li><b>Les séries de pertes ne s'annoncent pas.</b> Sur le FTSE comme sur l'or, une perte n'en appelle pas une autre. La protection passe par la taille du risque, pas par des pauses.</li>
        <li><b>Limites :</b> 3 ans de backtest, des règles en partie réglées sur ces mêmes données (surtout la cassure nette du FTSE du matin), et des frais estimés. En réel, attendez-vous à moins bien : c'est une raison de plus pour ne pas jouer 1,5 % partout.</li>
      </ul>
      <p class="hint">Étude du 2 décembre 2026, backtest du 2 janvier 2024 au 25 novembre 2026. Détails : <a href="docs/backtests.md">backtests, sections 4 septuagies et 4 unseptuagies</a>.</p>
    </div>`;
  }

  let done = false;
  function show() {
    const el = document.getElementById('risqueBody');
    if (!el || done || !D) return;
    el.innerHTML = nb(planCard() + avisCard() + riskCard() + startsCard() + accountCard() + assetsCard() + notesCard());
    done = true;
  }
  window.DeskRisque = { show };
})();
