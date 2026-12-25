# Méthode multi-unités de temps (or) : théorie, version 1

Statut : **théorie validée par l'utilisateur (« franchement c'est ça », 24/12/2026), exemples visuels à juger**. Ordre décidé avec l'utilisateur : théorie, puis exemples visuels, puis backtest. Schéma : `mt5/tests/methode_fibo/theorie.py`. Le robot or n'est pas concerné.

## Demandé par l'utilisateur
- Analyse H4 / H1 / M15, prise de position en petite unité de temps, plus d'une opportunité par jour en moyenne.
- Trendlines, supports et résistances en **zones** plutôt qu'en lignes strictes, Fibonacci, price action.
- Dans une tendance H4 / H1, observer la micro-tendance M5 / M1 : cassure par sa trendline + CHoCH, sur un rebond (trendline principale H4 / H1, EMA, gros support ou résistance).
- Continuation : cassure d'un niveau H4 / H1 ; le retour dessus est une micro-tendance en petite unité de temps, même déclencheur.
- Entrée à tester : 50 % du Fibonacci, souvent sur un breaker block.

## Lecture proposée
1. Tendance H4 / H1. 2. Retour sur une zone : cas A, rebond dans la tendance ; cas B, retour sur un niveau cassé. 3. Micro-tendance contraire en M5 / M1. 4. Cassure de sa ligne + CHoCH. 5. Entrée à 50 % du mouvement du CHoCH, stop derrière le 0 %, TP1 à 161,8 %.

## Précisions de l'utilisateur (24/12/2026)
- Un rebond simple sur la trendline H4 / H1 suffit pour prendre position ; il y a souvent une confluence avec un support ou une résistance.
- **Cas C, le rejet** : vente possible sur une zone de résistance même en tendance haussière longue, quand la micro-tendance haussière est cassée ; puis achat au retour sur la grande trendline. Sur une résistance touchée deux fois : deux ventes, puis achat sur le pullback de la cassure.
- Entrée à comparer en backtest : pile à 50 %, bougie englobante, rejet avec mèche, morning star / evening star.
- CHoCH en M1 ou en M5 : à comparer en backtest.
- **Pas de position gardée la nuit.** Sessions de Londres et de New York.
- Niveaux de session (Asie, Londres, New York) : sortie ou zone à surveiller ; utilité pour le robot à vérifier.

## Détecteur v2 (`det.py`, exemples `exemples.py`)
- Zone : pivots de 6 bougies, H4 sur 60 jours ou H1 sur 20 jours, demi-largeur 0,3 ATR H1. **Abandonnée dès qu'une clôture H1 la traverse**, sauf si elle change de rôle (résistance cassée devenue support).
- Grande trendline : deux creux confirmés de plus en plus hauts, H1 (pivots de 6) ou H4 (pivots de 3), jamais cassée en clôture ; suffit seule si la tendance H1 n'est pas contraire.
- Tendance H1 : deux derniers sommets et creux confirmés tous montants, ou tous descendants.
- Micro-tendance M5 d'au moins 1,2 ATR H1 vers la zone (creux = plus bas de la dernière heure, doubles rejets admis), cassée par une clôture au-delà de sa ligne **et** du dernier sommet (CHoCH), puis retour à 50 % ; entrées de 8:00 à 20:00.
- Du 01/03 au 27/11/2026 : 94 setups en 194 jours (A 32, B 15, C 47), soit environ un tous les deux jours sur l'or, en M5 seulement. Version 1 : 182, mais 65 reposaient sur une zone déjà cassée. Pas d'anticipation : 16 setups sur 16 identiques avec les données coupées à l'entrée.
- Pas encore exclu : jours de NFP (l'exemple 5, le 07/08/2026, en est un).
- Exemples jugés le 24/12 : oui pour 1 à 7, non pour 8 et 9. Backtest ensuite : aucun avantage mesurable, voir [backtests.md](backtests.md).

## Test de l'œil (24/12/2026, plan fixé avant les réponses)
- 40 setups M5 tirés au sort (graine 2412) parmi 290, de juin 2024 à novembre 2026, sans jour CPI / NFP / Fed, sans les 9 exemples déjà vus, espacés d'au moins 4 jours. Page privée : Daily, H4, H1, M15, M5, tout coupé à l'entrée, date cachée, réponses dans l'ordre du temps. Script `oeil.py`.
- Les résultats sont dans `mt5/tests/methode_fibo/oeil/oeil_resultats.csv` : **à ne pas ouvrir avant la fin des réponses**.
- Mesure principale : R moyen des oui moins R moyen des non, objectif 161,8 %, première réponse donnée (`v1`), test par permutation. Secondaire : 3R et niveau de session. Les raisons des non servent à trouver des idées, pas à conclure.
- Limite : avec 40 exemples, seul un gros écart (environ 1 R) est visible. Un résultat positif devra être confirmé sur une nouvelle série.

### Résultat (25/12/2026, 40 réponses, `oeil/reponses.csv`, `oeil/analyse.py`)
| Objectif | 25 oui | 15 non | Écart | Hasard (permutation) |
|---|---|---|---|---|
| **161,8 % (mesure principale)** | −0,01 R par trade | −0,50 R par trade | **+0,49 R** (−0,28 à +1,27) | 11 % |
| 3R | −0,10 | −0,37 | +0,27 | 29 % |
| Niveau de session | +0,12 | −0,38 | +0,50 | 15 % |

- **Non concluant, mais dans le bon sens** : les refus évitent des pertes (3 gagnants sur 15, −7,5 R), les trades gardés restent à zéro (10 gagnants sur 25, −0,1 R).
- Piste vue après coup, à ne pas prendre pour un résultat : 9 ventes refusées (« c'est de l'achat ici »), 8 perdantes, −7,3 R ; 6 achats refusés, −0,2 R.
- Biais signalé par l'utilisateur : le M5 a été jugé comme si c'était du M1. Réponses reçues par copier-coller (enregistrement en ligne en échec) : c'est la réponse finale, pas forcément la première (`v1`).
- Pour confirmer un écart de 0,5 R il faudrait environ 175 exemples. Proposé à la place : un replay en M1 où l'utilisateur choisit le sens, l'entrée et le stop.

## Méthode v3 : règles tirées des 40 réponses (plan écrit le 25/12/2026 avant tout calcul de gain hors des 40)
L'utilisateur ne veut plus d'exercice : la stratégie se déduit de ses mots, avec un objectif de 3-4 R selon les liquidités, sinon 3 ou 4 R ou une extension du Fibonacci.
Réglage fait **sur ses oui / non**, jamais sur les gains.
1. Setup inchangé : zone ou trendline H4 / H1, micro-tendance contraire, cassure de la micro-ligne + CHoCH, entrée à 50 %, stop 0,50 $ derrière le 0 %. 8:00-20:00, fermeture 22:00. Jours CPI / NFP / Fed exclus.
2. **Pas trop étendu** (« trop premium », « hyper extension », « c'est de l'achat ici ») : place dans le grand Fibonacci H4 (120 bougies). Achat refusé au-dessus de 87 % ; vente refusée dans les 30 % du bas.
3. **Pas de couteau qui tombe** (« le plus bas peut être pris par une mèche ») : refus si H4, H1 et M15 sont tous contraires (structure lue sur les clôtures) et qu'aucune liquidité n'a été prise par le creux.
Accord avec ses réponses : 34 sur 40 (10 non sur 15, 24 oui sur 25). Réglé sur ces 40, donc flatteur.
4. Objectif **principal** : première liquidité intacte (session, veille, sommets / creux H1 et H4) à au moins 3 R ; si elle est à plus de 4,5 R : 4 R ; s'il n'y en a pas : 3 R. Secondaires : 161,8 (2,2 R), 3 R, 4 R, 261,8 (4,2 R), liquidité sans plafond.
5. Mesure principale : déclencheur **M1** (ce qu'il dit faire), tous les trades hors des 40, un à la fois, R net moyen, intervalle par semaines. Secondaire : M5. Comparaisons : trades refusés par les règles, entrées au hasard.

### Résultat v3 (25/12/2026, `mt5/tests/methode_fibo/v3/`)
Janvier 2024 au 27/11/2026, frais 0,35 $, un trade à la fois, R net par trade.

| Version | Trades | Gagnants | R par trade | Intervalle 95 % | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|
| **v3, M1 (mesure principale)** | 236 | 32 % | −0,07 | −0,25 à +0,13 | −18,8 | +2,7 | +0,3 |
| v3, M5 | 193 | 32 % | −0,10 | −0,30 à +0,11 | −20,4 | −4,1 | +5,6 |
| Recodée à l'aveugle 1, liquidité d'abord | 260 | 26 % | −0,11 | −0,34 à +0,11 | −15,1 | −23,9 | +9,5 |
| Recodée à l'aveugle 2, tendance et premium d'abord | 210 | 20 % | −0,21 | −0,49 à +0,14 | −6,5 | −21,8 | −16,4 |

- **Objectifs (v3, M1)** : 161,8 −0,07 ; 3R −0,08 ; 4R −0,05 ; 261,8 −0,06 ; liquidité sans plafond −0,05. Changer d'objectif ne change rien de mesurable. Avec une entrée à 50 %, 161,8 = 2,2 R, 200 % = 3 R, 261,8 = 4,2 R.
- 10 % seulement des trades atteignent l'objectif, 58 % touchent le stop, 32 % sont fermés à 22:00.
- **Hasard** : entrées au hasard (même sens, heure, stop, objectif) −0,04 R ; 59 %, 59 % et 77 % des tirages font aussi bien ou mieux que les trois versions.
- Les trades refusés par les règles font +0,07 R (117 trades) : le tri déduit des 40 réponses ne tient pas hors de ces 40.
- Contrôle indépendant : 254 trades rejoués à l'identique, aucune anticipation sur 60 + 60 + 80 setups, aucune erreur qui change la conclusion.
- Limites : ne juge pas les choix faits à l'œil ; un petit avantage (moins de 0,13 R par trade) n'est pas exclu.
- **Décision proposée : arrêter de coder cette méthode.** Seule preuve encore utile : l'historique de ses vrais trades manuels sur l'or (5 seulement dans la base au 25/12).

## Encore ouvert
- EMA : période non précisée, pas utilisée. Breaker block : à noter, pas obligatoire. Objectif après 161,8 % : liquidité ou niveau de session, sortie avant la nuit.
