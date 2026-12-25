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

## Encore ouvert
- EMA : période non précisée, pas utilisée. Breaker block : à noter, pas obligatoire. Objectif après 161,8 % : liquidité ou niveau de session, sortie avant la nuit.
