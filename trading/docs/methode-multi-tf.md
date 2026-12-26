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

## Premium / discount en H1, RR de 1 (plan écrit le 25/12/2026 avant tout calcul)
Demande : vendre en premium, acheter en discount (H1), avec les règles déjà données ; d'abord le win rate à RR 1, ensuite la rentabilité.
- Setups : même détecteur (micro-tendance, CHoCH, 50 %, stop derrière le 0 %), en M1 et M5, avec ou sans zone / trendline (pour mesurer ce que chaque élément ajoute). 8:00-20:00, fermeture 22:00, jours CPI / NFP / Fed exclus.
- Range H1, définition principale : entre le dernier sommet et le dernier creux H1 confirmés (pivots de 6 bougies), étendu aux extrêmes atteints depuis. Seconde définition : plus haut / plus bas des 120 dernières bougies H1. Équilibre = 50 %.
- Mesure principale : win rate à RR 1 (or, M1, setups avec zone ou trendline), bon côté contre mauvais côté du 50 %.
- Recherche du win rate le plus haut : seulement sur l'or 2024-2025. Confirmation : or 2026, puis US100, SP500, DAX, FTSE, EUR/USD, GBP/USD (2024-2026), sans rien changer.
- Confluences de l'utilisateur comptées une par une : tendance H4, zone, trendline, liquidité prise, bon côté du range H1. Attendu si l'idée est bonne : le win rate monte avec le nombre de confluences.
- Seuil de rentabilité à RR 1 : 50 % + frais / 2R, soit environ 52 à 54 %.

### Résultat premium / discount H1, RR 1 (25/12/2026, `mt5/tests/methode_fibo/premium_h1/`)
Janvier 2024 au 27/11/2026, frais compris, setups avec zone ou trendline. Seuil réel : environ 53,5 %.

| Win rate à RR 1 | Bon côté du range H1 | Mauvais côté |
|---|---|---|
| Or M1 (mesure principale) | 47,1 % (223 trades, −0,12 R) | 51,4 % (142, −0,03 R) |
| Or M5 | 43,2 % (192) | 52,2 % (113) |
| 6 autres actifs M1 | 49,7 % (1 525) | 48,5 % (1 003) |
| Entrées recodées à l'aveugle 1 | 55,0 % (140, +0,02 R) | 43,8 % (130) |
| Entrées recodées à l'aveugle 2 | 48,5 % (410, −0,12 R) | 51,4 % (317) |

- Écart or M1 : −4,4 points (−14,7 à +5,6). Les cinq mesures se contredisent : **aucun effet démontré**, ni bon ni mauvais.
- Par actif, bon côté, M1 : FTSE 53,4 %, EUR/USD 52,4 %, US100 52,2 %, or 47,1 %, GBP/USD 47,0 %, DAX 46,7 %, SP500 44,9 %. L'or n'est pas le meilleur.
- Le win rate ne monte pas avec le nombre de confluences (or M1 : 51, 52, 47, 46, 42 % pour 0 à 4 confluences).
- Environ 1 900 combinaisons de 1 à 3 conditions sur l'or 2024-2025 : meilleure 65 %, or le hasard seul donne 65 % en moyenne. Elle tombe à 51 % sur les autres actifs.
- Entrées très étendues (à l'inverse de la demande) : 59,6 % sur l'or M1, trouvé après coup ; 50 % sur les 6 autres actifs, 48,8 % et 56,2 % avec les entrées recodées. Non confirmé.
- Avec un RR plus grand, le bon côté reste perdant : 1,5 R −0,12 ; 2 R −0,16 ; 3 R −0,17 R par trade.
- Contrôles : 180 setups sur 180 identiques avec les données coupées à l'entrée, recalcul indépendant identique.
- **Décision proposée** : ne plus ajouter de filtre à cette entrée ; essayer plutôt l'idée premium / discount sur la règle or actuelle, qui gagne déjà.

### Zone ET trendline ensemble, RR 1 (25/12/2026, demande de l'utilisateur, `premium_h1/zt.py`)
| M1, win rate à RR 1 | Zone + trendline | + bon côté du H1 | Zone seule | Trendline seule | Ni l'une ni l'autre |
|---|---|---|---|---|---|
| Or | 45 % (40) | 47 % (36) | 48 % (248) | 57 % (89) | 50 % (1 102) |
| 6 autres actifs | 50 % (264) | 52 % (223) | 50 % (1 766) | 48 % (597) | 49 % (6 669) |

- 7 actifs ensemble : M1 49 % (304 trades, −0,09 R), M5 44 % (252, −0,18 R). À 2 R : −0,02 et −0,22 R ; à 3 R : −0,13 et −0,32 R.
- Bon côté du H1 et tendance H4 en plus : 54 % (106 trades, −0,02 R) en M1, mais 40 % (77) en M5.
- US100 M1 67 % (36 trades, +0,31 R), M5 58 % (31) ; mais SP500 38 % et 27 %. Meilleur de sept actifs sur 36 trades : le hasard suffit (environ une chance sur cinq).
- Conclusion : la double confluence rend les trades 7 fois plus rares sans les rendre meilleurs.

## Cassure de zone + trendline courte (plan écrit le 25/12/2026 avant tout calcul)
Demande : « uniquement les cassures de zone et la prise de position avec les trendlines courtes, pas les trendlines longues ». Aucun autre filtre.
- Zone : pivots de 6 bougies, H4 (60 jours) ou H1 (20 jours), demi-largeur 0,3 ATR H1. Cassée par une clôture H1 au-delà.
- **Retour (principal)** : après la cassure, le prix s'éloigne d'au moins 1 ATR puis revient sur la zone dans les 5 jours, sans clôture H1 de l'autre côté. Trois retours au plus.
- Trendline courte : ligne du repli, du dernier sommet (8 h au plus) par les sommets suivants, en M1 ou M5.
- Entrée principale : ouverture qui suit la clôture au-delà de la trendline courte. Secondaires : même chose avec CHoCH ; CHoCH puis retour à 50 %. Stop 0,50 $ derrière le creux.
- **Cassure directe (secondaire)** : première clôture M5 au-delà de la zone, trendline courte aussi cassée, stop derrière le dernier creux M5.
- 8:00-20:00, fermeture 22:00, sans jours CPI / NFP / Fed, un trade à la fois, frais compris. RR 1 d'abord, puis 1,5 / 2 / 3.
- Mesure principale : or, M1, retour, entrée à la cassure de la trendline courte, RR 1. Puis les 6 autres actifs sans rien changer. Témoin : les mêmes zones décalées de 1,5 ATR.

### Résultat cassure de zone + trendline courte (25/12/2026, `mt5/tests/methode_fibo/cassure_zone/`)
2024 au 27/11/2026, frais compris. Seuil à RR 1 : 52 à 54 %.

| Win rate à RR 1 | Or | Or, zones décalées | 6 autres actifs |
|---|---|---|---|
| **Retour, trendline courte M1 (principal)** | **50,2 %** (327, −0,06 R) | 54,2 % (310) | 49,9 % (2 198, −0,09 R) |
| Retour, trendline courte M5 | 50,6 % (265) | 53,1 % | 50,0 % (1 635) |
| Retour, trendline + CHoCH M5 | 56,1 % (196, +0,10 R) | 53,8 % | 50,5 % (1 058) |
| Retour, CHoCH puis 50 % M1 | 50,2 % (265) | 51,7 % | 49,7 % (1 853) |
| Retour, CHoCH puis 50 % M5 | 55,1 % (136) | 55,3 % | 47,6 % (906) |
| Cassure directe + trendline courte M5 | 52,6 % (116) | 51,6 % | 49,3 % (613) |

- Principal sur l'or à 1,5 / 2 / 3 R : −0,02 / −0,01 / +0,04 R par trade ; six autres actifs : −0,09 / −0,08 / −0,10 R.
- Les vraies zones cassées ne font pas mieux que les mêmes zones décalées au hasard de 1,5 ATR.
- Trendline + CHoCH M5 sur l'or : positif chaque année et à chaque objectif (+0,17 R à 1,5 R et à 3 R), mais les zones décalées donnent la même chose (+0,14 et +0,23 R) et les six autres actifs −0,03 et −0,05 R. Non retenu.
- Cassure directe à 3 R sur US100, SP500 et DAX : +0,32 / +0,19 / +0,30 R sur 84 à 107 trades chacun, trouvé après coup, intervalles qui touchent zéro. Non retenu.
- Durée de la trendline (retour, M1, RR 1 ; découpage fait après coup, la moitié des lignes dépassant 1 h 45) : or 42 % à 30 min au plus (55 trades), 47 % à 1 h au plus (116, −0,16 R), 52 % au-delà de 2 h (143, +0,02 R) ; six autres actifs 47 %, 49 % et 51 %. Plus la ligne est courte, moins c'est bon ; la ligne très courte a aussi un stop plus serré, donc des frais plus lourds.
- Contrôles : 8 coupures des données de l'or, setups identiques. Une première version de la cassure directe utilisait la clôture H1 suivante (futur) : corrigée. Trendlines déjà cassées une première fois (186 sur 2 682) : les retirer ne change rien (or 50,2 %).

## Liquidité prise, cassure, retour à 50 % (25/12/2026)
Règle tirée de captures SP500 annotées, codée sans contexte puis avec. Plan écrit avant les résultats : `trading/mt5/tests/methode_fibo/liquidite_bms/PLAN.md`.
1. Sommet ou creux M1 visible (30 min à 12 h) pris par une mèche. 2. Clôture au-delà du dernier creux ou sommet (BMS / CHoCH), en M1 ou M3. 3. Ordre à 50 % de la jambe, stop derrière l'extrême, RR 1.
2024 au 27/11/2026, session de New York (15 h 30 - 20 h), CPI / NFP / Fed exclus, frais déduits, une position à la fois.

| M1, RR 1 | Trades | Gagnants | Seuil | R par trade | Témoin sans liquidité |
|---|---|---|---|---|---|
| SP500 | 718 | 47,8 % | 54 % | -0,12 | 48,6 % |
| US100 | 834 | 47,6 % | 52 % | -0,09 | 47,6 % |
| Or | 695 | 50,5 % | 53 % | -0,04 | 48,0 % |
| 4 autres | 2 529 | 49,7 % | 54 % | -0,08 | 49,1 % |

- M3, Londres, 2R, 3R : pas mieux. Trendline M15 aux touches espacées d'au moins 6 h : SP500 44,5 % (173), or 52,5 % (204). Niveau veille / semaine / mois / Asie : SP500 45,1 % (195), or 49,7 % (183).
- Seule piste : or, dans le sens de la structure H1, retracement 38-100 % : 59,5 % (121 trades, intervalle 51-68, +0,16 R), 59 / 60 / 60 % en 2024 / 2025 / 2026. Mais une ligne parmi des dizaines, le témoin fait 53,3 % et les 6 autres actifs 49,6 % (816). Rien n'est retenu sans données neuves (or avant fin 2023).
- Du 31/08 au 17/09/2026, la même mécanique fait 61 % sur le SP500 (18 trades), contre 48 % sur 3 ans : période favorable, échantillon trop court pour juger.
- Contrôle : données coupées à trois dates sur le SP500, aucun signal manquant ni en trop.

### Sans trendline : prix en tendance et zones H4 / H1 (25/12/2026)
Détecteur réglé uniquement sur le nombre de trades du journal retrouvés (9 sur 16 au lieu de 5), ces trois semaines retirées de la mesure. Tendance = régression des clôtures H1 sur 5 jours, R2 >= 0,4. New York, M1, RR 1, frais déduits.

| Gagnants (trades) | Tout | Zone H4 / H1 | Dans la tendance | Contre | Zone + tendance | Seuil |
|---|---|---|---|---|---|---|
| SP500 | 46,7 % (1 621) | 46,3 % (1 157) | 48,0 % (535) | 44,5 % (539) | 47,9 % (332) | 54 % |
| US100 | 48,1 % (1 883) | 47,2 % (1 320) | 51,3 % (602) | 44,8 % (674) | 49,3 % (381) | 52 % |
| Or | 51,1 % (1 432) | 49,3 % (1 005) | 55,1 % (481) | 50,6 % (516) | 51,4 % (288) | 53 % |
| 7 actifs | 48,9 % (10 144) | 48,6 % (7 580) | 51,3 % (3 367) | 47,1 % (3 446) | 50,3 % (2 246) | 54 % |

- La tendance aide sur les 7 actifs réunis (+4 points face au contre-tendance), pas assez pour payer les frais. La zone n'aide pas. 60 % jamais atteint, ni en M3, ni à Londres.
- La piste or ci-dessus (59,5 %, 121 trades) tombe à 53,8 % (275) avec ce détecteur : abandonnée. Or dans la tendance : 55,1 %, +0,05 R, trop faible pour être retenu.
- SP500 du 31/08 au 17/09/2026 : 59,5 % (42 signaux) sans aucun tri. Sur 3 ans, 8 % des fenêtres de 18 jours font 60 % ou plus, 27 % font 40 % ou moins.

### Or dans la tendance : 1R, 2R, 3R par année (25/12/2026)
Même règle, sans zone (`or_tend.py`). Total en R, frais déduits, 2026 arrêté au 27 novembre.

| Objectif | 2024 | 2025 | 2026 | 3 ans | R par trade | Baisse maximale |
|---|---|---|---|---|---|---|
| 1R | +9,3 | +1,2 | +8,8 | +19,3 (493 trades) | +0,04 | 15,2 R |
| 2R | -2,2 | +10,3 | +22,0 | +30,1 (441) | +0,07 | 17,1 R |
| 3R | +1,9 | +6,6 | +33,2 | +41,7 (429) | +0,10 | 21,7 R |

- Novembre 2026 fait à lui seul la moitié du gain à 3R (+21,7 R). 16 mois négatifs sur 35. Intervalle du gain par trade à 3R : -0,06 à +0,25, donc le hasard n'est pas exclu.
- Trop de baisse pour un compte FTMO à 1,25 % (limite 10 %, soit 8 R). La règle or de Desk Key reste très au-dessus (+0,43 R par trade).

### Filtres sur l'or dans la tendance (25/12/2026)
Sessions, origine du niveau, jour, sens, stop, mèche, vitesse, rang du signal (`filtres.py`, `filtres2.py`). Choix sur 01/2024 - 06/2025, vérification sur 07/2025 - 11/2026.

| Or, dans la tendance | Trades | Gagnants à 1R | 1R | 2R | 3R | Baisse maximale à 3R |
|---|---|---|---|---|---|---|
| Asie 0 h - 8 h | 811 | 47,8 % | -94,5 R | | +5,7 R | |
| Londres 8 h - 12 h | 433 | 49,2 % | -38,2 R | | -30,4 R | |
| 12 h - 15 h 30 | 502 | 48,8 % | -47,9 R | | -60,5 R | |
| New York 15 h 30 - 20 h | 493 | 54,8 % | +19,3 R | +30,1 R | +41,7 R | 21,7 R |
| New York 15 h 30 - 16 h 30 | 173 | 59,0 % | +23,4 R | +18,3 R | +27,3 R | 9,3 R |
| Premier signal du jour, New York | 310 | 58,4 % | +39,3 R | +44,0 R | +64,6 R | 12,4 R |
| Premier signal, 15 h 30 - 16 h 30 | 157 | 60,5 % | +26,8 R | +22,3 R | +34,3 R | 8,2 R |

- Positif dans les deux moitiés, mais 23 filtres tirés au hasard font aussi bien ou mieux dans 44 % des cas (première heure) et 85 % (premier signal). Pas d'effet net sur les 6 autres actifs. À suivre en direct, pas à automatiser.

### Liquidité interne vers externe, imbalance, retour non direct (25/12/2026)
Règles de l'utilisateur : le CHoCH crée une imbalance ; le retour à 50 % n'est pas direct, il forme puis prend un petit sommet ; objectif = 1re, 2e liquidité ou liquidité externe (Asie, Londres, veille, semaine). Or, tendance 5 jours, New York (`ext.py`, `res5.py`, `croise.py`). Total sur 3 ans en R, gagnants entre parenthèses.

| Règle | Trades | 1R | 2R | 3R | 1re liquidité | 2e liquidité | Externe |
|---|---|---|---|---|---|---|---|
| New York 15 h 30 - 20 h | 493 | +19,3 (55 %) | +30,1 (42 %) | +41,7 (39 %) | +6,2 (41 %) | -5,4 (36 %) | +17,9 (40 %) |
| Les 3 règles | 194 | +16,3 (57 %) | +22,5 (46 %) | +30,9 (43 %) | +7,9 (45 %) | +5,4 (39 %) | +27,1 (46 %) |
| Premier signal du jour | 310 | +39,3 (58 %) | +44,0 (44 %) | +64,6 (41 %) | +33,8 (44 %) | +14,4 (37 %) | +36,4 (42 %) |
| Premier signal, 15 h 30 - 16 h 30 | 157 | +26,8 (61 %) | +22,3 (43 %) | +34,3 (39 %) | +18,4 (45 %) | +0,7 (35 %) | +19,7 (42 %) |
| Premier signal + imbalance + non direct | 149 | +25,5 (59 %) | +35,2 (48 %) | +46,8 (47 %) | +29,2 (50 %) | +18,6 (41 %) | +36,6 (48 %) |

- Retour non direct contre direct : +0,10 contre -0,04 R par trade à 1R, +0,21 contre -0,01 R à 3R. Imbalance : peu d'effet seule (déjà présente dans environ 80 % des signaux).
- Premier signal + imbalance + non direct à 3R : +4,1 / +12,2 / +30,6 R en 2024 / 2025 / 2026, baisse maximale 7,1 R, positif dans les deux moitiés. Un tirage au hasard de même taille fait mieux dans 1,4 % des cas, mais plusieurs dizaines de combinaisons ont été essayées et l'effet est nul sur les 6 autres actifs (759 trades, +0,01 R). Meilleure candidate pour l'alerte, pas pour un ordre automatique.
- La liquidité externe fait mieux que la 1re et la 2e, à peu près comme un 3R fixe.

### Meilleure règle par horaire de la session américaine (25/12/2026)
Or, tendance 5 jours, premier signal de l'horaire + imbalance + retour non direct (`us.py`, `us2.py`). Heures de Paris, frais déduits.

| Horaire | Trades | 1R : 2024 / 2025 / 2026 | 1R total | 3R total | Baisse 1R / 3R |
|---|---|---|---|---|---|
| 14 h 30 - 15 h 30 | 55 | 67 / 57 / 76 % | 65,5 %, +14,0 R | +20,3 R | 4,2 / 12,7 R |
| 15 h 30 - 16 h 30 | 70 | 67 / 50 / 71 % | 61,4 %, +15,0 R | +23,9 R | 4,0 / 5,4 R |
| 16 h 30 - 18 h | 65 | 55 / 52 / 56 % | 53,8 %, +3,7 R | +2,2 R | 6,3 / 10,1 R |
| 18 h - 20 h | 86 | 67 / 47 / 66 % | 58,1 %, +5,9 R | +15,7 R | 6,0 / 14,0 R |
| 15 h 30 - 20 h | 149 | 61 / 50 / 71 % | 59,1 %, +25,5 R | +46,8 R | 4,4 / 7,1 R |
| **14 h 30 - 20 h** | 150 | 65 / 51 / 78 % | **63,3 %, +37,9 R** | **+53,2 R** | 3,7 / 8,3 R |

- Début entre 14 h 15 et 15 h 30, fin entre 18 h et 21 h : 58 à 64 % partout, donc pas un réglage isolé. Frais doublés : encore +30 R à 1R et +46 R à 3R. Intervalle du taux à 1R : 56 à 70 %.
- Réserves : 2025 à 51 % (+1,5 R), aucun effet sur les 6 autres actifs (51 %, -0,03 R), nombreuses combinaisons essayées sur les mêmes données. Règle à figer puis à passer sur l'or d'avant novembre 2023.

### 1R avec plus de risque ou 3R (25/12/2026)
Règle or 14 h 30 - 20 h (150 trades, 4,3 par mois). `risque.py` : 10 000 années simulées par tirage de semaines, compte perdu à -10 % du capital de départ, profits retirés toutes les 4 semaines. « Moitié » = gain moyen par trade divisé par deux. Gains bruts, avant partage FTMO.

| Réglage | Historique 3 ans, baisse | Comptes perdus en 12 mois | Gain médian | Moitié : perdus | Moitié : gain |
|---|---|---|---|---|---|
| 1R, 1,25 % | +59 %, 4,6 % | 1 % | 17 % | 10 % | 10 % |
| 1R, 1,5 % | +74 %, 5,5 % | 4 % | 20 % | 16 % | 11 % |
| 1R, 2 % | +108 %, 7,3 % | 12 % | 27 % | 35 % | 15 % |
| 1R, 2,5 % | +147 %, 9,0 % | 24 % | 33 % | 52 % | 17 % |
| 3R, 1,25 % | +89 %, 9,9 % | 16 % | 23 % | 36 % | 13 % |
| 3R, 1,5 % | +113 %, 11,8 % | 27 % | 27 % | 50 % | 15 % |

- À danger égal, 1R fait mieux que 3R. Plus de signaux ne compense pas : retour non direct sans « premier signal » = 9 par mois, 59 % à 1R, mais +0,13 R par trade au lieu de +0,25 R.
- Conseil : 1R à 1,5 % ; 2 % seulement après confirmation en direct ; 2,5 % trop près de la limite (4 pertes de suite, déjà vues, font 10 %).

### Réussite du challenge FTMO, année par année et mois par mois (25/12/2026)
`challenge.py`, `challenge_img.py` : deux phases (+10 %, +5 %), perte max 10 %, perte du jour 5 %, 4 jours de trading, 10 000 challenges par case, semaines tirées dans l'année indiquée, horizon 24 mois. Règle or figée (14 h 30 - 20 h). Desk Key = 5 graphiques (US100, SP500, or, FTSE après-midi, FTSE matin), FTSE matin × 0,8.

| Plan | 2024 | 2025 | 2026 | 3 ans | Avantage ÷ 2 | Fini en 3 mois | Durée médiane |
|---|---|---|---|---|---|---|---|
| Or 1R à 1,5 % | 94 % | 24 % | 100 % | 96 % | 71 % | 2 % | 8,7 mois |
| Or 1R à 2 % | 96 % | 33 % | 100 % | 94 % | 76 % | 9 % | 6,2 mois |
| Or 1R à 2,5 % | 94 % | 35 % | 99 % | 89 % | 74 % | 16 % | 4,9 mois |
| Or 2R à 1,25 % | 86 % | 91 % | 95 % | 91 % | 66 % | 3 % | 8,3 mois |
| Or 3R à 1,25 % | 84 % | 91 % | 91 % | 88 % | 68 % | 8 % | 7,1 mois |
| Desk Key à 1 % | 89 % | 99 % | 90 % | 92 % | 81 % | 78 % | 1,7 mois |
| Desk Key 1,25 % puis 1 % | 85 % | 98 % | 86 % | 89 % | 76 % | 81 % | 1,5 mois |
| Or 1R 1,5 % + Desk Key 1 % | 90 % | 93 % | 94 % | 93 % | 80 % | 84 % | 1,5 mois |

- Le 1R de l'or a la meilleure moyenne mais échoue si l'année ressemble à 2025 (à 1,5 % : 46 % de comptes perdus, 30 % pas finis en 24 mois). Le 2R à 1,25 % est le plus régulier. Ceci corrige le conseil précédent (« 1R à 1,5 % »), fondé sur les 3 ans mélangés.
- L'or seul est trop lent pour un challenge (4,3 trades par mois). Desk Key fait l'essentiel ; l'or ajoute peu de réussite (écart de 1 point) et un peu de vitesse.
- Départs réels au 1er de chaque mois : Desk Key à 1 %, 31 réussis, 2 perdus (sept. 2024, avr. 2026), 2 en cours ; avec l'or 1R à 1,5 %, 35 réussis sur 35. Les départs voisins partagent les mêmes trades : ce ne sont pas 35 preuves indépendantes.
- Tirages par blocs de 2 ou 4 semaines : résultats identiques à 1 ou 2 points près (4 points de mieux pour les deux ensemble).
- Réserve : les règles ont été choisies sur ces mêmes 3 ans ; la colonne « avantage ÷ 2 » est la plus prudente.

### Desk Key + or 3R (25/12/2026)
`duo.py`, `duo_img.py`, 30 000 challenges par case. Desk Key = 5 graphiques (US100, SP500, or, FTSE après-midi, FTSE matin × 0,8) ; les deux FTSE étaient déjà dans les calculs précédents, seul le libellé « 4 graphiques » était faux.

| Desk Key | Or | 2024 | 2025 | 2026 | 3 ans | Avantage ÷ 2 | Perdus par la limite du jour |
|---|---|---|---|---|---|---|---|
| 1 % | aucun | 90 % | 99 % | 90 % | 92 % | 81 % | 0 % |
| 1 % | 1R à 1,5 % | 91 % | 93 % | 95 % | 92 % | 80 % | 0 % |
| 1 % | 3R à 1 % | 90 % | 97 % | 90 % | 92 % | 79 % | 0 % |
| 1 % | 3R à 1,25 % | 89 % | 96 % | 89 % | 91 % | 78 % | 0 % |
| 1,25 % puis 1 % | 3R à 1 % | 82 % | 96 % | 87 % | 88 % | 74 % | 3 % |
| 1,25 % puis 1 % | 3R à 1,25 % | 82 % | 94 % | 75 % | 82 % | 67 % | 7 % |
| 1,25 % | 3R à 1,25 % | 78 % | 93 % | 68 % | 78 % | 62 % | 10 % |

- Gain annuel (2024 / 2025 / 2026) : 3R à 1 % + Desk Key 1 % = +113 / +108 / +139 % ; 3R à 1,25 % = +116 / +112 / +145 % ; 1R à 1,5 % = +115 / +93 / +156 %.
- Départs réels au 1er du mois : 34 réussis, 1 perdu (avril 2026) avec l'or 3R à 1 % ou 1,25 % et Desk Key à 1 %.
- La chute avec Desk Key à 1,25 % vient de deux journées, 24/04/2024 et 16/03/2026, où les deux systèmes perdent ensemble (plus de 5 % dans la journée, toutes les pertes du jour additionnées).
- L'or de la nouvelle règle et l'or de Desk Key tradent le même jour 36 fois sur 150.

### Fréquence, les deux ors, rentabilité en financé (25/12/2026)
`rentab.py`, `rentab2.py`, `deux_or.py`, `rentab3.py`, `final.py`, `final_img.py`. Compte 50k déjà financé, un seul à la fois, racheté quand il saute (345 €, remboursé au premier retrait), 12 mois, part 80 %.

**Fréquence** (2024 / 2025 / 2026, trades par mois) : Desk Key 24,2 / 17,9 / 21,7 (moyenne 21,3, de 9 à 30) ; avec la nouvelle règle or 26,9 / 22,6 / 25,6 (moyenne 25,0, de 11 à 33). Avec les deux : 27 % des jours sans trade, 10 % avec 3 trades ou plus, 45 % de gagnants, 12 pertes de suite au pire, 4 mois perdants sur 35, 78 jours au pire pour regagner une baisse.

**Les deux stratégies or**

| | Trades / mois | Gagnants (2024 / 2025 / 2026 / total) | R (2024 / 2025 / 2026 / total) | Baisse max |
|---|---|---|---|---|
| Or de Desk Key (3R, second trade) | 6,7 | 43 / 55 / 57 / 51 % | 9 / 46 / 46 / 101 | 17,0 R |
| Nouvelle règle, 1R | 4,3 | 65 / 51 / 78 / 63 % | 10 / 2 / 26 / 38 | 3,7 R |
| Nouvelle règle, 3R | 4,3 | 50 / 44 / 47 / 47 % | 14 / 17 / 22 / 53 | 8,3 R |
| Les deux, nouvelle à 3R, sans doubler | 10,4 | 45 / 51 / 54 / 50 % | 21 / 66 / 66 / 153 | 11,7 R |

- Jours communs : 36 sur les 150 de la nouvelle règle (194 jours pour l'or de Desk Key). Même sens 32 fois, sens opposé 4 fois. 17 fois l'entrée est à la même minute : c'est le même trade.
- **Ne pas doubler** : nouvelle règle ignorée si un trade or de Desk Key est déjà ouvert ou part à la même minute. Restent 131 trades et +51,9 R sur +53,2 R. Règle de prudence ajoutée après avoir vu les résultats.
- Corrélation des gains par semaine 0,12, par mois 0,01 : combinables.

**Argent net par mois** (3 ans | 2024 / 2025 / 2026 | avantage ÷ 2 | comptes perdus par an), garde-fou du jour 4,8 % strict, retrait 14 jours après le premier trade puis mensuel, challenge à 1,5 % :

| Plan | 3 ans | Par année | Avantage ÷ 2 | Perdus / an |
|---|---|---|---|---|
| Desk Key 1,25 % | 2 926 € | 2 693 / 2 638 / 3 577 | 1 484 € | 0,7 |
| Desk Key 1,5 % | 3 308 € | 2 985 / 3 083 / 4 022 | 1 620 € | 1,0 |
| Desk Key 1,25 % + or 3R 1 % | 3 291 € | 2 924 / 3 091 / 4 040 | 1 646 € | 0,6 |
| **Desk Key 1,5 % + or 3R 1 %** | **3 657 €** | 3 201 / 3 552 / 4 449 | 1 776 € | 1,0 |
| Desk Key 1,5 % + or 3R 1,5 % | 3 811 € | 3 290 / 3 756 / 4 623 | 1 826 € | 1,1 |
| Desk Key 1,5 % + or 1R 1,5 % | 3 615 € | 3 032 / 3 188 / 4 877 | 1 750 € | 1,0 |
| Desk Key 2 % + or 3R 2 % | 4 322 € | 3 463 / 4 526 / 5 420 | 2 014 € | 2,0 |

- Sans garde-fou : Desk Key 1,5 % seule 3 443 €, avec or 3R 1 % 3 518 €. L'ajout de l'or n'a presque plus d'effet.
- **Arrêt à +10 %** (Desk Key 1,5 % + or 3R 1 %) : retrait demandé tout de suite 3 437 € (−6 %) ; en attendant la date du mois 2 670 € (−27 %) ; sans arrêt 3 657 €. Arrêt à +15 % avec retrait immédiat : 3 638 €.
- Risque en challenge, même plan en financé : 1 % 3 551 €, 1,5 % 3 657 €, 2 % 3 712 €. Un challenge raté coûte 345 €, un mois de retard bien plus. Réussite du premier coup (12 mois, garde-fou) : 1 % 93 % en 1,6 mois ; 1,5 % 81 % en 1,1 mois ; 2 % + or 2 % 70 % en 0,8 mois.
- Rythme des retraits FTMO, page officielle lue le 25/12/2026 (ftmo.com/en/faq/how-do-i-withdraw-my-profits) : demande possible « le 14e jour ou n'importe quel jour ensuite, après le premier trade sur le compte », positions et ordres en attente fermés, réponse sous 1 à 2 jours ouvrés, part de 80 % (90 % avec le plan d'évolution). Aucune date mensuelle n'y est imposée ; la page ne détaille pas le délai après un premier retrait, l'utilisateur avait indiqué « puis mensuel » : à regarder dans son espace client.
- Limites : règles choisies sur ces mêmes 3 ans ; la règle or n'a pas été vérifiée avant 2024.

- Correction : les montants par mois de ce tableau sont environ 5 % trop bas (année comptée 13 mois au lieu de 12,4) ; le classement des plans ne change pas.

### Allocation maximale : quel risque en financé (25/12/2026)
Demande : un 50k financé, de quoi racheter 2 comptes, objectif 400 000 $ (plafond FTMO). L'arrêt à +10 % est abandonné par l'utilisateur. `alloc.py` à `alloc13.py`, plan dans `PLAN.md` (douzième passe). 4 000 parcours, blocs de 8 semaines, 2 séances sans trader à chaque versement, plan d'évolution FTMO compris.

**Desk Key seul, sans garde-fou du jour (ce qui tourne aujourd'hui), les 2 rachats en réserve**

| Risque | Pire journée | 400k en 6 mois | Net 12 mois | Avec pertes +5 % | Comptes perdus / an | Net 24 mois, ordre réel |
|---|---|---|---|---|---|---|
| 1 % | −3,3 % | 93 % | 225 k€ | 202 k€ | 1,1 | 620 k€ |
| 1,25 % | −4,2 % | 94 % | 273 k€ | 243 k€ | 2,4 | 753 k€ |
| **1,35 %** | −4,5 % | 93 % | 290 k€ | 256 k€ | 3,0 | **811 k€** |
| 1,5 % | −5,0 % | 93 % | 311 k€ | 240 k€ | 4,0 | 652 k€ |
| 1,75 % | −5,8 % | 83 % | 203 k€ | 179 k€ | 10,8 | 528 k€ |
| 2 % | −6,7 % | 82 % | 223 k€ | 192 k€ | 11,5 | 540 k€ |
| 2,5 % | −8,3 % | 56 % | 85 k€ | 44 k€ | 14,7 | 126 k€ |

- **Monter le risque n'accélère pas les 400 k$** : 93 à 94 % en 6 mois de 1 à 1,5 %, puis ça baisse. Le délai vient surtout des challenges et du premier versement. Au-dessus de 1,5 %, trois pertes le même jour font sauter tous les comptes ensemble.
- **1,35 % remplace le conseil précédent (1,5 %)** : à 1,5 % la pire journée des 3 ans fait −4,99 %, un peu de glissement suffit à tout perdre.
- **Rachats** : les garder en réserve (400k en 6 mois 94 %, à sec 0,3 % ; avantage ÷ 2 : 61 %, 6 %) plutôt que tout acheter (91 %, 6 % ; ÷ 2 : 18 % à sec). Les nouveaux 100k sont payés par les versements.
- **Avec l'or 3R à 1 %**, seulement les jours où Desk Key n'a encore rien ouvert (pire journée −4,49 %) : net 12 mois 301 k€, 24 mois 807 k€, avantage ÷ 2 109 et 293 k€ ; 400k en médiane en 2,9 mois (÷ 2 : 4,9). Par année à 12 mois : 273 / 321 / 358 k€. Apport modeste, 3 à 4 %.
- **Report de gains** (« Reward Rollover », page officielle ftmo.com/en/faq/how-do-i-withdraw-my-profits, comptes 2-Step : la part est prise d'abord, le net reporté se retire plus tard à 100 %) : reporter jusqu'à +5 % par compte une fois les 400k financés : net 24 mois 971 k€ au lieu de 807, avantage ÷ 2 342 au lieu de 293, comptes perdus 1,2 par an au lieu de 3,4. Ordre réel, toutes les dates de départ : 927 au lieu de 798 k€. Avant les 400k, le report retarde (88 % en 6 mois au lieu de 94 %). À faire confirmer par FTMO : la perte max reste-t-elle comptée sur le capital de départ après un report ?
- **Garde-fou du jour** (Desk Key 1.19, démo seulement) réglé à 4,2 % : rend 1,75 à 2 % supportable (net 12 mois 329 et 343 k€) mais avec deux fois plus de comptes perdus, et moins bien que 1,35 % dans l'ordre réel. Pas utile pour monter le risque ; utile comme protection.
- Risque qui change selon le compte (moitié en baisse, plus avec de l'avance, proportionnel à la marge, différent par compte) : aucun gain fiable.
- **Déroulé réel depuis janvier 2024**, sans report : 308 / 645 / 668 k€, 12 comptes perdus, 4 mois à zéro ou moins sur 35 ; avantage ÷ 2 : 91 / 95 / 244 k€, 23 comptes perdus, 13 mois à zéro ou moins.
- Limites : règles choisies sur ces mêmes 3 ans, tous les comptes gagnent et perdent ensemble ; la colonne avantage ÷ 2 est le repère prudent.
- Le simulateur de l'application donne les mêmes résultats par un autre calcul (300 et 803 k€ contre 290 et 783 k€ à 1,35 %, Desk Key seul).

### Les six graphiques ensemble, avec le verrou (25/12/2026)
Desk Key 1.20 rejouée dans un faux MT5, vraies heures d'entrée et de sortie, résultats du backtest pour les indices. Risque 1,35 %, FTSE matin 1,08 %, Or 3R 1 %.

| | Total 3 ans | 2024 | 2025 | 2026 | Pire journée | Jours sous −4 % | Pire cas si tous les stops ouverts sautent |
|---|---|---|---|---|---|---|---|
| 5 graphiques (sans Or 3R) | +403,6 % | +129 | +117 | +157 | −4,40 % | 5 | −5,55 % |
| 6 graphiques, sans garde-fou | +448,9 % | +140 | +132 | +176 | **−4,99 %** (21/05/2026) | 7 | −5,55 % |
| 6 graphiques, garde-fou 4,6 % | +446,7 % | | | | −4,64 % | 6 | −4,60 % |

- Pourcentages additionnés, sans intérêts composés. Un premier calcul, sans le verrou ni les vraies heures de sortie, donnait −5,06 % : il est remplacé par celui-ci.
- La limite FTMO est à −5 % : sans garde-fou, il reste 0,01 point sur la pire journée. Le garde-fou coûte 2 points en 3 ans (7 trades réduits).
- Contrôles : scan de l'Or 3R contre le backtest 150/150, même minute ; 5 profils existants identiques entre 1.18 et 1.20 sur 3 ans (730 trades, mêmes alertes) ; jamais deux trades d'or ouverts ensemble, sur les 36 jours communs des 3 ans dans les deux ordres de graphiques et sur 6 mois complets.
- Non vérifié : compilation dans MetaEditor et comportement chez FTMO (glissement, refus d'ordre). À faire en démo.

### Or 3R : que faire quand le trade est à +1,5R ? (26/12/2026)
Remarque de l'utilisateur : un trade arrivé à +1,5R finit souvent à 3R ou plus, rarement au stop. Il demande de tester stop suiveur, stop à l'entrée, objectifs 4R et 5R. `gestion_or3.py` (84 réglages, liste fixée avant de voir les résultats) et `gestion_or3_controles.py`. Bougies M1 relues dans `desk_hist`, heure d'été corrigée ; référence retrouvée : 150 trades, 46,7 %, +12,4 / +17,7 / +22,1 R, pire baisse 8,2 R.

**La remarque.** 64 trades sur 150 arrivent à +1,5R.

| Fin du trade (règle 3R) | 2024 | 2025 | 2026 | Total |
|---|---|---|---|---|
| 3R touché | 7 | 9 | 12 | 28 (44 %) |
| Fermé à 22:00, en moyenne vers +1,3R | 9 | 10 | 6 | 25 (39 %) |
| Stop | 2 | 1 | 8 | 11 (17 %) |

- Vrai pour le stop (17 %), moins pour les 3R (44 %). Depuis +1,5R, la suite rapporte +0,14 R en moyenne, intervalle −0,23 à +0,51 : pas distinct du hasard.
- Un trade arrivé à 3R continue plutôt : +0,57 R de plus en visant 5R (intervalle −0,03 à +1,11) ; sur les 28, 10 touchent 5R, 1 revient au stop, 17 finissent à 22:00.

**Les gestions** (R net par an ; « autres signaux » = 397 signaux or dans la tendance refusés par la règle, jamais utilisés pour choisir, écart avec 3R)

| Réglage | 2024 | 2025 | 2026 | Gagnants | Pire baisse | Autres signaux |
|---|---|---|---|---|---|---|
| **3R, stop fixe (aujourd'hui)** | +12,4 | +17,7 | +22,1 | 47 % | 8,2 | |
| 4R, stop fixe | +15,6 | +16,3 | +26,3 | 46 % | 8,2 | +15,9 |
| **5R, stop fixe** | **+19,6** | **+19,1** | **+29,3** | 46 % | 8,2 | +31,8 |
| 6R, stop fixe | +13,5 | +22,1 | +29,8 | 45 % | 8,2 | +26,1 |
| 3R, stop à l'entrée dès +1,5R | +10,2 | +15,5 | +28,1 | 43 % | 8,4 | +16,9 |
| 5R, stop à l'entrée dès +2R | +16,5 | +17,4 | +29,9 | 43 % | 7,2 | +40,3 |
| 3R, stop à l'entrée dès +1R | +7,7 | +5,8 | +30,5 | 35 % | 8,6 | +23,1 |
| 5R, suiveur à 1R dès +1,5R | +11,2 | +5,7 | +29,8 | 56 % | 8,9 | +18,6 |
| 5R, moitié sortie à +1,5R | +14,1 | +9,5 | +30,6 | 56 % | 7,2 | +30,8 |

- **Stops suiveurs à distance fixe** : les 36 variantes perdent en 2025 par rapport au stop fixe. **Stop à l'entrée** : gagne en 2026, perd en 2024 et 2025 avec un objectif 3R. Dès +1,5R, il sort 20 trades : 11 allaient au stop, 2 à 3R, 7 à 22:00.
- **Objectif plus loin** : de 3,5R à 10R et sans objectif, tout fait mieux que 3R au total. 5R est mieux chaque année ; 28 trades changent, 19 en mieux, 9 en moins bien. Par semestre : +5,3 / +1,9 / −5,2 / +6,6 / −0,2 / +7,3 R.
- **Les 5 critères fixés d'avance pour 5R** : chaque année oui (2025 de peu, +1,4 R) ; voisins oui au total (4R perd 1,4 R en 2025) ; pire baisse identique ; autres signaux oui (+31,8 R, 2 % de chance par hasard ; 4 % sur les 331 pris d'autres jours) ; **hasard des 84 essais : non**, un réglage aussi bon sort 39 fois sur 100. Donc bon candidat, pas une preuve.
- Avec le verrou (131 trades) : 3R +10,4 / +19,9 / +20,2, 5R +15,6 / +21,3 / +28,9, aucun trade de l'or existant bloqué en plus.
- Challenge, Or 3R seul à 1 %, réussi en 12 mois : 3R 42 / 68 / 77 %, 5R 63 / 70 / 87 %.
- Contrôles : 42 666 comparaisons avec un second calcul, 0 écart (les 6 suiveurs sous le dernier creux n'ont pas été recalculés) ; 5 trades relus bougie par bougie. Prudence : stop compté avant l'objectif dans une même bougie, nouveau stop actif à la bougie suivante, saut de prix sorti à l'ouverture.
- Non fait : effet de 5R avec les six graphiques ensemble (pire journée). Desk Key n'accepte aujourd'hui que 2R, 2,5R et 3R : 5R demande une nouvelle version. Fait ensuite dans Desk Key 1.21 (section suivante, calcul séparé d'une autre session : mêmes conclusions).

### Or 3R : objectif plus loin, stop à zéro, stop suiveur (26/12/2026)
Remarque de l'utilisateur : un trade arrivé à +1,5R finit souvent au-delà de 3R, en tout cas pas au stop. Scripts : `mt5/tests/methode_fibo/liquidite_bms/sorties/`. Mêmes 150 entrées, 246 façons de sortir, stop vérifié avant l'objectif, stop déplacé à partir de la bougie M1 suivante, sortie à 22:00 Paris, frais déduits.

- **64 trades sur 150 atteignent +1,5R** : 28 vont à 3R (44 %), 25 finissent à 22:00 à +1,3R en moyenne (39 %), 11 reviennent au stop (17 %). Sur les 28, 16 touchent 4R et 10 touchent 5R.

| Sortie | 2024 | 2025 | 2026 | 3 ans | Gagnants | Pire baisse |
|---|---|---|---|---|---|---|
| **3R (actuel)** | +12,4 | +17,7 | +22,1 | +52,1 | 46 % | −8,2 |
| 4R | +15,6 | +16,3 | +26,3 | +58,1 | 45 % | −8,2 |
| **5R** | +19,6 | +19,1 | +29,3 | **+67,9** | 45 % | −8,2 |
| 6R | +13,5 | +22,1 | +29,8 | +65,4 | 45 % | −8,2 |
| Sans objectif | +15,8 | +27,6 | +25,4 | +68,8 | 44 % | −8,2 |
| Stop à zéro dès +1,5R, 5R | +18,1 | +12,1 | +35,3 | +65,5 | 41 % | −9,5 |
| Suiveur à 1R dès +1,5R | +11,3 | +5,7 | +29,3 | +46,2 | 55 % | −8,9 |
| Suiveur derrière les pivots M15 dès +1,5R, 5R | +12,5 | +19,0 | +33,5 | +65,0 | 49 % | −7,2 |
| Moitié à 3R, reste 5R | +16,0 | +18,4 | +25,7 | +60,0 | 46 % | −8,2 |

- **Objectif plus loin : oui.** De 5R à 8R et sans objectif, tout fait mieux que 3R, et 5R fait mieux chaque année. **Stop à zéro et stop suiveur : aucun gain** sur le même objectif sans y toucher.
- **Solidité** : gain de 5R sur 3R +15,8 R, intervalle à 90 % de +0,8 à +31,4 ; sans ses 3 meilleurs trades, +9,8 R. Après correction pour le nombre d'essais, pas démontré sur les 150 seuls (p 0,52). Même sens sur 411 autres entrées d'or, d'autres jours, même créneau (+0,05 R par trade, intervalle −0,02 à +0,12) et sur les 85 qui ont la qualité demandée (+0,08, de +0,01 à +0,14). Sur les autres actifs, rien de net. Repère prudent : +2 à +4 R par an, pas +5.
- **Compte à 6 graphiques, 1,35 %, garde-fou 4,6 %** : +449 % à 3R, +465 % à 5R en 3 ans ; pire journée inchangée ; l'autre stratégie or n'est pas plus souvent bloquée.
- **Ce que deviennent les 28 trades qui touchent 3R** (les 122 autres sont identiques) : 84 R avec un objectif à 3R, 99,8 R à 5R. 10 vont à 5R (+20 R), 9 sortent à 22:00 entre 3R et 5R (+7 R), 9 finissent sous 3R (−11,2 R, dont 1 au stop). Autres jours : 77 trades touchent 3R, 3,28R en moyenne à 5R (intervalle 2,89 à 3,64). Moitié à 3R et moitié à 5R : +60,0 R au total.
- **Contrepartie** : ces 9 trades rendent une partie du gain. Durée médiane 174 minutes au lieu de 108.
- **Retenu par l'utilisateur le 26/12 : tout à 5R**, avec une alerte à 3R. Fait dans Desk Key 1.21.

### Desk Key 1.21, contrôles (26/12/2026)
- Règle à 5R jour par jour contre le backtest : 150 trades sur 150, écart maximal 0,05 R. Alerte à 3R : exactement les 28 jours où 3R est touché, avec AUTO comme avec un trade pris au téléphone.
- Semaines où l'Europe et les États-Unis n'ont pas la même heure d'été : l'or ferme avant 22:00 Paris, la 1.20 pouvait garder une position la nuit. Sortie à 21:40 ces semaines-là.
- Cinq autres profils, 1.20 contre 1.21 sur 3 ans : 730 trades identiques.
- Les deux graphiques d'or ensemble, 3 ans complets, dans les deux ordres : 361 trades, jamais deux positions d'or en même temps, aucune gardée la nuit en fin de période.
- Risque divisé par deux à −3 %, 12 mois de compte financé à 1,35 % et garde-fou à 4,6 % (Monte Carlo) : compte perdu dans 9,6 % des cas contre 39,9 % sans, total retiré presque pareil (147 % du capital contre 150 %, en médiane).

## Encore ouvert
- EMA : période non précisée, pas utilisée. Breaker block : à noter, pas obligatoire. Objectif après 161,8 % : liquidité ou niveau de session, sortie avant la nuit.
