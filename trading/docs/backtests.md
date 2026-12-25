# Backtests Desk US — US100 et SP500 (session US, entrées M1)

*Mis à jour le 26 novembre 2026 (avec le test de tendance H1).*

Données : vraies bougies M1 de FTMO (US100.cash et US500.cash), exportées par le robot MT5 `DeskUS_Bridge` 1.04. La période va du **22 décembre 2025 au 25 novembre 2026**, soit 241 jours de bourse.

**Risque fixe de 1 000 $ par trade.** L'objectif (TP) est un multiple du risque : 2R = +2 000 $, 2,5R = +2 500 $, 3R = +3 000 $. Une perte au stop vaut toujours −1 000 $.

Les heures sont données en **heure de New York**, car l'ouverture est toujours à 9:30 NY. À Paris, cela fait 15:30 la plupart de l'année, mais 14:30 pendant les semaines où les États-Unis et l'Europe ne changent pas d'heure le même jour. En 2026, ce sont les semaines du 9 au 27 mars et du 26 au 30 octobre.

---

## 1. La règle d'entrée (commune aux deux indices)

1. **Tendance** : on ne prend que le sens donné par le filtre de tendance de l'indice (voir section 2).
2. **Liquidité** : on note le haut et le bas du **pré-marché** (8:00–9:30 NY).
3. **Judas** : après 9:30, le prix doit passer au-delà de ce niveau : sous le bas pour un achat, au-dessus du haut pour une vente. Le point extrême atteint s'appelle le « fond du Judas » (ou le « sommet » pour une vente).
4. **Cassure (MSS) M1** : une bougie M1 **clôture** au-delà du dernier sommet M1 formé avant le fond du Judas (le dernier creux pour une vente). Ce sommet est un pivot de 2 bougies de chaque côté.
5. **Fibonacci** : on le trace du fond du Judas (0 %) au plus haut de la jambe (100 %). Tant que la jambe fait de nouveaux plus hauts, on le retrace.
6. **Ordre limite au 50 %**. Stop = fond du Judas − marge. TP = 2R, 2,5R ou 3R du risque.
7. L'ordre doit être rempli **entre 10:00 et 11:00 NY** (16:00–17:00 Paris). On sort à 13:00 NY si ni le stop ni le TP n'ont été touchés.
8. Un seul trade par indice et par jour : le premier setup valide.

![Exemple d'entrée SP500, 8 mai 2026](img/entree-sp500-2026-05-08.png)

## 2. Règles retenues par indice

| | US100 | SP500 |
|---|---|---|
| Filtre de tendance | H4 | H4 **et** Daily d'accord |
| FVG M1 | obligatoire, comme validation de la cassure (on n'entre pas dessus) | non exigé |
| Marge du stop sous le Judas | 3 pts | 2 pts |
| **Nouveau filtre (proposé)** | **cassure nette** : la clôture dépasse le sommet d'au moins 5 % du risque (≈ 3–5 pts). Sinon, on attend une vraie cassure plus tard | **Judas pas trop tôt** : le fond du Judas doit se former au moins **20 min après 9:30** (après 9:50 NY = 15:50 Paris). Sinon, on attend un nouveau Judas |

Définitions des tendances :
- **H4** : sommets et creux H4 montants (ou descendants), plus position du prix par rapport aux EMA20 et EMA50.
- **Daily** : le prix est au-dessus de la moyenne des 10 dernières clôtures, et cette moyenne monte (l'inverse pour une baisse).

## 3. Résultats avec les règles de base (sans le nouveau filtre)

### US100 : H4, FVG, stop + 3 pts, entrées 10:00–11:00 NY

| Mois | Jours | Trades | % jours | Gagnants / perdants (3R) | 2R | 2,5R | 3R |
|---|---|---|---|---|---|---|---|
| déc. 2025 | 7 | 3 | 43 % | 2 / 1 | +1 080 $ | +1 580 $ | +1 190 $ |
| janv. | 21 | 5 | 24 % | 3 / 2 | +2 550 $ | +3 550 $ | +4 320 $ |
| févr. | 20 | 3 | 15 % | 1 / 2 | −990 $ | −990 $ | −990 $ |
| mars | 22 | 6 | 27 % | 2 / 4 | 0 $ | +170 $ | +670 $ |
| avr. | 22 | 4 | 18 % | 1 / 3 | −1 000 $ | −500 $ | 0 $ |
| mai | 21 | 7 | 33 % | 4 / 3 | +4 570 $ | +6 070 $ | +5 650 $ |
| juin | 22 | 6 | 27 % | 3 / 3 | +5 360 $ | +6 860 $ | +4 360 $ |
| juil. | 23 | 6 | 26 % | 2 / 4 | +3 000 $ | +1 000 $ | +2 000 $ |
| août | 21 | 7 | 33 % | 3 / 4 | +980 $ | +1 980 $ | +2 980 $ |
| sept. | 22 | 5 | 23 % | 3 / 2 | +4 000 $ | +5 500 $ | +7 000 $ |
| oct. | 22 | 6 | 27 % | 1 / 5 | 0 $ | −2 500 $ | −2 000 $ |
| nov. | 18 | 3 | 17 % | 2 / 1 | +1 610 $ | +2 110 $ | +2 610 $ |
| **Total** | **241** | **61** | **25 %** | **27 / 34** | **+21 160 $** | **+24 830 $** | **+27 790 $** |

Win rate (trade fini positif) : 49 % à 2R, 46 % à 2,5R, 44 % à 3R. Le TP est touché dans 38 %, 33 % et 25 % des trades. Pire baisse : −4 000 $.

### SP500 : H4 + Daily, sans FVG, stop + 2 pts, entrées 10:00–11:00 NY

| Mois | Jours | Trades | % jours | Gagnants / perdants (3R) | 2R | 2,5R | 3R |
|---|---|---|---|---|---|---|---|
| déc. 2025 | 7 | 1 | 14 % | 0 / 1 | −1 000 $ | −1 000 $ | −1 000 $ |
| janv. | 21 | 4 | 19 % | 4 / 0 | +6 060 $ | +3 370 $ | +3 370 $ |
| févr. | 20 | 3 | 15 % | 0 / 3 | −3 000 $ | −3 000 $ | −3 000 $ |
| mars | 22 | 5 | 23 % | 1 / 4 | −2 000 $ | −1 500 $ | −1 000 $ |
| avr. | 22 | 2 | 9 % | 0 / 2 | −1 570 $ | −1 570 $ | −1 570 $ |
| mai | 21 | 8 | 38 % | 4 / 4 | +4 000 $ | +6 000 $ | +8 000 $ |
| juin | 22 | 4 | 18 % | 1 / 3 | −1 000 $ | −500 $ | 0 $ |
| juil. | 23 | 1 | 4 % | 0 / 1 | −1 000 $ | −1 000 $ | −1 000 $ |
| août | 21 | 2 | 10 % | 1 / 1 | +1 000 $ | +1 500 $ | +2 000 $ |
| sept. | 22 | 2 | 9 % | 2 / 0 | +4 000 $ | +5 000 $ | +6 000 $ |
| oct. | 22 | 3 | 14 % | 0 / 3 | −3 000 $ | −3 000 $ | −3 000 $ |
| nov. | 18 | 2 | 11 % | 2 / 0 | +4 000 $ | +3 990 $ | +4 490 $ |
| **Total** | **241** | **37** | **15 %** | **15 / 22** | **+6 490 $** | **+8 290 $** | **+13 290 $** |

Win rate : 41 %. Le TP est touché dans 35 % des trades à 2R et 27 % à 3R. Pire baisse : −6 000 $.

### Les deux indices ensemble (règles de base)

- 80 jours avec au moins un trade sur 241, soit **33 %** des jours. US100 seul : 43 jours ; SP500 seul : 19 jours ; les deux le même jour : 18 jours.
- Quand les deux indices donnent un trade le même jour, c'est **toujours dans le même sens**. Ils ont perdu ensemble 9 fois (−2 000 $ ce jour-là) et gagné ensemble 5 fois.
- Résultat combiné : +27 650 $ à 2R, +33 120 $ à 2,5R, +41 080 $ à 3R.

## 4. Augmenter le win rate : le nouveau filtre par indice

| | Trades | % jours | Win rate 2R | Win rate 3R | 2R | 3R | Pire baisse |
|---|---|---|---|---|---|---|---|
| US100 de base | 61 | 25 % | 49 % | 44 % | +21 160 $ | +27 790 $ | −4 000 $ |
| **US100 + cassure nette** | **58** | **24 %** | **52 %** | **47 %** | **+24 160 $** | **+30 790 $** | −4 000 $ |
| SP500 de base | 37 | 15 % | 41 % | 41 % | +6 490 $ | +13 290 $ | −6 000 $ |
| **SP500 + Judas après 9:50** | **31** | **13 %** | **55 %** | **55 %** | **+17 640 $** | **+24 440 $** | **−3 000 $** |

Robustesse :
- **US100** : un seuil de cassure de 5 %, 7,5 % ou 10 % du risque donne le même résultat.
- **SP500** : avec un fond du Judas exigé après 15, 20 ou 25 min, le win rate passe de 41 % à 49 %, puis 55 % et 55 %. Les deux moitiés de l'année s'améliorent.

### Détail par mois avec les nouveaux filtres (3R)

| Mois | US100 trades | US100 win rate | US100 | SP500 trades | SP500 win rate | SP500 | Jours avec un trade |
|---|---|---|---|---|---|---|---|
| déc. | 3 | 67 % | +1 190 $ | 1 | 100 % | +1 000 $ | 3 |
| janv. | 5 | 60 % | +4 320 $ | 3 | 100 % | +2 440 $ | 8 |
| févr. | 3 | 33 % | −990 $ | 2 | 0 % | −2 000 $ | 5 |
| mars | 6 | 33 % | +670 $ | 3 | 33 % | +1 000 $ | 8 |
| avr. | 4 | 25 % | 0 $ | 2 | 0 % | −2 000 $ | 5 |
| mai | 7 | 57 % | +5 650 $ | 6 | 67 % | +7 510 $ | 10 |
| juin | 6 | 50 % | +4 360 $ | 2 | 50 % | +2 000 $ | 6 |
| juil. | 6 | 33 % | +2 000 $ | 2 | 50 % | +2 000 $ | 8 |
| août | 5 | 60 % | +4 980 $ | 2 | 50 % | +2 000 $ | 6 |
| sept. | 5 | 60 % | +7 000 $ | 3 | 67 % | +5 000 $ | 6 |
| oct. | 5 | 20 % | −1 000 $ | 3 | 33 % | +1 000 $ | 7 |
| nov. | 3 | 67 % | +2 610 $ | 2 | 100 % | +4 490 $ | 4 |
| **Total** | **58** | **47 %** | **+30 790 $** | **31** | **55 %** | **+24 440 $** | **76 (32 %)** |

Résultat combiné : **+55 230 $ à 3R** (contre +41 080 $) et **+41 800 $ à 2R** (contre +27 650 $). Le SP500 passe de 5 à 10 mois positifs sur 12.

## 4 bis. Tendance H1 au lieu du H4, ou les deux ensemble

La tendance H1 est calculée de la même façon que la H4 (sommets/creux, EMA20/50), sur les bougies H1 terminées avant 9:25 NY. Les résultats ci-dessous incluent les nouveaux filtres (cassure nette pour US100, Judas après 9:50 pour SP500), avec un risque de 1 000 $.

### US100

| Filtre de tendance | Trades | % jours | Win rate 2R | Win rate 3R | 2R | 3R | Pire baisse |
|---|---|---|---|---|---|---|---|
| **H4 (actuel)** | **58** | **24 %** | **52 %** | **47 %** | **+24 160 $** | **+30 790 $** | −4 000 $ |
| H1 seul | 65 | 27 % | 46 % | 45 % | +16 820 $ | +29 720 $ | −6 000 $ |
| H1 et H4 d'accord | 40 | 17 % | 55 % | 53 % | +20 510 $ | +29 140 $ | −3 000 $ |
| Daily + H1 + H4 | 21 | 9 % | 43 % | 38 % | +3 200 $ | +4 790 $ | −3 000 $ |

### SP500

| Filtre de tendance | Trades | % jours | Win rate 2R | Win rate 3R | 2R | 3R | Pire baisse |
|---|---|---|---|---|---|---|---|
| **H4 + Daily (actuel)** | **31** | **13 %** | **55 %** | **55 %** | **+17 640 $** | **+24 440 $** | **−3 000 $** |
| H4 seul | 60 | 25 % | 45 % | 43 % | +18 060 $ | +27 740 $ | −7 000 $ |
| H1 seul | 61 | 25 % | 39 % | 36 % | +10 140 $ | +13 130 $ | −15 770 $ |
| H1 et H4 d'accord | 40 | 17 % | 40 % | 38 % | +7 130 $ | +12 300 $ | −10 000 $ |
| Daily + H1 | 23 | 10 % | 48 % | 48 % | +9 130 $ | +13 490 $ | −4 000 $ |
| Daily + H1 + H4 | 21 | 9 % | 48 % | 48 % | +8 130 $ | +12 440 $ | −3 000 $ |

Conclusions :
- **Le H1 seul ne remplace pas le H4.** Sur US100, il donne un peu plus de trades, mais moins de gains à 2R et une pire baisse plus grande. Sur SP500, il est nettement moins bon et perd sur la seconde moitié de l'année.
- **US100 avec H1 et H4 d'accord** : c'est la variante au meilleur win rate (53 % à 3R, 55 % à 2R) et à la plus petite baisse (−3 000 $), pour le même résultat à 3R. En revanche, elle donne 31 % de trades en moins. C'est la même chose sans le filtre de cassure (42 trades, 50 %).
- **SP500 avec H4 seul**, une fois le filtre « Judas après 9:50 » appliqué, devient rentable sur les deux moitiés de l'année : 2 fois plus de trades et un peu plus de gains, mais un win rate de 43 % et une pire baisse de −7 000 $. Sans ce filtre, le H4 seul restait faible sur SP500.

### Combinaisons des deux indices (3R)

| Combinaison | Trades | Jours avec un trade | Win rate 3R | 2R | 3R | Pire baisse |
|---|---|---|---|---|---|---|
| **A. US100 H4 + SP500 H4+Daily (actuel)** | 89 | 76 (32 %) | 49 % | +41 800 $ | +55 230 $ | −5 320 $ |
| B. US100 H4 + SP500 H4 | 118 | 87 (36 %) | 45 % | +42 220 $ | +58 530 $ | −7 320 $ |
| C. US100 H1+H4 + SP500 H4+Daily | 71 | 61 (25 %) | 54 % | +38 150 $ | +53 580 $ | −5 000 $ |
| D. US100 H1+H4 + SP500 H4 | 100 | 78 (32 %) | 47 % | +38 570 $ | +56 880 $ | −7 000 $ |

## 4 ter. Analyse des trades perdants de B

Objectif : trouver un motif commun aux trades perdants de B, qu'on pourrait retirer sans toucher aux gagnants.

Méthode : B compte 118 trades (65 perdants, 53 gagnants). Pour chaque mesure du setup, j'ai comparé les perdants et les gagnants. Les mesures testées :
- profondeur et heure du Judas, heure de la cassure, netteté et corps de la bougie de cassure ;
- taille de la jambe, risque comparé à la volatilité, range du pré-marché, gap ;
- premium/discount par rapport à la veille, liquidité visée, distance à l'ouverture ;
- délai entre la cassure et l'entrée ;
- tendance Daily et H1 par rapport au trade ;
- les 10 facteurs fondamentaux.

Contrôle anti-hasard : le motif est choisi sur la première moitié de l'année (déc.–juin), puis vérifié sur la seconde (juin–nov.).

Résultats :
- **La plupart des motifs sont du hasard.** Les 8 meilleurs motifs trouvés sur la première moitié font perdre de l'argent ou n'apportent rien sur la seconde moitié, sauf un. Par exemple, « Judas très profond » sur SP500 : 8 perdants pour 1 gagnant sur l'année, mais tout l'effet vient de la première moitié. Sur US100, le même motif retire 7 gagnants.
- **Le vrai motif des pertes de B, c'est le Daily sur SP500.** Les 29 trades SP500 de B où le Daily n'est pas d'accord ont un win rate de 31 %. Ils ne rapportent que +3 300 $ à 3R et font passer la pire baisse de −5 320 à −7 320 $. C'est exactement ce que le filtre de A retire.
- **Un seul motif tient sur les deux moitiés : US100 quand le H1 va contre le trade.** Il concerne 7 trades : 6 perdants et 1 gagnant, avec +2 920 $ puis +3 000 $ selon la moitié. C'est logique : on ne prend pas un trade contre la tendance horaire à l'ouverture. Sur SP500, ce motif ne marche pas (3 perdants, 4 gagnants).
- Fondamentaux : aucun des 10 facteurs (VIX, dollar, taux, Fed, emploi, inflation, crédit…) ne trie les perdants sans retirer autant ou plus de gagnants.

| Combinaison | Trades | Jours | Win rate 3R | Win rate 2R | 2R | 3R | Pire baisse |
|---|---|---|---|---|---|---|---|
| A actuel | 89 | 76 (32 %) | 49 % | 53 % | +41 800 $ | +55 230 $ | −5 320 $ |
| **A + US100 sans H1 contre** | **82** | **70 (29 %)** | **52 %** | **54 %** | **+41 720 $** | **+61 150 $** | **−5 000 $** |
| B | 118 | 87 (36 %) | 45 % | 48 % | +42 220 $ | +58 530 $ | −7 320 $ |
| B + US100 sans H1 contre | 111 | 83 (34 %) | 47 % | 49 % | +42 140 $ | +64 450 $ | −7 000 $ |

Le filtre « H1 contre » ajoute environ +6 000 $ à 3R, mais rien à 2R : à 2R, le gagnant retiré compense les pertes évitées.

## 4 quater. Annonces économiques (10:00 NY et 8:30 NY)

Calendrier : 608 dates de publication réelles pour décembre 2025 à novembre 2026, tirées du calendrier FRED (table `desk_events`, fonction `desk-cal`). FRED ne publie pas l'ISM ni le Conference Board ; leurs dates sont calculées d'après leur calendrier fixe :
- ISM industrie : 1er jour ouvré du mois ;
- ISM services : 3e jour ouvré du mois ;
- Conference Board : dernier mardi du mois.

Les dates de réunion de la Fed (FOMC) ont été ajoutées à la main.

Groupes d'annonces :
- **10:00 majeures** : ISM industrie, ISM services, Conference Board, JOLTS, Michigan.
- **10:00 toutes** : les majeures, plus ventes de logements neufs et anciens, dépenses de construction et stocks des entreprises.
- **8:30 majeures** : CPI, emploi (NFP), PPI, ventes au détail, PIB, PCE.

| Groupe de trades | Jours avec annonce 10:00 | Jours sans annonce 10:00 |
|---|---|---|
| US100 (H4) | 25 trades · 40 % · +5 010 $ (0,20 R/trade) | 33 trades · 52 % · +25 780 $ (0,78 R/trade) |
| SP500 A (H4 + Daily) | 13 trades · 62 % · +12 310 $ | 18 trades · 50 % · +12 130 $ |
| SP500 B (H4) | 19 trades · 53 % · +13 330 $ | 41 trades · 39 % · +14 410 $ |

(Win rate et résultat à 3R.)

| Groupe de trades | Jours avec annonce 8:30 | Jours sans annonce 8:30 |
|---|---|---|
| US100 (H4) | 11 trades · 64 % · +12 670 $ | 47 trades · 43 % · +18 120 $ |
| SP500 B (H4) | 16 trades · 63 % · +14 910 $ | 44 trades · 36 % · +12 830 $ |

Conclusions :
- **Les annonces de 10:00 ne sont pas un motif de perte.** Sur le SP500, les jours d'annonce sont même **meilleurs**. Le surplus de volatilité semble donner des Judas plus nets.
- Sur l'**US100**, les jours d'annonce de 10:00 rapportent moins par trade (0,20 R contre 0,78 R à 3R), mais le win rate à 2R est le même (52 %). Les pertes ne se concentrent pas sur les minutes qui suivent la publication. Les retirer supprimerait 43 % des trades US100 et +5 010 $ de gains. Ce n'est donc pas un filtre, juste un point à surveiller sur les prochains mois.
- Les jours avec une annonce de 8:30 sont plutôt **favorables** aux deux indices.
- Jours de Fed : trop peu de trades (1 à 2) pour conclure. La décision tombe à 14:00, après la fenêtre de trading.
- Détail par annonce (ISM, JOLTS…) : 3 à 6 trades par annonce, trop peu pour conclure.

## 4 quinquies. Séries, drawdown et variance (référence A, TP 3R)

Ce qui s'est passé sur l'année : 89 trades, espérance **+0,62 R** par trade, écart-type 1,77 R.
- Au plus **5 pertes d'affilée** et 4 gains d'affilée.
- Pire creux : **−5,3 R** (du 30 janvier au 16 mars, 14 trades avant de retrouver le sommet).
- Pire journée : −2 R (deux pertes le même jour). Pire mois : −3 R. Mois négatifs : 2 sur 12.

Simulations : 20 000 années tirées au hasard parmi les vraies séances. On garde la même fréquence et les mêmes journées à deux trades, avec 0,05 R de frais par trade (spread et glissement).

| Sur une année | Si l'avantage tient | Si l'avantage n'est que la moitié du backtest |
|---|---|---|
| Résultat médian | +50,6 R | +24,8 R |
| 5 % des années les moins bonnes | +21,6 R ou moins | −2,1 R ou moins |
| Année perdante | moins de 1 % | 7 % |
| Pire creux médian | −7,4 R | −10 R |
| Pire creux, 1 année sur 10 | −11,3 R | −16,7 R |
| Pire creux, 1 année sur 100 | −16,6 R | −25,3 R |
| Pertes d'affilée : médiane / 1 an sur 10 / 1 an sur 100 | 6 / 9 / 13 | 8 / 11 / 16 |
| Probabilité d'une série de 8 pertes ou plus | 24 % | 51 % |
| Probabilité d'un creux de 10 R ou plus | 17 % | 50 % |
| Séances pour atteindre +10 R : médiane / 8 cas sur 10 | 43 / 78 séances | 66 / 127 séances |
| Toucher −10 R avant +10 R | 2 % | 10 % |

À retenir :
- Le creux historique de −5,3 R est le côté chanceux. Il faut s'attendre à des creux de **−7 à −11 R** dans une année normale, et à des séries de **6 à 9 pertes**, sans que la méthode soit cassée.
- Une série de pertes ne prouve rien tant qu'elle reste dans ces bornes. Au-delà de 13 pertes d'affilée ou d'un creux de −17 R, la méthode ne se comporte plus comme dans le backtest.
- Les montants en dollars suivent le risque par trade : à 500 $ de risque, tous les montants sont divisés par deux.

![Séries, drawdown et variance](img/variance-drawdown.png)

## 4 sexies. US30 (Dow Jones) : rejeté (27/11/2026)

Données : M1 FTMO `US30.cash`, 22/12/2025 – 25/11/2026, même méthode que l'US100 et le SP500 (entrée remplie entre 10:00 et 11:00 NY, résultats pour 1 000 $ de risque). Marges de stop mises à l'échelle du prix du Dow (environ 50 000) : 6 pts pour les règles US100, 14 pts pour les règles SP500.

| Règles appliquées au US30 | Trades | Gagnants 3R | Résultat 3R | Résultat 2R | 1re moitié (3R) | 2de moitié (3R) |
|---|---|---|---|---|---|---|
| Règles US100 (H4, FVG, cassure nette) | 69 | 29 % | +910 $ | +8 940 $ | −9 840 $ | +10 750 $ |
| Règles SP500 (H4 + Daily, Judas après 9:50) | 43 | 23 % | −13 260 $ | −4 060 $ | −11 430 $ | −1 830 $ |
| Règles US100 + H1 d'accord | 31 | 32 % | +4 280 $ | +12 860 $ | −5 580 $ | +9 860 $ |
| Sans filtre de tendance (FVG) | 142 | 32 % | +10 720 $ | +13 910 $ | −2 950 $ | +13 670 $ |

- **Aucune version n'est positive sur les deux moitiés de l'année** (règle de validation : choisir sur la première moitié, vérifier sur la seconde).
- Win rate à 3R de 23 à 32 %, contre 47 % (US100) et 55 % (SP500).
- Règles US100 : pire baisse **−17 260 $** (de janvier à mai, dont 10 pertes sur 10 en mars-avril), au-delà de l'alarme fixée pour l'US100 (−16R).
- Le filtre « cassure nette » ne change presque rien sur le Dow (avec un stop de 6 pts, 5 % du risque est vite dépassé).

**Conclusion : on n'ajoute pas l'US30.** La règle A ne tient pas sur cet indice.

### US30 en M5 (structure M5, exécution M1)
Moteur v10 : Judas, pivot, cassure, FVG et Fibonacci sur bougies M5 ; remplissage et sortie (SL / TP) lus sur M1 à l'intérieur de la bougie M5. En M5, plus de la moitié des setups ne sont pas remplis avant 11:00 NY (21 sur 36) : on a aussi testé une fenêtre de remplissage 10:00–12:00 NY.

| US30 M5, fenêtre 10:00–12:00 | Trades | Gagnants 3R | Résultat 3R | 1re moitié (3R) | 2de moitié (3R) | Pire baisse |
|---|---|---|---|---|---|---|
| Règles US100 (H4, FVG, cassure nette) | 22 | 45 % | +2 930 $ | −6 500 $ | +9 430 $ | −7 080 $ |
| Règles US100 + Daily (au lieu du H4) | 24 | 54 % | +4 810 $ | −5 520 $ | +10 330 $ | −6 330 $ |
| Règles SP500 (H4 + Daily, Judas après 9:50) | 14 | 43 % | −880 $ | −4 800 $ | +3 920 $ | −4 000 $ |
| Sans FVG ni filtre de Judas, Daily | 31 | 52 % | +6 410 $ | −6 580 $ | +12 990 $ | −7 930 $ |
| Fenêtre 10:00–11:00, règles US100 | 14 | 43 % | +4 290 $ | −4 000 $ | +8 290 $ | −3 000 $ |

- Le M5 **filtre bien le bruit** : 43 à 54 % de gagnants à 3R au lieu de 23 à 32 % en M1, et des baisses deux fois plus petites.
- Mais **toutes les versions perdent sur la première moitié de l'année** (décembre–mai) et gagnent sur la seconde : le résultat dépend de la période, pas de la règle. Et l'échantillon est petit (14 à 31 trades par an).
- Sortie à 14:00 au lieu de 13:00 : moins bien partout.

**Entrées dès l'ouverture (9:30 NY, 15:30 Paris) au lieu de 10:00** : on garde les remplissages entre 9:30 et 10:00 au lieu de les annuler.

| | Entrées 9:30–10:00 ajoutées | Leur résultat (3R) | Total 10:00 → 9:30 | 1re moitié |
|---|---|---|---|---|
| US100 (référence A) | 12 | 17 % de gagnants, −4 000 $ | +30 790 $ → +26 790 $ (47 % → 41 %) | +10 840 $ → +4 840 $ |
| SP500 (référence A) | 0 (Judas après 9:50 : impossible avant 10:00) | — | inchangé | inchangé |
| US30 M1, règles US100 | 11 | +1 000 $ | +910 $ → +1 910 $, pire baisse −17 260 $ → −19 260 $ | −9 840 $ → −6 840 $ |
| US30 M5, règles US100 + Daily | 1 | −1 000 $ | +4 810 $ → +3 810 $ | inchangé (−5 520 $) |

Entrer dès l'ouverture **dégrade l'US100** et ne sauve pas l'US30 : la règle « remplissage à partir de 10:00 NY » est confirmée.

**Conclusion (première passe) : US30 rejeté** avec les règles des autres indices.

### Recherche d'une méthode US30 avec les concepts ICT / SMC (27/11/2026)
Protocole : liste de concepts fixée à l'avance, sélection sur la 1re moitié de 2026, vérification sur la 2de moitié, puis **test hors échantillon sur 2 ans** (déc. 2023 – déc. 2025) avec l'historique M5 (moteur v11 `src=M5`, exécution sur bougies M5, prudente : stop avant TP quand les deux tombent dans la même bougie).

Concepts testés : structure M1 / M5 / M15 ; entrée au 50 % (équilibre) ou OTE 70,5 % ; biais aucun / H4 / Daily / H4 + Daily / H1 + H4 ; FVG ; divergence SMT avec le Nasdaq ; premium / discount (range de la veille) ; Judas après 9:50 ; draw on liquidity (liquidité opposée à au moins l'objectif) ; objectif 2R / 3R. Fenêtre de remplissage 10:00–11:00 (M1) ou 10:00–12:00 (M5, M15) ; stop Judas ± 6 pts ; sortie 13:00 NY.

Sur 2026 seul : 1 377 combinaisons, 22 positives sur les deux moitiés, moins que le hasard n'en donnerait : pas de preuve sur une seule année. Sur 3 ans (2024, 2025, 2026, mêmes données M5) :

| Version US30 | Trades / an | Gagnants | Total 3 ans | 2024 | 2025 | 2026 | Pire baisse |
|---|---|---|---|---|---|---|---|
| **A : règle A en M5, biais H4, TP 3R** | 41 | 44 % | **+25,9 R** | +10,5 | +11,8 | +3,7 | −9,5 R |
| A, TP 2R | 41 | 48 % | +27,4 R | +13,9 | +10,4 | +3,1 | −8,5 R |
| **B2 : M5, H4 + FVG + draw on liquidity ≥ 2R, TP 2R** | 10 | 52 % | +15,0 R | +6,6 | +5,4 | +3,0 | **−2,0 R** |
| B : M5, H4 + draw on liquidity, TP 2R | 16 | 47 % | +15,6 R | +5,9 | +6,3 | +3,4 | −4,9 R |
| D : M15, entrée en discount, TP 3R | 23 | 49 % | +12,5 R | +4,4 | +2,7 | +5,5 | −5,2 R |
| OTE 70,5 % + SMT, TP 2R | 15 | 35 % | −3,8 R | −1,2 | −2,7 | — | −8,0 R |
| OTE 70,5 % en discount, TP 2R | 30 | 33 % | −4,9 R | −1,9 | −3,0 | — | −10,0 R |

Par semestre, version A : 2024 −2,2 / +12,7 ; 2025 +1,6 / +10,2 ; 2026 −4,1 / +7,8 (R). Gagnant chaque année, mais l'essentiel vient des seconds semestres.

- **Ce qui aide sur le Dow** : la structure en **M5** (moins de bruit que le M1), le biais **H4**, et le **draw on liquidity** (ne prendre le trade que si la liquidité opposée est à au moins 2R), qui lisse fortement la courbe (B2 : pire baisse −2R, 5 semestres positifs sur 6).
- **Ce qui n'aide pas** : l'entrée OTE 70,5 % (perdante hors échantillon), la divergence SMT, le Judas après 9:50, le premium / discount en M5.
- **Bilan** : la version A est **positive chacune des 3 années**, mais son avantage (environ +8,6 R par an) est bien plus faible que celui de l'US100 et du SP500, avec des premiers semestres faibles. **Candidat, pas encore validé** : à suivre en observation (signaux sans ordres, ou risque réduit) avant de l'ajouter comme profil. À retester dans quelques mois avec les nouveaux mois (si la seconde moitié se confirme, le M5 avec le Daily serait le candidat).

## 4 octies. XAUUSD (or) : Londres ou New York (27/11/2026)

Données M1 FTMO `XAUUSD`, 22/12/2025 – 25/11/2026. Trois séances testées, chacune avec 4 jeux de règles (règles US100, règles SP500, et les deux sans leur filtre propre ; stop au Judas ± 0,5 ou 1 $) et 5 biais (aucun, H4, Daily, H4 + Daily, H1 + H4) :
- **Londres** (modèle ICT de l'or) : liquidité = range asiatique (20:00–2:00 NY), Judas après 2:00 NY, entrée au 50 % entre 3:00 et 5:00 NY, sortie 8:00 NY ;
- **New York comme les indices** : pré-marché 8:00–9:30, Judas après 9:30, entrée 10:00–11:00, sortie 13:00 NY ;
- **NY killzone ICT** : liquidité = séance de Londres (2:00–7:00), entrée 7:30–9:00, sortie 11:00 NY.

| Or, résultats 3R (1 R = risque d'un trade) | Trades | Gagnants | Total | 1re moitié | 2de moitié | Pire baisse |
|---|---|---|---|---|---|---|
| **New York, biais H4, sans FVG obligatoire** | 43 | **49 %** | **+23,5 R** | +16,6 R | +7,0 R | **−3,0 R** |
| New York, biais H4, FVG (≈ identique : l'or a presque toujours un FVG) | 44 | 48 % | +22,8 R | +16,7 R | +6,1 R | −3,0 R |
| New York, biais H1 + H4, sans FVG | 29 | 59 % | +23,2 R | +11,2 R | +12,0 R | −3,0 R |
| New York, règles US100 complètes (cassure nette) | 44 | 45 % | +18,2 R | +13,7 R | +4,5 R | −4,0 R |
| Londres, meilleure version (H4, sans FVG) | 26 | 38 % | +5,2 R | −0,8 R | +6,0 R | −5,3 R |
| Londres sans filtre de tendance | 76–83 | 29–32 % | −10 à −17 R | négatif | négatif | jusqu'à −24 R |
| NY killzone ICT, meilleure version | 85 | 34 % | +18,8 R | +9,7 R | +9,1 R | −7,3 R |
| NY killzone ICT avec un biais (H4, Daily…) | 15–32 | 21–38 % | −7,5 à +5,8 R | | souvent négatif | jusqu'à −13,9 R |

Par mois (New York, H4, sans FVG, 3R) : 9 mois positifs sur 12 ; pire mois −3 R (juin, 3 pertes). Stop moyen 7 à 18 $ selon la volatilité (49 $ en janvier).

- **Choix sur la 1re moitié de l'année** : New York, biais H4 (+16,6 R) ; **vérification sur la 2de moitié : +7,0 R**. Validé selon la méthode habituelle.
- **Londres ne marche pas** avec cette mécanique, malgré le modèle ICT classique de l'or : 26 à 83 trades, 29 à 38 % de gagnants.
- Mêmes règles que les indices : biais H4, Judas sur le pré-marché, cassure M1, entrée au 50 % entre 10:00 et 11:00 NY, sortie 13:00 NY. Le FVG ne change rien sur l'or, la cassure nette (5 % du risque) enlève un peu de résultat.
- Diversification : seuls 9 des 43 jours de trade de l'or sont aussi des jours de trade US100 ou SP500.
- Résultat comparable au SP500 (31 trades, +24,4 R, pire baisse −3 R) sur la même année. **À confirmer sur 2024 et 2025** avec l'export M1 sur 3 ans avant d'en faire un profil Desk Key.

### Or : variantes (TP 2R, biais H1, fenêtre d'entrée, sortie)

**Volatilité de l'or heure par heure** (range moyen d'une heure, M1 FTMO, jours de semaine) :

| Heure NY (Paris) | Range moyen | % du pic |
|---|---|---|
| 20:00–23:00 (2:00–5:00), séance asiatique | 21–26 $ | 61–73 % |
| 2:00–5:00 (8:00–11:00), Londres | 19–21 $ | 53–60 % |
| 8:00 (14:00), annonces de 8:30 | 25 $ | 71 % |
| 9:00 (15:00) | 32 $ | 91 % |
| **10:00 (16:00)** | **35 $** | **100 %** |
| 11:00 (17:00) | 30 $ | 87 % |
| 12:00 (18:00) | 24 $ | 69 % |
| 13:00–16:00 (19:00–22:00) | 17–21 $ | 49–59 % |

Le pic est au même moment que l'US100 (10:00 NY), mais l'or reste plus actif hors de New York (Londres 53–60 % du pic contre environ 40 % pour l'US100). La fenêtre utile va de 9:00 à 12:00 NY ; après 13:00 NY l'or redevient calme.

| Or, séance New York (sans FVG obligatoire, stop Judas ± 1 $) | Trades | Gagnants | Total | 1re moitié | 2de moitié | Pire baisse |
|---|---|---|---|---|---|---|
| H4, entrées 10:00–11:00, TP 2R | 43 | 51 % | +15,3 R | +11,6 | +3,7 | −3,0 R |
| H4, entrées 10:00–11:00, TP 3R | 43 | 49 % | +23,5 R | +16,6 | +7,0 | −3,0 R |
| H1 seul, entrées 10:00–11:00, TP 2R | 41 | 54 % | +16,3 R | +7,6 | +8,7 | −4,7 R |
| H1 seul, entrées 10:00–11:00, TP 3R | 41 | 51 % | +24,0 R | +10,6 | +13,4 | −4,7 R |
| **H4, entrées 10:00–12:00, TP 3R** | **53** | **53 %** | **+30,4 R** | +21,8 | +8,6 | **−3,0 R** |
| H4, entrées 10:00–12:00, TP 2R | 53 | 55 % | +20,0 R | +14,8 | +5,1 | −3,0 R |
| **H1 seul, entrées 10:00–12:00, TP 3R** | 46 | 52 % | +30,9 R | +15,3 | +15,6 | −3,7 R |
| H1 seul, entrées 10:00–12:00, TP 2R | 46 | 54 % | +21,0 R | +10,3 | +10,7 | −3,0 R |
| H1 + H4, entrées 10:00–12:00, TP 3R | 34 | 59 % | +30,1 R | +16,0 | +14,1 | −3,0 R |
| Entrées 9:30–10:00 (H4) | 13 | 23 % | −1,0 R (3R), −4,0 R (2R) | | | |

- **Fenêtre 10:00–12:00 NY** : +10 trades par an (53 au lieu de 43), et les entrées de 11:00 à 12:00 gagnent 7 fois sur 10. À garder pour l'or.
- **Biais H1 seul** : même fréquence que le H4 (41 à 46 trades), un peu plus de gagnants (51 à 54 %), et des moitiés d'année plus équilibrées. Le H4 reste le choix de la méthode (meilleure 1re moitié), le H1 est une alternative aussi solide.
- **TP 2R** : plus de gagnants (54–55 %) mais environ 10 R de moins sur l'année ; 3R reste meilleur.
- **Sortie** : 13:00, 14:00 ou 16:00 NY donnent presque le même résultat (à 1–2 R près) ; sortir à 12:00 est moins bien. On garde 13:00 NY.
- **Entrées avant 10:00 NY** : perdantes, comme sur l'US100.
- La fréquence de l'or n'est pas plus élevée que celle des indices (un trade par jour au maximum, et il faut un Judas sur le pré-marché dans le sens du biais).

## 4 nonies. Or : mélange H4 / H1, et portefeuille 3 actifs (27/11/2026)

**Mélanges H4 / H1 testés** (or, séance New York, entrées 10:00–12:00 NY, TP 3R, sortie 13:00 NY). Définis avant de regarder les résultats ; comme le choix final regarde les deux moitiés de 2026, **la validation se fera sur 2024–2025**.

| Règle de sens du jour | Trades | Gagnants | Total | 1re moitié | 2de moitié | Pire baisse |
|---|---|---|---|---|---|---|
| **H4 ou H1, sans conflit** (un des deux donne un sens, l'autre ne le contredit pas) | 53 | 55 % | +37,7 R | +23,2 | +14,5 | −4,5 R |
| H1, sinon H4 si le H1 est neutre | 56 | 54 % | +38,2 R | +23,2 | +15,0 | −4,5 R |
| H1 seul | 46 | 52 % | +30,9 R | +15,3 | +15,6 | −3,7 R |
| H4, sinon H1 si le H4 est neutre | 62 | 50 % | +30,7 R | +21,2 | +9,6 | −4,5 R |
| H4 seul | 53 | 53 % | +30,4 R | +21,8 | +8,6 | −3,0 R |
| H1 et H4 d'accord | 34 | 59 % | +30,1 R | +16,0 | +14,1 | −3,0 R |

Retenu : **« H4 ou H1, sans conflit »** (pas de trade quand les deux unités de temps se contredisent).

**Comparaison des actifs** (22/12/2025 – 25/11/2026, TP 3R, 1 R = risque d'un trade) :

| | US100 | SP500 | Or (sans conflit) | Les 3 ensemble |
|---|---|---|---|---|
| Trades | 58 | 31 | 53 | 142 (113 jours) |
| Gagnants | 47 % | 55 % | 55 % | 51 % |
| Total | +30,8 R | +24,4 R | **+37,7 R** | +92,9 R |
| Gain moyen par trade | 0,53 R | **0,79 R** | 0,71 R | 0,65 R |
| Pire baisse | −4,0 R | −3,0 R | −4,5 R | −9,0 R |
| Plus longue série de pertes | 4 | 3 | 4 | 9 |
| Plus longue série de gains | 3 | 4 | 6 | 5 |
| Mois positifs / négatifs | 9 / 2 | 10 / 2 | **11 / 0** | **12 / 0** |
| 1re moitié / 2de moitié | +10,8 / +19,9 | +8,0 / +16,5 | +23,2 / +14,5 | +42,0 / +51,0 |
| Pire journée | −1 R | −1 R | −1 R | −2 R |

**Portefeuille 3 actifs, mois par mois (R)** :

| Mois | US100 | SP500 | Or | Total |
|---|---|---|---|---|
| déc. 2025 | +1,2 | +1,0 | +1,3 | +3,5 |
| janv. 2026 | +4,3 | +2,4 | +5,1 | +11,8 |
| févr. | −1,0 | −2,0 | +8,9 | +5,9 |
| mars | +0,7 | +1,0 | +1,4 | +3,0 |
| avr. | 0,0 | −2,0 | +4,0 | +2,0 |
| mai | +5,7 | +7,5 | +2,5 | +15,7 |
| juin | +4,4 | +2,0 | 0,0 | +6,4 |
| juil. | +2,0 | +2,0 | +7,6 | +11,6 |
| août | +5,0 | +2,0 | +3,3 | +10,3 |
| sept. | +7,0 | +5,0 | +0,3 | +12,3 |
| oct. | −1,0 | +1,0 | +2,4 | +2,4 |
| nov. | +2,6 | +4,5 | +1,0 | +8,1 |

**Variance (Monte Carlo, 10 000 années, tirage de journées, 0,05 R de frais par trade)** :

| | Résultat médian | 1 année sur 10 au pire | Creux médian | Creux 1 année sur 10 | Creux 1 année sur 100 | Séries de pertes (médiane / 9 sur 10 / 99 sur 100) |
|---|---|---|---|---|---|---|
| US100 | +27,8 R | +10,4 R | −6,3 R | −10,7 R | −16,3 R | 5 / 8 / 12 |
| SP500 | +22,6 R | +9,7 R | −4,2 R | −6,9 R | −10,5 R | 4 / 6 / 9 |
| Or | +34,8 R | +18,4 R | −5,2 R | −8,1 R | −11,9 R | 4 / 6 / 9 |
| **3 actifs** | **+85,3 R** | **+56,1 R** | −7,7 R | −11,6 R | −16,8 R | 6 / 9 / 13 |

L'or ajoute environ +35 R par an au portefeuille sans augmenter le creux : les creux des trois actifs tombent rarement en même temps.

**Money management sur un seul compte (3 actifs)** — perte max 10 %, perte du jour 5 % :

| Risque par trade | Gain médian sur un an | Risque de toucher −10 % dans l'année | Challenge (+10 % avant −10 %) : réussite, durée médiane (9 fois sur 10) |
|---|---|---|---|
| 0,5 % | +43 % | 0,3 % | 100 %, 54 séances (102) |
| 0,75 % | +64 % | 4,9 % | 99,8 %, 36 séances (76) |
| 1 % | +85 % | 20 % | 99,1 %, 26 séances (61) |
| 1,5 % | +128 % | 68 % | 96 %, 17 séances (42) |

Pire journée possible : les 3 actifs perdants le même jour = −3 R (−3 % à 1 %, −4,5 % à 1,5 %) ; limite du jour de 5 % dépassée seulement au-delà de 1,67 % par trade. Sans l'or (US100 + SP500 seuls), le challenge prend environ 1,7 fois plus de temps au même risque.

Ces chiffres supposent que l'avantage de 2026 se maintient : **à confirmer sur 2024–2025** (export M1 sur 3 ans en cours).

## 4 decies. Second trade de continuation (27/11/2026)

Définition (fixée avant le test, moteur v12) : pendant que le trade 1 est ouvert, le prix dépasse la jambe du trade 1 (impulsion), fait un repli (pivot M1 de 2 bougies) au-dessus du stop du trade 1, puis une bougie M1 clôture au-delà du sommet d'avant le repli (seconde cassure). Ordre limite au 50 % de la nouvelle jambe (retracé si elle s'allonge), stop sous le repli ± la marge du profil, remplissage avant 12:00 NY et tant que le trade 1 est ouvert (pas de second trade si le trade 1 a déjà touché son stop ou son TP). Deux objectifs : le TP 3R du trade 1, ou 1R. Sortie 13:00 NY.

| | US100 | SP500 | Or |
|---|---|---|---|
| Jours de trade 1 où la seconde cassure se forme | 21 % | 52 % | 40 % |
| Jours où le second trade est rempli | **5 %** (3 trades) | **26 %** (8 trades) | **19 %** (10 trades) |
| Objectif = TP du trade 1 (R visé moyen) | 2,6 R | 2,1 R | 3,1 R |
| Gagnants / résultat, objectif = TP du trade 1 | 67 %, +3,3 R | 50 %, +2,7 R | **60 %, +9,7 R** |
| Gagnants / résultat, objectif 1R | 67 %, +1,0 R | 50 %, 0,0 R | 70 %, +4,0 R |
| Quand le trade 1 perd, le second trade perd aussi | — | 2 sur 2 | 3 sur 3 |

Heures de remplissage : 10:39 à 11:48 NY. Sur les 16 jours où le trade 1 gagne, le second trade (objectif du trade 1) transforme 3 journées gagnantes en journées nulles ou légèrement perdantes. **Sur les 5 jours où le trade 1 perd, le second trade perd aussi, à chaque fois.**

Effet sur le portefeuille 3 actifs (1 an) :

| | Sans second trade | Avec (objectif du trade 1) | Avec (objectif 1R) |
|---|---|---|---|
| Trades | 142 | 163 (+21) | 163 |
| Total | +92,9 R | +108,7 R | +97,9 R |
| Pire creux | −9 R | **−10 R** | −10 R |
| Plus longue série de pertes | 9 | 10 | 10 |
| Journées à −2 R | 7 | 12 | 12 |
| Mois négatifs | 0 | 0 | 0 |

- L'objectif « TP du trade 1 » est nettement meilleur que 1R.
- Le gain vient surtout de l'or (+9,7 R sur 10 trades) ; sur les indices, c'est marginal (US100 : 3 trades ; SP500 : +2,7 R mais pire creux et pire journée aggravés).
- Le second trade renforce les mauvaises journées : à 1 % par trade, le creux d'avril passerait de −9,5 % à environ −10,5 % frais compris, soit l'échec d'un challenge.
- Échantillons très petits (3 à 10 trades par actif) : **pas mis en place**. À retester sur 2024–2025, éventuellement pour l'or seul.

**Or seul, avec une règle de gestion en plus** (moteur v13) : dès que le second trade est rempli, le stop du trade 1 est remonté au stop du second trade (sous le nouveau creux, comme un stop suiveur SMC). Les jours où le second trade perd, le trade 1 sort sur ce stop à +0,61 R, +0,45 R et −0,23 R au lieu de −1 R ; les jours gagnants ne changent pas.

| Or | Trades | Gagnants | Total | 1re / 2de moitié | Pire creux | Plus longue série de pertes | Pire journée |
|---|---|---|---|---|---|---|---|
| Trade 1 seul | 53 | 55 % | +37,7 R | +23,2 / +14,5 | −4,5 R | 4 | −1 R |
| + second trade | 63 | 56 % | +47,4 R | +27,1 / +20,3 | −5,5 R | 5 | −2 R |
| **+ second trade + stop du trade 1 remonté** | **63** | **59 %** | **+51,2 R** | **+30,1 / +21,1** | **−4,0 R** | **3** | **−1,2 R** |
| idem, second trade à mi-risque | 63 | 59 % | +46,4 R | +28,2 / +18,2 | −3,5 R | 3 | −1 R |

Or par mois (R), trade 1 seul → avec second trade et stop remonté : déc. +1,3 → +2,1 ; janv. +5,1 → +9,3 ; févr. +8,9 → +9,8 ; mars +1,4 → +2,0 ; avr. +4,0 → +4,0 ; mai +2,5 → +3,0 ; juin 0,0 → 0,0 ; juil. +7,6 → +12,5 ; août +3,3 → +5,0 ; sept. +0,3 → +0,4 ; oct. +2,4 → +2,4 ; nov. +1,0 → +0,8.

Compte 3 actifs (second trade sur l'or seulement, stop remonté) : 152 trades, 53 % de gagnants, **+106,4 R** (au lieu de +92,9 R), pire creux **−8,5 R** (au lieu de −9 R), plus longue série 8, 0 mois négatif. Monte Carlo : résultat médian +97,7 R ; creux d'une année sur 10 −11,5 R, sur 100 −16,8 R (inchangé). À 1 % par trade : creux historique −9,0 % (au lieu de −9,5 %), probabilité de toucher −10 % dans l'année 19 % (au lieu de 21 %) ; à 0,75 % : −6,8 % et 4,3 %.

Conclusion : pour l'or, le second trade **avec** le stop du trade 1 remonté améliore tout (résultat, creux, séries, pire journée). Sans cette règle, il aggrave les mauvaises journées. Seulement 10 seconds trades sur l'année : à confirmer sur 2024–2025.

## 4 undecies. Validation sur 3 ans : US100 et SP500 (2024, 2025, 2026) — 27/11/2026

Règles exactes de la référence A, M1 FTMO exporté sur 3 ans, même fenêtre 10:00–11:00 NY, TP 3R. « 2024 » = 22/12/2023 – 21/12/2024, « 2025 » = 22/12/2024 – 21/12/2025, « 2026 » = 22/12/2025 – 25/11/2026.

| | Trades | Gagnants 3R | Résultat 3R | Résultat 2R | Pire creux | Plus longue série de pertes | Mois + / − |
|---|---|---|---|---|---|---|---|
| US100 2024 | 73 | 44 % | **+41,8 R** | +35,2 R | −11,7 R | 8 | 9 / 4 |
| **US100 2025** | 75 | **25 %** | **−19,2 R** | −11,8 R | **−23,8 R** | **10** | **3 / 9** |
| US100 2026 | 58 | 47 % | +30,8 R | +24,2 R | −4,0 R | 4 | 9 / 2 |
| SP500 2024 | 33 | 42 % | +17,1 R | +16,4 R | −4,0 R | 4 | 8 / 4 |
| **SP500 2025** | 40 | **30 %** | **−2,8 R** | −6,5 R | −10,5 R | 7 | 4 / 8 |
| SP500 2026 | 31 | 55 % | +24,4 R | +17,6 R | −3,0 R | 3 | 10 / 2 |
| **Les deux, 2025** | 115 | 27 % | **−22,0 R** | | **−29,1 R** | **14** | 5 / 8 |
| Les deux, 3 ans | 310 | 39 % | +92,1 R | | −29,1 R | 14 | 21 / 14 |

US100 2025 par mois (R) : janv. −3,6 ; févr. −0,5 ; mars +1,5 ; avr. +6,0 ; mai −6,0 ; juin −2,0 ; juil. −4,2 ; août −4,0 ; sept. +2,4 ; oct. −4,0 ; nov. −4,5 ; déc. −0,6.

- **2025 est une année perdante pour les deux indices**, en dehors des bornes « alarme » calculées sur 2026 seul (creux −16 R pour l'US100, série de 12 pertes). 2026 était une très bonne année, pas une année normale.
- Sur 3 ans, la règle reste gagnante : US100 +53,4 R, SP500 +38,7 R, soit environ +30 R par an à eux deux, mais avec un pire creux réel de **−32,7 R** frais compris (31/12/2024 → 14/11/2025).
- Monte Carlo sur les 3 ans (US100 + SP500) : résultat médian +25 R par an ; une année sur 10 environ +1 R ; année perdante 9 % du temps ; creux médian −11,8 R, une année sur 10 **−20,2 R**, une année sur 100 **−31,2 R** ; séries de pertes 9 / 13 / 19.
- Money management (perte max 10 %) : probabilité de toucher −10 % dans l'année : 0,25 % par trade → 0,2 % ; 0,33 % → 1,3 % ; 0,5 % → 10 % ; 0,75 % → 38 % ; 1 % → 67 %.
- Second trade sur 2024–2025 : US100 18 trades, 4 gagnants, −5,6 R ; SP500 18 trades, 10 gagnants, +9,2 R.
- **L'or n'est validé que sur 2026** : ses chiffres sont à revoir de la même façon dès que l'export M1 de 3 ans est terminé.

## 4 duodecies. Ce qui distingue 2025, et un « feu rouge » qui ne touche pas à la règle (27/11/2026)

Ce qui **n'explique pas** 2025 (US100 et SP500, mêmes règles) :
- le sens : achats et ventes perdent tous les deux (US100 2025 : achats 25 % de gagnants, ventes 26 %) ;
- la volatilité : range moyen de la séance (9:30–13:00 NY) de l'US100 de 167 à 452 pts en 2025, du même ordre qu'en 2024 (142 à 304) et 2026 ;
- l'« efficacité » de la séance ((clôture 13:00 − ouverture 9:30) / range) : 0,39 à 0,56 en 2025 contre 0,37 à 0,58 en 2024 ;
- la justesse du biais H4 (sens de la séance 9:30–13:00 NY) : 53 % des jours en 2024, 50 % en 2025 ;
- les mesures du trade (profondeur du Judas, taille du stop, jambe, heure) : 2025 entre 2024 et 2026.

2025 ressemble à une **période prolongée où les retournements après le Judas ne tiennent pas**, sans signature simple dans les prix. La seule mesure qui la détecte à temps est **le résultat récent de la règle elle-même**.

**Feu rouge par actif** (la règle ne change pas) : la règle continue d'être suivie chaque jour, trades pris ou non (Desk Key calcule déjà le résultat de chaque setup). Si la somme des **10 derniers setups** de l'actif (en R, à 3R) est **négative**, on ne trade pas cet actif (feu rouge) ; on reprend dès qu'elle redevient positive ou nulle.

| US100 + SP500 | Sans feu rouge | Avec feu rouge (10 derniers < 0 R) |
|---|---|---|
| 2024 | 106 trades, +58,9 R, creux −11,8 R | 97 trades, +55,9 R, creux −7,8 R |
| **2025** | 115 trades, **−22,0 R**, creux **−29,1 R** | **43 trades, −6,0 R, creux −11,7 R** |
| 2026 | 89 trades, +55,2 R, creux −5,3 R | 82 trades, +48,5 R, creux −5,3 R |
| **3 ans** | 310 trades, +92,1 R, **creux −29,1 R** | 222 trades, **+98,4 R**, **creux −11,7 R** |

Par actif : US100 2025, 26 trades pris sur 75 (−6,6 R au lieu de −19,2 R) ; SP500 2025, 17 sur 40 (+0,6 R au lieu de −2,8 R). En 2024 et 2026, le feu rouge ne s'allume presque pas (US100 64 sur 73 et 52 sur 58 ; SP500 33 sur 33 et 30 sur 31).

Robustesse (fenêtre de 6 à 20 setups, seuil −2, 0 ou +2 R) : toutes les variantes réduisent le creux sur 3 ans (−10 à −22 R au lieu de −29 R) avec un total de +64 à +105 R (+92 R sans filtre). La variante « 10 setups, seuil 0 » est dans la zone stable ; les chiffres précis varient selon le réglage (2025 entre −3 et −15 R).

Variantes moins bonnes : mi-risque au lieu de pause (2025 −14 à −16 R) ; un seul feu pour les deux indices (2025 −17 R).

## 4 septoctogies. Robot or avec les actifs réellement tradés — 22/12/2026

Demande : le plan or avec les autres actifs tradés pour de vrai (US100, SP500, or, FTSE après-midi et matin, chacun avec sa règle Desk Key). Scripts `pullback/all1.js` à `all4.js`, `all2.py`, `all3.py`. Challenge en une étape, frein à −3 %, garde-fou 2,8 %, or sans NFP ; avantage du backtest → divisé par deux.

| Risque robot / or DK / autres (FTSE matin × 0,8) | Réussite | Médiane (mois) | En 2 mois |
|---|---|---|---|
| 1,5 / 1 / 0 (plan or) | 97 → 79 % | 1,7 → 2,4 | 57 → 35 % |
| 0 / 1 / 1 (5 graphiques seuls) | 97 → 81 % | 1,3 → 2,2 | 66 → 38 % |
| **1,5 / 1 / 0,75** | **99 → 84 %** | **1,0 → 1,7** | 76 → 48 % |
| 1,5 / 1 / 1 | 97 → 79 % | 1,0 → 1,5 | 79 → 49 % |

R par année (2024 / 2025 / 2026 au 26/11) : robot +34,0 / +30,5 / +31,2 ; US100 +37,8 / +7,3 / +22,1 ; SP500 +18,4 / −2,2 / +19,0 ; or Desk Key +10,1 / +45,9 / +46,1 ; FTSE après-midi +16,7 / +5,7 / +8,3 ; FTSE matin +21,5 / +42,3 / +26,9.
Rejeu 100 000 $ (1,5 / 1 / 0,75) : validé le 25/01/2024 ; versé 79 970 / 93 900 / 99 760 $ ; avantage divisé par deux (médiane de 150 tirages) 20 900 / 33 400 / 49 300 $, 2,6 challenges achetés. Retirer un actif n'améliore pas la vitesse, quel que soit l'actif. Sans garde-fou : réussite 83 → 65 %, 15 → 24 % d'échecs sur la perte du jour. Corrélation par jour robot / reste : 0,02.

Règle du robot appliquée telle quelle à d'autres marchés : ne marche pas (US100 +6,6 / −0,8 / +8,2 ; SP500 −4,6 / +7,2 / −24,5 ; FTSE −16,5 / −12,1 / −32,1). Lecture `desk-bars` : FTSE, DAX, EUR/USD, GBP/USD et ASX sortent décalés d'une heure l'été (déjà exportés à la bonne heure) : ajouter 1 h.

## 4 sexoctogies. Robot or 1.00 : code MT5 vérifié contre le backtest — 22/12/2026

Le code du robot (`mt5/DeskUS_RobotOr.mq5`) est converti en C++ et exécuté dans un faux MT5 qui rejoue les bougies M1 de `desk_hist` (dossier `mt5/tests`). Janvier 2024 – novembre 2026 :

- **Signaux : 252 sur 252 identiques** (heure, sens, prix d'entrée et stop au centième), aucun en trop.
- **Trades : 222 sur 222**, un à la fois. Spread de 0,35 $ simulé : +33,9 / +30,1 / +31,3 R par année contre +33,9 / +30,6 / +31,2 au backtest. Les écarts viennent des fermetures plus tôt que 22:00.
- **Jours où l'or ferme plus tôt** : sans correction, 4 trades auraient passé la nuit ou le week-end (jours fériés américains, fin de séance entre 19:00 et 20:45 Paris). Le robot ferme à 18:45 ces jours-là, et à 21:40 les semaines de décalage d'heure d'été (fin de séance à 21:50).
- **Frein et garde-fou** : risque recalculé à part pour chaque trade, 0 écart, en une et en deux étapes. 30 cas particuliers contrôlés (versement, minuit à Paris, ordre en attente de Desk Key, position sans stop, NFP, jours fériés, compte réel refusé).
- **Desk Key 1.19** : lots identiques à la 1.18 sur 3 000 cas quand les règles du compte sont coupées. Le bloc des règles est le même, caractère pour caractère, dans les deux programmes.

Pas vérifié ici : la compilation dans MetaEditor, l'affichage du panneau et l'exécution chez le courtier (glissement, refus). C'est le rôle de la démo.

## 4 quinoctogies. Plan or : résultat en R et en argent sur un compte de 100 000 $, 2024 – 2026 — 22/12/2026

Demande : résultat annuel en R puis en argent réel, puis mois par mois, en partant d'un challenge FTMO 100k. Page : https://claude.ai/artifact/7L5apDWj8Pkr4CdRexB1jD. Scripts `pullback/an_real.py` (rejeu jour par jour), `an_real2.py`, `res_page.py`.

Règles : 4 quatuoroctogies (une étape, robot or 1,5 %, or de Desk Key 1 %, sans NFP, frein à −3 %, garde-fou 2,8 %). Challenge acheté le 01/01/2024, **validé le 22/07/2024** (6,7 mois : +10 % atteint fin janvier, mais la journée du 25/01 à +10,4 % bloque la règle du meilleur jour). Versement de 90 % en fin de mois, au moins 14 jours après le premier trade financé, reporté si le meilleur jour dépasse la moitié du gain ; le compte repart de 100 000 $ après chaque versement.

| Année | Robot | Or Desk Key | Total | Résultat du compte | Versé (90 %) | Versé si avantage divisé par deux (médiane de 400 tirages) |
|---|---|---|---|---|---|---|
| 2024 | +34,0 R | +10,1 R | +44,1 R | +43 490 $ (dont 22 640 $ pendant le challenge) | 20 480 $ (1 versement) | 0 $ |
| 2025 | +30,5 R | +45,9 R | +76,5 R | +70 830 $ | 63 940 $ (5) | 23 300 $ |
| 2026 (→ 26/11) | +31,2 R | +46,1 R | +77,3 R | +71 700 $ | 64 710 $ (4) | 37 100 $ |

Compte déjà financé en janvier 2024 : 40 450 $ versés en 2024. Mois perdants : 5 / 3 / 2. Un seul challenge acheté (2,7 en moyenne avec l'avantage divisé par deux). Un plafond de gain du jour (3 à 5 %) ne change rien. Part de 90 %, règle du meilleur jour et remise à zéro après versement : sites tiers, à vérifier.

## 4 quatuoroctogies. Challenge en 2 mois en médiane, seulement sur l'or — 22/12/2026

Précision de l'utilisateur : des règles **sur l'or uniquement**, 2 mois en **médiane**, réussite d'au moins 75 %. Page (même lien, mise à jour) : https://claude.ai/artifact/T9dyfFqMK4FpEUSM32qtYa. Scripts `pullback/om2.py` à `om9.js`, `om_page_build.py`.

**Pistes pour ajouter de bons trades** (R par année 2024 / 2025 / 2026, 3R, frais déduits, par rapport au robot : +33,9 / +30,6 / +31,2) :

| Piste | 2024 | 2025 | 2026 | Verdict |
|---|---|---|---|---|
| Or de Desk Key (sans NFP, 230 trades) | +10,1 | +45,9 | +46,1 | retenu |
| Ajout d'une position à +1R (stop à l'entrée, même objectif, 105 ajouts) | +9,5 | +14,9 | +22,5 | en option |
| Ré-entrée après un stop | −0,7 | +6,7 | +7,8 | irrégulier |
| Zones H1 sans H4 | +3,0 | +7,0 | −9,1 | non |
| Entrées 13:00 – 14:30 | −2,8 | +6,3 | −3,7 | non |
| Délai 60 – 75 min | −7,1 | +5,5 | −0,2 | non |
| Tendance MM50 seule | −3,4 | +13,3 | −5,0 | non |
| Contre-tendance sur H4 | −31,7 | −15,4 | −4,4 | non |
| Garder jusqu'au lendemain (écart) | −8,2 | −2,5 | −11,2 | non |
| Stop suiveur dès +2R à 1R (écart) | +4,1 | −7,6 | −7,3 | non |

Ajout à +1R : tient de +0,75R à +1,5R chaque année, mais moyenne nulle sur les 559 mêmes ajouts des signaux refusés (−0,01 R) : il amplifie l'avantage de la stratégie, il n'en crée pas. Corrélation par jour robot / or de Desk Key : 0,02.

**Réglages** (frein à −3 %, garde-fou du jour 4,6 % en deux étapes, 2,8 % en une ; backtest → avantage divisé par deux) :

| Réglage | Médiane | Réussite | En 2 mois |
|---|---|---|---|
| Robot seul 2 %, deux étapes | 2,9 → 3,8 mois | 94 → 71 % | 32 → 19 % |
| Robot seul 3 %, deux étapes | 2,0 → 2,2 | 84 → 58 % | 42 → 27 % |
| Robot seul 2 %, une étape | 2,1 → 2,6 | 93 → 70 % | 45 → 28 % |
| Robot 2 % + or Desk Key 1,25 %, deux étapes | 1,9 → 2,5 | 94 → 71 % | 50 → 29 % |
| **Robot 1,5 % + or Desk Key 1 %, une étape** | **1,7 → 2,4** | **97 → 81 %** | 57 → 36 % |

Départs réels chaque lundi (réglage conseillé) : médiane 2,8 / 1,5 / 1,7 mois en 2024 / 2025 / 2026, aucun perdu. 1 134 réglages parcourus : une dizaine tiennent les deux critères même avec l'avantage divisé par deux (une étape, frein à −5 %), de justesse et dans la marge d'erreur du tirage.

Conseil donné : une étape, robot 1,5 %, or de Desk Key 1 %, aucun trade les jours de NFP. Règles en une étape à vérifier sur ftmo.com (sites tiers ; frais non remboursés selon eux). En attente de la décision de l'utilisateur.

## 4 treoctogies. Challenge en 2 mois à 2 % : robot or avec les 5 graphiques — 22/12/2026

Demande de l'utilisateur : valider le challenge au plus tard en 2 mois, 2 % de risque par trade, risque divisé par deux à −3 %, réussite d'au moins 75 %. Page (même lien, mise à jour) : https://claude.ai/artifact/T9dyfFqMK4FpEUSM32qtYa. Scripts `pullback/tm4.py` (données), `tm_engine.js` (moteur), `tm5.js`, `tm_page.py`.

**Méthode.** Trades datés du robot or (3R, sans NFP) et des 5 graphiques (745 trades de l'onglet Simulateur, FTSE matin × 0,8), positions simultanées avec leurs vraies heures de sortie (`desk_setups.data.out` ; 35 manquantes remplacées par la durée médiane). Semaines tirées au hasard, 2 000 challenges ; la phase 2 démarre le lundi suivant. **Garde-fou du jour** : perte du jour + stops des positions ouvertes + nouveau trade ≤ 4,6 % (2,8 % en une étape), sinon le trade est réduit ou refusé. Moteur recoupé par un second calcul en Python : 151 départs réels, 0 écart.

Deux étapes, robot or à 2 %, frein à −3 %, garde-fou ; avantage du backtest → avantage divisé par deux :

| Compte | Validé en 2 mois | Validé au total | Durée médiane | Pire drawdown moyen |
|---|---|---|---|---|
| Or seul | 32 → 20 % | 94 → 71 % | 2,9 → 3,8 mois | 6,1 → 8,6 % |
| **Or + 5 graphiques à 1 %** | **75 → 45 %** | **97 → 77 %** | 1,3 → 1,7 mois | 6,0 → 8,7 % |
| Or + 5 graphiques à 1,25 % | 78 → 48 % | 95 → 71 % | 1,1 → 1,5 mois | 6,4 → 9,0 % |
| 2 % partout | 80 → 51 % | 86 → 60 % | 0,8 → 1,0 mois | 7,2 → 9,5 % |
| 2 % partout, sans frein ni garde-fou | 62 → 40 % | 63 → 41 % | 0,6 → 0,7 mois | 6,9 → 8,5 % |

- Sans garde-fou, le réglage conseillé perd 10 % des challenges sur la perte du jour (total 87 → 68 %). Sans frein : 79 % en 2 mois, total 90 → 68 %.
- Une étape, mêmes risques : 76 → 48 % en 2 mois, total 96 → 75 %.
- Corrélation par jour entre le robot or et les 5 graphiques : 0,02 (avec l'or de Desk Key : 0,04).
- Départs réels chaque lundi (réglage conseillé) : 2024 74 % validés en 2 mois et 3 perdus sur 53 ; 2025 79 %, 0 perdu sur 52 ; 2026 76 %, 0 perdu sur 38.

Conseil donné : robot or 2 %, 5 graphiques 1 %, frein à −3 %, garde-fou commun (à coder dans le robot et dans Desk Key, qui n'a qu'un avertissement). « Au plus tard en 2 mois » reste un objectif, pas une garantie. En attente de la décision de l'utilisateur.

## 4 duooctogies. Pullback or sans NFP : 2R contre 3R et simulateur de challenge FTMO — 22/12/2026

Demande : éviter le NFP ; comparer 2R et 3R (win rate, fréquence, drawdown) ; simulateur pour choisir le money management et l'objectif sur un challenge FTMO. Page : https://claude.ai/artifact/T9dyfFqMK4FpEUSM32qtYa. Scripts `pullback/sm0.py` à `sm2.py`, moteur `sm_engine.js`, page `sm_page.py`.

Règle : deux filtres (H4 obligatoire, pas d'entrée 13:00 – 14:30), délai d'une heure au plus entre la zone et l'entrée, **aucun trade les jours de NFP** (journée entière), frais déduits.

| Année | Objectif | Win rate | Trades / mois | Pire drawdown | Résultat | Pertes de suite | Objectif touché |
|---|---|---|---|---|---|---|---|
| 2024 | 2R | 53 % | 7,5 | 5,3 R | +23,7 R | 5 | 29 % |
| 2024 | 3R | 50 % | 7,3 | 5,9 R | +33,9 R | 6 | 22 % |
| 2025 | 2R | 48 % | 6,2 | 6,2 R | +21,8 R | 6 | 29 % |
| 2025 | 3R | 47 % | 6,1 | 6,2 R | +30,6 R | 6 | 22 % |
| 2026 (→ 26/11) | 2R | 52 % | 5,6 | 4,1 R | +20,6 R | 4 | 33 % |
| 2026 (→ 26/11) | 3R | 51 % | 5,6 | 4,1 R | +31,2 R | 4 | 25 % |

Sur les 68 trades qui touchent 2R, 50 vont à 3R, 14 ferment en gain avant, 4 finissent en perte. Semaines tirées au hasard : 3R bat 2R dans 99,9 % des tirages, 2,5R dans 98 %, 4R dans 68 %. Autres objectifs : 1,5R +27,5 / +12,6 / +16,8 ; 2,5R +28,4 / +24,6 / +28,9 ; 4R +31,7 / +29,6 / +28,4. Stop à l'entrée dès +1R (objectif 3R) : +24,4 / +20,7 / +31,2 ; dès +2R : +37,1 / +27,7 / +31,0.

**Simulateur** : semaines réelles tirées au hasard, 2 000 challenges par réglage, or seul sur le compte, perte flottante comptée. Colonnes : avantage du backtest, puis divisé par deux.

| Réglage (3R) | Réussite | Durée médiane | Pire drawdown moyen |
|---|---|---|---|
| Deux étapes, 1,25 % puis 1 %, sans protection | 96 % · 79 % | 4,6 · 6,9 mois | 5,1 · 8,0 % |
| **Deux étapes, 1,25 % puis 1 %, risque / 2 sous −3 %, arrêt après 2 pertes par jour** | plus de 99 % · 88 % | 5,1 · 8,5 mois | 4,8 · 7,6 % |
| Le même à 2R | 99 % · 84 % | 6,9 · 11,0 mois | 5,4 · 8,1 % |
| Deux étapes, 0,75 %, mêmes protections | plus de 99 % · 94 % | 7,4 · 13,3 mois | 3,8 · 6,3 % |
| Une étape, 1 %, mêmes protections | plus de 99 % · 90 % | 3,7 · 6,4 mois | 3,5 · 5,4 % |
| Une étape, 1 %, frein mais sans arrêt journalier | 87 % · 78 % | 3,5 · 5,8 mois | 3,4 · 5,1 % |

Le frein est la règle la plus utile. L'arrêt après 2 pertes par jour ne compte vraiment qu'en une étape (trois pertes à 1 % dépassent la limite de 3 % par jour). Augmenter le risque quand le compte gagne n'apporte rien. Sans aucun avantage, le plan conseillé réussirait encore 30 % du temps.

Règles supposées : deux étapes +10 % / +5 %, 5 % par jour, 10 % depuis le départ, 4 jours par phase ; une étape +10 %, 3 % par jour, 10 % sous le plus haut solde de fin de journée, meilleur jour au plus la moitié du gain. Règles et prix en une étape (79 / 199 / 319 / 499 / 999 €) lus sur des sites tiers, ftmo.com n'étant pas accessible depuis la session : à vérifier.

Conseil donné : 3R, deux étapes, 1,25 % puis 1 %, risque divisé par deux sous −3 %, arrêt après 2 pertes par jour. En attente de la décision de l'utilisateur. Robot non codé.

## 4 unoctogies. Pullback or : motifs des pertes, délai d'entrée, mois, saisons, sessions, annonces — 22/12/2026

Demande : chercher tout motif de perte à supprimer sans toucher à la performance ; regarder les mois, les saisons, les annonces, Londres contre New York. Page : https://claude.ai/artifact/3wvo76eJJr8UdTVY7PSb3p. Scripts `pullback/an0.py` à `an8.py`, calendrier `pullback/cal.py`. Base : les 351 trades de la règle à deux filtres (4 octogies).

**Seul motif retenu : le délai** entre le contact avec la zone (creux ou sommet du repli) et la bougie d'entrée.

| Délai (min) | Trades | Gagnants | R par trade |
|---|---|---|---|
| moins de 20 | 46 | 46 % | +0,49 |
| 20 à 40 | 101 | 50 % | +0,46 |
| 40 à 60 | 76 | 45 % | +0,27 |
| 60 à 90 | 77 | 38 % | −0,11 |
| plus de 90 | 51 | 37 % | −0,23 |

**Règle d'une heure** (délai ≤ 60 min), re-simulée un trade à la fois :

| Année | R avant → après | Trades | Pertes | Pire creux |
|---|---|---|---|---|
| 2024 | +21,2 → +30,0 | 139 → 93 | 77 → 48 | 10,6 → 7,1 R |
| 2025 | +26,1 → +28,5 | 105 → 75 | 59 → 41 | 6,2 → 6,2 R |
| 2026 (→ 26/11) | +21,7 → +29,0 | 107 → 67 | 61 → 35 | 5,4 → 4,4 R |

Seuils de 50 à 80 min : chaque année entre +21,5 et +32,0 R. Seuil choisi sur 2024 seul (50 min) : +22,3 R en 2025, +30,2 R en 2026. Séries de pertes inchangées (7, 6, 4).

**Contrôles.** 227 filtres simples essayés ; sur résultats mélangés, le meilleur filtre est aussi net dans 3 % des cas. Retirer autant de signaux au hasard ne fait jamais aussi bien sur la pire année (3 000 tirages). Contre-indication : sur les 2 849 signaux hors stratégie, le délai ne change rien (corrélation 0,01), et l'effet ne se retrouve pas sur les signaux propres aux tendances MM50 / MM200. Troisième filtre choisi sur les mêmes données : prévoir moins en réel. Après cette règle, 226 autres filtres testés, aucun ne bat le hasard (meilleur : 63 %).

**Mois et saisons (après la règle, 2024 / 2025 / 2026)** : hiver +3,8 / +9,7 / +1,5 ; printemps +7,4 / +2,2 / +9,7 ; été +18,8 / +12,0 / +17,7 ; automne 0,0 / +4,6 / +0,2. Juillet et mai gagnent chaque année, aucun mois ne perd trois fois. Pas de filtre.

**Sessions (après la règle)** : Londres 8:00 – 13:00 +21,2 / +29,8 / +11,5 (+0,61 R par trade, 3R touché 38 %) ; New York 14:30 – 20:00 +8,8 / −1,3 / +17,6 (+0,19 R, 3R touché 10 %, 58 % fermés à 22:00). Garder les deux. New York à 2R ou 1,5R : pas mieux.

**Annonces US (après la règle)** : jours sans +0,49 R par trade (145), jours avec +0,19 (90), écart dû au hasard 16 fois sur 100. NFP −4,0 / −2,1 / −2,1 (13 trades), CPI +6,4 / −2,0 / −2,1 (11), Fed +4,7 / +3,0 / +4,9 (7). Dates 2024 reprises de calendriers publics (sites officiels non accessibles depuis la session), 2025 – 2026 de `desk_events`, ISM corrigé des jours fériés ; pics de prix nets pour CPI, NFP et Fed, moins nets pour les petites annonces.

**Monte Carlo refait** (10 000 années) : médiane +29,9 R, pire creux moyen 7,2 R (10,0 avant), 1 sur 20 à 12,2 R (17,3), années négatives 1 % (5 %). Avantage divisé par deux : médiane +14,7 R, creux moyen 9,9 R, 12 % d'années négatives. Challenge en deux phases, avant → après (avantage / 2) : 0,5 % 98 → plus de 99 % (75 → 89) ; 0,75 % 93 → 99 % (71 → 87) ; 1 % 86 → 96 % (63 → 79) ; 1,25 % 78 → 92 % (56 → 72).

Conseil donné : ajouter la règle d'une heure, 0,5 % en démo puis 0,75 % si les nouveaux trades confirment. En attente de la décision de l'utilisateur.

## 4 octogies. Pullback or avec les deux filtres : Monte Carlo, séries de pertes et drawdown — 22/12/2026

L'utilisateur retient les deux filtres ensemble (niveau H4 obligatoire, pas d'entrée de 13:00 à 14:30) et demande un Monte Carlo. Page : https://claude.ai/artifact/YXDzWco5kSFLdFJqhTVW6R. Scripts `pullback/mc*.py`.

**Réel** (351 trades, 44 % gagnants, +0,20 R par trade) :

| Année | R | Plus longue série de pertes | Pire creux |
|---|---|---|---|
| 2024 | +21,2 (139) | 7 (02/02 – 22/02, −7,1 R ; 25/11 – 05/12, −6,6 R) | 10,6 R (16/08 – 06/12) |
| 2025 | +26,1 (105) | 6 (08/08 – 13/08, −6,2 R) | 6,2 R |
| 2026 (→ 26/11) | +21,7 (107) | 4 (trois fois) | 5,4 R |

**Monte Carlo** : 10 000 années de 52 semaines tirées avec remise parmi les 151 vraies semaines (~121 trades par an). Chaque colonne est classée à part.

| Année simulée | Pertes de suite | Pire creux | Semaines sans record | Résultat |
|---|---|---|---|---|
| Normale (médiane) | 6 | 9,2 R | 16 | +23,5 R |
| 1 sur 10 | 9 | 15,0 R | 33 | +4,9 R |
| 1 sur 20 | 10 | 17,3 R | 41 | −0,2 R |
| 1 sur 100 | 13 | 22,4 R | 50 | −10,1 R |
| Pire des 10 000 | 19 | 39,1 R | 52 | −26,0 R |

Moyennes : pire creux annuel 10,0 R, série 6,7 pertes, creux permanent 3,2 R sous le plus haut. 59 % des années font au moins +20 R, 5 % sont négatives. Avec un avantage divisé par deux (+0,10 R par trade) : creux moyen 12,8 R, 1 sur 20 à 22,9 R, série moyenne 7,7, médiane +11,7 R, 21 % d'années négatives.

| Risque par trade | Creux moyen | Creux 1 sur 20 | Challenge (2 phases) | Si avantage / 2 | Durée médiane |
|---|---|---|---|---|---|
| 0,5 % | 5,0 % | 8,6 % | 98 % | 76 % | 14 mois |
| 0,75 % | 7,5 % | 12,9 % | 93 % | 71 % | 9 mois |
| 1 % | 10,0 % | 17,3 % | 86 % | 63 % | 6 mois |
| 1,25 % | 12,5 % | 21,6 % | 79 % | 57 % | 4 mois |
| 1,5 % | 14,9 % | 25,9 % | 72 % | 53 % | 3 mois |

Or seul sur le compte, trades fermés uniquement (perte flottante non comptée), filtres choisis sur ces mêmes trades. Conseil : 0,5 % au départ, 0,75 % au plus sans confirmation ; pause au-delà de 13 pertes de suite ou de 22 R de creux. Non testé : l'effet combiné avec les autres actifs du compte.

## 4 novoseptuagies. Pullback or MM100 : les 79 trades perdants de 2026 — 22/12/2026

Demande de l'utilisateur : isoler les pertes de 2026 et montrer ce qui se passe. Règle : MM100 + pente H1, zone H1/H4, 3R (4 octoseptuagies). 130 trades du 01/01 au 26/11/2026 : 51 gagnants +83,9 R, 79 perdants −75,5 R. Scripts `pullback/lo*.py`.

| Situation (2026) | Trades | R | Ce qui se passe |
|---|---|---|---|
| Le prix ne part pas | 42 | −42,8 | 32 fois moins de 0,5R en faveur ; 22 fois le prix continue de plus de 1R au-delà du stop |
| Stop touché, puis ça repart | 17 | −17,4 | le prix refait au moins +1R au-delà de l'entrée le même jour, 9 fois les 3R ; 10 fois dépassement du stop ≤ 0,5R |
| Gain rendu | 12 | −12,3 | au moins +1R avant le stop, 5 fois plus de 1,8R |
| Fermé à 22:00 en perte | 8 | −2,9 | de −0,04 à −0,64 R |

**Comparé au hasard** (même minute, même risque relatif, jour et sens au hasard) : stop 55 % contre 52 % ; retour à l'entrée après le stop 52 % contre 56 % ; +1R avant le stop 17 % contre 21 %. Les pertes ne montrent pas d'anomalie, le stop n'est pas chassé plus qu'au hasard. Perdants et gagnants ont la même heure, le même risque, la même place devant et le même état du H1 à l'entrée.

| Correction, R par année | 2024 | 2025 | 2026 |
|---|---|---|---|
| Règle actuelle | +16,0 | +30,0 | +8,4 |
| Stop + 0,25 ATR H1 | +5,6 | +17,8 | +10,0 |
| Stop à l'entrée dès +1R | +5,8 | +14,9 | +10,5 |
| Reprise après un stop | +19,3 | +26,2 | +9,7 |
| Arrêt après une perte dans la journée | +17,7 | +20,4 | +10,4 |
| Tout fermer à 14:29 | +2,4 | +3,2 | +4,8 |
| Couper à 120 min si perdant | +28,1 | +21,7 | +11,1 |
| **Niveau H4 obligatoire** | +15,7 (156) | +24,4 (123) | +15,6 (112) |
| **Pas d'entrée 13:00 – 14:30** | +23,2 (147) | +27,7 (118) | +12,6 (123) |
| **Les deux ensemble** | +21,2 (139) | +26,1 (105) | +21,7 (107) |

Les deux ensemble : pire creux 10,6 R au lieu de 17,6. Prudence : filtres trouvés en regardant les pertes de 2026, une quinzaine d'essais ; retirer autant de signaux au hasard fait aussi bien que le filtre H4 dans 29 % des cas sur le total des trois années, 4 % des cas sur 2026. Achats 2026 −11,6 R, ventes +20,0 R, mais l'inverse en 2024 et 2025 : ne pas supprimer un sens. À suivre sur de nouveaux trades.

## 4 octoseptuagies. Pullback or avec moyenne mobile H1 et supports / résistances H1-H4 — 3 ans — 22/12/2026

Demande de l'utilisateur : tendance H1 par une moyenne mobile (tester 50, 100, 200), prix sur un support ou une résistance important (H1 et H4), puis en petite unité cassure de la moyenne et CHoCH avant le pullback. Page : https://claude.ai/artifact/UJUvMfUV9RbsFVEqZP6tTk

**Règle** (`pullback/ma_bt.py`, M1, 02/01/2024 – 26/11/2026) : creux = plus bas des 60 dernières minutes, clôturé sous la moyenne M1 ; support = pivot H4 (3 bougies de chaque côté, 60 jours, bougies alignées sur le serveur) ou au moins 2 pivots H1 (5 bougies, 15 jours) à moins de 0,25 amplitude H1 moyenne (14) ; clôture M1 au-dessus de la moyenne et du dernier sommet (CHoCH) ; petit repli ≥ 3 bougies et 25 % ; entrée à la clôture verte au-dessus du dernier plus haut ; stop 0,50 $ sous le creux ; 8:00 – 20:00, fermeture à 22:00 ; un trade à la fois ; frais 0,35 $. Ventes : l'inverse. Même moyenne en H1 et en M1. Setups contrôlés à l'œil avant les résultats.

| R par année, frais déduits (trades), sur zone | 2024 | 2025 | 2026 (→ 26/11) |
|---|---|---|---|
| MM50, sens H1, 3R | +9,2 (232) | +49,8 (207) | −6,8 (178) |
| MM100, sens H1, 3R | +24,5 (211) | +49,2 (183) | −12,1 (171) |
| MM200, sens H1, 3R | +5,6 (156) | +20,7 (143) | −12,5 (126) |
| MM50 + pente H1 (10 h), 3R | +3,6 | +33,6 | −10,2 |
| **MM100 + pente H1, 3R** | **+16,0 (164)** | **+30,0 (136)** | **+8,4 (130)** |
| MM200 + pente H1, 3R | +8,3 | +16,2 | −16,5 |
| MM100 + pente, 2R | +7,5 | +19,7 | −0,4 |
| MM100 + pente, **hors zone**, 3R | −34,3 | +18,6 | −10,3 |
| MM100, contre le H1 (retournement), 2R | −18,6 | −27,7 | +12,1 |
| M5, MM100, sens H1, 2R | −0,5 (56) | −2,5 (60) | −5,8 (51) |
| Exponentielle 200 + pente, 3R | +16,6 | +18,9 | +2,8 |

MM100 + pente, 3R : ~12 trades par mois, 41 % gagnants (16 % à l'objectif, 49 % au stop, 35 % fermés à 22:00), pire creux 17,6 R, 8 pertes d'affilée au pire, 12 derniers mois +10,2 R (138 trades), +0,13 R par trade ± 0,07 ; hasard −0,01, 1,4 % des tirages font aussi bien. Solidité : moyenne H1 de 80 / 90 / 110 / 120 (M1 = 100, pente) : 2024 et 2025 toujours positifs, 2026 −6,6 / +2,4 / +5,9 / −9,9 ; pente sur 5 / 20 / 40 h : 2026 +6,8 / +6,8 / −1,7.

Lecture : les zones H1/H4 et le sens du H1 apportent un vrai plus en M1 ; les retournements contre la moyenne perdent en 2024 et 2025 ; le M5 n'apporte rien. Environ 200 réglages comparés : le meilleur contient de la chance, et 2026 n'est pas confirmé (choisi sur 2024-2025, on aurait pris MM100 sans pente : −12,1 R en 2026). Creux trop grand pour 1 % de risque. Robot non codé.

## 4 septseptuagies. Pullback de tendance sur l'or, entrée à la clôture M1 au-dessus du dernier plus haut — 3 ans — 22/12/2026

Demande de l'utilisateur : robot automatique sur l'or, stratégie de tendance, pullback sur une zone de l'unité supérieure, entrée en M1. Règle finale : « lorsque le prix clôture en bougie verte au-dessus du dernier plus haut… le stop loss reste le même et l'objectif de 2R ». Page (schéma, vrais trades, tableaux) : https://claude.ai/artifact/UJUvMfUV9RbsFVEqZP6tTk

**Règle** (`pullback/pb_bt.py`, bougies M1 de desk_hist, 02/01/2024 – 26/11/2026) : tendance M15 par pivots de 2 bougies (sommet et creux plus hauts) ; zone = dernière bougie contraire avant la cassure de l'ancien sommet ; le prix revient toucher la zone ; CHoCH = clôture M1 au-delà du dernier sommet du repli (pivot 3 bougies) ; petit repli d'au moins 3 bougies et 25 % du rebond ; entrée à la clôture d'une bougie verte au-dessus du dernier plus haut ; stop à 0,50 $ sous le creux du pullback ; 2R ; 8:00 – 20:00 Paris, fermeture à 22:00 ; un trade à la fois ; annulé si clôture M15 sous la zone, nouveau sommet avant l'entrée ou 24 h ; frais 0,35 $. Ventes : l'inverse. Setups contrôlés à l'œil avant de regarder les résultats.

**12 derniers mois (27/11/2025 – 26/11/2026, demande de l'utilisateur)** : 157 trades, **−4,6 R**, 34 % gagnants (43 objectifs, 93 stops, 21 fermetures à 22:00), gain moyen +1,74 R, perte moyenne −0,96 R, frais 4,4 R, pire creux 15,8 R (24/06 → 20/11), 11 pertes d'affilée au pire, durée médiane 1 h 43. Hasard : 35 % des tirages font aussi bien. Par mois : nov. (3 trades) +3,6 ; déc. −10,2 ; janv. +0,6 ; févr. +7,1 ; mars +3,7 ; avr. −0,1 ; mai +1,0 ; juin +3,3 ; juil. −2,0 ; août −7,8 ; sept. +7,0 ; oct. −2,2 ; nov. −8,5. Achats −14,3 R, ventes +9,8 R. 12 – 16 h perd 18,5 R mais gagnait 17,5 R l'année d'avant : filtre rejeté. 8 – 10 h est positif trois années de suite (+9,7 / +2,3 / +9,1 R, environ 30 trades par an), piste choisie après coup parmi 6 tranches.

| R par année, frais déduits (trades) | 2024 | 2025 | 2026 (→ 26/11) |
|---|---|---|---|
| **Règle de l'utilisateur, 2R** | +10,5 (133) | −5,0 (158) | +2,0 (136) |
| Objectif 3R | +7,6 | +1,2 | +13,0 |
| Londres seul (8 – 14 h), 2R | +4,0 (79) | +2,1 (86) | +5,9 (73) |
| Londres seul, 3R | +1,2 | +7,2 | +15,9 |
| New York seul (14 – 20 h) | −2,2 | −1,5 | −4,2 |
| Tendance H1 d'accord | −3,2 | −3,6 | +6,0 |
| Tendance H4 d'accord | +2,1 (41) | −6,1 (58) | +14,4 (50) |
| Zone et tendance en H1 | −19,8 | +22,0 | −7,2 |
| Zone FVG / ancien sommet / sous 50 % | +2,3 / +1,6 / −7,1 | −12,2 / −25,0 / −18,3 | −0,9 / −3,0 / −13,2 |
| Entrée dès le CHoCH (même stop) | −24,0 | −12,7 | −14,1 |
| Stop sous le petit repli | −1,8 | −26,7 | +4,8 |

Environ 12 trades par mois, 39 % de trades gagnants (28 % à l'objectif, 56 % au stop, 16 % fermés à 22:00), pire creux 18,2 R. Hasard (même minute, même stop, sens tiré au sort) : −0,09 R par trade, 2,8 % des tirages font aussi bien : un petit avantage, mangé par les frais. Grille de 50 combinaisons en 2R (zone × M15 / H1 × horaires × filtre) : 1 positive les trois années (au plus +2,0 R par an), aucune à +10 R chaque année. Londres 3R : meilleur réglage, choisi après coup ; pire creux 25,1 R.

Correction : la première version laissait un trade ouvert après 22:00 les jours où les bougies s'arrêtent plus tôt (jours fériés US) ; les chiffres ci-dessus sont corrigés (écart de 3 R par an au plus sur la règle de base). Les moteurs Desk Sniper n'ont pas ce défaut.

Lecture : attendre la clôture vaut mieux qu'entrer dès le CHoCH, mais la règle ne suffit pas pour un challenge. Rejetée en l'état, robot non codé.

## 4 sexseptuagies. Desk Sniper v3 : rectangle M1, sortie d'un côté puis de l'autre, retournement — 3 ans, or et FTSE — 22/12/2026

Précision de l'utilisateur : « que le marché passe d'un côté et de l'autre du rectangle… c'est quand il casse l'autre côté que j'attends mon retournement », sur de petites unités de temps. Page (vrais exemples, année par année) : https://claude.ai/artifact/Go1WwgDiaQBxXhUEptxAhv

**Règle** (`snbt/accum2_bt.py`, M1, 02/01/2024 – 26/11/2026, bougies de desk_hist via `desk-bars`) : rectangle M1 de 20 min à 2 h (hauteur ≥ 4 bougies M1 médianes de la veille et ≤ 25 % de l'amplitude journalière médiane ; 3 touches en haut et 3 en bas ; 4 traversées du milieu ; chaque tiers au milieu). 1re sortie d'un côté au plus à 0,75 hauteur (sinon vraie cassure), retour dans le rectangle, puis sortie de l'autre côté dans l'heure (et pas plus tard que la durée du rectangle), pendant la séance (FTSE 8:00 – 16:30, or 8:00 – 20:00 Paris) ; au plus 0,75 hauteur au-delà avant la cassure M1 du dernier pivot dans l'heure, ordre au 50 % suivi 30 min, stop extrême ± marge ; objectif : côté de la 1re sortie (au moins 1R, sinon pas de trade), 2R ou 3R ; frais FTSE 1 pt, or 0,35 $. Premier réglage (sortie à 1 hauteur, 90 min, sans retour dans le rectangle ni cible ≥ 1R) rejeté au contrôle visuel : 2e sortie trop loin du rectangle.

Entonnoir sur 3 ans : or 4 590 rectangles dont le prix sort → 219 trades (1 826 vraies cassures du 1er côté, 1 792 sans sortie de l'autre côté, 413 vraies cassures de l'autre côté, 70 sans cassure M1, 108 non remplis, 162 cibles < 1R) ; FTSE 3 475 → 110 trades.

| R par année, frais déduits (trades) | 2024 | 2025 | 2026 (→ 26/11) |
|---|---|---|---|
| Or, côté de la 1re sortie | −1,6 (65) | +2,9 (86) | +19,2 (68) |
| Or, 2R | +3,1 | +5,5 | +8,5 |
| Or, 3R | +6,7 | +2,5 | +11,5 |
| Or H4 pas contre, côté de la 1re sortie | −4,9 (46) | +2,8 (45) | +11,0 (29) |
| FTSE, côté de la 1re sortie | −4,1 (25) | +8,7 (41) | −14,4 (44) |
| FTSE H4 pas contre, côté de la 1re sortie | −6,8 (15) | +7,3 (28) | −8,2 (28) |

Hasard (même minute, même stop, même objectif, sens tiré au sort) : or +0,09 R par trade contre −0,06 au hasard, 3,6 % des tirages font aussi bien ; FTSE comme le hasard. Les 6 derniers mois seuls (or : 43 trades, +0,52 R par trade, aucun mois négatif) venaient surtout de 2026. Lecture : le dessin correspond à la description de l'utilisateur ; l'or a un petit avantage réel mais sous +10 R par an deux années sur trois ; le FTSE, aucun. Pistes : 2e sortie qui prend une liquidité qui compte (plus haut / bas de la veille, range asiatique) ou à une ouverture ; mêmes rectangles en M5 avec la double sortie.

## 4 quinseptuagies. Desk Sniper v2 : accumulations AMD (rectangles), or et FTSE, 3 et 6 mois — 22/12/2026

Correction de l'utilisateur après 4 quattuorseptuagies : le robot ne doit pas s'armer à chaque liquidité prise, mais repérer des **accumulations**, « des gros rectangles de bougies pendant un certain temps », qui ressemblent visuellement à l'AMD. Page avec de vrais exemples : https://claude.ai/artifact/Go1WwgDiaQBxXhUEptxAhv

**Accumulation** (`snbt/accum_bt.py`, bougies M5, connue à la clôture de chaque bougie) : 1 h 30 à 6 h ; hauteur d'au moins 3 bougies M5 médianes et d'au plus 35 % de l'amplitude journalière médiane (20 jours) ; au moins 3 passages dans les 20 % du haut et 3 dans les 20 % du bas ; au moins 4 traversées du milieu ; chaque tiers du rectangle a sa clôture moyenne dans les 60 % du milieu (pas de V ni de pente). Premier réglage (1 h, 2 touches, sans le critère des tiers) rejeté au contrôle visuel : trop de V et de pentes. **Manipulation** : sortie du rectangle pendant la séance (FTSE 8:00 – 16:30, or 8:00 – 20:00 Paris) ; au-delà d'une hauteur de rectangle sans cassure M1 = vraie cassure, pas de trade ; une seule tentative par accumulation. Ensuite la mécanique du robot (cassure M1 du dernier pivot dans l'heure, 50 % suivi 30 min, stop extrême ± marge) ; objectifs 1R, 2R, 3R, côté opposé du rectangle ; frais comme 4 quattuorseptuagies.

Sorties de rectangle en 6 mois (27/05 – 26/11/2026) : FTSE 108 → 64 trades, 19 jamais remplis, 8 sans cassure M1, 17 vraies cassures ; or 162 → 82 trades, 39, 21, 20. Stop de départ touché : 2 trades sur 3 (or), plus d'1 sur 2 (FTSE).

| R par trade, frais déduits, 6 mois | Trades | 1R | 2R | 3R | Côté opposé | 3R par mois (juin → nov.) |
|---|---|---|---|---|---|---|
| FTSE sans filtre | 64 | −0,08 | +0,05 | +0,13 | +0,08 | −4,1 / −2,5 / +11,7 / −4,7 / +9,2 / −0,9 |
| FTSE H4 pas contre | 32 | −0,03 | +0,25 | +0,46 | +0,24 | −1,5 / −1,4 / +1,7 / −2,5 / +11,7 / +6,6 |
| Or sans filtre | 82 | +0,06 | −0,05 | −0,09 | +0,14 | +5,0 / −3,3 / +3,0 / −5,7 / −0,5 / −6,2 |
| Or H4 pas contre | 37 | +0,01 | −0,18 | −0,17 | −0,29 | +7,5 / −4,2 / −6,5 / −0,2 / +0,8 / −3,6 |

Sur les 3 derniers mois seuls, le FTSE H4 pas contre semblait fort (16 trades, 3R +0,99 R) : c'étaient octobre et novembre. Lecture : la détection ressemble aux rectangles tracés à la main, mais la sortie du rectangle est trop souvent la vraie cassure ; pas d'avantage régulier, ni sur l'or ni sur le FTSE. Piste : exiger que la manipulation prenne une liquidité qui compte (plus haut / bas de la veille, range asiatique) à une ouverture (Londres, New York), comme le FTSE matin qui tient sur 3 ans.

## 4 quattuorseptuagies. Desk Sniper (robot déclenché à la main) : backtest 3 mois, or et FTSE — 22/12/2026

Demande de l'utilisateur : avant de coder le robot manuel (maquette https://claude.ai/artifact/UpCwL2gu1JTmSX1Py3JBxv), le tester sur les 3 derniers mois, or et FTSE, à chaque prise de liquidité après un range ou des equals, en suivant la tendance ou en l'ignorant.

**Règle simulée** (`snbt/sniper_bt.py`, bougies M1 de desk_hist via la fonction de lecture `desk-bars`, du 27/08 au 26/11/2026, fin de l'export) : niveaux de liquidité sur M5, soit deux sommets (creux) à 0,02 % près non cassés entre eux (equals), soit le haut / bas d'une heure serrée (hauteur ≤ 2,5 bougies M5 médianes : range), valables 4 h. Prise du niveau pendant la fenêtre (FTSE 8:00 – 16:30 Paris, or 8:00 – 20:00) : le robot « s'arme » dans le sens opposé, suit l'extrême, attend dans l'heure une clôture au-delà du dernier pivot avant l'extrême (copie de Desk Key), pose une limite au 50 % suivie tant que la jambe s'allonge (30 min pour remplir), stop extrême ± marge (FTSE 3 pts, or 1 $), sortie forcée 17:30 (FTSE) / 22:00 Paris (or). Objectifs 1R, 1,5R, 2R, 3R, aucun ; stop suiveur : à chaque clôture au-delà du dernier pivot, stop sur le sommet (creux) du rebond + marge. Frais : spread FTSE 1 pt, or 0,35 $ (≈ 0,08 – 0,09 R par trade). Une attente à la fois ; chaque signal compté. Tendance H4 / H1 de Desk Key. Hasard : même heure, même distance de stop, sens tiré au sort.

| (R par trade, frais déduits ; R par mois 27/08 – 26/09 · 27/09 – 26/10 · 27/10 – 26/11) | Trades | 1R | 2R | 3R |
|---|---|---|---|---|
| Or M1, sans filtre | 309 | −0,02 | +0,01 | +0,06 (+5 / +26 / −12) |
| Or M1, H4 dans le sens | 136 | −0,10 | −0,07 | +0,02 |
| Or M5, sans filtre | 87 | +0,08 | +0,22 (+8 / +2 / +9) | +0,23 |
| FTSE M1, sans filtre | 210 | −0,10 | −0,03 | +0,04 |
| FTSE M1, H4 pas contre | 120 | −0,03 | +0,18 (+9 / 0 / +13) | +0,28 (+8 / +6 / +21) |
| FTSE M1, H1 + H4 dans le sens | 49 | +0,08 | +0,50 | +0,71 (+10 / −7 / +32) |
| FTSE M5 | 49 | −0,10 | −0,17 | −0,08 |

Lecture : à 1R, aucune version n'a d'avantage clair (le signal pris à chaque prise de liquidité ne suffit pas). Seul le FTSE en M1 avec le H4 pas contre gagne à 2R et 3R, chaque mois à 3R, et fait mieux que le sens au hasard (2,7 % des tirages font aussi bien à 2R) ; mais c'est le meilleur de 160 combinaisons testées sur 3 mois, et les ventes portent presque tout (+0,52 R contre +0,06 R aux achats) : à confirmer sur 6 mois puis 3 ans. Or : rien en M1 ; en M5, +0,22 R à 2R mais pas mieux que le hasard (19 % des tirages) ; les prises de **range** marchent nettement mieux que les **equals** (M1 2R : +0,21 contre −0,13 ; M5 : +0,77 contre −0,12, 33 trades). Stop suiveur : moins de R que les objectifs fixes 2R / 3R, mais plus de gagnants (37 → 42 % au FTSE) et des séries plus courtes ; sans objectif, il vaut mieux que rien (FTSE M1 sans filtre : +0,08 R contre −0,05 R, positif les 3 mois). Retournement : à l'or, 2 trades sur 3 qui touchent +1R reviennent au stop sans objectif ni suiveur (35 % des trades) ; au FTSE, 1 sur 2 (24 %). En réel, l'utilisateur choisira ses opportunités : ce test prend tous les signaux (4,7 par jour à l'or, 3,4 au FTSE).

## 4 terseptuagies. Simulateur : compte à 5 graphiques, meilleures stratégies à 12, 24 et 36 mois — 02/12/2026

Demande de l'utilisateur : mettre dans l'onglet Simulateur la meilleure simulation possible sur 12, 24 et 36 mois.

**Données du simulateur** (`assets/sim.js`) : compte tel qu'il se trade avec Desk Key 1.17 / 1.18, en R du risque de base : US100, SP500, or (3R, feu rouge sur les indices, second trade de l'or), FTSE de l'après-midi (2R) et FTSE matin (liquidité externe) pondéré 0,8 (coefficient de Desk Key). 750 séances du 02/01/2024 au 25/11/2026, frais compris. Contrôle : la série à 3 actifs recalculée redonne exactement l'ancienne (0 écart). Total +306,7 R au lieu de +203,5 R ; pire journée −3,33 R au lieu de −2,38 R (à 1,5 % : −5,0 %, juste à la perte du jour). Moteur : risque propre à la phase 2 (`rp2`) ; onglet : champ « Challenge, phase 2 », durée 36 mois, plan choisi par défaut (1,25 % puis 1 %). Challenge seul : 1,25 % puis 1 % : 92,7 % (phase 1 97,7 %, phase 2 94,8 %, 36 séances) ; 1,5 % sur les deux phases : 87,6 % (29 séances).

**Recherche** (`best/search.js`) : budget 1 200 €, hypothèses de l'onglet (rythme FTMO, part 80 %, plan d'évolution, plafond 400 k$, sans Prime ni Supreme, avantage du backtest). 4 480 réglages par durée : départ (1 × 10k à 1 × 200k, 2 × 25k à 2 × 100k, 3 × 50k, 4 × 25k, en même temps ou l'un après l'autre), réinvestissement (non, 50k, 100k, 200k), challenge (1 %, 1,25 %, 1,5 %, phase 2 identique ou à 1 %), financé (1 % à 1,75 %), coussin (0 ou 5 %), compte au repos (non, rotation). Tri grossier sur 400 parcours, puis les 30 meilleurs sur 2 000 parcours (graine 7, comme l'onglet). Choix : plus haut gain net moyen ; à 1 % près, le moins de parcours sans aucun versement.

| | 12 mois | 24 mois | 36 mois |
|---|---|---|---|
| Réglage | 1 × 100k, réinvestir en 200k | 1 × 50k, réinvestir en 100k | 1 × 50k, réinvestir en 100k |
| Risque (challenge · financé) | 1,5 % · 1,5 % | 1,5 % · 1,5 % | 1,5 % · 1,5 % |
| Gain net moyen (médiane) | 312 k€ (314) | 1 019 k€ (1 012) | 1 975 k€ (1 993) |
| 1 parcours sur 10 · aucun versement | 118 k€ · 3,8 % | 642 k€ · 0,5 % | 1 292 k€ · 0,8 % |
| Moitié de l'avantage | 90 k€ · 20 % sans versement | 329 k€ · 8 % | 642 k€ · 8 % |
| Plan de l'utilisateur (50k, 1,25 % puis 1 %, financé 1,5 %) | 264 k€ (−16 %) | 970 k€ (−5 %) | 1 915 k€ (−3 %) |

Lecture : coussin de 5 %, financé à 1,5 % et pas de compte au repos gagnent partout ; le financé à 1,75 % perd (la pire journée y dépasse 5 %). Le challenge à 1,5 % sur les deux phases rapporte un peu plus que le plan à 1,25 % puis 1 % (un challenge raté ne coûte que son prix et on le rachète, la vitesse compte), mais réussit moins souvent (88 % contre 93 %). L'écart fond avec la durée : 16 % sur 12 mois (où le meilleur démarre avec un 100k), 3 à 5 % sur 24 et 36 mois. Sur 12 mois, démarrer à 100k est fragile si l'avantage baisse (1 parcours sur 5 sans versement avec la moitié de l'avantage). Plan complet (caisse 10 000 €, 70 % vers le compte propre jusqu'à 100 k€) refait sur ces données : strategie-financement.md.

## 4 duoseptuagies. FTSE matin : durée des trades, gagnants ou perdants — 02/12/2026

Question de l'utilisateur : le FTSE du matin peut durer toute la journée ; ceux qui durent finissent-ils gagnants ou perdants ? Le win rate est bas mais le ratio est bon.

Règle finale (4 octosexagies : 8:00, cassure nette ≥ 10 % de la jambe, H4 pas contre, liquidité externe ≥ 1R, sortie 17:30 Paris), 180 trades du 02/01/2024 au 25/11/2026, objectif liquidité externe, frais déduits (au moins 0,05 R). Script `asia/ftse_duree.py`.

| Fin du trade | Trades | Gagnants | R par trade | Total |
|---|---|---|---|---|
| Le matin (avant 12:00 Paris) | 144 (80 %) | 34 % | +0,12 | +17,8 R |
| L'après-midi (12:00 – 17:29) | 28 (16 %) | 54 % | +2,11 | +59,1 R |
| Encore ouvert à 17:30 (sortie à l'heure) | 8 (4 %) | 6 sur 8 | +1,73 | +13,8 R |

| Durée | Trades | Gagnants | R par trade |
|---|---|---|---|
| Moins de 30 min | 54 | 11 % | −0,77 |
| 30 min – 1 h | 54 | 39 % | +0,10 |
| 1 – 2 h | 28 | 50 % | +0,87 |
| 2 – 4 h | 15 | 80 % | +2,76 |
| Plus de 4 h | 29 | 59 % | +2,11 |

Lecture : les pertes arrivent vite (stop touché en 36 min en médiane), les gains prennent du temps (liquidité touchée en 70 min en médiane). Un trade encore ouvert après 1 h gagne 60 % du temps (+1,76 R par trade). Les trades qui durent jusqu'à l'après-midi font les deux tiers du résultat, chaque année (2024 +21,9 R, 2025 +16,0, 2026 +21,2). Gain moyen 3,1 R pour une perte moyenne de 1 R : la règle gagne dès 24 % de gagnants ; elle en a 39 %. À ne pas faire : couper le trade à midi ou le resserrer tôt ; c'est le trade long qui paie. Le journal de l'application montre maintenant la durée de chaque trade (colonne « Durée », Desk Key 1.18).

## 4 unseptuagies. Money management : risque par actif, par phase, départs réels, mois par actif — 02/12/2026

Demande de l'utilisateur : protéger et augmenter la réussite du challenge par le money management (même risque partout, ou risque par actif, ou 1,25 % / 1 %) ; tableaux mois par mois pour chaque actif ; réussite phase 1 et phase 2 à 1 %, 1,25 % et 1,5 % ; l'hiver est une période faible ; avis. Puis : mettre en ligne et écrire le profil FTSE matin.

Scripts : `asia/mm_an.py` (séries en % par schéma de risque, départs réels, R par mois et par actif), `asia/mm_phase.py` (risque différent en phase 1 et en phase 2, même méthode que le simulateur), `asia/mm_hist2.py` ; challenge `asia/chal3.js` (20 000 parcours × 5). FTSE matin : liquidité externe, H4 pas contre.

| Risque par trade | Phase 1 | Phase 2 | Réussite | Délai médian |
|---|---|---|---|---|
| Aujourd'hui (sans FTSE matin), tout à 1 % | 97,4 % | 96,1 % | 93,6 % | 51 séances |
| Aujourd'hui, tout à 1,25 % | 93,0 % | 93,6 % | 87,1 % | 42 |
| Aujourd'hui, tout à 1,5 % (actuel) | 91,3 % | 93,3 % | 85,3 % | 36 |
| Aujourd'hui, 1,5 % puis 1 % en phase 2 | 91,5 % | 97,2 % | 88,9 % | 41 |
| Avec FTSE matin, tout à 1 % | 99,1 % | 93,7 % | 92,8 % | 41 |
| Avec FTSE matin, tout à 1,25 % | 97,8 % | 92,3 % | 90,3 % | 32 |
| Avec FTSE matin, tout à 1,5 % | 87,0 % | 87,3 % | 75,9 % | 28 |
| 1,5 %, FTSE matin 1 % | 95,1 % | 91,1 % | 86,7 % | 29 |
| 1,5 %, les deux FTSE 1 % | 96,1 % | 92,6 % | 89,0 % | 29 |
| or 1,5 %, indices 1,25 %, FTSE 1 % | 96,7 % | 91,4 % | 88,4 % | 33 |
| 1,25 %, FTSE matin 1 % | 97,9 % | 92,7 % | 90,7 % | 34 |
| Phase 1 à 1,5 % (matin 1 %), phase 2 à 1 % | 95,2 % | 94,6 % | 90,0 % | 32 |
| **Phase 1 à 1,25 % (matin 1 %), phase 2 à 1 %** | **97,8 %** | **94,4 %** | **92,3 %** | **36** |
| Phase 1 à 1,5 % (matin 1 %), phase 2 à 1,25 % (matin 1 %) | 95,2 % | 92,9 % | 88,4 % | 30 |

**Départs réels** (un challenge démarré à chaque séance de 2024 à 2026, joué sur les séances qui suivent, ≈ 700 départs) : aujourd'hui à 1,5 % : 81 % (hiver 69 %, printemps 67 %, été 96 %, automne 90 % ; janvier 55 %, février 61 %, mars 51 %, avril 52 %) ; aujourd'hui 1,5 % puis 1 % : 87 % ; avec FTSE matin tout à 1,5 % : 81 % (automne 69 %) ; 1,5 % (matin 1 %) puis 1 % : 88 % ; **1,25 % (matin 1 %) puis 1 % : 92 %** (hiver 97 %, printemps 84 %, été 99 %, automne 87 % ; avril et septembre 72 %).

**Par actif** (R bruts frais déduits, 2024 / 2025 / 2026 ; R par trade ; gagnants) : US100 +37,8 / +7,3 / +22,1, +0,43, 41 % ; SP500 +18,4 / −2,2 / +19,0, +0,44, 43 % ; or +9,2 / +45,8 / +46,1, +0,43, 51 % ; FTSE après-midi +16,7 / +5,6 / +8,3, +0,32, 47 % ; FTSE matin +21,5 / +42,4 / +26,9, +0,50, 39 %. Corrélations des mois entre actifs : de −0,25 à +0,30. Octobre faible sur le compte les trois années (FTSE matin négatif chaque année, US100 et FTSE après-midi deux fois sur trois).

Page : https://claude.ai/artifact/AMw62EKPNbqyKQaTLbSMsw

**Conclusion.** Avec le FTSE du matin, ne pas jouer 1,5 % partout. Proposé : phase 1 à 1,25 % (FTSE matin 1 %), phase 2 à 1 % (92 % au tirage et sur les départs réels, 34 à 36 séances) ; plus offensif : phase 1 à 1,5 % (FTSE matin 1 %), phase 2 à 1 % (88 à 90 %, 32 séances). Mis en ligne : Desk Key 1.17 (profil FTSE matin, coefficient de risque par graphique, 0,8 par défaut).

## 4 septuagies. Séries de pertes des deux FTSE, risque, fréquence, mois par mois — 02/12/2026

Demande de l'utilisateur : trouver comment réduire les séries de pertes du FTSE (matin + après-midi) sans baisser la performance (le feu rouge actuel ne conviendrait pas tel quel) ; fréquence des trades ; périodes faibles et fortes mois par mois, chaque année, et en moyenne. Mise en ligne et tuto du second graphique FTSE : après ce choix.

Scripts : `asia/ftse_ser.py`, `asia/ftse_rules.py`, `asia/ftse_mc.py`, `asia/ftse_size.py`, `asia/ftse_freq.py`. FTSE matin : liquidité externe, H4 pas contre ; FTSE après-midi : actuel (2R).

**Les pertes ne s'enchaînent pas.** 277 trades FTSE : 58,1 % de pertes ; après une perte 60,2 % ; après deux 57,7 %. Pire série observée 12 ; si l'ordre des trades était dû au hasard : médiane 9, 90 % 12, 95 % 13.

**Règles testées (FTSE matin + après-midi, R 2024 / 2025 / 2026, pire série)** : sans règle +38,2 / +48,0 / +35,2, 12 ; feu rouge 10 derniers setups < 0 : +23,7 / +45,8 / −1,9, 12 ; feu rouge 5 derniers : +24,3 / +39,6 / +10,2, 9 ; feu rouge 20 derniers : +36,1 / +48,0 / −5,5, 11 ; feu rouge séparé par FTSE (5) : +24,2 / +34,4 / +6,6, 6 ; pause après 4 pertes jusqu'à un setup gagnant : +33,5 / +45,5 / +24,5, 8 ; après 5 : +31,3 / +46,2 / +22,1, 9 ; après 6 : +31,9 / +48,0 / +36,8, 9 ; une seule perte FTSE par jour : +33,1 / +46,6 / +35,4, 12 ; arrêt de la semaine après 2 pertes : +31,3 / +47,3 / +24,3, 12 ; matin moitié à 1R : +33,7 / +29,8 / +27,8, 12 (série −9,1 R au lieu de −13,1 R).
- Monte Carlo (3 ans de trades tirés au hasard, 5 000 fois) : sans règle, pire série médiane 9, 95 % 14, R médian 122 ; pause après 4 / 5 / 6 / 7 pertes : 95 % 13 / 13 / 13 / 14, R médian 108 / 113 / 117 / 119. Les pauses ne réduisent presque pas les séries et coûtent ; le 12 → 9 du passé tient à l'ordre des trades.

**Risque sur le FTSE (compte entier, R au risque de 1,5 %, challenge deux phases, 20 000 parcours × 5)** :
- aujourd'hui : +82,1 / +56,5 / +95,5, creux −14,9, 85,3 %, 36 séances ;
- les deux FTSE tout à 1,5 % : +103,6 / +98,9 / +122,4, −13,5, 75,9 %, 28 ;
- FTSE matin à 1 % : +96,4 / +84,7 / +113,4, −12,8, 86,7 %, 29 ;
- FTSE matin à 1,25 % : +100,0 / +91,8 / +117,9, −13,1, 79,4 %, 28 ;
- les deux FTSE à 1 % : +90,9 / +82,9 / +110,6, −12,0, 89,0 %, 29 ;
- tout à 1,25 % : 90,3 %, 32 séances ;
- matin H4 dans le sens, matin à 1 % : +93,1 / +79,4 / +113,9, −14,2, 87,2 %, 29.
Raison principale : le pire jour (02/11/2026, US100, or ×2, FTSE matin) fait −3,56 R, −5,3 % à 1,5 % (limite du jour) ; avec le matin à 1 %, −3,17 R.

**Fréquence** : aujourd'hui 16,1 trades par mois, 3,7 par semaine (max 9), 54 % des séances, 7 semaines sans trade en 3 ans ; avec le FTSE matin 21,3 par mois, 4,9 par semaine (max 11), 66 % des séances, 1 semaine sans trade, 50 jours à 3 trades ou plus (27 aujourd'hui). FTSE matin 5,1 par mois, FTSE total 7,9.

**Mois par mois** (compte avec les deux FTSE, matin à 1 %, moyenne des 3 ans) : janv. +10,7, févr. +3,8, mars +6,7, avr. +9,2, mai +14,6, juin +5,7, juil. +15,5, août +9,0, sept. +13,0, oct. −0,1 (+1,3 / +1,3 / −3,0), nov. +7,8, déc. +3,5. Mois négatifs : 4 sur 35 (févr. et mars 2024, juin 2025, oct. 2026) contre 7 aujourd'hui. Saisons (2024 / 2025 / 2026) : hiver +15 / +12 / +23, printemps +47 / +25 / +20, été +21 / +26 / +44, automne +14 / +22 / +27. FTSE matin seul : août et octobre négatifs les trois années (à surveiller) ; février – avril 2025 +10,6 / +12,2 / +8,9.

Page : https://claude.ai/artifact/9raipkHLfwZv23ADG9dwMm

**Conclusion.** Pas de feu rouge ni de pause pour le FTSE : ses pertes sont indépendantes. Le levier est le risque du FTSE du matin : 1 % (les autres à 1,5 %) donne plus de réussite et plus de R qu'aujourd'hui. Prochaine étape, après accord de l'utilisateur : Desk Key 1.17 (profil « FTSE matin » avec risque propre), tuto du second graphique UK100, mise en ligne.

## 4 novemsexagies. FTSE du matin (London reversal) ajouté au compte : challenge, séries, Monte Carlo — 02/12/2026

Demande de l'utilisateur : ajouter le FTSE du matin (liquidité externe + H4 pas contre) au compte et simuler le challenge ; voir s'il est possible et rentable de ne pas prendre de trade l'après-midi tant que le trade du matin est ouvert ; voir s'il se combine mieux avec les 3 actifs, avec ou sans le FTSE de l'après-midi ; séries de pertes, pire creux, Monte Carlo, réussite, win rate du FTSE au global.

Scripts : `asia/lr_combo.py`, `asia/lr_combo2.py`, `asia/lr_final.py` ; challenge `asia/chal3.js` (moteur du simulateur, deux phases, 20 000 parcours, moyenne de 5 tirages). Compte de base : US100 + SP500 + or tels que tradés (3R, feu rouge, second trade de l'or, frais 0,05 R). FTSE après-midi : 2R, Judas après 8:50 NY, H1 + H4. FTSE matin : règle 4 octosexagies, frais au moins 0,05 R. Séances du 02/01/2024 au 25/11/2026.

| Compte | 2024 | 2025 | 2026 | Gagnants | Pire série | Pire creux | Challenge 1,5 % | Challenge 1,25 % |
|---|---|---|---|---|---|---|---|---|
| 3 actifs | +65,4 | +50,8 | +87,2 | 46 % | 8 (−8,4 R) | −13,1 | 81,6 % · 39 séances | 87,6 % · 47 |
| + FTSE après-midi (actuel, 4 graphiques) | +82,1 | +56,5 | +95,5 | 46 % | 10 (−10,6) | −14,9 | 85,3 % · 36 | 87,1 % · 42 |
| + FTSE matin à la place (4 graphiques) | +86,9 | +93,2 | +114,1 | 44 % | 10 (−10,0) | −16,3 | 75,5 % · 29 | 82,0 % · 35 |
| + les deux FTSE (5 graphiques) | +103,6 | +98,9 | +122,4 | 45 % | 12 (−11,8) | −13,5 | 75,9 % · 28 | 90,3 % · 32 |
| + les deux, matin H4 dans le sens | +98,6 | +90,9 | +123,1 | 46 % | 14 (−15,1) | −15,7 | 84,7 % · 26 | 92,0 % · 33 |
| + les deux, matin à 2R | +101,3 | +75,6 | +105,4 | 46 % | 11 (−10,8) | −13,8 | 77,2 % · 30 | 94,1 % · 38 |

- Monte Carlo (années de 12 mois tirés parmi les 35 mois) : actuel médiane +80 R, 5 % pire +39 R, creux à 95 % −17,3 R ; les deux FTSE +107 à +111 R, 5 % +62 à +67 R, creux à 95 % −17,1 à −18,4 R ; série de pertes à 95 % 12 à 15 ; année négative ≤ 1 sur 10 000.
- Pourquoi 1,5 % coince : pire jour −3,56 R (−5,3 % à 1,5 %, limite du jour), jours à −2,67 R ou pire : 9 contre 2 ; avec le H4 dans le sens du trade, le matin trade moins et la réussite reste à 85 %, en 26 séances au lieu de 36. À 1,25 %, toutes les versions « les deux FTSE » dépassent l'actuel (90 à 94 %, 32 à 38 séances).
- 4 ou 5 graphiques : garder le FTSE de l'après-midi est mieux (6 à 17 R de plus par an ; à 1,25 % 90 – 92 % contre 82 – 88 % ; à 1,5 % égalité).
- Pas d'entrée l'après-midi tant que le matin est ouvert : faisable (Desk Key voit la position du matin), pas rentable. FTSE après-midi seulement : 2 trades retirés (+3,0 R), réussite 75,9 → 73,5 % ; toutes les entrées : 12 trades retirés (+9,9 R : US100 3, SP500 1, or 6, FTSE 2), 73,0 % ; FTSE matin seul avec les 3 actifs : 10 trades (+6,9 R), 75,5 → 75,4 %.
- FTSE au global (matin H4 pas contre + après-midi) : 277 trades sur 3 ans (≈ 8 par mois), 42 % de gagnants (45 / 44 / 37 % par année ; matin 39 %, après-midi 47 %), +38,2 / +48,0 / +35,2 R, pire série 12 (−13,1 R), pire creux −13,1 R. Avec le matin H4 dans le sens : 211 trades, 44 %, +33,2 / +40,1 / +35,9 R.

Page : https://claude.ai/artifact/75Lg8ZwomeUoLjyQDeaqSu

**Conclusion.** Le FTSE du matin fait beaucoup progresser le compte en R, mais au risque actuel de 1,5 % il fait baisser la réussite du challenge, sauf avec le filtre H4 dans le sens du trade (même réussite, 10 séances de moins). À 1,25 %, ajouter les deux FTSE donne plus de réussite et un délai égal ou plus court qu'aujourd'hui. Garder le FTSE de l'après-midi. Ne pas bloquer l'après-midi. Choix du risque : à l'utilisateur.

## 4 octosexagies. London reversal de l'utilisateur, cassure nette, objectifs 2R / 3R / liquidité externe, annonces — 02/12/2026

Demande de l'utilisateur : viser 2 – 3R ou la liquidité externe ; mesurer combien de fois la liquidité externe est touchée et ce qu'elle rapporte ; « les trades souvent gagnants se font avec des cassures nettes qui créent de l'imbalance » ; se concentrer sur FTSE, EUR/USD et GBP/USD ; vérifier si les annonces économiques pilotent les entrées forex ; donner le win rate.

Moteur : fonction desk-lrev2 (lecture seule), script `asia/lr2_run.py` et analyses `asia/lr2_an.py`, 2024 – 27/11/2026, prix FTMO. Vérifié identique à desk-lrev v1 sur la variante commune. Variantes : début 8:00 / 9:00 Paris ; cassure de structure M1 ou M5, avec ou sans FVG dans la jambe ; prise de liquidité simple ou clôturée ; entrée à la clôture ou en limite 50 % ; filtres aucun / H4 / H4 pas contre ; objectifs 1R, 2R, 3R, liquidité externe ; sortie au plus tard 17:30 Paris. Mesures par trade : taille du FVG, corps de la bougie de cassure, dépassement du pivot (en part de la jambe), profondeur de la prise de liquidité.

**Imbalance et cassure nette.** Exiger un FVG ne trie presque rien en M1 (il y en a presque toujours un). La taille du FVG n'explique pas les gains. En revanche, sur le FTSE, la netteté de la cassure compte : quand la bougie de cassure clôture loin au-delà du pivot (tiers haut), le résultat est positif chaque année (+20 / +12 / +14 R, objectif liquidité), et négatif pour le tiers bas. Même chose avec le corps de la bougie de cassure. Sur l'EUR/USD c'est l'inverse, et sur le GBP/USD rien.

**Règle FTSE retenue (candidat)** : dès 8:00 Paris, prise de liquidité du range 0:00 – 6:00 ; cassure de structure M1 dont la clôture dépasse le pivot d'au moins 10 % de la jambe de retournement ; entrée à la clôture, stop derrière l'extrême + 0,015 % ; objectif = liquidité externe (autre côté du range), pas de trade si elle est à moins de 1R ; sortie 17:30.
- Objectif liquidité : +38,0 / +26,4 / +29,6 R (2024 / 2025 / 2026), 40 / 33 / 33 % de gagnants, 121 / 102 / 96 trades (≈ 9 par mois), pire série 8 à 10, pire baisse −13 à −17 R, frais doublés +24 / +15 / +21 R, 24 mois positifs sur 35, semestres +41,5 / −3,5 / +40,4 / −14,0 / +19,2 / +10,4.
- 3R fixe : +37,7 / +20,5 / +12,2 (40 / 34 / 32 %). 2R fixe : +35,6 / +1,8 / +15,0 (48 / 38 / 42 %). 1R : +21,2 / −7,4 / +11,5 (64 / 52 / 60 %).
- Avec H4 pas contre le trade : liquidité +21,5 / +42,4 / +26,9 R (41 / 44 / 32 %), ≈ 5 par mois, pire baisse −7 à −10 R, semestres tous ≥ −0,7 ; 2R +19,2 / +19,1 / +10,0 (47 / 50 / 42 %).
- Liquidité externe : à 3,1 R en médiane ; touchée avant le stop dans 32 % des trades (36 % avec H4), dans la journée 55 % ; quand elle est touchée, +3,0 R en moyenne. 59 % des trades atteignent +1R, 41 % +2R, 30 % +3R.
- Contrôles : seuil 10 % choisi sur 2024 – 2025 seulement, 2026 +32 R ; seuils voisins 5 % et 15 % positifs chaque année ; un tiers des trades tiré au hasard ne fait aussi bien que dans 1 % des tirages (3R : 2 %). Sans la cassure nette : +20 / +26 / +14 R (37 – 38 %). Ne tient pas à 9:00, ni en M5 (entrée trop tardive : la liquidité n'est plus qu'à 1R en médiane).
- Famille complète (480 variantes FTSE) : 74 positives les trois années, meilleure « pire année » +19,7 R, p = 0,12 contre le hasard : l'avantage vient de la cassure nette, pas de la règle de base.

**EUR/USD et GBP/USD** : même règle, objectif liquidité. EUR/USD toutes cassures +5 / +26 / −2 R (34 – 37 %), cassure nette −23 / +15 / 0 ; GBP/USD toutes cassures −23 / −29 / −33 (29 – 32 %), cassure nette +30 / −4 / −23. Famille EUR/USD : 18 variantes sur 480 positives les trois années (hasard ≈ 47), GBP/USD : 0. Rejetés. Liquidité externe touchée avant le stop dans 25 à 32 % des trades.

**Annonces économiques** (pas de calendrier exact : pic d'au moins 2 fois la normale dans les 3 minutes après 8:00, 8:45, 9:00, 9:15, 9:30, 10:00, 10:30, 11:00 Paris et 8:30, 10:00 New York, normale = médiane des 20 jours précédents ; règle de base M1 8:00) :
- setups avec un pic pendant la prise de liquidité ou le retournement : FTSE 13 %, EUR/USD 13 %, GBP/USD 21 % ;
- FTSE : pas de différence régulière ; ne pas en tenir compte ;
- EUR/USD : setups pendant une annonce +0,33 R par trade à 3R (+0,20 / +0,30 / +0,46), jours sans annonce 0,00 ; environ 30 trades par an ;
- GBP/USD : pendant une annonce −0,26 R par trade (objectif liquidité) ;
- pour un détail par annonce (CPI, PMI, BoE…), il faudrait exporter le calendrier économique de MT5 (proposé, pas fait).

Page : https://claude.ai/artifact/JMnaG2tRVVUxxBEyTemQSS (règle, deux vrais trades FTSE du 13/11 et du 10/11, résultats, forex, annonces).

**Conclusion.** Candidat sérieux sur le FTSE seulement : le London reversal avec cassure nette et objectif liquidité externe, +26 à +38 R par an. Le seuil de cassure nette vient de ces données (vérifié hors échantillon sur 2026 seulement). Prochaine étape proposée : le combiner au compte (US100 / SP500 / or à 3R, FTSE 9:00 NY à 2R) et simuler le challenge, ou le suivre à blanc.

## 4 septensexagies. London reversal, version de l'utilisateur (range asiatique 0:00 – 6:00 Paris) — 02/12/2026

Demande de l'utilisateur : « je regarde la session [asiatique] et le pré-market de London. L'ouverture ensuite, j'attends une cassure, prise de liquidité vers le haut, vers le bas, même une cassure nette, peu importe. Et ensuite un retournement qui tend vers le range. Et je vise la liquidité externe opposée du range asian. Et pour le range asian, je prends minuit 6h, heure française. »

Moteur : fonction desk-lrev v1 (lecture seule, rien n'est écrit en base), script `asia/ulr_run.py`, 2024 – 27/11/2026, prix FTMO, DAX, FTSE, or, EUR/USD, GBP/USD. Règle codée :
- range asiatique 0:00 – 6:00 Paris (au moins 180 bougies M1) ;
- à partir de 8:00 ou 9:00 Paris, le prix dépasse le haut ou le bas du range (mèche ou cassure nette) ;
- retournement, trois déclencheurs : clôture M1 de retour dans le range (c1), clôture M5 dans le range (c5), ou cassure de structure M1 (clôture au-delà du dernier pivot de 2 bougies, mss) ; entrée à la clôture, avant 12:00 Paris ;
- stop derrière l'extrême de la cassure + 0,015 % du prix ; trade ignoré si le stop fait moins de 3 spreads ; un trade par jour ;
- objectif : l'autre côté du range ; sortie à l'objectif, au stop, ou à 12:00 / 14:30 / 17:30 Paris ; variantes 1R et 2R fixes ; objectif minimal 0 / 1 / 1,5 / 2 R ;
- filtres : aucun, H4 dans le sens du trade, H4 pas contre (H4 à 7:55 Paris, heure du serveur).
Coûts : spread + commission (DAX 1,5 pt, FTSE 1 pt, or 0,3, EUR/USD 0,7 pip, GBP/USD 0,9 pip), au moins 0,02 R par trade.

Résultats (360 réglages par actif ; positifs les trois années, hasard ≈ 45) : DAX 0, or 0, GBP/USD 0, FTSE 32, EUR/USD 31.
- **EUR/USD**, dès 8:00, retour M1, sans filtre, sortie 17:30 : +24,3 / +26,0 / +30,9 R (≈ 220 trades par an) ; retour M5, objectif ≥ 1,5R : +24,2 / +36,2 / +25,0. Les 6 semestres sont positifs. Objectif atteint 30 %, stop 68 %, objectif médian 3,7 R, pire série 11 à 13 pertes, pire baisse −30 à −43 R.
- **FTSE**, dès 8:00, cassure de structure M1, H4 pas contre, sortie 12:00, objectif ≥ 1R : +17,2 / +33,7 / +19,6 R (≈ 110 par an), pire baisse −16,9 R ; sans filtre, sortie 17:30 : +31,2 / +30,2 / +15,9 mais −25,8 R au 2e semestre 2025.
- DAX au mieux −3,0 / +0,1 / +9,8 ; or −8,3 / −9,3 / −8,4 ; GBP/USD −6,9 / −5,4 / −3,8.

Contrôles :
- hasard sur toute la famille (sens tiré au sort par jour, 200 tirages, meilleure « pire année » parmi les 360 réglages) : médiane +13 R, 95 % +28 à +30 R ; EUR/USD +24,3 R (p = 0,10), FTSE +17,2 R (p = 0,28) : pas distinguable du hasard ;
- voisins : à partir de 9:00 (ouverture de Londres), EUR/USD et FTSE ne tiennent plus ; sur le FTSE, seule la cassure de structure gagne (retour M1 dans le range −57 / +27 / −37 R) ; le GBP/USD perd partout (jusqu'à −74 R par an) ;
- coûts : stops EUR/USD d'environ 4 pips (coût médian 0,16 R) ; coûts × 1,5 : +5 / +10 / +14 R ; × 2 : négatif. FTSE plus solide (× 2 : +5 / +22 / +11 R pour H4 pas contre, sortie 12:00).

Page visuelle refaite autour de cette version, avec trois vrais trades dessinés (EUR/USD 16/11 gagnant, EUR/USD 18/11 perdant, FTSE 13/11 gagnant) : https://claude.ai/artifact/JMnaG2tRVVUxxBEyTemQSS.

**Conclusion.** Rien à ajouter au compte en l'état : les deux meilleurs (EUR/USD, FTSE) ressemblent à ce que donne le hasard parmi 360 essais et ne sont confirmés ni à 9:00 ni sur le GBP/USD. Questions posées à l'utilisateur pour coller à sa pratique : taille minimale de la cassure, déclencheur et unité de temps d'entrée, placement et taille du stop, heure de début (8:00 ou 9:00), gestion (break-even, partiels).

## 4 sexsexagies. London reversal (ouverture et clôture de Londres) avec la mécanique Desk Key — 02/12/2026

Demande de l'utilisateur : « london reversal », puis « montre visuellement ce que tu fais ». Deux versions, avec desk-bt-m1 v16 (Judas → MSS M1 → limite 50 % → stop derrière l'extrême), 2024 – nov. 2026, prix FTMO, styles US100 (FVG) et or (sans FVG), filtres aucun / H4 / H1 + H4 / H4 + Daily, objectifs 1,5 / 2 / 3R, nets des frais (script `asia/lrev_run.py`, lignes temporaires effacées et table compactée : base 426 Mo). Page avec deux vrais trades dessinés : https://claude.ai/artifact/JMnaG2tRVVUxxBEyTemQSS.

- **Retournement à l'ouverture de Londres** : liquidité = range asiatique 20:00 – 0:00 NY ; remplissage 2:00 – 5:00 NY (8:00 – 11:00 Paris) ; sortie 8:00 NY. EUR/USD, GBP/USD, or, DAX, FTSE : 3 réglages sur 160 gagnent les trois années (hasard : une vingtaine). Seul le DAX tient, petitement : règle or, H1 + H4, 2R +12,4 / +1,5 / +5,1 R. FTSE au mieux +1,1 / −9,1 / +8,3 ; or −6,4 / +1,9 / +0,2 ; EUR/USD −11,6 / +2,3 / −3,6 ; GBP/USD −10,2 / +4,8 / −14,2.
- **Retournement à la clôture de Londres** : liquidité = haut et bas du matin de New York 8:30 – 10:30 ; remplissage 10:30 – 12:00 NY (16:30 – 18:00 Paris) ; sortie 14:00 NY. Aucun réglage positif les trois années sur les 7 actifs. Meilleurs : US100 règle US100 H1 + H4 2R +0,3 / −0,1 / +4,8 ; SP500 règle or H4 3R −0,1 / −5,8 / +14,5 ; or règle or H1 + H4 2R +0,3 / −3,2 / +4,3 ; DAX −1,4 / −0,9 / +2,5 ; FTSE −4,2 / −7,4 / −6,8 ; EUR/USD −5,0 / −4,9 / −0,6 ; GBP/USD −9,2 / −23,5 / −2,2. Les indices US et l'or perdent en 2024 et 2025, gagnent en 2026.

**Conclusion.** Le London reversal joué avec la mécanique Desk Key n'ajoute rien de fiable au compte ; seule trace : le DAX à l'ouverture de Londres, trop petit et choisi parmi 160 réglages.

## 4 quinsexagies. PO3 à l'ouverture de Londres : EUR/USD, GBP/USD, or — 02/12/2026

Demande de l'utilisateur : « teste le PO3 ouverture de Londres » (il garde l'historique EUR/USD, GBP/USD, ASX). Moteur desk-po3eu v5 (lecture seule, rien écrit en base) : règle de la section 3 ter de regles.md (référence minuit NY, 8:00 ou 9:00 Paris ; pré-marché 8:00 – 9:00 Paris ; reclôture au-delà de la référence entre 9:00 et 11:00 Paris ; stop derrière la manipulation ± 0,015 % ; sortie 14:30 Paris), toutes ses variantes (filtre aucun / H4 / H4 + Daily / H1 + H4, prise du pré-marché ou non, M1 ou M5) × objectifs 1 / 1,5 / 2 / 3R = 192 par actif, année par année 2024 – 2026. Prix FTMO ; forex : dst=0 (Bridge 1.08), spread + commission 0,7 pip (EUR/USD) et 0,9 pip (GBP/USD) ; or : dst=1, spread 0,3 $. Scripts `asia/po3_fx.py`, `asia/po3_xau.py`. Critère : positif chaque année avec au moins 15 trades par an ; hasard : signe de chaque trade tiré au sort (200 tirages).

- **EUR/USD** : 2 sur 192 positives les trois années (le hasard en donne 24 en médiane), et petites : référence 8:00, H1 + H4, M5, 1,5R +3,7 / +2,7 / +0,8 R ; minuit NY, H4 + Daily, pré-marché pris, M5, 1,5R +2,3 / +0,7 / +9,4 R.
- **GBP/USD** : 0 sur 192 (hasard 24).
- **Or à l'ouverture de Londres** : 1 sur 192 (hasard 24) : minuit NY, H4 + Daily, pré-marché pris, M5, 2R +0,5 / +0,3 / +3,1 R.
- Les meilleures variantes en total ont toujours une année fortement négative (EUR/USD référence 8:00 sans filtre, 3R : +57,3 / −20,7 / −12,9).

**Conclusion.** Bien moins de variantes positives chaque année que le hasard : le PO3 à l'ouverture de Londres perd régulièrement sur ces trois actifs, frais compris. Rejeté.

## 4 quattuorsexagies. EUR/USD, GBP/USD et ASX 200 avec la règle Desk Key, 3 ans aux prix FTMO — 02/12/2026

Demande de l'utilisateur : trouver des actifs de la session de Londres pour compléter le compte (forex accepté « même s'il est très lié au fondamental »), et vérifier l'ASX 200, seule piste des indices asiatiques (4 tresexagies). Historique exporté par l'utilisateur avec DeskUS_Bridge 1.08 (EURUSD, GBPUSD, AUS200.cash, M1 et M5, 27/11/2023 – 02/12/2026) : bougies déjà à la bonne heure, d'où **desk-bt-m1 v16** (paramètre dst=2 : pas de décalage des bougies, H4 alignées sur l'heure du serveur FTMO ; vérifié identique à v15 avec dst=1 sur un trimestre du FTSE). Script `asia/fx_run.py` ; séances : Londres (pré-marché 6:00 – 7:30 Londres, entrées 8:00 – 9:00, sortie 11:00) et 9:00 New York (comme l'US100) ; règles US100 (FVG, stop 1 pip, cassure ≥ 5 %), or (stop 2 pips), Judas + 20 min ; ASX : stops 1,5 / 2,5 pts, 9:00 NY seulement. Frais : EUR/USD 0,7 pip, GBP/USD 0,9 pip (spread + commission), ASX 1,5 pt ; sur le forex le moteur arrondit le risque à 2 décimales, le coût est donc calculé avec risque / ATR × ATR. Lignes temporaires effacées, table compactée (base 425 Mo).

- **Aucune variante positive les trois années**, sur aucun des trois actifs (2R ou 3R, nets des frais).
- **EUR/USD** : ouverture de Londres négative presque partout chaque année. 9:00 NY : règle or H4 2R −6,2 (2024) / +11,9 (2025, avril – déc.) / −19,9 (2026) ; 2026 négatif même avant frais. Stops de 5 à 10 pips : environ 0,1 R de frais par trade.
- **GBP/USD** : meilleures variantes à Londres, règle or H1 + H4 2R +0,2 / +6,0 / −6,5, règle US100 H1 + H4 −3,8 / +4,5 / −3,4 ; 2025 bon, 2026 mauvais. 9:00 NY : négatif.
- **ASX 200 à 9:00 NY** : Judas + 20 min, H4, 2R −10,4 / +10,6 / −2,5 ; la piste vue sur 6 mois de prix Dukascopy ne tient pas aux prix FTMO sur 3 ans.

**Conclusion.** Ni le forex à Londres ou à New York, ni l'ASX ne complètent le compte avec la règle Desk Key : pas de combinaison à tester. Le compte reste US100 + SP500 + or (3R) + FTSE (2R).

## 4 tresexagies. Indices asiatiques avec la règle Desk Key (Judas → MSS → 50 %) — 02/12/2026

Question de l'utilisateur : « et les indices asiatiques ». Les études de 4 sexquinquagies et 4 septenquinquagies testaient AMD et PO3 (et l'ouverture de New York ou de Londres avec la logique PO3), pas la règle Desk Key. Ici : le moteur desk-bt-m1 v15 exécuté en local (`asia/local_bt.mjs`, heures de séance dans le fuseau de la place) sur les bougies M1 Dukascopy déjà téléchargées (Nikkei et ASX 200 juin – nov. 2026, Hang Seng sept. – nov. 2026), rien chargé en base. Séances : 9:00 New York (comme l'US100 et le FTSE), Tokyo 9:00 (pré-marché 7:30), Sydney 10:00 (pré-marché 8:30) ; Hang Seng à 9:00 NY seulement (pas coté avant l'ouverture de Hong Kong). Règles : US100 (FVG, cassure ≥ 5 % du risque), or (sans FVG), Judas + 20 min ; filtres sans / H4 / H1 + H4 / H4 + Daily ; 2R et 3R. Spreads : Nikkei 10, Hang Seng 10, ASX 1,5 pt. Script `asia/rule_a_asia.py`.

- **120 variantes, aucune positive chaque mois avec au moins +2 R par mois** (le hasard en donne 0 en médiane, 1 au plus).
- Meilleure par actif et séance (R nets par mois) : ASX à 9:00 NY, Judas + 20 min, H4, 2R : +2,7 / −3,9 / +1,2 / +7,7 / +0,8 / +2,6 (+11,1 R en 6 mois, 3 à 7 trades par mois, frais 0,16 R par trade) ; Nikkei à Tokyo, règle or, H4, 2R : +1,1 / +1,3 / +0,9 / −0,4 / +0,7 / +0,9 (+4,5 R, 2 à 6 trades) ; Nikkei à 9:00 NY : −6,0 R au mieux ; ASX à Sydney : −0,2 R au mieux ; Hang Seng à 9:00 NY : +0,3 R au mieux.
- Repère : le FTSE (réglage en ligne) sur les mêmes mois, prix FTMO : +3,5 / +0,5 / −3,3 / +4,9 / −3,2 / +7,8 (+10,2 R).
- Pratique : les ouvertures de Tokyo (1:00 ou 2:00 Paris) et de Sydney (0:00 ou 1:00 Paris) tombent la nuit en France, intradables à la main.

**Conclusion.** Pas d'indice asiatique solide avec la règle Desk Key. Seule piste : l'ASX 200 à 9:00 NY (de jour en France, comme le FTSE), aussi bon que le FTSE sur ces 6 mois mais choisi parmi 120 variantes et irrégulier ; à confirmer sur 3 ans aux prix FTMO (export AUS200.cash) avant toute décision.

## 4 duosexagies. Le compte avec le FTSE à 2R : apport par actif, challenge, jours en commun — 02/12/2026

Précision de l'utilisateur : le FTSE peut rester à 2R, mais il doit être combiné à ses trois actifs à 3R tels qu'ils sont tradés (c'est ce que faisait déjà 4 sexagies ; la remarque « cadre 3R » de 4 unsexagies portait sur ce point). FTSE : UK100.cash, séance de l'US100 (pré-marché 7:00 – 8:30 NY, entrées 9:00 – 10:00, sortie 12:00), filtre H1 + H4 d'accord, Judas dont l'extrême se forme au moins 20 min après 8:30 NY (minext 20, filtre du SP500), MSS M1 sans FVG, limite à 50 %, stop Judas + 3 pts, objectif 2R, sans feu rouge. Scripts `asia/combo.py`, `asia/chal3.js` ; sens des trades extrait de desk_bt puis lignes temporaires effacées.

| R par année (2026 → 25/11) | 2024 | 2025 | 2026 | Gagnants | Pire série de pertes | Pire baisse |
|---|---|---|---|---|---|---|
| US100 (3R, feu rouge) | +37,8 (69 tr.) | +7,3 (35) | +22,1 (51) | 41 % | 12 | −12,6 |
| SP500 (3R, feu rouge) | +18,4 (33) | −2,2 (17) | +19,0 (29) | 43 % | 4 | −5,6 |
| Or (3R, second trade) | +9,2 (91) | +45,8 (82) | +46,1 (61) | 51 % | 8 | −17,0 |
| FTSE (2R) | +16,7 (34) | +5,6 (27) | +8,3 (36) | 47 % | 7 | −7,5 |
| Compte sans FTSE | +65,4 | +50,8 | +87,2 | 46 % | 8 trades / 7 jours | −13,1 |
| Compte avec FTSE | +82,1 | +56,5 | +95,5 | 46 % | 10 trades / 9 jours | −14,9 |

- Compte : mois négatifs 6 → 7 sur 35, pire mois −6,1 → −7,1 R, plus longue période sans nouveau plus haut 141 → 76 séances, jours de trading 352 → 405 sur 750.
- Challenge (deux phases, 1,5 %, 8 × 5 000 parcours) : réussite 81,5 → 85,4 % ; phase 1 92,1 → 91,4 % ; phase 2 88,5 → 93,5 % ; délai médian 39 → 36 séances ; réussi en 2 mois 46 → 54 % ; 9 réussites sur 10 en moins de 75 → 68 séances.
- Fréquence du FTSE : 97 trades sur 750 séances (un jour sur 8, environ 2,7 par mois). 53 tombent des jours sans autre trade (+19,7 R) ; jours en commun : 18 avec l'US100, 8 avec le SP500, 27 avec l'or.
- Sens : même sens que l'US100 13 fois sur 18, que le SP500 2 fois sur 8. Résultats les jours communs avec l'US100 : ensemble gagnants 2, ensemble perdants 6, l'un compense l'autre 10 ; avec l'or 5 / 9 / 13 ; avec le SP500 1 / 2 / 5. Les jours où les trois actifs perdent, le FTSE fait +4,7 R (27 trades) ; les jours où ils gagnent, +6,3 R (17).

**Conclusion.** Le FTSE à 2R améliore le compte chaque année, la réussite du challenge (+4 points) et son délai, et divise par deux la plus longue période sans nouveau plus haut ; il allonge un peu les séries de pertes (+2) et la pire baisse (−1,8 R). Réglage choisi parmi une centaine sur les mêmes années : à valider « à blanc ». Session de Londres : DAX, FTSE et or y perdent avec nos règles ; prochains candidats EUR/USD et GBP/USD (historique à exporter, environ 20 Mo par actif ; la base est à environ 400 Mo pour 500).

## 4 unsexagies. FTSE et Dow entièrement à 3R avec le feu rouge (malentendu, voir 4 duosexagies) — 02/12/2026

Remarque de l'utilisateur : rester dans le cadre établi (objectif 3R sur les trois actifs, feu rouge sur les indices, rien de modifié sur l'existant) et chercher un actif qui s'y accorde et le bonifie ; interpréter les chiffres au lieu d'empiler des tableaux. Même méthode qu'en 4 sexagies (série du simulateur Desk Key 1.15, réussite des deux phases du challenge à 1,5 %, moyenne de 3 à 6 × 5 000 parcours). Dow : 3 règles relancées (`asia/dow_run.py`, US30.cash, séance de 9:00 NY : règle US100 FVG + stop 7 pts + minbrk 0,05 ; règle or stop 15 pts ; Judas après 8:50 stop 15 pts), spread 2,5 pts, lignes temporaires effacées (0 restante), combinaison `asia/dow_feu.py`.

- **Référence** : US100 + SP500 + or, 81 % de réussite (80,9 à 81,5 % selon les tirages).
- **FTSE à 3R avec le feu rouge à 3R** : 77,5 à 82,2 % selon le réglage (règle or H4 80,0 % ; Judas après 8:50 H1 + H4 82,2 %, mais le FTSE seul n'y fait que +1,3 / −2,4 / +3,1 R). Sans feu, au mieux 84,2 % avec un FTSE seul à +5,7 / +3,8 / +6,4 R. Aucun gain net dans le cadre.
- **Pourquoi le FTSE ne tient pas 3R** : ses trades qui touchent 2R ne vont jusqu'à 3R que 48 % du temps (30 sur 62, règle or H4), contre 73 % pour l'US100 (61 sur 84) et 67 % pour le SP500 (26 sur 39). Il touche 2R aussi souvent que les autres (39 % des trades contre 37 – 38 %), mais ses mouvements s'arrêtent plus tôt : c'est un actif à 2R.
- **Dow à 3R** : les 36 variantes (3 règles × H4 / H4 + Daily / H1 + H4 × 2R / 3R × avec ou sans feu) font baisser la réussite (64 à 77 %). Le Dow trade les mêmes jours que l'US100 et le SP500 : il ajoute des pertes aux mauvais jours du compte au lieu de les compenser (pire baisse jusqu'à −26 R).
- **DAX** : déjà négatif (4 octoquinquagies).

**Conclusion.** Aucun des actifs dont l'historique FTMO est en base (FTSE, Dow, DAX) ne s'ajoute au cadre 3R en le bonifiant. Un actif qui convient doit (1) tenir 3R avec nos règles, c'est-à-dire aller loin après 2R comme l'US100 et le SP500, et (2) bouger pour d'autres raisons que les indices américains et l'or, pour gagner les jours où les trois autres perdent. Candidats à tester (historique à exporter avec DeskUS_Bridge, ou échantillon récent Dukascopy) : pétrole (WTI), EUR/USD ou GBP/USD, argent (plus lié à l'or).

## 4 sexagies. FTSE avec le feu rouge, ajouté à US100 + SP500 + or — 02/12/2026

Demande de l'utilisateur : avec la règle du feu rouge, le meilleur réglage FTSE en performance, régularité et séries de pertes, celui qui améliore la réussite du compte avec les trois autres actifs. Trois réglages relancés (desk-bt-m1 v15, scratchpad `asia/ftse_run2.py`, 36 appels), trades extraits puis **lignes temporaires effacées** (0 restante). Combinaison : `asia/ftse_feu.py` (série du simulateur Desk Key 1.15, `pf/rebuild_new.py`, US100 et SP500 avec feu rouge, or avec second trade, frais 0,05 R ; FTSE net du spread, au moins 0,05 R par trade). Feu rouge FTSE : somme des 10 derniers setups négative (à l'objectif tradé ou à 3R comme l'US100). Réussite du challenge : moteur du simulateur (`trading/assets/sim.js`, deux phases, 1,5 % par trade, mois tirés au hasard), moyenne de 6 × 5 000 parcours (écart entre tirages ±0,5 point). Page : https://claude.ai/artifact/PPkcePzqGQMWnVDEMpeexL (sections 0a – 0d).

| Compte (2R sur le FTSE) | Réussite challenge | En 2 mois | 2024 | 2025 | 2026 (→ 25/11) | Pire baisse | Jours perdants d'affilée |
|---|---|---|---|---|---|---|---|
| Actuel : US100 + SP500 + or | 81,5 % | 46 % | +65,4 | +50,8 | +87,2 | −13,1 | 7 |
| + FTSE Judas après 8:50, H1 + H4, sans feu | **85,4 %** | 54 % | +82,2 | +56,5 | +95,5 | −14,9 | 9 |
| + FTSE Judas après 8:50, H1 + H4, stop à l'entrée à +1R, sans feu | 84,7 % | 53 % | +79,2 | +58,7 | +91,5 | −14,9 | 9 |
| + FTSE Judas après 8:50, H1 + H4, feu à 3R | 83,6 % | 52 % | +77,9 | +52,3 | +92,8 | −14,9 | 7 |
| + FTSE règle or, H4, feu à 3R | 83,9 % | 55 % | +90,4 | +49,2 | +90,0 | −14,1 | 9 |
| + FTSE règle or, H4, sans feu | 80,4 % | 54 % | +92,1 | +50,8 | +97,7 | −14,7 | 9 |
| + FTSE entrées jusqu'à 10:30, H4, sans feu | 76,0 % | 55 % | +84,1 | +50,9 | +107,1 | −17,0 | 10 |

- **Le feu rouge n'aide pas le FTSE seul** : il coupe de 13 à 40 % des setups et, sur les trois ans, chaque réglage gagne moins avec lui (Judas après 8:50 H1 + H4 : sans feu +16,7 / +5,6 / +8,3 ; feu à 2R +13,0 / −0,9 / +1,8 ; feu à 3R +12,4 / +1,4 / +5,6 ; règle or H4 : +26,6 / −0,1 / +10,5 sans feu, +24,9 / −1,6 / +2,8 avec le feu à 3R). Exception : sur la règle or H4, le feu à 3R fait monter la réussite du challenge (80,4 → 83,9 %) alors que le FTSE y gagne moins.
- **Meilleur réglage pour le compte** : Judas après 8:50 NY (règle SP500, minext 20), H1 + H4, 2R, sans feu. Seul : positif les 6 semestres (+3,8 / +13,0 / +0,9 / +4,7 / +3,5 / +4,8), environ 30 trades par an, au plus 7 pertes d'affilée, pire baisse −7,5 R. Il gagne au premier semestre 2025 (période faible des trois actifs : compte +5,5 → +6,4 R), où la règle or H4 perd −5,9 R (compte −0,4 R). 53 de ses 97 trades tombent des jours sans trade des trois autres.
- Coût : pire baisse du compte −13,1 → −14,9 R, jours perdants d'affilée 7 → 9, mois négatifs 6 → 7 ; plus longue période sans nouveau plus haut 141 → 76 séances.
- Prudence : le FTSE seul fait +6 à +8 R en 2025 et 2026 (zone jugée peu intéressante par l'utilisateur) ; réglage choisi parmi ~100 variantes sur les mêmes années, gain de réussite probablement flatteur d'un ou deux points ; à suivre « à blanc » avant tout argent réel.

## 4 novoquinquagies. FTSE (UK100) : réglages comparés année par année — 02/12/2026

Demande de l'utilisateur : les performances du FTSE avec les différents réglages, dans un tableau comparatif par année. Même moteur et même méthode qu'en 4 octoquinquagies (desk-bt-m1 v15, dst=1, 2024 – nov. 2026, scratchpad `asia/ftse_run.py`, 10 séries × 12 trimestres, 120 appels réussis), résumés extraits puis **lignes temporaires effacées** (0 restante). R nets du spread (1 pt), par année 2024 / 2025 / 2026 (janv. – nov.). Séance de 9:00 NY sauf mention (pré-marché 7:00 – 8:30, entrées 9:00 – 10:00, sortie 12:00). Page : https://claude.ai/artifact/PPkcePzqGQMWnVDEMpeexL.

Filtre H4, objectif 2R (trades par an ; pire baisse du solde sur 2024 – 2026) :

| Réglage | 2024 | 2025 | 2026 | Pire baisse |
|---|---|---|---|---|
| US100 (référence, nos règles, H4) | +26,4 (91) | +3,6 (76) | +16,3 (61, au 20/11) | −16,9 |
| Règle or telle quelle (sans FVG, stop Judas + 3 pts) | +26,6 (58) | 0,0 (47) | +12,5 (54) | −12,0 |
| Entrées jusqu'à 10:30 | +18,6 (75) | +0,2 (69) | +21,9 (70) | −13,6 |
| Règle SP500 : Judas formé au moins 20 min après 8:30 NY (minext 20) | +24,5 (51) | −2,8 (43) | +11,1 (54) | −12,5 |
| Entrée à 70,5 % | +26,9 (53) | +3,4 (39) | −0,8 (41) | −13,0 |
| Entrée à 61,8 % | +23,9 (56) | +15,2 (46) | −7,8 (47) | −19,4 |
| Stop + 2 pts | +21,4 | −3,1 | +8,8 | −15,2 |
| Stop + 4 pts | +22,1 | −8,9 | +13,4 | −14,2 |
| Règle US100 (FVG, stop + 1,5, minbrk 0,05) | +22,3 | −4,1 | +2,8 | −17,1 |
| Séance 10:00 NY | −21,4 | +2,5 | −8,3 | −26,0 |
| Ouverture de Londres (3:00 NY) | −10,2 | −19,8 | +2,5 | −40,9 |

- **Filtres (règle or, 2R)** : sans filtre +5,3 / +0,4 / +3,0 (−28,9) ; H1 + H4 +13,2 / +4,3 / +11,5 (−7,8) ; H4 + Daily +10,9 / −0,2 / +12,5 (−7,6) ; Daily +7,9 / +4,2 / +10,3 ; H1 +4,5 / +11,7 / +4,0. Règle SP500 (Judas après 8:50 NY) + H1 + H4 : +16,7 / +5,7 / +10,3, pire baisse −7,5 (le plus régulier, mais petit). Entrées jusqu'à 10:30 + H1 + H4 : +3,6 / +4,8 / +19,0.
- **Objectifs (règle or, H4)** : 1R +16,2 / +2,2 / +7,3 ; 1,5R +19,4 / +6,5 / +1,5 ; 2R +26,6 / 0,0 / +12,5 ; 2,5R +17,6 / −8,6 / +14,7 ; 3R +12,7 / −6,1 / +15,3 ; 2R avec stop à l'entrée à +1R +27,9 / +3,2 / +8,4 ; moitié à 1R, reste à 2R +22,1 / +2,7 / +7,9. Entrées jusqu'à 10:30 : 2R +18,6 / +0,2 / +21,9, 3R +4,4 / −3,1 / +25,6.
- **Par semestre (2R)** : règle or H4 +3,7 / +22,9 / −5,8 / +5,8 / +8,1 / +4,5 ; entrées jusqu'à 10:30 H4 −3,6 / +22,3 / −4,6 / +4,8 / +14,8 / +7,2 ; règle SP500 H1 + H4 +3,8 / +13,0 / +0,9 / +4,7 / +3,5 / +6,7.
- **Avec l'US100 (H4, 2R, même risque)** : 45 jours en commun sur 159 trades FTSE ; ces jours-là, résultats plutôt opposés (corrélation −0,32). Ensemble +52,9 / +3,5 / +28,8 R, pire baisse −11,0 R contre −16,9 pour l'US100 seul.

**Conclusion.** Le FTSE gagne à la séance de 9:00 New York (15:00 Paris, même heure que l'US100), pas à l'ouverture de Londres. Le meilleur réglage reste la règle or telle quelle (H4, 2R), le seul choisi avant de voir les chiffres. 2025 est plat pour tous les bons réglages, comme pour l'US100 : aucun ne fait +8 R ou plus chaque année avec H4. Ajouté à l'US100, il lisse le solde (pire baisse −11 au lieu de −17) sans réparer 2025.

## 4 octoquinquagies. Nos règles US100 / SP500 / or sur d'autres actifs de Londres et New York — 02/12/2026

Demande de l'utilisateur : des actifs tradables à Londres ou New York qui marchent un minimum avec nos règles (US100, SP500, or), avec de petits ajustements. Moteur desk-bt-m1 v15 (dst=1), historique FTMO desk_hist, 2024 – nov. 2026, appelé trimestre par trimestre depuis le conteneur (scratchpad `asia/ln_run.py`), résumés extraits puis **lignes temporaires effacées** (base à 402 Mo pour 500 Mo). Règle « US100 » : FVG, minbrk 0,05 ; règle « or » : sans FVG ; stop au Judas + marge (Dow 7 / 15 pts, DAX 4 / 8, FTSE 1,5 / 3, or 1). Séances (heure de New York) : A = 9:00 (pré-marché 7:00 – 8:30, entrées 9:00 – 10:00, sortie 12:00), B = 10:00 (pré-marché 8:00 – 9:30, entrées 10:00 – 11:00, sortie 13:00), L = Londres (pré-marché 6:00 – 7:30 Londres, entrées 8:00 – 9:00, sortie 11:00). R nets du spread (Dow 2,5, DAX 1,5, FTSE 1,0, or 0,3 pt), par année 2024 / 2025 / 2026.

Référence (même calcul) : US100 séance A, H4, 2R +26,3 / +3,6 / +19,7 ; par semestre 2R +17,5 / +8,9 / +4,8 / −1,2 / +6,5 / +13,1.

- **FTSE (UK100), séance A, règle or** : H4 2R +26,6 / 0,0 / +12,5 (3R +12,7 / −6,1 / +15,3 ; 1,5R +19,4 / +6,5 / +1,5) ; H1 + H4 2R +13,2 / +4,3 / +11,5 ; H4 + Daily 2R +10,9 / −0,2 / +12,5. Par semestre (H4, 2R) +3,7 / +22,9 / −5,8 / +5,8 / +8,1 / +4,5. Hiver US 2R +26,7 (51 trades), été +12,4 (108). Marge de stop 2 / 4 pts au lieu de 3 : H4 2R +21,4 / −3,1 / +8,8 et +22,1 / −8,9 / +13,4 (2025 nul ou négatif quelle que soit la marge). 47 à 58 trades par an.
- **Dow (US30), séance A, règle or** : H4 + Daily 1,5R +3,7 / +8,2 / +4,3, 2R +2,0 / +11,1 / +2,3 ; H1 + H4 2R −2,8 / +15,4 / +11,5 (été +26,1, hiver −2,0). Séance B : négatif presque partout. Règle US100 : H1 + H4 2R −2,7 / +8,3 / +9,6.
- **DAX** : rien (séance A H4 2R +2,1 / −16,0 / 0,0 ; séance B H4 −4,8 / +7,2 / −8,5 ; Londres règle US100 H4 −14,3 / −15,1 / −0,3 ; Londres règle or H4 −11,9 / −14,2 / +2,4).
- **FTSE à Londres, FTSE séance B, or à Londres** : négatifs (or à Londres H4 2R −20,7 / −6,9 / −14,7).

**Conclusion.** Seul le FTSE à la séance de 9:00 New York (14:00 à Londres), avec la règle de l'or et le filtre H4 à 2R, a un profil proche de l'US100 (deux bonnes années, 2025 plate) ; à confirmer avant tout profil Desk Key. Le Dow marche un peu avec H4 + Daily mais rapporte peu. 2R reste meilleur que 3R sur le FTSE (3R perd en 2025).

## 4 septenquinquagies. Toutes les stratégies sur CAC 40, Nikkei, Hang Seng, ASX 200 (sept. – nov. 2026) — 01/12/2026

Demande de l'utilisateur : tester toutes les stratégies déjà construites (AMD, PO3, ouverture New York, ouverture Londres) à différentes heures et différents R:R, et ne présenter que ce qui mérite l'attention. Scripts scratchpad `asia/grid.py` (grille), `grid_eval.py` (tri et hasard), `study.py`, `asia_page.py`. Familles : AMD (range de 30 ou 60 min avant chaque ouverture, 7 entrées dont ouverture sens / contre H4, cassure, retour, autre côté) ; PO3 (référence minuit New York ou minuit local, première cotation si le marché est fermé, pré-marché 1 h, fenêtre 2 h, M1 / M5, sans filtre / H4 / H4 + Daily, balayage du pré-marché) ; ouverture New York (réf. 8:30, pré-marché 7:00 – 9:00, fenêtre 9:00 – 10:00, sortie 12:00) et Londres (réf. 7:30, pré-marché 6:00 – 8:00, fenêtre 8:00 – 9:00). Ouvertures : CAC 40 Paris 9:00, 8:00, New York 8:30 / 9:30 / 10:00 ; Nikkei Tokyo 9:00, Osaka 8:45, Tokyo 12:30, Paris 9:00, New York 8:30 / 9:30 ; Hang Seng 9:15 / 9:30 / 13:00, Paris 9:00, New York 9:30 ; ASX Sydney 9:50 / 10:00, Paris 9:00, New York 9:30. R:R 1 / 1,5 / 2 / 3. Critère : positif chaque mois après frais, au moins +2 R par mois, au moins 6 trades par mois. Hasard : chaque trade remplacé au tirage par le trade inverse (même stop), 300 tirages.

CAC 40 + Nikkei : 992 variantes, 36 retenues, hasard médiane 22 (95 % ≤ 34). Groupe : Nikkei, AMD à 12:30 Tokyo (reprise de l'après-midi), range 60 min, cassure 3R +11,9 / +8,3 / +6,8 R (sept. / oct. / nov., 19 à 21 trades par mois), 1,5R +5,8 / +8,1 / +5,4 ; retour dans le range 3R +11,2 / +4,4 / +7,3 ; Osaka 8:45 ouverture sens H4 2R +4,3 / +2,6 / +7,0.

Hang Seng + ASX : 440 variantes, 10 retenues, hasard médiane 4 (95 % ≤ 10). ASX 200, PO3 à 9:30 New York, M1, sans filtre : 1,5R +4,7 / +2,8 / +2,0 R, 2R +3,2 / +3,3 / +1,6 (environ 10 trades par mois) ; Hang Seng, ouverture New York contre H4 1,5R +1,9 / +1,4 / +3,2. Hang Seng non coté avant 9:30 ni pendant la pause de midi : pas de range avant l'ouverture.

Variantes notées à l'avance (`asia/prereg_jun_aug.md`) pour être vérifiées sur juin – août 2026, jamais regardés.

Vérification Nikkei sur juin – août 2026 (R nets, juin / juillet / août) : AMD 12:30 Tokyo, range 60 min, cassure 3R −10,4 / +10,7 / +5,9, 2R −9,5 / +9,8 / +6,0, 1,5R −5,5 / +5,7 / +3,3 ; retour dans le range 3R −7,4 / −8,5 / +8,8 ; range 30 min cassure 1,5R −3,2 / +4,8 / −2,9 ; New York 9:30 ouverture sens H4 3R −3,6 / −9,3 / +3,8 ; Osaka 8:45 ouverture sens H4 2R +6,2 / +2,8 / +1,6, 3R +6,4 / +9,8 / +2,6. Sur les 34 variantes Nikkei retenues en sept. – nov., 3 restent positives chaque mois en juin – août (le hasard en attend environ 4). Le groupe de 12:30 ne tient pas (juin négatif) ; Osaka 8:45 tient 6 mois sur 6 mais ce nombre de survivants est celui du hasard. Vérification ASX 200 sur juin – août : PO3 à 9:30 New York, M1, sans filtre, 1,5R +1,2 / +0,3 / −2,0, 2R −3,8 / +0,8 / −1,5 (6 à 9 trades par mois) ; 0 des 9 variantes ASX retenues ne reste positive chaque mois. Hang Seng non vérifié (juin – août non téléchargé). Page Hang Seng / ASX : https://claude.ai/artifact/DvbPzn4y1Mjg84fj7sLBzk.

## 4 sexquinquagies. CAC 40 et Nikkei : volumes, sessions et AMD (échantillon sept. – nov. 2026) — 01/12/2026

Demande de l'utilisateur : passer au CAC 40 (FRA40) et au Nikkei (JP225), et aux autres indices asiatiques ; tester par rapport aux sessions européenne et asiatique en regardant les volumes. Données : bougies M1 Dukascopy avec volume (FRAIDXEUR, JPNIDXJPY), 3 derniers mois (65 séances), fichiers locaux seulement, rien dans la base ; téléchargement bridé par le serveur (environ 2 jours par minute). La fonction relais desk-duka, désactivée à la demande de l'utilisateur, n'a pas été réactivée. Spread supposé : CAC 40 1,2 pt, Nikkei 10 pts. Scripts scratchpad `asia/dl3.py`, `eng.py`, `study.py`, `asia_page.py`. Page : https://claude.ai/artifact/MqML4VUghBwxiY7kHHy8kC.

Volumes : CAC 40, pics à 9:00 Paris (1,6 % du volume du jour dans les 5 premières minutes) puis 15:30 ; pas de cotation la nuit (pas de range asiatique). Nikkei : pics à l'ouverture de Tokyo (9:00 Tokyo = 1:00 Paris l'hiver, 2:00 l'été) puis 15:30 Paris ; l'ouverture européenne n'est pas un pic.

R nets à 1R par mois (sept. / oct. / nov.) :
- CAC 40, 9:00 Paris (range 8:00 – 9:00) : AMD 50 / 9 / 38 % des jours ; après retour, autre côté d'abord 66 % contre 64 % au hasard ; retour dans le range −8,5 / −1,4 / −3,1 ; cassure −7,7 / +4,8 / −0,6 ; ouverture sens H4 −3,3 / −2,2 / +2,2.
- CAC 40, 9:30 New York : cassure −5,6 / −13,3 / −2,4 ; retour dans le range −8,9 / −4,8 / −5,2.
- Nikkei, ouverture de Tokyo (range 8:00 – 9:00 Tokyo, 51 jours utilisables) : ouverture sens H4 −1,7 / +1,7 / +1,2 (3R +0,9 / +0,7 / +10,1) ; cassure −2,1 / +0,4 / +3,2 ; retour +0,2 / +1,1 / −1,7.
- Nikkei, 9:00 Paris : retour +1,7 / +2,1 / −2,6 ; cassure −7,0 / −6,2 / −3,2. 9:30 New York : ouverture sens H4 −0,5 / +3,1 / +1,3 ; cassure −9,4 / −4,5 / +0,6.
- Nikkei, range de la séance de Tokyo (9:00 – 15:30) puis Europe : pas de cassure ou retour dans le range environ 7 jours sur 10, AMD 5 à 10 %.

**Conclusion (indicative, 3 mois).** Le CAC 40 se comporte comme le DAX et ne donne aucune entrée positive chaque mois. Le Nikkei est plus proche de zéro (frais 0,05 à 0,13 R par trade) mais sans régularité ; l'ouverture de Tokyo est la seule piste à suivre sur plus de mois. Hang Seng et ASX 200 en cours de téléchargement.

## 4 quinquinquagies. DAX : le prix va-t-il contre la tendance H4 à l'ouverture américaine ? — 01/12/2026

Idée de l'utilisateur après la section suivante : l'entrée à 9:30 New York dans le sens H4 perd lourdement (1R net −10,9 / −38,2 / −41,3 / −37,5 R), donc le DAX ferait l'inverse de la H4 à l'ouverture américaine. Script scratchpad `scalp/contra_h4.py` ; 2021 (avr. – nov.) et 2022 (juil. – déc.) Dukascopy jamais utilisées pour formuler l'idée.

Part des jours où le prix va contre la H4 après 9:30 NY (2021 / 2022 / 2023 / 2024 / 2025 / 2026) : +30 min 51 / 50 / 44 / 51 / 57 / 55 % ; +60 min 46 / 65 / 48 / 52 / 52 / 49 % ; +150 min 49 / 53 / 43 / 53 / 50 / 51 %. Heures témoins (9:00, 11:00, 13:00 Paris, 10:30 NY) : 40 à 66 %, même ordre.

Entrée contre la H4 à 9:30 NY, sortie 12:30 NY, R nets à 1R : stop de l'autre côté du range 8:30 – 9:30 −18,2 / −0,7 / −37,8 / −14,7 / +20,4 / −2,8 (avant frais −6,4 / +1,8 / −18,4 / +2,6 / +37,7 / +11,6) ; stop à la même distance que le trade dans le sens H4 (miroir) −4,1 / +4,2 / −26,5 / +0,7 / +9,2 / −2,7. À 3R, stop range : −22,0 / −2,8 / −52,0 / +15,5 / +11,4 / −21,9.

**Conclusion.** Après 9:30 NY, le DAX va contre la H4 environ une fois sur deux, comme aux autres heures ; la perte de l'entrée dans le sens H4 vient surtout des frais et d'un léger négatif avant frais en 2024 – 2026, non confirmé en 2021 – 2023. L'entrée inverse ne gagne pas chaque année.

## 4 quattuorquinquagies. DAX : AMD à l'ouverture américaine (9:30 New York) — 01/12/2026

Demande de l'utilisateur : tester l'AMD sur l'ouverture américaine du DAX. Minutes calées chaque jour sur New York (15:30 Paris, 14:30 pendant les semaines de décalage). A = range 8:30 – 9:30 NY (principal) ou 9:00 – 9:30 ; M = première sortie entre 9:30 et 11:00 puis clôture M5 dans le range ; AMD = l'autre côté cassé avant 12:00 ; trades fermés à 12:30 NY. Scripts scratchpad `scalp/amd_us.py`, `amd_us_stats.py`, `amd_us_page.py`. Page : https://claude.ai/artifact/BPwfiE49urWLjrGUmoUrKq.

Volatilité (M1, multiple d'une minute 8:31 – 9:28) : 9:30 ×1,5 à ×1,8 ; 8:30 (statistiques US) ×1,7 à ×2,6 ; 10:00 ×1,8 à ×2,1 ; aussi la clôture de Xetra (17:34 Paris). Range 8:30 – 9:30 médian 44 / 48 / 68 / 80 pts (2023* / 2024 / 2025 / 2026**). Première sortie 9:30 – 9:35 : 46 / 43 / 43 / 52 %, avant 9:45 environ 3 sur 4 ; vers le haut 48 à 54 %, sens H4 40 à 54 %.

Types (range 8:30 – 9:30) : AMD 30 / 30 / 28 / 35 % ; retour puis reste dans le range 35 / 30 / 29 / 30 % ; retour puis repart dans le sens de la sortie 16 / 16 / 19 / 18 % ; continuation directe 9 / 11 / 11 / 7 % ; pullback puis continuation 5 / 4 / 5 / 5 %. Range 9:00 – 9:30 : AMD 45 / 39 / 37 / 49 %. Après le retour, autre côté d'abord 65 / 65 / 60 / 67 % contre 60 / 59 / 58 / 60 % au hasard (range 9:00 – 9:30 : 64 / 59 / 58 / 70 contre 64 / 62 / 62 / 64). Retournement dans le sens H4 46 / 46 / 51 / 66 %.

Entrées (range 8:30 – 9:30, R nets à 1R ; avant frais entre parenthèses) : 9:30 sens H4 −10,9 / −38,2 / −41,3 / −37,5 (+7,8 / −19,5 / −26,3 / −22,4) ; cassure M5 +3,9 / −10,5 / +1,3 / −28,5 ; retour au bord −2,9 / −19,6 / +6,6 / −15,9 ; retour dans le range (AMD) −17,9 / −19,1 / −22,5 / −24,9 (9:35 – 9:45 : −10,5 / −21,0 / −14,8 / −12,0) ; autre côté cassé, stop au milieu −8,7 / −24,6 / +25,8 / −2,7 ; stop au bord +5,3 / −5,8 / +10,6 / −4,8. Une seule case positive les 4 ans (retour dans le range 9:45 – 10:00 à 3R : +4,4 / +4,6 / +7,1 / +17,3) mais négative à 1R, une sur une soixantaine.

**Conclusion.** À l'ouverture américaine, le DAX casse son range moins vite et revient plus souvent s'y installer qu'à 9:00 ; l'AMD y est moins fréquent. Le retour vers l'autre côté est un peu plus fréquent que le hasard avec le range d'une heure, mais pas avec celui d'une demi-heure, et aucune entrée ne gagne chaque année.

## 4 triquinquagies. DAX : le motif des pertes régulières et l'entrée inverse — 01/12/2026

Demande de l'utilisateur : les entrées qui perdent chaque année cachent-elles un motif, qu'on pourrait retourner (prendre l'entrée inverse) ? Entrées étudiées : retour dans le range de Tokyo (clôture M15, stop derrière l'extrême, section 4 duoquinquagies) et retour dans le range 8:00 – 9:00 (clôture M5, section 4 unquinquagies), dont 9:05 – 9:15. Scripts scratchpad `scalp/loss_study.py`, `loss_scan.py`, `loss_sar.py`, `loss_page.py`. Page : https://claude.ai/artifact/CcSbRcuEaEseukEWvFeNTD.

À 1R (2023* / 2024 / 2025 / 2026**) : retour Tokyo avant frais +6,1 / −16,0 / +10,5 / −9,6, frais −20,6 / −18,9 / −13,8 / −14,0, net −14,5 / −34,9 / −3,3 / −23,6, inverse net −26,7 / −2,9 / −24,2 / −4,4. Retour 8:00 – 9:00 avant frais −1,5 / −6,3 / +9,5 / +5,2, net −16,8 / −23,3 / −2,7 / −4,6, inverse −13,7 / −10,6 / −21,7 / −15,0. Entre 9:05 et 9:15 : avant frais −2,0 / −4,1 / +3,0 / −8,8, frais −6 à −12, inverse −9,8 / −6,6 / −11,2 / +2,6. Frais moyens 0,06 à 0,10 R par trade (stop médian 18 à 44 pts, 0,10 à 0,15 ATR).

Gagnants et perdants : mêmes médianes de stop, stop / ATR, dépassement, range / ATR, délai sortie → retour, heure, part dans le sens H4. Recherche de groupes (36 par entrée : 7 mesures en tiers, H4, Daily, sens, jour, saison) qui perdent avant frais les 4 années : 1 pour chaque entrée, contre 1 à 2 au hasard (résultats mélangés, 200 tirages). Seul groupe : retour 8:00 – 9:00 avec un stop de 0,45 à 0,76 × la hauteur du range, inverse net +6,2 / +3,4 / +4,2 / +1,5 R.

Entrée dans l'autre sens quand le stop du perdant est touché (au niveau du stop, stop au prix d'entrée du perdant) : Tokyo 1R +3,0 / +0,4 / −19,8 / +4,0, 3R −6,3 / +8,0 / −5,6 / −4,6 ; 8:00 – 9:00 1R −18,3 / −12,2 / −0,9 / −8,6, 3R −12,2 / −3,2 / +30,9 / −13,3.

**Conclusion.** Les pertes régulières de ces entrées sont le coût du spread sur des entrées sans avantage (environ 50 % des trades touchent 1R) : pas de motif du marché à retourner, et l'entrée inverse perd aussi.

## 4 duoquinquagies. DAX : AMD sur la journée entière avec le range asiatique — 01/12/2026

Demande de l'utilisateur : tester l'AMD sur la journée entière avec le range asiatique. A = range asiatique ; M = première sortie avant 12:00 puis retour dedans (clôture M15) ; D = l'autre côté cassé, suivi jusqu'à 17:30 (sortie des trades à 17:30). Trois ranges : Tokyo (0:00 – 6:00 UTC, principal), ICT (20:00 – 24:00 New York ≈ 2:00 – 6:00 Paris), nuit (0:00 – 8:00 Paris). Plus hauts / plus bas horaires 0:00 – 4:00 lus dans desk_hist (lecture seule) ; 4:00 et après depuis les fichiers locaux ; 2021 – 2023 Dukascopy. Scripts scratchpad `scalp/amd_day.py`, `amd_day_stats.py`, `amd_day_page.py`. Page : https://claude.ai/artifact/7osKv8acX9vzGMmeQ3ga7g.

Range de Tokyo, part des jours (2023* / 2024 / 2025 / 2026**) : AMD 46 / 38 / 41 / 45 % (hiver 40 à 54 %, été 37 à 44 %) ; retour puis repart dans le sens de la sortie 31 / 31 / 29 / 25 % ; continuation directe 12 / 12 / 10 / 8 % ; AMD avec ICT 48 / 43 / 42 / 52 %. Hauteur médiane du range de Tokyo 49 / 58 / 85 / 116 pts. Déroulé médian AMD : extrême de manipulation 8:06 – 8:16, retour 8:30, autre côté cassé 9:35 – 10:10, extrême de la journée 14:30 – 15:08, distribution environ 1 × la hauteur du range au-delà. Après le retour, autre côté cassé en premier 60 / 55 / 58 / 64 % contre 60 / 60 / 60 / 58 % au hasard (ICT et nuit pareil) ; sens du retournement = H4 43 à 57 %, = Daily 44 à 59 %.

Entrées (Tokyo, R nets à 1R, puis 3R) : clôture M15 revenue dans le range, stop derrière l'extrême −14,5 / −34,9 / −3,3 / −23,6 (3R +36,8 / −40,6 / −22,3 / −5,1) ; l'autre côté casse, stop au milieu +1,4 / +3,5 / +12,7 / +3,6 (3R +15,6 / +12,6 / +26,7 / −14,2) ; cassure M15 −15,5 / +34,8 / −15,9 / −14,0.

Piste repérée en regardant 2023 – 2026 : l'autre côté casse entre 10:00 et 12:00, stop au milieu. Tokyo 2R : 2021 (avr. – nov., jamais vue) +9,3, 2022 (juil. – déc., jamais vue) +3,4, 2023 +7,3, 2024 +13,5, 2025 +9,4, 2026 −0,3 ; 3R +9,5 / −5,5 / +7,6 / +20,7 / +16,8 / +2,9 ; 11 à 32 trades par an, 45 à 78 % touchent 1R. ICT 2R positif les six périodes (+1,9 à +12,7).

**Conclusion.** La journée AMD autour du range asiatique est fréquente et a un horaire régulier (manipulation à l'ouverture de Francfort, retournement vers 9:30 – 10:00, extrême vers l'ouverture américaine), mais le retour dans le range ne prédit pas la direction mieux que le hasard. Seule piste : la cassure de l'autre côté entre 10:00 et 12:00, positive presque chaque année à 2R mais petite (−0,3 à +13,5 R par an) et choisie après coup ; à observer en réel avant toute décision.

## 4 unquinquagies. DAX : étude de l'ouverture, du range du pré-marché et de l'AMD (sans règle) — 01/12/2026

Demande de l'utilisateur : repartir de zéro ; pic de volatilité à l'ouverture, où le pré-marché forme un range, de quel côté et comment ce range est cassé (continuation, pullback puis continuation, réintégration puis retournement = AMD), et meilleur moment pour entrer. Scripts scratchpad `scalp/amd_base.py`, `amd_vol.py`, `amd_break.py`, `amd_stats.py`, `amd_page.py`. FTMO 2024 – 2026, Dukascopy 2023 en contrôle, heure de Paris, rien chargé dans la base. Page : https://claude.ai/artifact/RhS6L6bJ2db7ngQKCPLQAV.

Volatilité : la minute de 9:00 est le pic chaque année (M1 moyen 20 / 23 / 35 / 39 pts en 2023 / 2024 / 2025 / 2026, environ 5 fois une minute du pré-marché) ; bougie M5 9:00 – 9:05 = 2,6 à 3 fois une M5 du pré-marché et presque toute l'amplitude de l'heure 8:00 – 9:00. Reste agité jusqu'à 9:30 ; autres pics 14:30, 15:30, 16:00, 17:30.

Pré-marché : de 5:00 à 9:00, chaque heure finit près de son départ (mouvement net < 30 % de l'amplitude) environ 3 jours sur 10 et part franchement (> 70 %) environ 2 sur 10 ; aucune heure n'est plus « en range » qu'une autre. Range 8:00 – 9:00 médian : 36 / 44 / 66 / 70 pts.

Cassure du range 8:00 – 9:00 (jusqu'à 12:00), part des jours (2023 / 2024 / 2025 / 2026) :

| Type | 2023* | 2024 | 2025 | 2026** |
|---|---|---|---|---|
| Cassure, réintégration (clôture M5 dans le range), puis l'autre côté (AMD) | 44 % | 40 % | 41 % | 41 % |
| Réintégration puis repart dans le sens de la cassure | 23 % | 18 % | 19 % | 22 % |
| Réintégration puis reste dans le range | 9 % | 21 % | 17 % | 9 % |
| Continuation directe (1 × la hauteur du range) | 15 % | 13 % | 12 % | 17 % |
| Pullback sur le bord puis continuation | 9 % | 7 % | 9 % | 10 % |

\* Dukascopy, contrôle. \** janvier – novembre. Première sortie dans les 5 premières minutes : 85 / 74 / 80 / 84 %. Côté : vers le haut 51 / 56 / 51 / 53 % ; dans le sens H4 54 / 54 / 53 / 51 %. Hiver et été semblables (AMD 37 à 46 %). AMD : dépassement médian avant réintégration 7 à 16 pts (0,17 à 0,24 × le range), réintégration médiane 9:05 (61 à 65 % des réintégrations dans les 5 min : mèche), autre côté cassé vers 9:24 – 9:40, puis environ 1 × la hauteur du range au-delà (50 à 59 % des cas ≥ 1 ×) ; sens du retournement = H4 dans 44 à 51 % des cas. Après réintégration, l'autre côté est cassé en premier 65 / 69 / 68 / 65 % des fois, contre 66 / 62 / 67 / 64 % pour un prix au hasard partant de la clôture de réintégration : pas d'avantage.

Entrées (R nets, 1R / 3R, 2023 / 2024 / 2025 / 2026) : 9:00 sens H4, stop de l'autre côté du range 1R −1,2 / −9,7 / −19,0 / −29,9 ; clôture M5 hors du range, stop au milieu −24,8 / −4,1 / −16,0 / +8,4 ; retour au bord cassé −18,7 / −14,9 / −16,0 / −4,7 ; clôture revenue dans le range (AMD), stop derrière l'extrême −16,8 / −23,3 / −2,7 / −4,6 ; l'autre côté casse (AMD confirmée), stop au milieu 1R −5,6 / +8,6 / +15,8 / +9,8, 3R −11,2 / −1,5 / +29,2 / −4,5. Entrée AMD pendant 9:05 – 9:15 négative chaque année (1R −13,8 / −14,9 / −5,2 / −15,0) ; après 10:00 un peu mieux mais 1 à 30 trades par an.

**Conclusion.** Le DAX casse presque toujours le range du pré-marché dans les 5 premières minutes et revient dedans environ 3 jours sur 4 ; l'AMD est la forme la plus fréquente (40 à 44 %) mais ne prédit pas la direction mieux que le hasard. Aucune entrée ni aucun horaire n'est positif chaque année ; la plus mauvaise période d'entrée est 9:05 – 9:15.

## 4 quinquagies. PO3 DAX : MSS sur le point de départ de la manipulation — 01/12/2026

Demande de l'utilisateur après la section précédente : tester le MSS sur le point de départ de la manipulation, pas sur le dernier petit creux / sommet. Labo local (scratchpad `scalp/po3mss.py` option `org`, `mss2_grid.py`, `mss2_examples.py`, `mss2_page.py`), rien chargé dans la base. Page : https://claude.ai/artifact/SQzLTZJwioDcih18SUMcet.

Définition retenue : point de départ du mouvement qui a cassé le pré-marché = en remontant le temps depuis la bougie qui sort du pré-marché, le plus bas (vente) ou le plus haut (achat) atteint avant un repli de plus de 0,2 % du prix (environ 50 points ; seuils 0,1 et 0,3 % testés aussi). La recherche commence au début du pré-marché, donc ce point tombe souvent à 8:00 quand le prix a monté (ou baissé) pendant tout le pré-marché. Une première version partait de l'extrême et prenait parfois un repli à l'intérieur de la manipulation (double sommet) : écartée, résultats gardés pour comparaison. Entrée à la clôture du MSS, ou ordre limite sur le niveau cassé, ou dans le FVG du déplacement. Stop au-delà de l'extrême ± 0,015 %, sortie 14:30.

M5, séance normale, H4, R nets à 3R par année (trades ; part qui touche 1R) :

| Entrée | 2021* | 2023* | 2024 | 2025 | 2026** |
|---|---|---|---|---|---|
| Clôture de retour (règle de départ) | −14,3 (33 ; 36 %) | +5,8 (76 ; 46 %) | −12,5 (60 ; 33 %) | +0,7 (69 ; 42 %) | +13,6 (66 ; 65 %) |
| MSS dernier petit creux | −6,3 | −15,8 | +0,8 | +3,9 | +1,2 |
| MSS point de départ, clôture | −2,6 (16 ; 31 %) | −10,1 (53 ; 36 %) | +2,3 (29 ; 45 %) | +1,4 (40 ; 22 %) | −0,8 (52 ; 40 %) |

\* Dukascopy, jamais vu (2021 : avril – novembre). \** janvier – novembre. Selon l'horaire et le filtre, une année peut être forte (M5, séance −60 min, sans filtre : +15,5 / −9,5 / +19,2 / +13,7 / −10,3), mais pas toutes. Sur 324 variantes (M5 / M1, 3 horaires, 3 filtres, fenêtre 2 h ou 3 h, 3 seuils, 3 entrées) : aucune positive les 5 années à 3R ; 5 à 2R, toutes en M1, séance −60 min, H4 + Daily, retour dans le FVG, entre +0,1 et +9,3 R par an.

**Conclusion.** Casser le point de départ de la manipulation retire des trades mais n'augmente pas la part de trades qui touchent 1R ; les résultats par année restent instables et 2023 reste négative.

## 4 novoquadragies. PO3 DAX : entrée après MSS, IFVG ou breaker — 01/12/2026

Remarque de l'utilisateur en regardant les exemples : la sortie du pré-marché et la réintégration sont justes, mais l'entrée sur une simple clôture de retour au-delà de l'ouverture n'a pas de sens ; il faut une confirmation de changement de direction (MSS / CHoCH, IFVG, breaker block). Labo local (scratchpad `scalp/po3mss.py`, `mss_grid.py`, `mss_examples.py`, `mss_page.py`), mêmes données que la section précédente, rien chargé dans la base. Page : https://claude.ai/artifact/CqXgd7gD86R5eSsf3GwQku.

Règle : balayage du plus haut (vente) ou du plus bas (achat) du pré-marché au-delà de l'ouverture, réintégration (clôture revenue dans le range du pré-marché), puis entrée selon le type :
- MSS / CHoCH : clôture au-delà du dernier creux (vente) ou sommet (achat) confirmé de la jambe de manipulation ; swing court (1 bougie de chaque côté) ou plus marqué (2 bougies) ;
- MSS avec déplacement : idem, avec un FVG laissé entre l'extrême et la bougie de cassure ;
- IFVG : clôture au-delà du dernier FVG de la jambe de manipulation ;
- MSS ou IFVG : le premier des deux ;
- retour sur le niveau cassé (breaker) : ordre limite sur le creux / sommet cassé après le MSS, 60 min d'attente ;
- retour dans le FVG du déplacement : ordre limite sur le bord proche du FVG.
Stop au-delà de l'extrême de la manipulation ± 0,015 %, sortie 14:30 (décalée avec la séance), mêmes frais. Grille : M5 et M1, séance normale / −30 / −60 min, aucun filtre / H4 / H4 + Daily, 2 tailles de swing : 234 variantes (avec la clôture de retour actuelle pour comparaison).

M5, séance normale, H4, R nets à 3R par année (2021* / 2023* / 2024 / 2025 / 2026**) :

| Entrée | 2021* | 2023* | 2024 | 2025 | 2026** |
|---|---|---|---|---|---|
| Clôture de retour (actuelle) | −14,3 | +5,8 | −12,5 | +0,7 | +13,6 |
| MSS (swing court) | −6,3 | −15,8 | +0,8 | +3,9 | +1,2 |
| MSS (swing marqué) | −0,7 | −9,1 | +0,2 | +8,0 | +5,6 |
| MSS + déplacement | −1,0 | −10,8 | +0,5 | +7,6 | +2,1 |
| IFVG | +2,3 | −5,9 | +5,2 | −5,9 | +5,1 |
| MSS ou IFVG | −8,0 | −15,0 | +5,5 | −2,1 | +8,0 |
| Retour niveau cassé | −12,1 | −10,6 | +0,2 | +15,9 | +1,8 |
| Retour FVG | +2,6 | −6,4 | −5,8 | −2,4 | −4,6 |

\* Dukascopy, jamais vu (2021 : avril – novembre). \** janvier – novembre. À 1R, la part des trades qui touchent +1R reste entre 30 et 50 % selon l'année, comme avec la clôture de retour. Moyenne de toutes les variantes par type, à 3R : MSS −3,0 / −19,5 / −4,5 / +1,0 / −2,2 ; IFVG −2,0 / −7,8 / −7,8 / −2,7 / −1,8 ; retour niveau cassé −3,9 / −18,3 / −9,0 / −3,4 / −0,6. Une seule variante sur 234 est positive les 5 années (M1, −60 min, H4 + Daily, retour FVG : +5,6 / +1,0 / +4,9 / +7,6 / +5,9 R), ce que le hasard peut donner.

Exemples vérifiés sur la page (MSS, IFVG, retour sur le niveau cassé ; gagnant et perdant) : le niveau cassé, le FVG, la bougie de confirmation, l'entrée et le stop tombent là où la règle les place.

**Conclusion.** La confirmation par MSS, IFVG ou breaker ne rend pas le PO3 du DAX stable : les résultats changent de signe d'une année à l'autre, 2023 est négative pour presque toutes les variantes, et aucune ne dépasse une dizaine de R par an de façon régulière.

## 4 octoquadragies. PO3 DAX : recherche semestre par semestre (été / hiver) — 01/12/2026

Demande de l'utilisateur (en autonomie) : trouver la règle gagnante sur les 6 derniers mois, l'appliquer au semestre précédent, analyser gagnants et perdants pour corriger un détail, passer au semestre suivant, en distinguant hiver et été, puis tester la règle figée sur une année jamais vue ; montrer des trades gagnants et perdants pour vérifier que les entrées respectent la règle. Labo local (scratchpad `scalp/po3lab.py`, contrôlé : mêmes trades et même résultat que desk-po3eu v5), `walk.py`, `details.py`, `step*.py`, `final_tab.py`, `examples.py`, `walk_page.py`. Page : https://claude.ai/artifact/LPuHEAzrUKSFPUh6uADjbN. Données ajoutées en local : bougies 4:00 – 7:00 de desk_hist (lecture seule).

| Étape | Décision | Testé sur (jamais vu) | Trades | 2R | 3R |
|---|---|---|---|---|---|
| 1 | 112 règles sur juin – nov. 2026 ; meilleure à 3R : R1 = M5, séance −30 min, H4, balaie | juin – nov. 2026 (trouvée ici) | 41 | +24,0 | +30,5 |
| 2 | R1 telle quelle | déc. 2025 – mai 2026 | 39 | +3,2 | +8,4 |
| 3 | + Daily d'accord (aide sur les 2 semestres) → R2 | juin – nov. 2025 | 25 | +1,4 | −3,6 |
| 4 | + prix d'entrée dans le tiers bon côté du range de la veille (positif sur les 3) → R3 | déc. 2024 – mai 2025 | 17 | +3,7 | +3,9 |
| 5 | aucun groupe négatif partout : R3 figée | juin – nov. 2024* | 8 | +2,6 | +3,6 |
| 6 | R3 figée | janv. – mai 2024* | 11 | +7,0 | +7,4 |
| 7 | R3 figée | **2023 (Dukascopy)** | 26 | −3,4 | **−9,4** |
| 8 | R3 figée | 2021 partiel (Dukascopy) | 11 | −3,2 | −3,2 |

\* le détail du prix d'entrée avait été repéré sur 2024 – 2026 dans une étude précédente.

Les trois versions à 3R (2021 / 2023 / 2024 S1 / 2024 S2 / 2025 S1 / 2025 S2 / 2026 S1 / 2026 S2) :
- R1 : −7,4 / +8,0 / −1,9 / −1,0 / −4,4 / −3,6 / +8,4 / +30,5
- R2 : −2,1 / −0,9 / +3,1 / +3,6 / +1,0 / −3,6 / +18,4 / +24,2
- R3 : −3,2 / −9,4 / +7,4 / +3,6 / +3,9 / +4,4 / +13,8 / +17,8

Par année civile (R nets, frais compris ; trades ; part qui touche 1R) :

| Règle | 2021 (avr. – nov.)* | 2023* | 2024 | 2025 | 2026 (janv. – nov.) |
|---|---|---|---|---|---|
| R3 à 2R | −3,2 | −3,4 | +9,7 | +13,5 | +22,0 |
| R3 à 3R | −3,2 (11 ; 18 %) | −9,4 (26 ; 31 %) | +11,0 (19 ; 53 %) | +9,7 (32 ; 47 %) | +30,1 (28 ; 79 %) |
| R2 à 3R | −2,1 (20) | −0,9 (45) | +5,6 (35) | +3,3 (52) | +37,9 (47) |
| R1 à 3R | −7,4 (39) | +8,0 (79) | −5,1 (63) | −2,1 (72) | +35,1 (74) |

\* Dukascopy, jamais vu. R3 à 3R été / hiver : 2024 +5,5 / +5,5 ; 2025 +10,8 / −1,1 ; 2026 +11,9 / +18,2 ; 2023 −2,9 / −6,5. Pire baisse R3 à 3R : 2023 −11,2 R, 2024 −2,1, 2025 −5,0, 2026 −2,1. Le détail mois par mois est sur la page.

Exemples vérifiés (hiver gagnant 25/11/2026, hiver perdant 30/10/2026, été gagnant 09/09/2026, été perdant 03/07/2026, perdant 2023 27/12/2023) : référence, pré-marché, manipulation, bougie de déclenchement, entrée et stop conformes à la règle ; les perdants sont des setups conformes qui échouent.

**Conclusion.** La méthode semestre par semestre trouve une règle positive sur chaque semestre de 2024 – 2026 (R3), mais elle perd sur 2023 et 2021 : les détails ajoutés collent à 2024 – 2026. La version simple (R1) gagne en 2023 et 2026 mais perd en 2024 – 2025. Aucune version ne tient sur toutes les périodes. Par année, la meilleure version fait environ +10 R en 2024 et en 2025 : seule 2026 dépasse nettement.

## 4 septquadragies. PO3 DAX : −20 et −60 min avec le filtre d'ouverture, et correction d'un biais de futur — 01/12/2026

Demande de l'utilisateur : se concentrer sur −20 et −60 min avec l'ouverture du bon côté, objectif 3R ou 2R (les plus réguliers du tableau des horaires). Scratchpad `scalp/focus.py`, `focus2.py`, `nolook.py`, `focus_page.py` ; section 7 de la page https://claude.ai/artifact/DWbfLkyiGyhtnPzEHQDUHU.

**Correction d'un biais de futur.** Le filtre « ouverture de 9:00 du bon côté » (sections 4 quinquadragies et 4 sexquadragies) regardait le prix de 9:00. Avec une séance avancée, une partie des trades entre avant 9:00 (M1 −30 : 40 sur 211 ; M5 −60 : 115 sur 241) : pour eux, le filtre utilisait un prix inconnu au moment d'entrer. Recalcul avec le prix d'entrée (connu) : M1 −30, 2024 – 2026 à 3R, +49,8 R au lieu de +56,9 R (le résultat en échantillon reste fort, l'échec de 2023 aussi) ; M5 −60 « bon côté », 2021 – 2026 à 3R, +19,5 R au lieu de +31,7 R.

**−20 et −60 min, filtre sans futur (prix d'entrée du bon côté), 2021 et 2023 jamais vues :**

| Réglage, 3R | 2021 | 2023 | 2024 | 2025 | 2026 | Total |
|---|---|---|---|---|---|---|
| M5 −20, bon côté (108 trades) | −6,1 | −11,4 | +12,9 | +4,9 | +17,1 | +17,4 |
| M5 −20, mauvais côté (85) | +3,1 | +0,4 | −10,0 | −3,1 | −3,9 | −13,5 |
| M1 −20, bon côté (114) | −9,5 | −15,2 | +7,8 | +18,4 | +18,5 | +20,0 |
| M5 −60, tous (241) | −3,0 | +7,4 | −0,8 | +10,2 | +17,5 | +31,4 |
| M5 −60, bon côté (149) | −1,0 | +5,3 | +4,1 | +6,3 | +4,8 | +19,5 |
| M5 −60, mauvais côté (92) | −1,9 | +2,1 | −4,8 | +4,0 | +12,6 | +11,9 |

À 2R : M5 −20 bon côté +23,8 R (2021 −4,1, 2023 −2,6) ; M5 −60 tous +28,8 R (−3,4 / +12,1 / +4,1 / −0,2 / +16,2).

- −20 min : le filtre sépare bien les trades en 2024 – 2026, mais il s'inverse sur 2021 et 2023. Pas une règle stable.
- −60 min en M5 : sans futur, le filtre ne change plus rien (+0,13 R par trade de chaque côté). Le PO3 M5 avancé d'une heure est un peu positif en lui-même (+0,13 R par trade à 3R sur 5 ans, 2023 compris), mais 2024 est à zéro et 2021 légèrement négatif. Voisinage (−50 à −75 min, M5, filtre au prix d'entrée) : 2023 positif à chaque horaire (+3,6 à +7,3 R).
- En M1, les horaires −50 à −75 min perdent presque tous en 2023.

## 4 sexquadragies. PO3 DAX : le feu rouge — 01/12/2026

Demande de l'utilisateur : tester le feu rouge (règle de l'US100 et du SP500 : pause quand la somme des 10 derniers setups, pris ou non, à 3R, est négative) sur le PO3 du DAX « minuit NY, H4 + Daily, balaie le pré-marché ». Série continue 2023 (Dukascopy) + 01/2024 – 11/2026 (FTMO) ; 2021 (Dukascopy partiel) à part. Scratchpad `scalp/feu.py`, `feu_page.py` ; section 6 de la page https://claude.ai/artifact/DWbfLkyiGyhtnPzEHQDUHU.

| Réglage | Tous, 3R (2023 / 2024 / 2025 / 2026) | Feu rouge, 3R | Tous, 1R | Feu rouge, 1R | Setups en pause : leur 3R |
|---|---|---|---|---|---|
| M1, heures actuelles | +18,3 (+4,5 / −3,1 / 0,0 / +16,8) | +8,4 (94 trades sur 179) | −6,0 | +5,2 | +9,9 |
| M1, −30 min | +20,8 (−13,2 / +3,5 / −2,1 / +32,6) | +12,4 (101 sur 186) | −6,6 | −2,8 | +8,4 |
| M1, −60 min | +28,1 (−1,4 / +6,2 / +9,1 / +14,2) | +1,0 (153 sur 236) | +13,7 | +4,1 | +27,1 |
| M5, heures actuelles | +23,1 (−1,4 / +0,5 / +1,3 / +22,6) | +14,5 (93 sur 165) | +3,9 | +10,2 | +8,6 |
| M5, −30 min | +46,8 (+0,2 / +5,6 / +3,1 / +37,9) | +46,5 (127 sur 177) | +8,4 | +7,3 | +0,4 |
| M5, −60 min | +34,4 (+7,4 / −0,8 / +10,2 / +17,5) | −4,8 (142 sur 214) | +30,8 | +12,9 | +39,1 |

- Les setups mis en pause sont gagnants à 3R dans les 6 réglages : le feu rouge coupe autant de bons que de mauvais trades. Il a bien mis en pause la mauvaise période mai – octobre 2023 (M1 −30), mais aussi des mois gagnants (février 2024, mars 2025, décembre 2025).
- Fenêtre de 6 / 10 / 20 setups et seuil −2 / 0 / +2 : aucun réglage ne rend chaque année positive (M1 −30 : de +6,6 à +22,2 R, toujours 2023 ou 2025 négatif).
- 2021 (partiel) reste négatif avec ou sans feu.
- À noter sans conclure : M5 −60 min sans feu est positif chaque année à 1R, 2023 compris (+11,9 / +1,8 / +5,9 / +11,3 R, 214 trades, pire creux −5,8 R), mais c'est 1 configuration sur 10 testées hors échantillon en 2023, et 2021 est à −2,6 R.

**Conclusion.** Les mauvaises périodes du PO3 du DAX ne durent pas assez longtemps pour qu'un feu rouge sur 10 setups les repère : il réduit le creux dans certains réglages mais pas le problème de fond.

## 4 quinquadragies. PO3 DAX : pourquoi 2026, et vérification hors échantillon — 01/12/2026

Demande de l'utilisateur : chercher pourquoi la même règle PO3 touche 1R 62 % du temps en 2026 et 41 % en 2024 – 2025. Page de tableaux : https://claude.ai/artifact/DWbfLkyiGyhtnPzEHQDUHU. Scratchpad `scalp/why2026.py`, `why_filter.py`, `why_thr.py`, `why_detail.py`, `why_page.py`, `eu/oos.js`.

**Contexte de chaque trade** (réglage −30 min, 138 trades) : gap de 9:00, position de l'ouverture dans le range de la veille (8:00 – 17:30), sens de la veille, éloignement de la moyenne 20 jours, taille du stop, profondeur du balayage, sens, heure d'entrée, jour. Le critère qui sépare le mieux : **l'ouverture de 9:00 déjà du bon côté du range de la veille** (≥ 67 % dans le sens du trade, ou au-delà) :
- −30 min, M1 : 72 trades (2,1 par mois), 1R +20,0 R (68 % gagnants, test du hasard 2,6), 3R +56,9 R (+0,79 R par trade, test du hasard 3,8, pire creux −6,3 R, 21 mois positifs sur 29), positif chaque année, chaque saison et chaque semestre à 3R. M5 : 3R +54,7 R, test du hasard 3,8.
- Les trades écartés perdent à tous les horaires et chaque année (3R négatif ou nul pour les 11 décalages testés).
- Le filtre améliore 9 horaires sur 11 (positif chaque année à 3R) ; seuils de 50 à 75 % : +44 à +60 R à 3R (−30 min). Le gap seul compte moins : un gap sans ouverture du bon côté ne donne rien.

**Vérification hors échantillon** (prix Dukascopy déjà sur le disque, même moteur, `eu/oos.js`) :
- Contrôle : sur juin – novembre 2026, Dukascopy redonne FTMO (−30 min : 3R +19,9 R contre +22,1 ; filtrés +18,9 contre +21,0) ; sur janvier – mai 2024, filtrés +6,0 contre +4,3 R.
- **2023 (année complète, jamais vue)** : −30 min M1, tous 46 trades 3R −13,2 R ; « bon côté » 28 trades 3R −12,3 R, 39 % touchent 1R ; écartés 18 trades −0,9 R, 61 % touchent 1R. Même chose à −20, −25 et −60 min. M5 −60 : tous +7,4 R, bon côté +2,4 R, écartés +5,0 R.
- 2021 (partielle, avril – novembre avec trous) : tous les réglages perdent (−4 à −15 R à 3R).

**Ce qui distingue 2026** : même quand la séance finit contre le trade, 56 % des trades de 2026 touchent 1R (27 % en 2024, 35 % en 2025). L'extrême du matin tient aussi souvent qu'avant (42 % contre 40 – 49 %), la volatilité moyenne est la même qu'en 2025 (1,27 % contre 1,24 %), et l'avantage existe dans les deux sens et presque tous les jours.

**Conclusion.** Le PO3 du DAX a un comportement de régime : très bon en 2026, proche de zéro en 2023 – 2025, mauvais en 2021. Le filtre « ouverture du bon côté » rend 2024 – 2026 régulier mais ne tient pas en 2023 : ce n'est pas encore une règle qui garde son edge d'une période à l'autre.

## 4 quaterquadragies. PO3 DAX : la piste des 30 minutes, en détail — 01/12/2026

Demande de l'utilisateur : explorer le +34 R obtenu en avançant la séance de 30 minutes, sans conclure trop vite, chercher l'edge et le pourquoi, avec des tableaux détaillés par période. Moteur `desk-po3eu` v5 (`cfgs=ref:pré:fenêtre:sortie`, chaque étape décalée séparément ; heure d'entrée et de la manipulation renvoyées). Page de tableaux : https://claude.ai/artifact/UkknxnLPqPuE7suAnv3T2W. Scratchpad `scalp/po3_v5.py`, `po3_why.py`, `po3_vol.py`, `po3_page.py`.

Règle : PO3 « minuit New York, H4 + Daily d'accord, balaie le pré-marché », déclenchement M1 (et M5), R nets frais compris.

**Toute la séance décalée** (M1 ; 1R puis 3R, 2024 / 2025 / 2026) :

| Décalage | Trades | 1R | 3R |
|---|---|---|---|
| 0 | 133 | −9,6 (−12,0 / −6,9 / +9,2) | +13,8 (−3,1 / 0,0 / +16,8) |
| −15 | 137 | −7,7 (−8,9 / −0,8 / +2,0) | +11,1 (−5,8 / +9,8 / +7,1) |
| −20 | 132 | −1,1 (−12,3 / +5,3 / +5,8) | +41,1 (−2,3 / +24,7 / +18,7) |
| −25 | 137 | −0,1 (−10,9 / +4,9 / +5,8) | +39,0 (−3,6 / +19,9 / +22,7) |
| −30 | 140 | −0,9 (−1,8 / −8,8 / +9,6) | +34,0 (+3,5 / −2,1 / +32,6) |
| −35 | 135 | −6,1 (−4,5 / −4,4 / +2,8) | +12,8 (−1,6 / −4,0 / +18,3) |
| −40 | 133 | +7,1 (−5,1 / +6,9 / +5,3) | +20,2 (−6,0 / +14,9 / +11,2) |
| −45 | 142 | −4,8 (−0,6 / −1,4 / −2,7) | −8,3 (+0,1 / −3,0 / −5,4) |
| −60 | 168 | +18,7 (+6,4 / +5,9 / +6,4) | +29,5 (+6,2 / +9,1 / +14,2) |

M5 : −25 min 3R +37,5 (+4,3 / +9,7 / +23,5), −30 min +46,7 (+5,6 / +3,1 / +37,9), 0 +24,5 (+0,5 / +1,3 / +22,6).

**Quelle étape compte** (M1, 3R) : heures actuelles +13,8 ; tout −30 +34,0 ; pré-marché seul à 7:30 – 8:30 +32,0 ; référence seule à 5:30 +24,3 ; fenêtre seule à 8:30 – 10:30 +11,1 ; sortie seule à 14:00 +9,2. C'est la définition du pré-marché et de la référence qui change le résultat, pas la fenêtre ni la sortie.

**Mêmes jours ou autres jours** : 106 jours tradés par les deux réglages, toujours dans le même sens : +8,1 R aux heures actuelles, +22,0 R avec −30 min (3R). 27 jours seulement aux heures actuelles (+5,7 R), 34 seulement avec −30 (+12,0 R). Le décalage change surtout le stop et le prix d'entrée des mêmes trades.

**Heures d'entrée (−30, 3R)** : 8:30 – 9:00 +18,5 R sur 30 trades (dont 2026 +14,0), 9:00 – 9:15 +0,3, 9:15 – 9:30 +2,0, 9:30 – 10:00 +11,4, 10:00 – 10:30 +1,5.

**2026 contre 2024 – 2025 (−30)** : 50 trades contre 90 ; stop médian 49 pts contre 28 ; touchent 1R 62 % contre 41 % ; touchent 3R 32 % contre 19 % ; R moyen à 3R +0,65 contre +0,02. À volatilité égale (tiers de l'amplitude moyenne des 10 séances en % du prix), 2026 reste meilleur que 2025 (séances agitées : −1,7 contre +11,7 R ; moyennes : −4,3 contre +13,9 R). La volatilité moyenne : 0,97 % en 2024, 1,24 % en 2025, 1,27 % en 2026.

**Lecture.** Le +34 R à −30 min vient presque entièrement de 2026 (+32,6 R). Le résultat change beaucoup d'un réglage de 5 minutes à l'autre (de −8 à +41 R à 3R), ce qui ressemble plus à du bruit autour de 2026 qu'à un edge d'horaire. Le seul réglage positif chaque année à 1R et à 3R reste −60 min, mais ses voisins (−45, −90) sont à zéro. Ce qui reste à comprendre : pourquoi la même règle touche 1R 62 % du temps en 2026 et 41 % avant, alors que la volatilité est la même qu'en 2025.

## 4 trequadragies. PO3 DAX / FTSE : ce qui marchait sur 6 mois, et les heures — 01/12/2026

Question de l'utilisateur : qu'est-ce qui marchait avec le PO3 sur les 6 derniers mois, et la baisse de performance sur 3 ans vient-elle des heures ? Moteur `desk-po3eu` v4 (paramètres `shifts` : toute la séance décalée de N minutes, référence, pré-marché, fenêtre de déclenchement et sortie ; `only` : variantes). Scratchpad `scalp/hours_check.py`, `po3_shift.py`.

**Ce qui marchait (regles.md 3 ter, 6 mois Dukascopy, 02/06 – 27/11/2026)** : DAX « minuit New York, H4 et Daily d'accord, balaie le pré-marché, 2R, sortie 14:30 » +22,3 R sur 27 trades ; FTSE « 8:00 Paris, sans filtre, balaie le pré-marché, 2R » +30,1 R sur 80 trades. Aux prix FTMO, heures normales : DAX +12,9 R sur les 6 derniers mois (26 trades) mais −11,9 R avant (107 trades) ; FTSE +20,8 R sur 6 mois (80) mais −61,6 R avant.

**1. Les heures des données sont justes.** Mois par mois de janvier 2024 à novembre 2026, la plus grande bougie M1 moyenne entre 8:30 et 9:30 Paris tombe à 9:00 (ouverture de Francfort / Londres), sur le DAX et le FTSE, été comme hiver. Côté américain, les pics tombent sur des heures de New York (chiffres de 8:30, ouverture de 9:30, chiffres de 10:00), y compris pendant les semaines de décalage. La correction d'heure d'été de desk_hist est bonne sur toute la période.

**2. La séance décalée** (même règle, toutes les heures avancées ou retardées). DAX, candidat « minuit NY, H4 + Daily, balaie, M1 » :

| Décalage | Trades | 1R (2024 / 2025 / 2026) | 2R | 3R |
|---|---|---|---|---|
| −120 min | 170 | −6,0 R | −8,1 R | +0,1 R |
| −90 min | 180 | −9,0 R | −0,8 R | +2,7 R |
| **−60 min** | 168 | **+18,7 R (+6,4 / +5,9 / +6,4)** | +29,2 R (+9,7 / −2,1 / +21,6) | **+29,5 R (+6,2 / +9,1 / +14,2)** |
| −30 min | 140 | −0,9 R | +17,9 R | +34,0 R |
| 0 (heures actuelles) | 133 | −9,6 R (−12,0 / −6,9 / +9,2) | +1,0 R | +13,8 R (−3,1 / 0,0 / +16,8) |
| +60 min | 58 | −1,3 R | −10,2 R | −4,1 R |

- Avancée d'une heure : référence à 23:00 New York (5:00 Paris), pré-marché 7:00 – 8:00, déclenchement 8:00 – 10:00 (l'ouverture de Francfort), sortie 13:30. À 1R : 58 % de trades gagnants, +0,11 R par trade frais compris, positif chaque année **et chaque saison** (hiver / été : 2024 +1,8 / +4,5 ; 2025 +1,7 / +4,3 ; 2026 +2,6 / +3,9), pire creux −5,0 R, 22 mois positifs sur 35. Avant juin 2026 : +12,8 R à 1R (contre −19,8 R aux heures actuelles). Test du hasard 1,5 (1R) et 1,6 (2R).
- Même chose avec le déclenchement en M5 (−60 min) : 1R +18,9 R (+1,8 / +5,9 / +11,3), 3R +26,9 R ; à −30 min, 3R +46,7 R (test du hasard 2,5) mais 2026 en fait l'essentiel (+37,9 R).
- Prudence : 2 variantes × 5 décalages × 3 objectifs = 30 combinaisons regardées ; à −90 et −120 min le résultat retombe à zéro, et −30 min n'est positif qu'à 2R et 3R. C'est cohérent (le DAX s'active à 8:00, ouverture de Francfort) mais pas encore une preuve.

FTSE, candidat « 8:00, sans filtre, balaie » : aucun décalage ne le sauve (−60 : 1R −4,3 R, 2R −18,3 R ; 0 : −24,1 / −40,7 R ; +60 : −20,9 / −29,5 R). Sa baisse ne vient pas des heures.

**Conclusion.** Les données sont à la bonne heure. Pour le DAX, la règle PO3 d'origine fonctionne mieux une heure plus tôt (déclenchement à l'ouverture de Francfort, 8:00 – 10:00 Paris) : positive chaque année et chaque saison à 1R, alors qu'aux heures actuelles seuls les 6 derniers mois étaient positifs. Pour le FTSE, ce n'est pas une question d'heure.

## 4 duoquadragies. DAX : liquidité importante avec entrée M5, et la règle US100 à l'ouverture américaine en profondeur — 01/12/2026

Demande de l'utilisateur : tester la prise de liquidité importante avec entrée M5, puis étudier en profondeur l'edge vu sur les 6 derniers mois. Même méthode qu'en 4 unquadragies (1R d'abord, puis 1,5 / 2 / 3R, après +1R, année, saison, mois, configuration Daily / H4 / H1, comparaison au hasard). Scratchpad `scalp/dax_liq.py`, `liq_an.py`, `liq_fam.py`, `us9_deep.py`, `dax_cont.py`, `cont_an.py`.

**1. Liquidité importante, entrée M5.** Niveaux : veille (24 h), Asie (1:00 – 8:00), pré-ouverture (8:00 – 9:00), matin européen (9:00 – 12:00, utilisé l'après-midi), sommets / creux H1 (48 h) et H4 (5 jours) intacts. Prise entre 8:00 et 17:00, MSS M5 dans l'heure, entrée au marché (EMKT) ou au 50 % (E50), stop derrière l'extrême + 1,5 pt, échéance 18:00. 806 setups au marché (stop médian 64 pts), 538 au 50 % (41 pts).

| À 1R, entrée au marché | Trades | Gagnants | Avant frais | Frais compris (total) |
|---|---|---|---|---|
| Tous | 806 | 43 % | +0,004 R | −0,047 R (−38,1 R) |
| Asie | 259 | 50 % | +0,057 R | +0,006 R (+1,6 R) |
| Pré-ouverture | 257 | 51 % | +0,070 R | +0,020 R (+5,2 R) |
| Sommets / creux H1 | 70 | 40 % | +0,108 R | +4,0 R |
| Matin européen pris l'après-midi | 151 | 29 % | −0,101 R | −23,0 R (test du hasard −2,2) |
| Veille | 45 | 27 % | −0,278 R | −14,8 R |
| Sommets / creux H4 | 24 | 25 % | −0,413 R | −11,1 R |

- Après +1R : 52 % vont à +2R, 42 % reviennent à l'entrée, 18 % finissent au stop.
- Les grands niveaux (veille, H4, matin européen pris l'après-midi) : le retournement échoue, le prix continue.
- Famille « Asie ou pré-ouverture prise entre 8:00 et 10:00 » (472 trades) : à 2R +23,9 R (2024 +17,5, 2025 +15,3, 2026 −8,8 ; hiver −1,3, été +25,3 ; test du hasard 0,8). Pas chaque année.
- Recherche systématique (positif chaque année et chaque saison, n ≥ 60) : EMKT 1R 10 conditions sur 158 contre 4,6 au hasard (de 0 à 10), 2R 11 contre 7,1, 3R 8 contre 5,2 ; E50 1R 2 contre 2,2. Les conditions qui passent tournent autour de l'ouverture européenne (8:00 – 10:00, Asie / pré-ouverture, tendance H4), mais restent dans la plage du hasard.

**Contre-test : continuer la cassure du matin l'après-midi** (puisque le retournement y échoue). 1re clôture M5 au-delà du range 9:00 – 12:00 entre 12:00 et 17:00, entrée au marché (637) ou sur le retour au niveau cassé (533), stop sous le dernier creux M5. À 1R : 39 % et 41 % de gagnants, avant frais −0,010 et −0,018 R par trade, frais compris −38,9 et −37,4 R. Le retournement échoue, mais la continuation ne gagne pas non plus : pas d'edge dans un sens ni dans l'autre.

**2. Règle US100 sur le DAX à l'ouverture américaine, en profondeur** (lignes `eu_dax_us9` de desk_bt, 373 trades distincts, stop médian 26 pts).

| | 1R | 1,5R | 2R | 3R |
|---|---|---|---|---|
| Gagnants | 51 % | 40 % | 31 % | 21 % |
| Par trade avant frais / frais compris | +0,059 / −0,009 R | +0,076 / +0,008 | +0,076 / +0,008 | +0,109 / +0,041 |
| Total (2024 / 2025 / 2026) | −7,3 / −4,6 / +8,4 | +4,9 / −10,8 / +8,8 | +10,5 / −13,3 / +5,8 | +14,1 / −13,3 / +14,5 |

- Les 6 derniers mois (juin – novembre 2026, 72 trades) font +15,1 R à 3R ; avant juin 2026 (301 trades), +0,1 R. L'« edge » des 6 derniers mois n'existe que sur ces 6 mois.
- Hiver +20,9 R, été −5,7 R (3R). Mois positifs : 19 sur 35.
- Après +1R (192 trades) : 61 % vont à +2R, 41 % à +3R, 51 % reviennent à l'entrée avant +2R, 28 % finissent au stop avant +2R.
- Meilleure configuration : Daily neutre, H4 et H1 dans le sens du trade, 43 trades, 3R +17,5 R (2024 +4,6, 2025 +9,0, 2026 +4,0), test du hasard 1,5 ; trop peu de trades et choisie parmi une quarantaine de cases.

**Conclusion.** Sur le DAX en M5, aucune des entrées testées (prise de liquidité courante ou importante, retournement ou continuation, PO3, règle US100) n'a d'avantage à 1R avant frais : toutes sont entre −0,02 et +0,07 R par trade. Les écarts entre configurations, années et saisons sont de la taille du hasard.

## 4 unquadragies. DAX : étude d'edge des prises de liquidité + MSS en M5, objectif 1R d'abord — 01/12/2026

Demande de l'utilisateur : se concentrer sur le DAX, éviter le M1 (entrée en M5), mesurer d'abord à 1R pour voir si l'entrée a un avantage, puis 1,5R, 2R, 3R et le retournement après 1R, et découper par année, mois, saison et configuration Daily / H4 / H1.

**« Avant frais » du test précédent.** Les +55 R avant frais (DAX, continuation sans FVG, 3R, structure M1) font 740 petits trades à +0,074 R chacun. Le spread de 1,5 pt sur un stop moyen de 28 pts, avec la règle d'au moins 0,05 R par trade, coûte 0,071 R par trade : il ne reste presque rien (+2,6 R).

**Méthode** (scratchpad `scalp/dax_edge.py`, `edge_an.py`, `edge_scan.py`). Chaque prise de liquidité M5 entre 8:00 et 17:00 Paris suivie d'un MSS M5 dans les 60 min est un événement, sans filtre :
- liquidité : plus haut / plus bas de la veille, du jour (posé depuis 15 min), du pré-marché 8:00 – 9:00, dernier pivot M15 (4 h) ou M5 (2 h) intact ; on garde la plus importante ;
- deux entrées : au marché à la clôture de la bougie M5 du MSS (EMKT), ou limite au 50 % de la jambe valable 60 min (E50) ; stop derrière l'extrême + 1,5 pt ; échéance 18:00 ; exécution en M1 ;
- contexte : tendance Daily (moyennes des clôtures de 17:30, comme les moteurs), H4 et H1 (même calcul que les moteurs, bougies 24 h), heure, saison (heure d'été de Paris), liquidité, FVG, reclôture, prime / décote, taille du stop, jour.

3 169 événements au marché et 2 166 au 50 % du 01/01/2024 au 27/11/2026 (environ 4 par jour). Stop médian 55 pts (EMKT) et 36 pts (E50).

| Objectif | EMKT : gagnants · par trade avant frais · avec spread seul · frais compris | E50 : gagnants · avant frais · frais compris |
|---|---|---|
| 1R | 42 % · +0,004 R · −0,026 R · −0,047 R (total −148,6 R) | 43 % · −0,042 R · −0,099 R |
| 1,5R | 30 % · +0,017 R · — · −0,034 R | 33 % · −0,022 R · −0,079 R |
| 2R | 21 % · +0,028 R · −0,003 R · −0,024 R | 26 % · +0,003 R · −0,054 R |
| 3R | 11 % · +0,037 R · +0,007 R · −0,014 R | 16 % · +0,002 R · −0,055 R |

- À 1R, l'entrée gagne 42 % du temps : c'est le niveau d'une entrée au hasard (une partie des trades n'est ni au stop ni à l'objectif à 18:00). Avant frais, l'avantage est nul.
- Chemin avant le stop (EMKT) : +0,5R atteint 61 % du temps, +1R 42 %, +1,5R 30 %, +2R 21 %, +3R 12 %.
- Après +1R (1 338 trades) : 51 % vont à +2R, 40 % reviennent à l'entrée avant +2R, 18 % finissent au stop avant +2R. C'est un pile ou face : le mouvement ne se prolonge pas plus souvent qu'il ne revient.
- Par saison (EMKT, 1R) : 2024 hiver −6,6 / été −36,3 R ; 2025 hiver −12,1 / été −13,8 ; 2026 hiver +2,9 / été −82,6. Mois positifs : 13 sur 35 (E50 : 6 sur 35).
- Configurations Daily / H4 / H1 (EMKT, 1R, n ≥ 80) : la meilleure, « tout dans le sens du trade », fait +13,3 R sur 543 trades (2024 +20,7, 2025 +7,5, 2026 −15,0 ; test du hasard 0,6). Les trades contre le Daily et contre le H1 sont les pires (−92 et −103 R, test du hasard −3).
- Achats et ventes, type de liquidité, FVG, reclôture, jour de la semaine : aucun ne donne un avantage. Le pré-marché 8:00 – 9:00 gagne 51 % à 1R, mais il est négatif en 2024 et 2025.

**Recherche systématique** (critère fixé d'avance : frais compris, positif en 2024, 2025 et 2026, l'hiver et l'été, au moins 150 trades). 332 conditions simples ou par paires testées pour EMKT : 2 passent (14:30 – 15:30 avec stop moyen, +11,6 R sur 153 ; 15:30 – 17:00 avec stop moyen, +7,5 R sur 180). Quand on mélange les résultats au hasard, 3,6 conditions passent en moyenne (de 1 à 7). Pour E50 : 0 sur 253 (0,3 au hasard). **Aucun edge au-delà du hasard.**

**Conclusion.** Sur le DAX en M5, la prise de liquidité suivie d'un MSS, telle que codée ici, n'apporte pas d'information sur la suite du prix : à 1R l'entrée vaut un tirage à pile ou face, quelle que soit la tendance Daily / H4 / H1, l'heure ou la saison. Une gestion ne peut pas créer d'avantage à partir de là (après +1R, le prix va à +2R une fois sur deux).

**Mêmes setups S1 / S2 qu'en 4 quadragies, M5 à la place du M1** (précision de l'utilisateur ; scratchpad `scalp/smc_m5.py`). Règles identiques : liquidité, MSS, FVG et entrée au 50 % lus en M5, MSS dans l'heure, ordre valable 1 h, mêmes fenêtres (sortie 12:00 / 18:00) ; le M1 sert seulement à savoir si le stop ou l'objectif est touché en premier dans une bougie M5. Stop médian 39 – 41 pts.

| DAX, M5 | Trades | 1R : avant frais · frais compris · total (2024 / 2025 / 2026) | Meilleur objectif |
|---|---|---|---|
| S1 continuation, sans FVG | 388 | +0,017 · −0,038 R · −14,8 R (−17,9 / +16,7 / −13,6) | 3R : +2,5 R (−8,6 / +18,8 / −7,7) |
| S1 continuation, avec FVG | 244 | −0,012 · −0,066 R · −16,1 R | 1,5R : −3,3 R |
| S2 retour à l'équilibre, sans FVG | 276 | +0,012 · −0,042 R · −11,7 R | 3R : +0,4 R ; équilibre : −2,8 R |
| S2 retour à l'équilibre, avec FVG | 182 | −0,025 · −0,078 R · −14,2 R | équilibre : −7,5 R |

Une seule année positive sur trois pour S1 (2025), aucune variante positive chaque année ni chaque saison, 14 à 18 mois positifs sur 35. Après +1R : 31 à 41 % vont à +2R, 28 à 42 % reviennent à l'entrée, 5 à 12 % finissent au stop (beaucoup de trades sont coupés à 12:00 ou 18:00). Aucune configuration Daily / H4 / H1 (n ≥ 25) ne tient chaque année. **En M5 comme en M1, pas d'edge.**

## 4 quadragies. DAX et FTSE : scalps SMC (prise de liquidité, MSS, retour à l'équilibre) — 01/12/2026

Demande de l'utilisateur : tester de vrais concepts SMC en scalping, pas des cassures : une prise de liquidité suivie d'un retournement pour continuer la tendance, ou un retournement pour revenir à l'équilibre, même en contre-tendance. Prix M1 FTMO en base (lus en lecture seule, analysés hors de la base), heures corrigées, 01/01/2024 – 30/11/2026. Coût = spread / risque (DAX 1,5 pt, FTSE 1 pt, minimum 0,05 R). Règles fixées avant de regarder les résultats (scratchpad `scalp/smc.py`, `smc5.py`) :

- Fenêtres : prise de liquidité entre 9:00 et 11:30 (sortie au plus tard 12:00) ou entre 14:30 et 17:00 (sortie au plus tard 18:00). Un trade ouvert à la fois, plusieurs par jour possibles. Risque minimum 8 × spread.
- **S1 continuation** : dans le sens de la tendance H1 (même calcul que les moteurs), prise du dernier creux M5 intact formé depuis moins de 2 h (sommet pour une vente), puis dans les 30 min MSS M1 (clôture au-delà du dernier pivot M1 formé avant l'extrême), avec ou sans FVG ; entrée limite au 50 % de la jambe (valable 30 min), stop derrière l'extrême ± spread ; objectifs 1,5R, 2R, 3R.
- **S2 retour à l'équilibre** (contre-tendance permise) : dépassement du plus haut / plus bas du jour (posé depuis au moins 15 min) ou de la veille, reclôture de l'autre côté dans les 3 bougies, MSS M1 (± FVG), entrée au 50 % ; objectif = milieu du range du jour, seulement s'il est à au moins 1R.

Résultats sur 3 ans (structure M1) :

| | Trades | R net (2024 / 2025 / 2026) | Avant frais | Test du hasard |
|---|---|---|---|---|
| DAX S1 avec FVG, 3R | 615 | −16,6 / +32,0 / −21,6 = −6,3 R | +36,6 R | −0,17 |
| DAX S1 sans FVG, 3R | 740 | −16,4 / +42,5 / −23,5 = +2,6 R | +55,0 R | 0,06 |
| DAX S1 sans FVG, 1,5R | 740 | −42,6 R | +9,8 R | −1,34 |
| DAX S2 avec FVG | 334 | +8,6 / −8,1 / +9,7 = +10,2 R | +34,5 R | 0,35 |
| DAX S2 sans FVG | 424 | −15,4 R | +15,8 R | −0,47 |
| FTSE S1 (les 6 variantes) | 340 – 401 | −34 à −69 R, chaque année négative | −34 à +2 R | jusqu'à −3,1 |
| FTSE S2 avec / sans FVG | 180 / 216 | −42,6 / −53,7 R | −25 / −33 R | −2,6 / −3,0 |

Exemple vérifié à la main (DAX, 23/11/2026, vente, tendance H1 baissière) : montée de 15:36 à 15:50 qui prend un sommet M5, MSS à 15:52, entrée au 50 % remplie à 15:54, stop à 25 274 touché à 16:04 (−1,05 R).

Même règles avec la structure en M5 (liquidité M15, MSS et FVG en M5, entrée et gestion en M1, fenêtres de 60 min) : 52 à 111 trades sur 3 ans, entre −9,5 et +2,2 R, aucune variante positive chaque année.

Lecture :
- Sur le DAX, la prise de liquidité suivie d'un MSS a un très léger avantage avant frais (+0,07 à +0,10 R par trade), mais avec des stops M1 d'environ 28 pts le spread coûte 0,07 R par trade et l'efface. En M5, les stops doublent mais les setups deviennent rares et l'avantage disparaît.
- Sur le FTSE, ces setups perdent même avant frais : en M1, le prix continue plus souvent après la prise de liquidité qu'il ne se retourne.
- Seule nuance (trouvée après coup, donc non validée) : DAX S2 l'après-midi : avec FVG +19,4 R sur 140 trades (2024 +15,1, 2025 −2,3, 2026 +6,6), sans FVG +21,1 R sur 180 trades (+12,8 / +5,5 / +2,8), test du hasard 0,8 ; le matin, ce même setup perd (−9,2 et −36,5 R). Le FTSE l'après-midi perd (−33 et −47 R).

**Conclusion.** Écrits de façon mécanique (une liquidité, un MSS, une entrée au 50 %), ces concepts SMC n'ont pas d'avantage exploitable en scalping sur le DAX et le FTSE sur 3 ans. Pour aller plus loin, il faudrait coder le modèle précis de l'utilisateur (quelle liquidité, quelle confirmation, quel objectif), plutôt qu'une version générique.

## 4 novotricies. DAX et FTSE : sortie à 17:30, règle US100 à l'ouverture américaine, scalps — 01/12/2026

Demande de l'utilisateur, après l'étude de volatilité (page https://claude.ai/artifact/FteHyMgefkmvAL6PUnFtBL) : tester les deux propositions (sortie du PO3 à 17:30 ; second trade à l'ouverture de Wall Street avec la logique de l'US100), et un trade plus court (scalp) avec un motif reconnaissable qui permet de se préparer à entrer. Prix M1 FTMO en base (GER40.cash, UK100.cash), heures corrigées, coût = spread / risque (DAX 1,5 pt, FTSE 1 pt, minimum 0,05 R).

**1. PO3 européen, sortie 17:30 au lieu de 14:30** (desk-po3eu v3, paramètre `exs`, 3 ans). Critère fixé d'avance : mieux que 14:30 chaque année et positif chaque année. **Rejeté.**

| | 14:30 | 17:30 |
|---|---|---|
| DAX candidat (8:00, H1 + H4, ouverture, M1), 2R | +0,1 / +11,9 / +17,1 = +29,1 R | −2,9 / +14,3 / +16,5 = +28,0 R |
| DAX candidat, 3R | +5,4 / +8,1 / +24,3 = +37,7 R | +5,4 / +12,3 / +25,3 = +43,0 R |
| FTSE candidat (8:00, sans filtre, balaie), 2R | −40,8 R | −36,1 R |
| FTSE, variantes positives chaque année (sur 48) | — | 0 |

(2024 / 2025 / 2026.) La plupart des trades du PO3 sont déjà finis (objectif ou stop) avant 14:30 : garder plus longtemps ne change presque rien. Sur l'ensemble des 48 variantes, 17:30 fait mieux certaines années et moins bien d'autres (DAX 2R : mieux en 2024, moins bien en 2025 et 2026).

**2. Règle US100 (séance de 9:00 NY) appliquée telle quelle au DAX et au FTSE** (desk-bt-m1 v15, runs `eu_dax_us9`, `eu_ftse_us9` : pré-marché 7:00 – 8:30 NY = 13:00 – 14:30 Paris, Judas, MSS M1 + FVG, entrée au 50 %, entrées 9:00 – 10:00 NY = 15:00 – 16:00 Paris, sortie 12:00 NY = 18:00 Paris ; stop Judas + 3 pts DAX, + 1 pt FTSE). Sur les 6 derniers mois : DAX H4 +10,7 R (36 trades), FTSE H4 +9,1 R. Sur 3 ans :

| | Trades | 2R (2024 / 2025 / 2026) | 3R (2024 / 2025 / 2026) | Semestres positifs (3R) | Pire creux 3R | Test du hasard (3R) |
|---|---|---|---|---|---|---|
| DAX, H4 (la règle US100) | 173 | +7,1 / −10,2 / +3,5 = +0,4 R | +11,2 / −9,2 / +0,8 = +2,9 R | 3 / 6 | −27,9 R | 0,13 |
| DAX, H1 + H4 | 110 | +9,6 / +1,7 / +4,4 = +15,6 R | +13,4 / +6,4 / +3,5 = +23,3 R | 4 / 6 | −14,0 R | 1,29 |
| FTSE, H4 | 157 | +13,9 / +0,7 / +2,6 = +17,1 R | +10,5 / −10,0 / +14,8 = +15,4 R | 5 / 6 | −16,7 R | 0,74 |
| FTSE, H1 + H4 | 105 | +1,2 / +2,2 / +1,8 = +5,2 R | +6,6 / −1,0 / +8,0 = +13,6 R | 4 / 6 | −10,7 R | 0,78 |

Risque moyen : 31 pts sur le DAX, 11 pts sur le FTSE. Remplissage médian 15:30 Paris. Le résultat des 6 derniers mois fond sur 3 ans (comme le PO3). Seule piste qui tient chaque année : DAX H1 + H4 (positif chaque année à 2R et 3R), mais le test du hasard reste à 1,3 (il faudrait environ 2) et le filtre a été choisi parmi 4. À suivre à blanc, pas à trader.

**3. Scalps autour des moments où le prix bouge** (règles fixées avant de regarder ; 6 derniers mois, juin – novembre 2026, 130 séances ; entrée à la clôture M1, objectifs 1 / 1,5 / 2R). Zones de préparation : pré-marché 8:00 – 9:00, creux du midi 12:00 – 14:30, premier quart d'heure de Wall Street 15:30 – 15:45.

| Setup (R net à 1,5R) | DAX | FTSE |
|---|---|---|
| A1 cassure du pré-marché (9:00 – 10:00) | −19,2 R (126) | −16,1 R (122) |
| A2 fausse sortie du pré-marché, puis retour dedans | +6,5 R (112) | +7,3 R (113) |
| B1 cassure du creux du midi (14:30 – 16:30) | −21,2 R (116) | −30,6 R (123) |
| B1s même chose, seulement à l'opposé de l'extrême du matin | −0,2 R (49) | −10,1 R (48) |
| B2 fausse sortie du creux du midi | −6,8 R (114) | −11,0 R (111) |
| C1 cassure du premier quart d'heure de Wall Street | −18,4 R (122) | −8,4 R (115) |
| C2 fausse sortie de ce quart d'heure | −6,1 R (119) | −18,4 R (100) |

Toutes les cassures perdent, sur les deux indices et aux trois moments : quand le prix sort d'une zone, il revient plus souvent qu'il ne continue. La fausse sortie du pré-marché (A2) est la seule légèrement positive sur les deux indices, mais +0,06 R par trade est dans le bruit (test du hasard ≈ 0,5) : pas validée sur les années précédentes, pas assez de signal pour le justifier. Une zone serrée (ressort comprimé) n'améliore pas les cassures.

**Conclusion.** Sur le DAX et le FTSE, le motif qui revient partout est le piège : la sortie d'une zone préparée à l'avance est plus souvent fausse que vraie. Les stratégies qui l'exploitent (PO3, règle US100) gagnent un peu, mais aucune n'est encore assez nette sur 3 ans pour être tradée. La meilleure piste : la règle US100 sur le DAX avec le filtre H1 + H4, à l'ouverture américaine.

## 4 octotricies. PO3 DAX et FTSE année par année, et comment valider sur le long terme — 30/11/2026

Demande de l'utilisateur : analyser le DAX et le FTSE année par année et voir comment rendre l'échantillon valide sur le long terme.

**Données** : prix FTMO GER40.cash et UK100.cash, 22/12/2023 – 27/11/2026, heures corrigées (moteur `desk-po3eu` v2), 48 variantes par indice (ouverture de référence minuit NY / 8:00 / 9:00 Paris × filtre aucun / H4 / H4 + Daily / H1 et H4 d'accord × manipulation qui passe l'ouverture ou qui balaie le pré-marché × déclencheur M1 ou M5), objectifs 1R à 3R, sortie 14:30 Paris, spread compté. Années de trading : 22/12 → 21/12.

**Les candidats du 29/11 (choisis sur 6 mois de 2026) ne tiennent pas :**

| 2R, R nets | 2024 | 2025 | 2026 | 3 ans |
|---|---|---|---|---|
| DAX : minuit NY, H4 + Daily, balaie le pré-marché, M1 | −6,7 (36 trades) | −6,0 (51) | +13,5 (47) | +0,8 |
| FTSE : 8:00, sans filtre, balaie le pré-marché, M1 | −20,0 (145) | −23,3 (139) | +4,3 (141) | −39,0 |

Le résultat de 6 mois venait d'une seule période favorable (2026), pas d'un avantage durable.

**FTSE : rien ne tient.** Aucune des 48 variantes n'est positive en 2024 et en 2025 ; la meilleure fait 0,0R sur 3 ans. PO3 FTSE abandonné.

**DAX : une famille de variantes positive chaque année**, toutes avec l'ouverture de **8:00 Paris** et un filtre de tendance :

| Variante (ouverture 8:00 Paris) | Trades | 2R : 2024 / 2025 / 2026 · total | 3R : 2024 / 2025 / 2026 · total |
|---|---|---|---|
| H1 et H4 d'accord, passe l'ouverture, M1 | 250 | +1,2 / +7,7 / +20,2 · **+29,1** | +6,5 / +1,9 / +29,4 · **+37,8** |
| H1 et H4 d'accord, passe l'ouverture, M5 | 227 | +7,0 / +5,4 / +4,2 · +16,6 | +11,7 / +5,4 / +5,3 · +22,4 |
| H4 + Daily, passe l'ouverture, M1 | 244 | +6,1 / +4,3 / +5,8 · +16,2 | +15,6 / +1,7 / +14,5 · +31,8 |
| H4 + Daily, balaie le pré-marché, M1 | 159 | +1,2 / +2,9 / +8,7 · +12,8 | +4,7 / −0,6 / 0,0 · +4,1 |

À 1R, toutes perdent : le PO3 du DAX ne marche qu'en laissant courir (2R ou 3R).

**Pourquoi ce n'est pas encore une preuve.** Sur 48 variantes tirées au hasard, environ 1 sur 8 serait positive 3 années de suite par simple chance (6 sur 48) ; on en trouve 4 à 2R. La famille « 8:00 + filtre de tendance » est cohérente (M1 et M5, deux filtres voisins) et fait environ +0,12R par trade, mais elle a été choisie en regardant ces 3 ans.

**Méthode retenue pour valider sur le long terme :**
1. Règle figée maintenant, avant de voir de nouvelles données : les 4 variantes ci-dessus, à 2R et 3R.
2. Test sur l'historique Dukascopy du DAX de **2014 à 2023** (10 années jamais vues), sans rien changer.
3. Critères fixés d'avance : positive sur les 10 ans, au moins 7 années sur 10 positives, aucune année pire que −10R, toujours positive sans sa meilleure année, et les voisines (M1 / M5, H1 et H4 / H4 + Daily) positives elles aussi.
4. Si c'est validé : profil Desk Key « à blanc » (alertes, journal, pas d'ordre) pendant 3 mois avant tout argent réel.
5. Même méthode pour toute nouvelle idée : choisir sur une période, juger sur une autre qu'on n'a pas regardée.

**01/12 : test sur 2014 – 2023 abandonné à la demande de l'utilisateur** (trop long, trop de données). Seule 2023 a été rejouée (Dukascopy) : la meilleure variante (H1 et H4 d'accord, passe l'ouverture, M1) y perd **−16,2R à 2R** et −10,2R à 3R sur 96 trades. Contrôle des sources : de juin à novembre 2026, Dukascopy redonne 38 des 46 trades FTMO à l'identique, mais les 8 autres font +11,3R (FTMO) contre +0,8R (Dukascopy) : la règle est très sensible à de petits écarts de prix. Fichiers téléchargés et tâche de téléchargement supprimés.

## 4 septtricies. Simulateur et plan FTMO refaits avec Desk Key 1.15 — 30/11/2026

**Données du simulateur** (`assets/sim.js`, 750 séances de janvier 2024 au 25/11/2026, frais 0,05 R par trade, feu rouge sur l'US100 et le SP500, or avec second trade). La reconstruction à partir des trades redonne exactement l'ancienne série (0 écart sur 750 séances). Le SP500 et l'or gardent leurs trades d'origine : ce sont exactement ceux de Desk Key 1.15 (séance avancée l'été). L'US100 est remplacé par la séance de 9:00 NY toute l'année (run `e_u`).

| Tel que tradé (feu rouge compris) | US100 | SP500 | Or | Total |
|---|---|---|---|---|
| Avant (US100 à 10:00 l'hiver) | 141 trades, +51,9R | 79 trades, +35,1R | 234 trades, +101,2R | +188,1R |
| Desk Key 1.15 | 155 trades, **+67,2R** (2024 +37,8 / 2025 +7,2 / 2026 +22,1) | idem | idem | **+203,5R** |

Le feu rouge aide l'US100 à 9:00 : +67,2R contre +57,9R sans lui (2025 : +7,2R contre +1,2R). Pire journée des 3 ans : −2,38R (−2,21R avant), soit −3,6 % à 1,5 % par trade.

**Challenge** (les deux phases, 5 000 parcours) : à 1,5 %, 81 % de réussite (77 % avant), 1,9 mois en médiane, 45 % en 2 mois ; à 1,4 %, 84 % ; à 1,8 %, 75 %.

**Plan complet sur 36 mois** (50k puis 100k jusqu'à 400 k$, challenge et financé à 1,5 %, coussin 5 %, plan d'évolution, caisse 10 000 €, 70 % vers le compte propre jusqu'à 100 k€) :

| | Avant | Desk Key 1.15 | Avant, avantage ÷ 2 | 1.15, avantage ÷ 2 |
|---|---|---|---|---|
| Touché sur 3 ans (médiane) | 944 k€ (927) | **1 170 k€ (1 180)** | 233 k€ (168) | 297 k€ (251) |
| Touché la 3e année · mois sans rien | 519 k€ · 3,0 | 644 k€ · 2,0 | 143 k€ · 6,4 | 187 k€ · 5,3 |
| Compte propre à la fin | 192 k€ | 213 k€ | 93 k€ | 108 k€ |
| Patrimoine médian · 1 parcours sur 10 | 1 133 k€ · 461 k€ | 1 396 k€ · 757 k€ | 290 k€ · rien | 389 k€ · rien |
| Machine arrêtée faute de caisse | 7 % | 4 % | 26 % | 18 % |

Variantes (1.15) : financé à 2,15 % : 1 123 k€ (1 sur 10 : 382 k€), donc 1,5 % reste le meilleur choix, désormais aussi en moyenne ; Prime + Supreme : 2 015 k€ (médiane 1 966 k€) ; toujours un compte au repos : 916 k€ au lieu de 1 161 k€ (FTMO seul) ; caisse de 2 500 € : machine arrêtée dans 12 % des parcours (4 % avec 10 000 €). Premier versement vers le 3e mois en médiane. Sur 12 mois : 143 k€ en moyenne (120 k€ avant), sur 24 mois : 592 k€ (498 k€ avant).

## 4 sexatricies. Volatilité hiver contre été, et l'US100 à 9:00 toute l'année — 30/11/2026

Question de l'utilisateur : d'où vient l'écart entre l'hiver et l'été, et pourquoi l'US100 fait mieux à 9:00 ? Page : https://claude.ai/artifact/Hsu8WULvMHZaMmhFTDNyEf

**Volatilité.** Bougie M1 moyenne par tranche de 10 minutes, heure de New York, M1 FTMO 3 ans aux heures corrigées, divisée par la moyenne de la séance 9:30 – 16:00 de la même saison. Les pics de 8:30, 9:30 et 10:00 (et l'ouverture du COMEX à 8:20 pour l'or) tombent à la même minute l'hiver et l'été : la correction d'heure est bonne. Sur l'US100 et le SP500, la forme de la journée est la même dans les deux saisons. Seul l'or a un surcroît d'agitation à 13:00 UTC (8:00 NY l'hiver, 9:00 NY l'été), réglé sur l'heure mondiale ; origine non identifiée.

**Écart entre la séance de 9:00 et celle de 10:00** (3R, frais compris ; « bruit » = variation due au hasard pour ce nombre de trades, séances supposées indépendantes) :

| | Hiver : 9:00 / 10:00 | Écart / bruit | Été : 9:00 / 10:00 | Écart / bruit |
|---|---|---|---|---|
| US100 | +10,8R (73) / −4,1R (51) | 9:00, 0,85 | +47,2R (155) / +7,5R (126) | 9:00, 1,42 |
| SP500 | −2,7R (28) / +8,0R (33) | 10:00, 0,85 | +19,7R (69) / −8,0R (60) | 9:00, 1,49 |
| Or | −4,3R (79) / +29,7R (41) | 10:00, 1,85 | +76,5R (182) / +12,4R (91) | 9:00, 2,09 |

**Lecture.** US100 : 9:00 meilleur dans les deux saisons, pas d'effet de saison (l'hiver à 10:00 n'atteint 3R que dans 6 % des trades, contre 25 % à 9:00 ; chacun des 3 hivers est négatif à 10:00 et positif à 9:00). SP500 : l'avantage de 10:00 l'hiver reste dans le bruit. Or : seul vrai effet de saison.

**Décision de l'utilisateur : Desk Key 1.15**, US100 à la séance de 9:00 toute l'année (+57,9R sur 3 ans, 2024 / 2025 / 2026 = +33,1 / +1,3 / +23,6) ; SP500 et or comme 1.14 (séance avancée seulement l'été américain). Les chiffres de référence de l'US100 passent de +43,1R à +57,9R : simulateur, plan FTMO et risque par trade à refaire.

## 4 quintricies. Ce que faisait l'ancien calcul, et la séance d'été avancée — 30/11/2026

Question de l'utilisateur : pourquoi le SP500 était-il gagnant et régulier dans l'ancien calcul ? Explication en images : https://claude.ai/artifact/URGCWnojZk5gJFAvMy7qum

**Ce que faisait l'ancien calcul.** Bougies d'été notées une heure trop tard : quand il croyait entrer à 10:00 – 11:00, il entrait en vrai à 9:00 – 10:00 (niveau 7:00 – 8:30, Judas après 8:50 au SP500, sortie 12:00). L'hiver, heures justes. Été 2026 : 21 des 22 anciens trades du SP500 sont retrouvés à l'identique (même minute, même résultat) par la règle de l'ouverture recalculée aux bonnes heures ; la règle de 10:00 ne trade que 2 de ces 22 jours.

| SP500, 3 ans, 3R, frais compris | Hiver | Été | Total | 2024 / 2025 / 2026 |
|---|---|---|---|---|
| Règle de 10:00 toute l'année | +8,0R (33) | −8,0R (60) | 0,0R | +0,7 / −7,3 / +6,5 |
| Règle de l'ouverture (9:00) toute l'année | −2,7R (28) | +19,7R (69) | +16,9R | +4,3 / −8,5 / +21,2 |
| Ancien calcul | +8,0R (33) | +22,6R (70) | +30,6R | +18,4 / −6,8 / +19,0 |

L'ancien calcul prenait la meilleure fenêtre de chaque saison, par accident ; il n'était pas si régulier (2025 négative, 15 mois perdants sur 35). Même mécanisme sur l'US100 (hiver −4,1R, été +47,2R) et l'or (hiver +29,7R, été +71,5R).

**Décision de l'utilisateur : trader comme le backtest de référence.** Desk Key 1.14 avance toute la séance d'une heure pendant l'heure d'été américaine (regles.md, « Séance d'été avancée »). Avec les bougies aux bonnes heures, c'est exactement la séance que testait l'ancien calcul sur les bougies décalées (mêmes bornes de pré-marché, de Judas, d'entrée, de sortie et de clôture journalière ; les bougies H4 de MT5 tombent aux mêmes heures). Les résultats de référence (US100 +43,1R, SP500 +30,6R, or +101,2R, feu rouge, simulateur, plan FTMO) restent donc ceux de la règle tradée. Limite connue : le choix de la saison vient des données elles-mêmes ; aucune raison de marché connue ne l'explique, et chaque hiver ne compte qu'une trentaine de trades par actif. Pour l'US100, la séance de 9:00 toute l'année faisait mieux (+57,9R).

**À la mise en ligne** : si l'historique de la base est corrigé (bougies d'été − 1 h), les moteurs de backtest devront avancer la séance d'été eux aussi (paramètre à ajouter) pour continuer à tester la règle de Desk Key 1.14.

## 4 quatertricies. Heure d'été : l'historique exporté était décalé d'une heure — 30/11/2026

**Découverte.** Le serveur FTMO est à l'heure de New York + 7 h (UTC+2 en hiver, UTC+3 pendant l'heure d'été américaine, de mi-mars à début novembre). DeskUS_Bridge (1.07 et avant) convertit toutes les bougies exportées avec le décalage **du jour de l'export**. Tout l'historique a été exporté fin novembre, en heure d'hiver : chaque bougie de l'heure d'été porte donc l'heure réelle **+ 1 h**. Desk Key a le même défaut quand il recalcule les jours passés (historique, feu rouge, envoi à l'application) : il applique le décalage du jour à toutes les bougies. Le trading du jour, lui, est juste.

**Preuves.** DAX : les bougies FTMO de juillet correspondent minute par minute à celles de Dukascopy (UTC) une heure plus tôt, celles de novembre à la même heure. US100, 15/07/2026 : les bougies notées 13:30 et 14:30 dans l'historique sont celles de 12:30 et 13:30 UTC chez Dukascopy (chiffres de 8:30 NY et ouverture de 9:30 NY). Profil de volatilité de l'US100 : en juillet comme en novembre, l'ouverture apparaît à 14:30 UTC, alors qu'en juillet elle a lieu à 13:30 UTC.

**Correction et contrôle.** Moteurs `desk-bt-m1` v15 et `desk-po3eu` v2 : paramètre `dst=1` qui retire une heure aux bougies de l'heure d'été américaine et aligne les bougies H4 sur l'heure du serveur. Sans ce paramètre, `desk-bt-m1` redonne exactement les anciens résultats (73 lignes sur 73). Avec la correction, les mois d'hiver sont identiques à l'ancien calcul (ils étaient justes) ; seuls les mois d'été changent.

**Règles US sur 3 ans avec les bonnes heures** (22/12/2023 – 20/11/2026, TP 3R, frais 0,05 R, sans feu rouge ; or avec second trade) :

| | Ancien calcul | Règle actuelle, heures justes | 2024 / 2025 / 2026 |
|---|---|---|---|
| US100 (H4, FVG, cassure nette) | 206 trades, +43,1 R | 177 trades, **+3,4 R** | +0,7 / −11,8 / +14,4 |
| SP500 (H4 + Daily, Judas après 9:50) | 103 trades, +30,6 R | 93 trades, **0,0 R** | −2,2 / −5,3 / +7,5 |
| Or (H4 ou H1, 10:00 – 12:00) | 194 trades, +101,2 R | 132 trades, **+42,1 R** | +0,4 / +8,4 / +33,3 |

Pendant l'heure d'été, l'ancien calcul testait sans le savoir la **même règle avancée d'une heure** (pré-marché 7:00 – 8:30 NY, Judas après 8:30, entrée 9:00 – 10:00 NY, sortie 12:00). C'est elle qui faisait les gains : US100 +47,2 R, SP500 +22,6 R, or +71,5 R sur les étés.

**La règle avancée d'une heure, testée sur les hivers** (heures justes, jamais vus par l'ancien calcul) :

| Règle avancée d'une heure | 3 ans | Étés (déjà vus) | Hivers (jamais vus) | 2024 / 2025 / 2026 |
|---|---|---|---|---|
| US100 | 228 trades, +57,9 R | +47,2 R | 73 trades, **+10,8 R** | +36,2 / −4,0 / +25,7 |
| SP500 | 97 trades, +16,9 R | +19,7 R | 28 trades, **−2,7 R** | +4,3 / −8,5 / +21,2 |
| Or | 261 trades, +72,2 R | +76,5 R | 79 trades, **−4,3 R** | +0,4 / +40,7 / +31,0 |

**Conclusions.**
- Les règles telles que Desk Key les trade n'ont **pas d'avantage démontré** sur l'US100 et le SP500 sur 3 ans. L'or reste positif mais repose surtout sur 2026.
- La règle avancée d'une heure ne tient vraiment, hors échantillon, que sur l'US100 (+0,15 R par trade sur les hivers), et ses filtres ont été choisis sur les données décalées : c'est une piste, pas une règle validée.
- Tout ce qui découle des anciens chiffres est à refaire : filtres retenus, feu rouge, simulateur, plan FTMO, risque par trade, statistiques de l'application, journal sur 3 ans.
- À corriger dans les outils : Bridge (heure de chaque bougie selon sa date), Desk Key (historique et feu rouge), données déjà exportées (ou correction systématique dans les moteurs).

### Toutes les façons de caler l'heure (30/11/2026, données corrigées)

Question de l'utilisateur : les trades de l'ancien backtest ont réellement eu lieu, alors quelle heure faut-il retenir ? Même règle (tendance, Judas, cassure M1, 50 %, stop, 3R), seule l'heure change. Fenêtres en heure de New York (elles suivent l'heure d'été de New York), sauf « UTC fixe » (même heure UTC toute l'année, sans changement d'heure). Hybride = ce que l'ancien backtest testait sans le savoir (9h l'été, 10h l'hiver).

| Fenêtre d'entrée | US100 | SP500 | Or (avec 2e trade) |
|---|---|---|---|
| 9h NY (pré-marché 7:00 – 8:30, Judas après les chiffres de 8:30) | **+57,9 R** · 2024 +36,2 / 2025 −4,0 / 2026 +25,7 · hiver +10,8 / été +47,2 | +16,9 R · +4,3 / −8,5 / +21,2 · hiver −2,7 / été +19,7 | +72,2 R · +0,4 / +40,7 / +31,0 · hiver −4,3 / été +76,5 |
| 9h30 NY | +5,2 R · hiver −2,1 / été +7,3 | −4,8 R | +34,8 R · +7,5 / +1,8 / +25,6 · hiver +8,8 / été +26,0 |
| 10h NY (règle actuelle) | +3,4 R · hiver −4,1 / été +7,5 | 0,0 R | **+42,1 R** · +0,4 / +8,4 / +33,3 · hiver +29,7 / été +12,4 |
| 11h NY | −20,3 R | — | — |
| Hybride (ancien backtest) | +43,1 R · +38,2 / −23,0 / +27,9 | +27,6 R · +12,5 / −5,8 / +21,0 | +106,2 R · +11,7 / +37,2 / +57,3 |
| UTC fixe 14:00 (9h NY l'hiver, 10h l'été) | +18,3 R | −10,7 R | +8,1 R |
| UTC fixe 15:00 (10h NY l'hiver, 11h l'été) | −12,6 R | — | — |

- **Ignorer le changement d'heure (UTC fixe) est moins bon** : ce qui compte, ce sont les événements de New York (chiffres de 8:30, ouverture de 9:30), qui suivent l'heure de New York.
- **US100** : la fenêtre de 9h (Judas sur les chiffres de 8:30, entrée autour de l'ouverture) est la meilleure **dans les deux saisons**. C'est la seule version cohérente toute l'année qui tient l'hiver (que l'ancien backtest n'avait jamais vu pour elle).
- **Or** : la règle actuelle (10h) est positive les 3 années et les deux saisons, avec le plus petit creux (−9,7 R). L'hybride fait plus (+106 R) mais il prend la meilleure saison de chaque version sans raison de marché (pire creux −20,9 R).
- **SP500** : aucune version ne tient dans les deux saisons.
- US100 à 9h + or à 10h : 360 trades, +100,1 R sur 3 ans (2024 +36,7 / 2025 +4,4 / 2026 +59,0), 12 mois négatifs sur 35, pire creux −20,2 R. Les filtres (FVG, cassure nette, H4…) ont été choisis sur les anciennes données : à revérifier sur les données justes.

### SP500 : 120 versions autour de l'ouverture (30/11/2026, données corrigées)

L'utilisateur trade l'ouverture de New York dans la vraie vie, et le SP500 est son actif le plus rentable. Testé avec les bonnes heures : 8 réglages d'heure (9h NY avec Judas après 8:30 ; 9h30 ; 10h ; Judas dès l'ouverture avec entrée 9:30 – 10:00, 9:30 – 10:30 ou 9:30 – 11:00 ; avec FVG ; Judas après 9:40) × 5 filtres de tendance (aucun, H4, H4 + Daily, H1 + H4, Daily) × 3 objectifs (2R, 2,5R, 3R) = 120 versions.
- 20 versions positives sur 3 ans, **aucune positive les 3 années, aucune positive dans les deux saisons** : toutes perdent en 2025 et l'hiver.
- Meilleure : 9h NY, H4, 3R : 163 trades, +23,1 R (2024 +10,4 / 2025 −8,5 / 2026 +21,2 ; hiver −4,7, été +27,7).
- L'été est positif pour la plupart des versions, l'hiver négatif ; avec 3 hivers seulement, impossible de dire si c'est un vrai effet de saison.
- Conclusion : la version mécanique de la stratégie (Judas sur le pré-marché, cassure M1, limite au 50 %, stop derrière le Judas, objectif fixe) n'a pas d'avantage démontré sur le SP500. Si l'utilisateur gagne sur le SP500 en réel, sa façon de faire diffère du code : partir de son historique réel de trades pour retrouver la règle.

## 4 tretricies. Le FTSE (PO3) en 5e actif, après le DAX — 30/11/2026

Question de l'utilisateur. FTSE : PO3 « ouverture 8:00 Paris, sans filtre, la manipulation balaie le pré-marché, TP 2R, sortie 14:30 Paris » (regles.md 3 ter) : 80 trades sur 6 mois (02/06 – 27/11/2026), +30,1 R, les 6 mois positifs ; stop médian 25 points ; avec 3 points de spread et de glissement au lieu de 1 : +22,4 R. Même méthode que la section 4 duotricies ; le DAX et le FTSE sont tirés **ensemble** (même date) pour garder leur lien. Corrélations quotidiennes sur 6 mois : FTSE / US 0,14, FTSE / DAX 0,10. Risque de 1,5 % par trade partout.

Le FTSE trade le même créneau que le DAX (9:00 – 11:00 Paris) et souvent (environ 13 trades par mois, 6 séances sur 10) : il y a au moins une perte le matin une séance sur trois, et les deux perdent le même matin environ 1 fois sur 25. Sans règle, la pire journée atteint −6,5 % et 4 % des challenges échouent par la perte du jour. **Règle du matin** testée : après une perte le matin, les trades US du jour à 1 % ; après deux pertes (DAX et FTSE), on coupe la journée.

| 3 ans, parcours au hasard | 3 actifs | + DAX | + DAX + FTSE, sans règle | + DAX + FTSE, règle du matin |
|---|---|---|---|---|
| Les 2 phases réussies | 77 % | 91 % | 85 % | 90 % |
| … en 1 mois / en 2 mois | 6 % / 43 % | 20 % / 67 % | 47 % / 81 % | 45 % / 84 % |
| Durée médiane des 2 phases | 39 séances | 29 | 20 | 22 |
| Échec par la perte du jour | 0 % | 0 % | 4 % | 0 % |
| Pire journée | −3,3 % | −4,9 % | −6,5 % | −4,0 % |
| Plan, gain net à 12 mois (médiane) | 106 k€ | 329 k€ | 574 k€ | 601 k€ |
| Plan, gain net à 24 mois (médiane) | 495 k€ | 1 174 k€ | 1 692 k€ | 1 914 k€ |

| Si l'avantage européen ne tient pas | + DAX | + DAX + FTSE, règle du matin |
|---|---|---|
| À moitié : 2 phases réussies, en 1 mois | 85 %, 13 % | 84 %, 28 % |
| À moitié : plan à 12 / 24 mois | 217 k€ / 839 k€ | 334 k€ / 1 138 k€ |
| Sans avantage : 2 phases réussies | 75 % | 65 % |
| Sans avantage : plan à 12 / 24 mois | 108 k€ / 495 k€ | 77 k€ / 361 k€ |

- **Le FTSE accélère surtout les challenges** : réussis en un mois 45 % du temps au lieu de 20 %, durée médiane 22 séances au lieu de 29, pour la même réussite (90 % contre 91 %) ; le plan gagne encore environ 80 % à 12 mois.
- **La règle du matin est indispensable** avec le FTSE. Couper dès la première perte du matin donne 92 % de réussite mais supprime les trades US une séance sur trois (plan 551 k€ au lieu de 601 k€, et bien pire si l'avantage européen ne tient pas) ; ne couper qu'après deux pertes laisse une pire journée de −5,1 %.
- **C'est un pari plus gros que le DAX** : s'il n'a pas d'avantage, le FTSE coûte 10 points de réussite (65 % au lieu de 75 %) parce qu'il trade beaucoup. Son résultat sur 6 mois est plus régulier que celui du DAX (80 trades, aucun mois négatif), mais il doit passer la même confirmation sur 3 ans aux prix FTMO.
- En pratique : deux graphiques à suivre en même temps le matin (DAX et FTSE), puis la séance US.

## 4 duotricies. Le DAX (PO3) en 4e actif : challenges plus vite, plus rentable ? — 30/11/2026

Question de l'utilisateur. DAX : PO3 « minuit New York, H4 et Daily d'accord, la manipulation balaie le pré-marché, TP 2R, sortie 14:30 Paris » (regles.md 3 ter) : 27 trades sur 6 mois de données Dukascopy (02/06 – 27/11/2026), +22,3 R. Même risque que les autres actifs : 1,5 % par trade, en challenge comme en financé. Le DAX trade le matin (9:00 – 11:00 Paris), avant les actifs US.

Méthode :
- **A, 6 mois réels communs** (02/06 – 25/11/2026, 127 séances), un départ de challenge à chaque séance.
- **B, 3 ans** : séances US réelles (2024 – 2026) et, pour chaque séance, un jour DAX tiré au hasard parmi ses 129 séances (avec ou sans trade), 20 tirages. La corrélation quotidienne DAX / US mesurée sur les 6 mois est de −0,11 : on suppose les deux indépendants. Parcours faits de mois réels tirés au hasard, comme dans le simulateur. Avantage du DAX : tel que testé, réduit de moitié, ou nul (gains réduits, pertes inchangées).
- **Plan** : réglages « Ma stratégie » de l'application (1 200 €, challenge 50k à 1,5 %, financé 1,5 %, rachats 100k jusqu'à 400 k$, coussin 5 %, plan d'évolution FTMO), 1 000 parcours × 10 tirages.

| 6 mois réels (A) | 3 actifs | 4 actifs (+ DAX) |
|---|---|---|
| Total | +52,6 R (+79 %) | +73,1 R (+110 %) |
| Les 2 phases réussies en 1 mois / en 2 mois | 9 % / 72 % | 31 % / 99 % |
| Durée médiane des 2 phases | 34 séances | 25 séances |

| 3 ans, parcours au hasard (B) | 3 actifs | + DAX comme testé | + DAX à moitié | + DAX sans avantage |
|---|---|---|---|---|
| Phase 1 réussie | 90 % | 96 % | 94 % | 88 % |
| Les 2 phases réussies | 77 % | 91 % | 85 % | 75 % |
| … en 1 mois / en 2 mois | 6 % / 43 % | 20 % / 67 % | 13 % / 56 % | 8 % / 45 % |
| Durée médiane des 2 phases | 39 séances | 29 | 34 | 37 |
| Les 2 phases, départs aux vraies dates | 64 % | 89 % | 81 % | 64 % |
| Échec par la perte du jour | 0 % | 0 % | 0 % | 0 % |
| Plan, gain net à 12 mois (médiane) | 106 k€ | 329 k€ | 217 k€ | 108 k€ |
| … 1 parcours sur 10 en dessous de | 0 k€ | 146 k€ | 51 k€ | −1 k€ |
| Plan, gain net à 24 mois (médiane) | 495 k€ | 1 174 k€ | 839 k€ | 495 k€ |
| Premier versement (médiane) | mois 4 | mois 3 | mois 3 | mois 4 |

- **Oui, si le DAX garde au moins la moitié de son avantage** : environ 8 points de réussite en plus sur les 2 phases, un mois de moins pour les valider, et un gain du plan à 12 mois multiplié par 2. Le DAX ajoute environ 3,7 R par mois (tel que testé) aux 5,4 R par mois des 3 actifs US sur 3 ans, sans être lié à eux ; un challenge validé plus tôt fait aussi grossir plus vite les comptes et le plan d'évolution.
- **S'il n'a pas d'avantage**, il ne rapporte rien et coûte un peu (75 % de réussite au lieu de 77 % ; 71 % avec la variante « H4 seul », qui trade plus). Le vrai risque est donc que les 6 mois testés ne se répètent pas : l'essentiel des gains vient de septembre à novembre 2026. D'où la confirmation sur 3 ans aux prix FTMO avant de l'ajouter.
- **Perte du jour** : aucun échec. La pire journée US sur 3 ans est −2,21 R ; avec une perte du DAX le matin (−1,09 R au pire), on arriverait à −3,3 R, soit −4,95 % à 1,5 % par trade : juste sous la limite de 5 %.
- Variante « H4 seul » (38 trades) : 86 % / 80 % / 71 % de réussite des 2 phases (DAX comme testé / à moitié / sans avantage).
- En pratique : une séance de plus à suivre, le matin (9:00 – 11:00 Paris), pour 4 à 5 trades par mois.
- **Couper la journée après une perte du DAX le matin** (idée de l'utilisateur, 30/11) : ne change presque rien au résultat, car le DAX ne perd qu'environ 1 séance sur 16 et ces jours-là ont rarement un trade US (1 fois sur 8 pertes en 6 mois réels : le 02/11, −1,33 R évité). DAX comme testé : 2 phases réussies 92 % au lieu de 91 %, gain du financé sur 12 mois −2 % ; avec 1 % au lieu de 1,5 % sur les trades US après une perte DAX : 92 %, gain inchangé, un peu moins de comptes perdus. Intérêt principal : la pire journée reste loin des 5 % (−1,65 % si on coupe, environ −3,9 % à 1 %).

## 4 untricies. Combien d'actifs trader ? Et lesquels tester ensuite — 29/11/2026

Données disponibles : M1 et M5 sur 3 ans pour US100, SP500, US30 et or seulement (les sources publiques ne sont pas joignables depuis l'environnement de calcul). Méthode : challenge (une tentative, 4 000 parcours au hasard, garde-fou du jour à 4,8 %) et compte financé 100k sur 12 mois (versements FTMO, part 80 %), avec les actifs réels, puis en ajoutant aux trois actifs actuels des **actifs fictifs indépendants** : un de nos actifs décalé dans le temps (mêmes trades, d'autres jours ; corrélation mensuelle avec l'original ≈ 0,1), aussi bon que les nôtres ou deux fois moins bon.

| Actifs | Trades / an | Challenge à 1,5 % : réussi en 2 mois | Meilleur risque avec 90 / 90 / 80 % : réussi en 2 mois | Financé : versé en 12 mois (au plus 20 % de comptes perdus) |
|---|---|---|---|---|
| Or seul | 79 | 12 % | 7 % (1,25 %) | 27 % du compte |
| US100 + SP500 | 74 | 13 % | 6 % (1 %) | 17 % |
| **US100 + SP500 + or (actuel)** | 153 | 43 % | 34 % (1,25 %) | 36 % |
| + US30 (réel) | 199 | 50 % | 30 % (1 %) | 28 % |
| 4 actifs (le 4e aussi bon, indépendant) | 231 | 59 % | 45 % (1 %) | 57 % |
| 5 actifs | 279 | 64 % | 62 % (1,25 %) | 66 % |
| 6 actifs | 305 | 71 % | 68 % (1,25 %) | 72 % |
| 8 actifs | 431 | 76 % | 78 % (1 %) | 101 % |
| 4 · 5 · 6 · 8 actifs, ajoutés deux fois moins bons | | 54 · 56 · 59 · 67 % | 39 · 47 · 47 · 42 % | 46 · 51 · 37 · 46 % |

- **Le plus gros gain vient du mélange** : un ou deux actifs seuls réussissent le challenge en 2 mois une fois sur huit ; les trois ensemble, plus d'une fois sur trois. Leurs résultats bougent peu ensemble (corrélation mensuelle : US100–SP500 0,47, or–indices −0,1, US30–autres 0,1 à 0,2).
- **L'US30 n'aide pas** : il ajoute des trades mais rapporte peu (0,15 R par trade après frais, contre 0,37 à 0,44 pour les autres ; pire baisse −11 R) et prend une part de la perte du jour. Il reste rejeté.
- **Au-delà de 5 actifs, le gain s'aplatit**, et dès 5 si les actifs ajoutés sont moins bons. La limite vient de la perte du jour FTMO (5 %) : tous les trades tombent entre 10:00 et 11:00 NY ; à 1,5 %, trois pertes pleines remplissent la journée, et les trades suivants doivent être réduits ou sautés. Avec 8 actifs, jusqu'à 6 trades le même jour.
- **Nombre idéal : 4 à 5 actifs**, si chaque nouvel actif tient la méthode « une moitié, puis l'autre » sur 3 ans et bouge peu avec les autres. En exécution manuelle (touche K), 5 graphiques à surveiller dans la même heure est déjà beaucoup.

**Candidats à exporter puis tester** (noms probables chez FTMO, à vérifier dans l'Observation du marché de MT5) : `US2000.cash` (Russell 2000, même ouverture que les indices US), `XAGUSD` (argent, proche de l'or), `USOIL.cash` (pétrole, séance de New York), `EURUSD`, `GBPUSD`, `USDJPY` (annonces de 8:30 et clôture de Londres pendant la fenêtre), `BTCUSD` (actif à l'ouverture US, spread élevé), `GER40.cash` ou `EU50.cash` avec une version « ouverture de Francfort » (9:00 Paris, autre moment de la journée, demanderait des règles à part). Exclus : les indices asiatiques (la nuit à Paris).

Pour exporter, sans recompiler : propriétés du robot DeskUS_Bridge (F7), `InpHistExtra` = la liste des symboles séparés par des virgules (ceux qui n'existent pas sont ignorés), `InpHistDaysM1` = 1100 pour 3 ans, puis OK. L'export se fait en arrière-plan ; les séries déjà envoyées sont sautées.

## 4 tricies. Viser 1 M€ « sur le papier » en 24 mois (retraits + compte propre), budget 1 200 € — 29/11/2026

Objectif de l'utilisateur : en 24 mois, tout ce qu'il a retiré plus le solde du compte propre ≥ 1 M€. Méthode : 3 840 plans rejoués sur les 35 vrais départs (risques par actif et par phase, rachats 100k ou 200k, plafond 400 k$ ou Prime / Supreme, rotation, caisse 5 ou 10 k€, part et plafond du compte propre, risque du compte propre 1 / 1,5 / 2 %, retraits du compte propre 0 ou 50 %), puis les meilleurs sur 1 000 parcours au hasard, avec un avantage réduit de moitié, et sur les mois de chaque moitié des données.

**Ce qui fait le million** : laisser grossir le compte propre. Au-delà d'une caisse challenges de 10 000 €, 90 % de l'argent part sur le compte propre, sans plafond ; le compte propre trade à 2 % du solde et on n'en retire rien pendant 24 mois. Ensuite : Prime / Supreme (plafonds 600 k$ puis 1 M$) et les rachats en 100k. La rotation coûte du total : on la retire.

| | Plan million (financé 1,5 %, propre 2 %) | Variante max (financé 2,15 %, rachats agressifs) | Variante prudente (propre 1 %) |
|---|---|---|---|
| ≥ 1 M€ en 24 mois, vrais départs | **20 / 35** | 23 / 35 | 17 / 35 |
| ≥ 1 M€, au hasard | **48 %** | 53 % | 36 % |
| ≥ 500 k€, au hasard | 72 % | 72 % | 64 % |
| Médiane à 24 mois · 1 sur 4 sous | 951 k€ · 433 k€ | 1 061 k€ · 434 k€ | 716 k€ · 358 k€ |
| Au 12e mois (médiane) | 123 k€ | 144 k€ | 116 k€ |
| ≥ 1 M€ avec un avantage réduit de moitié | 3 % | 4 % | 2 % |
| ≥ 1 M€, mois de janv. 2024 – mai 2025 · de juin 2025 – nov. 2026 | 8 % · 97 % | 9 % · 97 % | 5 % · 91 % |
| Pire baisse du compte propre (médiane · 1 sur 10) | −20 % · −29 % | −20 % · −30 % | −10 % · −16 % |
| Comptes financés perdus · machine arrêtée | 59 % · 10 % | 77 % · 18 % | 59 % · 10 % |

- Sur les vrais départs, le million est surtout le compte propre (médiane : environ 1,1 M€ sur le compte propre et 80 k€ retirés).
- Sans Prime / Supreme : 45 % au hasard (financé 2,15 %, caisse 5 000 €).
- La variante max demande un garde-fou du jour dans Desk Key (pire journée possible à 7,9 % sur un compte financé à 2,15 %). Le plan million à 1,5 % reste avec la règle « plus de trade si la journée est déjà à −3 % ».
- À vérifier : les conditions Prime / Supreme chez FTMO (sources tierces) ; l'effet de levier maximum du courtier pour le compte propre (en Europe, souvent 1:20 sur les indices), qui peut limiter les lots quand le compte devient gros et le stop serré ; les impôts sur les gains.

## 4 novemvicies. Un risque par actif et par phase, et d'autres leviers — 28/11/2026

Question de l'utilisateur : la faiblesse vient-elle de 2025 ? Peut-on être agressif seulement sur l'or, ou utiliser d'autres leviers ? Méthode : moteur du simulateur avec un risque séparé pour l'US100, le SP500 et l'or, et pour la phase 1, la phase 2, le compte financé et le compte propre (mêmes trades, mêmes frais). Chaque plan est rejoué sur les 35 vrais départs, sur 1 000 parcours au hasard, avec un avantage réduit de moitié, puis sur des parcours faits seulement des mois de janvier 2024 à mai 2025, et seulement de juin 2025 à novembre 2026 (contrôle « une moitié, puis l'autre »).

**Résultats par actif (R nets de frais, janvier 2024 – novembre 2026)**

| | US100 | SP500 | Or |
|---|---|---|---|
| Total · par trade | 52 R · 0,37 | 35 R · 0,44 | 101 R · 0,43 |
| Mois positifs / négatifs | 17 / 12 | 18 / 9 | 23 / 10 |
| Pire baisse | −10,5 R | −5,6 R | **−17 R** |
| Janv. 2024 – mai 2025 | +32 R | +14 R | +11 R |
| Juin 2025 – nov. 2026 | +20 R | +21 R | +90 R |

- **La période faible va de septembre 2024 à juin 2025** : +3 R en 10 mois pour les trois actifs ensemble (l'or −13 R, les indices +16 R, avec un seul bon mois, décembre 2024). Les départs de juin 2024 à janvier 2025 tombent dedans juste au moment des premiers comptes financés.
- La première moitié des données (janvier 2024 – mai 2025, 3,4 R par mois) ressemble au scénario « avantage réduit de moitié » ; la seconde (7,3 R par mois) au double. Avec la stratégie actuelle, les critères de l'utilisateur sont remplis la 1re année dans 8 % des parcours faits des mois de la première moitié et dans 90 % avec ceux de la seconde. Aucun réglage de risque ne change beaucoup ce premier chiffre (au mieux 13 %).
- **L'or n'est pas le plus régulier sur 3 ans** : c'est lui qui a la pire baisse (−17 R, de septembre 2024 à juin 2025), et il a peu rapporté jusqu'à mi-2025. Sa très bonne série vient de la seconde moitié. Sa vraie qualité : il ne bouge pas avec les indices (corrélation mensuelle −0,08 ; US100 et SP500 : 0,47). Les actifs se compensent.

**Challenge (une tentative, parcours au hasard ; garde-fou du jour à 4,8 % quand la pire journée possible dépasse 5 %)**

| Risque phase 1 (phase 2) | Les 2 phases | En 2 mois | Médiane | Rejeu réel |
|---|---|---|---|---|
| 1,5 % partout (actuel) | 78 % | 43 % | 39 séances | 64 % |
| Or seul 3 % (2,25 %) | 60 % | 23 % | 49 séances | 47 % |
| Or 2,5 %, indices 0,5 % (× 0,75) | 73 % | 30 % | 46 séances | 52 % |
| Or 1,5 %, indices 1 % | 83 % | 34 % | 47 séances | 72 % |
| Or 1 %, indices 1,5 % (× 0,75) | 86 % | 28 % | 53 séances | 83 % |
| Agressif 2 % partout (1,5 %) | 67 % | 51 % | 30 séances | 56 % |

- **Agressif seulement sur l'or : moins bon.** Sans les indices, il y a deux fois moins de jours de trade et l'or seul a les plus longues séries de pertes : moins de réussite et pas plus vite.
- Le plus rapide est d'être agressif sur tout (2 % en phase 1, 1,5 % en phase 2), au prix de plus d'échecs : intéressant pour les challenges rachetés avec la caisse, pas pour le premier.
- **Pire journée possible** (les trois actifs perdent le même jour, l'or avec ses deux trades : 1,05 R + 1,05 R + 1,58 R) : 5,5 % à 1,5 % partout, au-dessus de la perte du jour FTMO. Jamais arrivé en 3 ans (pire journée −2,21 R), mais possible. Desk Key n'a qu'un avertissement : un **garde-fou du jour** (réduire le lot d'un trade si les pertes possibles de la journée dépasseraient 4,8 %) serait nécessaire pour tout risque plus haut.

**Plan complet (critères de l'utilisateur : premier revenu, jamais plus de 2 mois sans revenu, compte propre à 30 k€, 50 k€ dans l'année ; 1 × 50k, rotation, coussin 0 %, caisse 5 000 €, 70 % vers le compte propre jusqu'à 30 k€)**

| | Actuel (1,5 % partout, rachats 50k) | Proposé (financé : or 1 %, indices 1,5 %, rachats 100k, rachats en challenge agressif) | Proposé + feu rouge or (piste) |
|---|---|---|---|
| Vrais départs, 1re · 2e année | 22 · 31 sur 35 | 21 · **34** sur 35 | 20 · 29 sur 35 |
| Au hasard, 1re · 2e année | 42 % · 65 % | 41 % · 71 % | 45 % · **79 %** |
| Avantage réduit de moitié | 7 % · 31 % | 8 % · 37 % | 9 % · 49 % |
| Mois de janv. 2024 – mai 2025 seulement | 8 % · 21 % | 10 % · 29 % | 13 % · 40 % |
| Pour toi la 1re année (médiane au hasard) | 69 k€ | 55 k€ | 59 k€ |
| Comptes financés perdus | 62 % | 51 % | 44 % |
| Machine arrêtée faute de caisse (avantage réduit de moitié) | 30 % | 27 % | 14 % |

- **Financé à 1 % sur l'or et 1,5 % sur les indices** : moins de comptes perdus (l'or a les plus grosses baisses), années suivantes plus sûres, pire journée possible à 4,7 % (sous les 5 % sans garde-fou). Un peu moins d'argent la 1re année.
- **Challenges rachetés en agressif** (le premier reste à 1,5 %) : petit gain, à condition d'avoir le garde-fou du jour.
- **Feu rouge sur l'or** (ne pas trader l'or quand ses 10 derniers trades, suivis à blanc, font moins de 0 R) : même gain total, pire baisse de l'or de −17 R à −6 R, meilleurs résultats au hasard. Mais sur le vrai historique, il crée plus souvent 3 mois sans revenu, et le résultat change selon le réglage (8 ou 15 trades, seuil −1 ou +1) : piste à suivre à blanc, pas une règle.
- Rejetés : pause des rachats après un mois négatif (aucun gain), plus de risque sur l'or en financé (plus de comptes perdus), or seul agressif en challenge.

## 4 octovicies. Meilleure configuration pour les critères de l'utilisateur, budget 1 200 € — 28/11/2026

Critères de l'utilisateur : versements réguliers quelle que soit la période (plus longue période sans revenu de 2 mois au plus après le premier revenu), compte propre rempli jusqu'à 30 k€, au moins 50 k€ pour lui sur un an. Méthode : 1 152 configurations (départ 1 × 50k, 1 × 100k ou 2 × 50k ; challenge 1,5 / 1,8 / 2,2 % ; financé 1 / 1,5 / 2 / 2,15 % ; rachats en 50k ou 100k ; rotation ou non ; coussin 0 ou 5 % ; caisse 5 000 ou 10 000 € ; 30 ou 70 % de l'excédent vers le compte propre jusqu'à 30 k€, puis tout pour l'utilisateur ; compte propre à 1 %, retraits de 50 % des gains), plan d'évolution, versements FTMO, sans Prime. Chaque configuration est rejouée sur les 35 vrais mois de départ (fenêtres de 24 mois, retour en janvier 2024 après novembre 2026), puis la meilleure est vérifiée sur 2 000 parcours tirés au hasard.

**Meilleure configuration** : 1 challenge 50k à 1,5 % (le reste du budget pour deux autres essais) · financé 1,5 % · rachats en **50k** jusqu'à 400 k$ · **rotation** (toujours un compte au repos) · **coussin 0 %** · **caisse 5 000 €** · 70 % de l'excédent vers le compte propre jusqu'à 30 k€, puis tout pour l'utilisateur.

| | 1re année | 2e année |
|---|---|---|
| Départs réels où les 4 critères sont remplis | **22 / 35** | **31 / 35** |
| Parcours au hasard (avantage du backtest) | 41 % | 65 % |
| Parcours au hasard (avantage réduit de moitié) | 6 % | 32 % |
| Pour l'utilisateur, médiane des départs réels | 93 k€ | 239 k€ |

Premier revenu vers le 5e mois (médiane des départs réels), compte propre à 30 k€ vers le 10e mois, plus longue période sans revenu : 2 mois en médiane, 6 au pire.

- **Impossible la 1re année, quelle que soit la configuration**, pour les départs de mai 2024 à janvier 2025 et d'octobre 2026 (10 départs sur 35) : la 2e moitié de 2024 et le début de 2025 ont été faibles, les challenges passent tard ou échouent, et le budget de 1 200 € ne permet pas assez d'essais. De juin 2024 à janvier 2025, aucune configuration n'atteint même 50 k€ la 1re année (au mieux 8 à 50 k€). Ces départs remplissent les critères la 2e année.
- Comparée à la stratégie actuelle (rachats 100k, pas de rotation, coussin 5 %, caisse 10 000 €) : plus régulière (la stratégie actuelle dépasse souvent 2 mois sans revenu : 13 départs réussis la 1re année au lieu de 22), mais environ 30 % de moins la 2e année en médiane sur les parcours au hasard (253 k€ au lieu de 366 k€).

## 4 septvicies. Toujours un compte financé au repos (rotation) — 28/11/2026

Demande de l'utilisateur : parmi tous les comptes financés, toujours en laisser un inactif, pour continuer l'activité quand les autres sautent. Règle « rotation » : dès qu'il y a au moins deux comptes financés, le dernier financé ne trade pas ; quand les autres ont tous sauté, il trade ; dès qu'un nouveau compte est financé, c'est lui qui passe au repos. Comparée aux comptes de secours fixes (4 quatervicies), avec la stratégie retenue (financé 1,5 %, plan d'évolution, caisse 10 000 €, le reste pour l'utilisateur, 2 500 parcours) :

| Variante | 36 mois : touché (1 sur 10) | Mois sans revenu, 3e année | Plus longue période sans revenu (médiane · 1 sur 4) | Avantage réduit de moitié, 36 mois : touché · plus longue période (médiane) |
|---|---|---|---|---|
| Aucun compte au repos | 936 k€ (334 k€) | 3,5 | 3 · 5 mois | 287 k€ · 7 mois |
| Le 50k au repos (fixe) | 827 k€ (311 k€), −12 % | 3,2 | 3 · 4 mois | 256 k€ · 5 mois |
| Un 100k au repos (fixe) | 719 k€ (286 k€), −23 % | 2,9 | 2 · 3 mois | 226 k€ · 4 mois |
| **Rotation** | 751 k€ (303 k€), −20 % | 2,9 | 2 · 4 mois | 237 k€ · 5 mois |

- La rotation lisse comme un 100k fixe et coûte un peu moins (le compte au repos est le plus récent, donc souvent le moins grossi par le plan d'évolution).
- À 1,5 % en financé, les comptes sautent moins souvent qu'à 2,15 % : le gain de régularité est plus faible (environ un demi-mois sans revenu de moins par an) pour 12 à 23 % du total. Le compte au repos ne profite pas non plus du plan d'évolution.
- Utile surtout si la régularité des revenus compte plus que le total, ou si l'avantage réel est plus faible que le backtest (périodes sans revenu de 7 mois ramenées à 4 ou 5).
- À vérifier chez FTMO : la règle sur les comptes inactifs.

## 4 sexvicies. Plan d'évolution FTMO, statuts Prime et Supreme — 28/11/2026

Règles retenues (sources tierces recoupées le 28/11, site FTMO non joignable depuis l'environnement de travail : à vérifier chez FTMO) :
- **Plan d'évolution** (comptes 2-Step) : tous les 4 mois, si le compte a gagné au moins 10 % sur la période, fait au moins 2 versements et est en gain au bilan, +25 % du capital de départ et part de 90 % ; jusqu'à 2 M$ par compte. Remplace la règle simple « 90 % après 4 mois de versements » (4 quinvicies).
- **Prime** : 4 versements d'au moins 4 % sur un même compte et aucun compte raté (challenge ou financé) depuis 4 mois → plafond de 600 k$ au lieu de 400 k$, un challenge offert, accès au challenge 400k. Simulé : statut gardé une fois obtenu ; 2 comptes de 100k de plus.
- **Supreme** : compte de 400k (par exemple deux 200k fusionnés), 3 mois de Prime et environ 3 versements d'au moins 4 % → plafond de 1 M$, plus de perte maximale du jour, versements immédiats. Simulé : 3 mois de Prime et 3 versements d'au moins 4 %, sans la condition du compte de 400k ; 4 comptes de 100k de plus ; plus de perte du jour sur les comptes financés.

**FTMO seul** (1 × 50k + réserve, puis 100k ; challenge 1,5 % ; coussin 5 % ; versements FTMO ; 2 500 parcours ; gain net moyen) :

| Financé | 24 mois : 80 % fixe · plan · + Prime · + Supreme | 36 mois : 80 % fixe · plan · + Prime · + Supreme | 36 mois, 1 sur 10 (avec Supreme) |
|---|---|---|---|
| 1 % | 230 · 344 · 383 · 426 k€ | 397 · 709 · 840 · 1 039 k€ | 373 k€ |
| 1,5 % | 340 · 492 · 581 · 688 k€ | 573 · 954 · 1 206 · 1 602 k€ | 426 k€ |
| 2,15 % | 436 · 579 · 702 · 854 k€ | 729 · 1 052 · 1 361 · 1 847 k€ | −1 k€ (budget perdu) |

- Prime obtenu dans 77 à 87 % des parcours (vers le 10e à 12e mois), Supreme dans 71 à 84 % (vers le 14e à 15e mois) ; à 1 %, moins souvent (payouts de 4 % plus rares).
- Avec un avantage réduit de moitié, sur 36 mois : 1,5 % → 294 · 330 · 377 k€ ; 2,15 % → 324 · 378 · 451 k€ ; Prime dans 43 à 48 % des parcours, Supreme dans 39 à 44 %.
- **Le plan d'évolution récompense les comptes qui durent** : de 80 % fixe au plan, +44 % à 2,15 %, +66 % à 1,5 %, +79 % à 1 % (36 mois).

**Stratégie complète** (caisse 10 000 €, 70 % vers le compte propre jusqu'à 100 k€, compte propre à 1 %, retraits 50 %), 36 mois :

| | Financé 2,15 % | Financé 1,5 % |
|---|---|---|
| Plan d'évolution : touché par toi (médiane) | 1 034 k€ (1 006 k€) | 944 k€ (927 k€) |
| Patrimoine, 1 parcours sur 10 | −1 k€ | 461 k€ |
| Machine FTMO arrêtée faute de caisse | 12 % | 7 % |
| Mois sans revenu, 3e année | 3,6 / 12 | 3,0 / 12 |
| + Prime + Supreme : touché (médiane) | 1 774 k€ (1 655 k€) | 1 575 k€ (1 502 k€) |
| Avantage réduit de moitié, plan seul : touché (médiane) | 258 k€ (158 k€) | 233 k€ (168 k€) |

- **Avec le plan d'évolution, 1,5 % en financé devient le meilleur compromis** : environ 10 % de moins en moyenne qu'à 2,15 %, mais un pire cas bien meilleur (1 parcours sur 10 : 461 k€ de patrimoine au lieu de rien), deux fois moins de comptes perdus, Prime et Supreme aussi souvent, et sous le seuil de 1,59 % (journée à 3 pertes pleines).

## 4 quinvicies. Part de 90 % après 4 mois de versements (plan d'évolution FTMO) — 28/11/2026

Indiqué par l'utilisateur : la part versée passe de 80 % à 90 % après 4 mois de versements de suite. Moteur : par compte financé, compteur de versements mensuels consécutifs (moins d'un mois et demi d'écart) ; à partir du 5e, 90 % ; un compte perdu puis racheté repart à 80 %. L'augmentation de capital du plan d'évolution (+25 % tous les 4 mois sous conditions) n'est pas simulée.

Stratégie proposée (1 × 50k + réserve, réinvestir en 100k, challenge 1,5 %, financé 2,15 %, coussin 5 %, versements FTMO) : 12 mois 145 k€ au lieu de 140 k€ (+4 %) ; 24 mois 467 k€ au lieu de 441 k€ (+6 %). Stratégie de financement sur 36 mois : 759 k€ touchés et 191 k€ de compte propre (au lieu de 712 k€ et 189 k€) ; avantage réduit de moitié : 196 k€ et 88 k€.

## 4 quatervicies. Compte de secours : un compte financé au repos — 28/11/2026

Idée de l'utilisateur : une fois les comptes financés, en garder un qui ne trade pas tant que les autres tradent ; quand tous les autres ont sauté, il prend le relais pendant qu'on repasse les challenges. Moteur : compte « de secours » financé mais au repos tant qu'un autre compte financé trade (aucun trade, versements toujours possibles). Comparaison sur 24 mois, 2 000 parcours (1 × 50k + réserve, puis 100k jusqu'à 400 k$, challenge 1,5 %, financé 2,15 %, coussin 5 %, caisse 10 000 €, versements FTMO).

**FTMO seul, tout pour toi :**

| Variante | Touché en 24 mois | 2e année : touché · mois sans revenu | Plus longue période sans revenu (médiane) |
|---|---|---|---|
| 5 comptes qui tradent | 434 k€ | 295 k€ · 4,4 / 12 | 3 mois |
| **Le 50k en secours** | 388 k€ (−11 %) | 264 k€ · 3,7 / 12 | 2 mois |
| Un 100k en secours | 341 k€ (−21 %) | 233 k€ · 3,3 / 12 | 2 mois |
| Un 100k qui trade à 1 % | 383 k€ | 261 k€ · 3,8 / 12 | 2 mois |
| Un 100k qui trade à 0,5 % | 355 k€ | 242 k€ · 3,9 / 12 | 3 mois |

**Avec le compte propre (70 % de l'excédent jusqu'à 100 k€) :** 5 comptes qui tradent : 379 k€ touchés + 140 k€ de compte propre, 3,5 mois sans revenu la 2e année ; le 50k en secours : 334 k€ + 135 k€, 3,2 mois ; un 100k en secours : 288 k€ + 131 k€, 3,0 mois.

**Avantage réduit de moitié (FTMO seul) :** 5 comptes : 138 k€, 7,8 mois sans revenu la 2e année, plus longue période 6 mois ; un 100k en secours : 113 k€, 6,7 mois, 4 mois.

- Le compte de secours lisse bien les revenus (environ un mois sans revenu de moins par an, périodes creuses plus courtes) : il ne saute jamais avec les autres puisqu'il ne trade pas en même temps. Mieux qu'un compte qui trade à risque réduit, qui tombe souvent avec les autres.
- Il coûte 11 % (50k) à 21 % (100k) du total : son capital ne travaille que pendant les reconstructions.
- Le compte propre lisse presque autant tout en construisant du capital : à faire en premier. Le 50k en secours en plus si la régularité des revenus compte plus que le total.
- À vérifier chez FTMO : la règle sur les comptes inactifs (un compte financé sans aucun trade pendant longtemps peut être fermé) ; si elle existe, un petit trade au lot minimum de temps en temps suffit.

## 4 trevicies. Rythme des versements FTMO — 28/11/2026

Le simulateur supposait un versement tous les 14 jours. Rythme FTMO indiqué par l'utilisateur : premier versement 14 jours après le passage en compte financé, puis un par mois. Moteur corrigé : versement dès que la date est passée et que le compte est au-dessus du coussin ; le suivant un cycle plus tard.

Stratégie proposée (1 × 50k + réserve, réinvestir en 100k, challenge 1,5 %, financé 2,15 %, coussin 5 %, 3 000 parcours) :

| Versements | 12 mois : moyenne · médiane | 24 mois : moyenne · médiane | Comptes financés perdus (24 mois) |
|---|---|---|---|
| tous les 14 jours | 148 k€ · 133 k€ | 440 k€ · 451 k€ | 72 % |
| **14 jours, puis mensuels (FTMO)** | 140 k€ · 123 k€ | 441 k€ · 456 k€ | 66 % |
| tous les mois | 133 k€ · 113 k€ | 437 k€ · 450 k€ | 65 % |

Effet faible : un peu moins sur 12 mois, autant sur 24. Les gains laissés plus longtemps sur le compte l'éloignent de la perte max (moins de comptes perdus). Stratégie de financement sur 36 mois (docs/strategie-financement.md) : 712 k€ touchés et 189 k€ de compte propre (au lieu de 693 k€ et 192 k€).

## 4 duovicies. Et si l'avantage réel n'est que de 75 % ou 50 % du backtest ? — 28/11/2026

Les règles ont été choisies sur ces 3 ans : en réel, une partie de l'avantage peut disparaître. Scénario prudent (simulateur, réglage « Avantage gardé en réel ») : les gains des jours gagnants sont réduits pour que le total des 35 mois passe de 188 R à 141 R (75 %) ou 94 R (50 %) ; les pertes restent les mêmes (211 R).

**Challenge, une tentative** (les deux phases réussies · durée médiane) :

| Risque | Avantage 100 % | 75 % | 50 % |
|---|---|---|---|
| 1,0 % | 90 % · 2,9 mois | 86 % · 3,4 mois | 78 % · 4,2 mois |
| 1,2 % | 84 % · 2,4 mois | 79 % · 2,8 mois | 71 % · 3,3 mois |
| 1,5 % | 78 % · 1,9 mois | 72 % · 2,2 mois | 61 % · 2,5 mois |
| 1,8 % | 71 % · 1,6 mois | 65 % · 1,8 mois | 59 % · 2,0 mois |

**Stratégie proposée** (1 × 50k + réserve, réinvestir en 100k jusqu'à 400 k$, challenge 1,5 %, financé 2,15 %, coussin 5 %, budget 1 200 €) :

| Avantage | 12 mois : moyenne · médiane | Aucun versement (12 mois) | 1er versement | 24 mois : moyenne · médiane |
|---|---|---|---|---|
| 100 % | 143 k€ · 124 k€ | 6 % | 3,2 mois | 434 k€ · 444 k€ |
| 75 % | 84 k€ · 54 k€ | 10 % | 3,8 mois | 284 k€ · 284 k€ |
| 50 % | 39 k€ · **6 k€** | **21 %** | 4,6 mois | 143 k€ · 116 k€ |

- À 50 %, la stratégie reste gagnante en moyenne, mais sur 12 mois elle devient une loterie : la moitié des parcours gagne moins de 7 k€ et un sur trois finit perdant (les 1 200 € perdus). Sur 24 mois, elle redevient nettement gagnante (médiane 116 k€).
- Les mêmes risques restent les meilleurs à 50 % (challenge 1,5 à 1,8 %, financé 2 à 2,15 %) ; baisser le risque du compte financé n'améliore pas la moyenne (financé 1,5 % : 117 k€ sur 24 mois au lieu de 142 k€).
- Compte propre de 10 000 € à 1 % du solde, 12 mois : gain médian +82 % (100 %), +56 % (75 %), +34 % (50 %) ; pire baisse médiane 10 à 11 % ; finir l'année perdant : 0 %, 1 %, 7 %.
- Le test en réel des prochains mois (onglet Suivi du test) dira dans quel cas on se trouve.

## 4 unvicies. Le spread : ce que le backtest (sur le Bid) ne voit pas — 27/11/2026

Point de départ : le 27/11/2026, achat limite US100 à 26230,08 non rempli. La bougie de 10:09 NY a fait le sommet de la jambe (26297,83) puis un plus bas Bid de 26229,13 ; avec un spread de 1,45, l'Ask n'est pas descendu sous 26230,58. La règle (et le backtest) comptent l'entrée à 10:10 NY ; le compte, non.

Méthode : 504 trades de la configuration retenue (toutes les entrées des indices, feu rouge compris, et le trade 1 de l'or), bougies M1 (Bid) des 3 ans, spreads relevés le 27/11 à 10:16 NY (US100 1,45 pt, SP500 0,60 pt, or 0,47 $). Un achat limite au prix E se remplit quand le Bid descend à E − spread ; le stop et l'objectif d'une vente se déclenchent quand le Bid atteint le niveau − spread. Résultats à 3R, avant les frais de 0,05 R par trade.

**Achats** (122 US100, 71 SP500, 104 or) :

| Actif | Pas remplis au même moment | Jamais remplis | Backtest | Exécution actuelle | Ordre toujours + spread | Rattrapage (spread payé seulement si besoin) |
|---|---|---|---|---|---|---|
| US100 | 25 | 7 (13,3 R de gagnants) | 17,4 R | 4,1 R | 11,0 R | **15,8 R** |
| SP500 | 25 | 6 | 12,4 R | 10,2 R | 6,1 R | 9,8 R |
| Or | 45 | 4 | 45,0 R | 36,9 R | 34,8 R | **40,5 R** |

**Ventes** (84 US100, 33 SP500, 90 or) :

| Actif | Backtest | Exécution actuelle | Stop + spread | Stop et objectif + spread |
|---|---|---|---|---|
| US100 | 36,0 R | **35,7 R** | 32,4 R | 31,4 R |
| SP500 | 26,4 R | 18,3 R | 23,6 R | **22,7 R** |
| Or | 30,6 R | 17,0 R | 19,6 R | **21,8 R** |

- Les achats ratés sont surtout des gagnants : un repli qui s'arrête pile au 50 % annonce un mouvement fort.
- Ajouter le spread à tous les achats paie le spread même quand le prix descend bien plus bas : bon sur l'US100, mauvais sur le SP500 et l'or. Le **rattrapage** (acheter au marché seulement quand le graphique touche le 50 % sans remplissage) est meilleur partout ; chiffre maximal (il suppose un achat à 50 % + spread au moment exact de la touche).
- Ventes : sur le SP500 et l'or, le spread pèse 5 à 7 % du risque ; des stops sont touchés par l'Ask sans que le graphique les touche. Décaler stop et objectif d'un spread y rapporte ; sur l'US100 (spread de 3,5 % du risque), il coûte.
- **Total** (trade 1, 3 ans) : backtest sur le Bid 167,8 R ; exécution actuelle 122,2 R (−45,6 R, environ 0,09 R par trade, presque le double des 0,05 R de frais comptés) ; **avec Desk Key 1.10** (rattrapage des achats, ventes SP500 et or décalées) environ 146,3 R (−21,5 R, environ 0,04 R par trade : dans les frais déjà comptés).
- Limites : un seul relevé de spread (il varie, surtout à l'ouverture) ; rattrapage supposé parfait ; second trade de l'or non mesuré ; choix par actif sur 33 à 122 trades.

## 4 vicies. Plusieurs comptes FTMO avec un budget de 1 200 € (simulateur de l'application) — 27/11/2026

Moteur `trading/assets/sim.js` (le même dans l'application, onglet Simulateur). Hypothèses :
- 35 mois réels (janvier 2024 – 25/11/2026), séance par séance, tirés par blocs de mois.
- **Tous les comptes d'un parcours prennent les mêmes trades le même jour.**
- Prix FTMO 2-Step : 50k 345 €, 100k 540 €, 200k 1 080 €.
- Versements tous les 14 jours (80 % des gains, en $, 1 € = 1,15 $) ; prix du challenge remboursé au premier versement de chaque compte financé.
- Plafond FTMO de 400 k$ au total ; attente d'une séance après la phase 1 et de deux avant le compte financé.
- Un challenge n'est racheté que si la caisse (budget + versements reçus) le permet. Gain net = versements reçus − challenges payés.
- Règles FTMO vérifiées seulement par des sources tierces le 27/11 (site FTMO non joignable depuis l'environnement de travail).

La phase 2 enchaîne maintenant sur la phase 1 dans le temps (avant : tirée à part). Sur nos 35 mois, elle réussit 2 à 3 points de moins : à 1,40 %, phase 1 89,7 %, phase 2 88,3 %, les deux 79,2 % (au lieu de 90,4 / 91,3 / 82,5 %).

**Challenge seul, une tentative** (attentes FTMO comprises) :

| Risque | Phase 1 | Phase 2 | Les deux | Durée médiane | Réussis finis en 2 mois |
|---|---|---|---|---|---|
| 1,2 % | 92 % | 91 % | 83 % | 2,4 mois | 36 % |
| 1,4 % | 90 % | 88 % | 79 % | 2,1 mois | 49 % |
| **1,5 %** | 89 % | 87 % | **77 %** | **1,9 mois** | 56 % |
| 1,8 % | 85 % | 83 % | 71 % | 1,6 mois | 67 % |
| 2,2 % | 81 % | 81 % | 66 % | 1,4 mois | 80 % |

Aucun risque ne garantit 2 mois : la durée dépend des périodes sans trade ou à plat. ≥ 90 % par phase et ≥ 80 % pour les deux imposent 1,2–1,4 % ; une durée médiane sous 2 mois impose 1,5 % ou plus.

**Stratégies sur 12 mois** (challenge 1,5 %, financé 2,15 %, coussin 5 %, budget 1 200 €) :

| Stratégie | Gain net moyen | Médiane | Aucun versement en 12 mois | 1er versement | Mois sans versement |
|---|---|---|---|---|---|
| 1 × 200k d'un coup | 91,6 k€ | 87,1 k€ | 36 % | 2,5 mois | 7,9 |
| 2 × 100k d'un coup | 91,7 k€ | 87,1 k€ | 36 % | 2,5 mois | 7,9 |
| 3 × 50k d'un coup | 68,6 k€ | 65,1 k€ | 36 % | 2,5 mois | 7,9 |
| 2 × 100k l'un après l'autre | 90,2 k€ | 84,6 k€ | 20 % | 2,9 mois | 6,9 |
| Double challenge 2 × 100k (le 2e à 2,2 %) | 95,5 k€ | 94,6 k€ | 30 % | 2,3 mois | 7,1 |
| 2 × 100k, puis réinvestir en 100k | 145,9 k€ | 116,4 k€ | 36 % | 2,5 mois | 7,8 |
| 1 × 100k + réserve, puis réinvestir en 100k | 152,9 k€ | 138,0 k€ | 15 % | 3,0 mois | 6,7 |
| **1 × 50k + réserve, puis réinvestir en 100k** | 143,7 k€ | 124,8 k€ | **6 %** | 3,2 mois | 6,4 |
| Double 2 × 50k (le 2e à 2,2 %), puis réinvestir | 154,6 k€ | 138,9 k€ | 19 % | 2,4 mois | 6,4 |

- **2 × 100k = 1 × 200k** : mêmes trades, même capital, même prix. **3 × 50k** : 150 k$ pour presque le même prix, donc moins bien.
- **Tout acheter d'un coup** laisse 36 % de parcours sans aucun versement : un échec ou un compte perdu avant son premier versement, et il ne reste plus de quoi racheter.
- **Réinvestir les versements** jusqu'au plafond de 400 k$ est le premier levier (de +50 % à +60 % sur 12 mois).
- **Garder une réserve** est le second : commencer petit (un 50k) laisse deux autres essais.
- Retour au financé après un compte perdu : 1,9 mois (médiane, le temps d'un nouveau challenge).
- Sur 12 mois, environ 6,5 mois sans versement : 3 avant le premier, puis 2,6 quand tous les comptes tombent ensemble (mêmes trades).
- Comptes financés à des risques différents (2,15 / 1,5 %) : moins de trous (24 mois : 6,0 mois au lieu de 7,3), mais environ 10 % de gain en moins ; écarté.

**Comparaison finale** (financé 2,15 %, coussin 5 %, réinvestir en 100k jusqu'à 400 k$, 3 000 parcours) :

| Départ (challenge) | 12 mois | 12 mois, pertes +5 % | 24 mois | 24 mois, pertes +5 % | Aucun versement |
|---|---|---|---|---|---|
| **1 × 50k + réserve (1,5 %)** | 143 k€ | 126 k€ | **434 k€** | **385 k€** | **6 %** |
| 1 × 50k + réserve (1,8 %) | 157 k€ | 136 k€ | 452 k€ | 394 k€ | 7 % |
| 1 × 100k + réserve (1,5 %) | 152 k€ | 134 k€ | 420 k€ | 370 k€ | 15 % |
| Double 2 × 50k, le 2e à 2,2 % (1,5 %) | 153 k€ | 131 k€ | 403 k€ | 350 k€ | 19 % |
| 2 × 100k d'un coup (1,5 %) | 143 k€ | 125 k€ | 343 k€ | 302 k€ | 37 % |

**Proposition : un challenge 50k à 1,5 % (1,8 % pour aller plus vite), 855 € gardés pour deux autres essais, puis chaque versement rachète des challenges 100k jusqu'au plafond de 400 k$ ; compte financé à 2,15 %, coussin 5 %.** C'est la meilleure sur 24 mois dans tous les cas testés et celle qui risque le moins de ne rien toucher. Sur 12 mois, partir d'un 100k rapporte environ 9 k€ de plus, mais 15 % des parcours ne touchent rien (au lieu de 6 %).

## 4 novemdecies. Combinaison retenue pour un compte de 200 k$ (critères de l'utilisateur) — 27/11/2026

Critères : challenge validé vite, mais au moins 90 % de réussite pour chaque phase et 80 % pour les deux ; compte financé au gain moyen le plus haut. Même simulation que 4 octodecies, compte de 200 k$, challenge à 1 080 $, 80 % des gains, 3 000 à 4 000 parcours par combinaison.

**Challenge** (tableau complet en 4 septdecies, pas de 0,05 %) :

| Risque | Phase 1 | Phase 2 | Les deux | Durée médiane · 9 sur 10 avant |
|---|---|---|---|---|
| 1,30 % | 91,7 % | 92,4 % | 84,8 % | 43 · 89 séances |
| **1,40 %** | **90,4 %** | **91,3 %** | **82,5 %** | **40 · 83 séances** |
| 1,45 % | 89,8 % | 90,8 % | 81,5 % | 39 · 80 séances |
| 1,50 % | 89,8 % | 90,9 % | 81,7 % | 37 · 76 séances |
| 1,60 % | 88,8 % | 89,9 % | 79,9 % | 36 · 73 séances |

1,40 % est le risque le plus haut qui respecte les trois seuils. 1,60 % ne gagne que 4 séances (médiane) et passe sous les trois seuils. Le risque en challenge change peu le gain final (24 mois : 355, 358 et 361 k$ pour 1,4 / 1,5 / 1,6 % avec le même financé).

**Compte financé** (challenge 1,40 %, 24 mois, meilleur coussin pour chaque risque) :

| Financé | Pertes comme en backtest | Pertes 2 % plus grosses | Pertes 5 % plus grosses |
|---|---|---|---|
| 1,50 % | 249 k$ (coussin 5 %) | 241 k$ | 229 k$ |
| 2,00 % | 320 k$ (10 %) | 309 k$ | 293 k$ |
| **2,15 %** | 340 k$ (15 %) | 329 k$ | **311 k$ (meilleur)** |
| 2,20 % | 347 k$ (15 %) | **336 k$ (meilleur)** | 298 k$ |
| 2,25 % | **355 k$ (15 %, meilleur)** | 320 k$ | 304 k$ |

- 2,25 % est le maximum des données, mais la pire journée des 3 ans (−2,21 R) y fait −4,97 % : 0,03 % de marge avant la perte du jour. Dès que les pertes réelles dépassent un peu celles du backtest (glissement, écart sur les stops), 2,20 % puis 2,15 % deviennent meilleurs. À 2,15 %, la pire journée fait −4,75 %, et la combinaison reste meilleure dans les trois cas.
- Tous ces risques financés sont au-dessus de 1,59 % : une journée à 3 pertes pleines (jamais vue en 3 ans) ferait perdre le compte.
- Coussin : 10 à 15 % sur 24 mois (sur 12 mois, 5 % ; le coussin encore sur le compte à la fin n'est pas compté).

**Comparaison** (200 k$, gain net moyen · 1 parcours sur 10 au pire · challenges achetés · comptes financés perdus) :

| Combinaison (challenge / financé / coussin) | 12 mois | 24 mois | 24 mois, pertes 5 % plus grosses |
|---|---|---|---|
| 1,6 % / 2,2 % / 0 % | 145 k$ · 40 k$ · 3,0 · 66 % | 325 k$ · 172 k$ · 5,0 · 81 % | 291 k$ · 5,7 challenges |
| **1,4 % / 2,15 % / 10 %** | 138 k$ · 26 k$ · 1,9 · 37 % | **339 k$ · 176 k$ · 2,5 · 54 %** | **308 k$ · 3,0 challenges** |
| 1,4 % / 2,25 % / 10 % | 144 k$ · 28 k$ · 1,9 · 39 % | 352 k$ · 181 k$ · 2,7 · 57 % | 302 k$ · 3,5 challenges |
| 1,4 % / 1,5 % / 5 % (sous 1,59 %) | 103 k$ · 30 k$ · 1,6 · 26 % | 249 k$ · 140 k$ · 2,1 · 43 % | 229 k$ · 2,4 challenges |

**Repère retenu : challenge 1,40 % (2 800 $ par trade sur 200 k$), financé 2,15 % (4 300 $), coussin 10 %.** Premier compte financé vers 2 mois (médiane) ; environ 1 compte financé sur 4 est perdu avant son premier versement. Sur 200 k$, tous les montants sont le double de ceux d'un compte de 100 k$ (le prix du challenge double aussi).

## 4 octodecies. Stratégie de comptes : challenge agressif, financé à un autre risque — 27/11/2026

Parcours simulés de 12 ou 24 mois (même tirage par blocs de mois que 4 septdecies) : achat d'un challenge (540 $), phases 1 et 2 au risque « challenge », compte financé au risque « financé », versement chaque mois de 80 % des gains au-dessus du coussin laissé sur le compte (prix du challenge remboursé au premier versement). Compte perdu ou challenge échoué : nouveau challenge acheté. Gain net = versements − challenges payés. Compte de 100 k$. Page interactive (carte des 100 combinaisons) : https://claude.ai/artifact/7fiv2m6ytSdhsvFKCzFe5Q

Gain net moyen sur 24 mois (milliers de $, coussin 0 %) :

| Challenge \ financé | 1 % | 1,5 % | 2 % | 2,25 % | 2,5 % |
|---|---|---|---|---|---|
| 0,5 % | 67 | 85 | 91 | 95 | 25 |
| 1 % | 82 | 113 | 130 | 140 | 42 |
| 2 % | 89 | 128 | 157 | 171 | 58 |
| 2,25 % | 90 | 130 | 159 | 174 | 59 |
| 3 % | 89 | 128 | 158 | 172 | 53 |

- Le risque en challenge compte jusqu'à environ 1,5 % (échouer ne coûte que le prix du challenge), puis plus rien. Le levier principal est le risque en financé.
- 2,5 % en financé s'effondre : la pire journée vécue (−2,21 R) dépasse la perte du jour de 5 %. 2,25 % est la meilleure moyenne mais juste sous cette falaise, et au-dessus de 1,59 % une journée à 3 pertes pleines (jamais vue en 3 ans, absente de la simulation) ferait perdre le compte.
- **Repère retenu : challenge 2 %, financé 1,5 %** : 128 k$ en moyenne sur 24 mois (1 parcours sur 10 sous 77 k$), contre 82 k$ pour 1 % / 1 %.

Coussin laissé sur le compte à chaque versement (challenge 2 %) :

| Financé | Coussin | Gain net moyen 24 mois | 1 sur 10, au pire | Challenges achetés | Comptes financés perdus (24 mois) |
|---|---|---|---|---|---|
| 1 % | 0 % · 5 % · 10 % | 90 · 87 · 83 k$ | 57 · 53 · 49 k$ | 2,4 · 1,8 · 1,6 | 40 · 16 · 7 % |
| 1,5 % | 0 % · 5 % · 10 % | 129 · 129 · 127 k$ | 77 · 78 · 76 k$ | 3,9 · 2,6 · 2,0 | 66 · 44 · 27 % |
| 2 % | 0 % · 5 % · 10 % | 159 · 165 · 167 k$ | 87 · 94 · 96 k$ | 5,4 · 3,8 · 2,8 | 79 · 65 · 49 % |

- Le coussin ne change presque pas le gain total à 1,5 %, mais divise par 1,5 les comptes perdus et les challenges à racheter. Une fois constitué, il porte la marge avant la perte max de 10 % à 10 % + coussin ; **la perte du jour reste à 5 % du capital de départ**, donc les seuils de 1,59 % et 2,26 % ne bougent pas.
- Le premier versement reste vers le mois 1 (médiane) jusqu'à 5 % de coussin, vers le mois 2 à 10 %.
- **À vérifier chez FTMO** : la possibilité de laisser une partie des gains sur le compte au versement. Les sources consultées le 27/11 se contredisent (FAQ FTMO : pas possible sur le 1-Step ; sites tiers : possible sur le 2-Step) ; le site FTMO n'était pas lisible depuis l'environnement de travail.

## 4 septdecies. Monte-Carlo du challenge FTMO (phase 1 et phase 2) — 27/11/2026

20 000 parcours, tirés par blocs de mois dans les 3 ans réels de la configuration retenue (feu rouge sur les indices tel qu'il s'est allumé, or avec second trade, frais 0,05 R par trade). Règles supposées : phase 1 +10 %, phase 2 +5 %, perte du jour 5 % et perte max 10 % du capital de départ, au moins 4 jours de trading, pas de limite de temps ; risque en % du capital de départ ; pertes d'une journée comptées avant ses gains (prudent). Durées en séances de bourse (5 par semaine, 21 par mois). Page interactive : https://claude.ai/artifact/7fiv2m6ytSdhsvFKCzFe5Q

| Risque par trade | Phase 1 | Phase 2 | Les deux | Durée médiane des deux | Plus rapide · 9 sur 10 avant · plus long | Compte financé perdu en 12 mois | Gain médian financé sur 12 mois |
|---|---|---|---|---|---|---|---|
| 0,25 % | 100 % | 100 % | 100 % | 236 séances (11 mois) | 69 · 379 · 971 | 0 % | +16 % |
| 0,5 % | 100 % | 100 % | 99 % | 116 séances (5,5 mois) | 30 · 220 · 556 | 0 % | +31 % |
| 0,75 % | 98 % | 98 % | 96 % | 77 séances (3,7 mois) | 14 · 156 · 457 | 2 % | +47 % |
| 1 % | 95 % | 96 % | 91 % | 57 séances (2,7 mois) | 13 · 117 · 355 | 5 % | +63 % |
| 1,25 % | 92 % | 93 % | 86 % | 45 séances (2,1 mois) | 12 · 93 · 319 | 9 % | +80 % |
| 1,5 % | 90 % | 91 % | 82 % | 37 séances (1,8 mois) | 11 · 76 · 210 | 12 % | +97 % |
| 2 % | 82 % | 86 % | 71 % | 29 séances (1,4 mois) | 11 · 55 · 155 | 21 % | +131 % |
| 2,5 % | 61 % | 65 % | 39 % | 21 séances (1 mois) | 10 · 33 · 82 | 100 % | — |
| 3 % | 61 % | 63 % | 39 % | 19 séances | 9 · 30 · 57 | 100 % | — |
| 4 % | 49 % | 54 % | 27 % | 18 séances | 9 · 25 · 45 | 100 % | — |

- **Falaise à 2,26 %** : 28 journées des 3 ans font −2 R ou pire. Au-dessus de 2,26 %, la pire dépasse la perte du jour de 5 % ; à 2,5 %, chacune fait échouer : les deux phases passent de 71 % (2 %) à 39 % (2,5 %), dont environ un tiers d'échecs par la perte du jour dès la phase 1, et un compte financé ne tient jamais l'année. Contrôle sur le vrai chemin (phase 1) : 2 % → 74 % ; 3 % → 54 % ; 4 % → 48 %.

- Contrôle sur le vrai chemin (phase 1 commencée à chacune des 755 séances) : 0,5 % → 100 % réussis ; 0,75 % → 99 % ; 1 % → 96 % ; 1,5 % → 81 %.
- Perte du jour : la pire journée des 3 ans fait −2,21 R ; elle ne déclenche la limite de 5 % qu'au-delà de 2,26 % de risque. Trois pertes pleines le même jour (−3,15 R, jamais vu en 3 ans) la déclencheraient au-delà de 1,59 %.
- Au-delà de 1 %, chaque gain de temps se paie cher : de 1 % à 1,5 %, 20 séances de moins pour les deux phases, mais 9 points de risque d'échec en plus. Ces chiffres supposent que la règle garde l'avantage des 3 dernières années.

## 4 sexdecies. Mois négatifs, disettes et fréquence des trades (3 actifs, configuration retenue) — 27/11/2026

Compte tel qu'il se trade : US100 et SP500 avec feu rouge, or avec second trade ; 755 séances du 22/12/2023 au 25/11/2026 ; 456 trades.

- **Mois négatifs : 7 sur 36** (février 2024 −4,4 R, mars 2024 −8,1, novembre 2024 −2,4, janvier 2025 −3,9, février 2025 −2,4, mars 2025 −0,6, juin 2025 −4,0). **Aucun en 2026** (11 mois positifs sur 11) : c'est de 2026 seulement que venait « aucun mois négatif ».
- **Avril–mai 2026** : avril reste positif (+2,0 R) grâce aux 1er et 2 avril (+9 R), puis **9 journées perdantes d'affilée du 6 avril au 5 mai** (environ −8,6 R ; le compte retrouve son plus haut le 14 mai). C'est la plus longue série des 3 ans, à égalité avec juin 2024 (9 journées du 17 au 25 juin).
- **Plus longues périodes sans aucun trade** : 12 séances (16 jours, du 9 au 26 juin 2025), 10 séances (14 au 29 janvier 2026), 9 séances (13 au 27 avril 2026).
- **Plus longues périodes sans trade gagnant** : 25 séances (28 mai → 3 juillet 2025, 5 trades perdants), 21 séances (2 avril → 6 mai 2026, 8 trades perdants), 17 séances (25 janvier → 20 février 2024).
- **Plus longues périodes sans nouveau plus haut du compte** : 150 séances (31 décembre 2024 → 31 juillet 2025, creux −9,2 R), 70 séances (septembre → décembre 2024, −10,1 R), 53 séances (janvier → avril 2024, −13,6 R).
- **Fréquence** : un jour avec au moins un trade sur 2,2 séances (344 jours sur 755, 46 %) ; environ 150 trades par an, 12 à 13 par mois, 3 par semaine. Par actif : or un jour sur 3,9 séances, US100 un sur 5,3, SP500 un sur 9,4. Semaines : 8 % sans aucun trade, 21 % avec un seul jour de trade, la plupart avec 2 ou 3 jours. Par mois : de 2 à 16 jours de trade (médiane 9).

## 4 quindecies. Jour de la semaine et délai entre la cassure et la touche (27/11/2026)

Question de l'utilisateur, à partir d'une analyse de 2026 seulement (vendredi faible, mardi fort, délai médian de 9 min) : faut-il une règle différente le vendredi ou le lundi (money management), et le délai entre la cassure et la touche du 50 % est-il un vrai signal ? Analyse sur 3 ans (2024–2026) : 310 entrées des indices (règles actuelles) et 194 jours d'or (trade 1 + second trade). Un écart est retenu seulement s'il tient chaque année et résiste au test du hasard (jours ou résultats mélangés au hasard).

**Jour de la semaine, indices (toutes les entrées de la règle)** :

| Jour | Entrées | Total | Moyenne | % gagnants | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|
| Lundi | 60 | +6,1 R | +0,10 | 33 % | +2,1 | −4,0 | +8,0 |
| Mardi | 69 | +28,4 R | +0,41 | 42 % | +10,5 | −3,3 | +21,3 |
| Mercredi | 55 | +12,1 R | +0,22 | 36 % | +10,2 | −9,1 | +11,0 |
| Jeudi | 57 | +19,6 R | +0,34 | 42 % | +16,8 | −4,3 | +7,1 |
| Vendredi | 69 | +25,9 R | +0,37 | 41 % | +19,3 | −1,3 | +7,9 |

- Le **vendredi faible n'existe qu'en 2026** : sur 3 ans, c'est le deuxième meilleur jour (+25,9 R). Le mardi est le meilleur jour, mais il a été perdant en 2025.
- Le **lundi** est le jour le plus faible (+0,10 R par entrée), mais pas chaque année, et des jours tirés au hasard donnent un pire jour aussi faible 2 fois sur 3 : **pas un signal**.
- Or : aucun jour faible (lundi +0,53, mardi +0,72, mercredi +0,34, jeudi +0,57, vendredi +0,78 R par jour ; le mercredi a été négatif en 2024 et 2025 seulement).
- Règles de money management testées sur le compte 3 actifs (feu rouge sur les indices ; actuel : +211,2 R, pire creux −13,6 R) : vendredi à mi-risque +200,6 R (creux −14,2) ; lundi à mi-risque +207,3 R (−12,6) ; lundi et vendredi à mi-risque +196,7 R (−13,2) ; pas de trade le lundi +203,3 R (−11,6, mais −8,9 R en 2026) ; pas de trade le vendredi +190,1 R (−14,9) ; mardi et jeudi à 1,5× +241,0 R mais creux −16,1 R. **Aucune ne tient d'une année sur l'autre : pas de règle par jour.**

**Délai entre la cassure et la touche du 50 %** (indices : médiane 6 min, quartiles 3 et 15 min, maximum 66 min ; or : médiane 12 min) :

| Délai | Indices : entrées | Total | Moyenne | % gagnants | 2024 | 2025 | 2026 | Or : moyenne par jour |
|---|---|---|---|---|---|---|---|---|
| 0–2 min | 52 | +17,1 R | +0,33 | 37 % | +6,2 | +2,9 | +8,0 | +1,25 |
| 3–5 min | 87 | +22,1 R | +0,25 | 34 % | +32,9 | −22,4 | +11,6 | +0,55 |
| 6–10 min | 60 | +5,9 R | +0,10 | 30 % | −3,6 | −11,0 | +20,6 | +0,59 |
| 11–20 min | 53 | +12,7 R | +0,24 | 42 % | +11,7 | −0,1 | +1,1 | +0,64 |
| 21–40 min | 40 | +24,9 R | +0,62 | 52 % | +9,3 | +6,2 | +9,4 | +0,33 |
| 41 min et + | 18 | +9,4 R | +0,52 | 61 % | +2,4 | +2,4 | +4,6 | +0,41 |

- **Annuler l'ordre s'il n'est pas touché vite** (5, 10, 15, 20, 30 ou 45 min après la cassure) fait **toujours perdre** (−5 à −53 R sur les indices, −4 à −71 R sur l'or). Ne pas prendre les touches très rapides aussi (−9 à −39 R).
- **Seule piste** : sur les indices, une touche **plus de 20 min après la cassure** est meilleure (58 entrées, +0,59 R par entrée et 55 % de gagnants, contre +0,23 R), chaque année (+11,7 / +8,6 / +14,0 R), et quelle que soit l'heure de la cassure (cassure avant 10:00 : +0,66 contre +0,16 ; 10:00–10:29 : +0,42 contre +0,01 ; 10:30–10:59 : +1,05 contre +0,46). Lecture SMC : un retour lent au 50 % (le prix consolide après la cassure) vaut mieux qu'un retour brutal (cassure ratée). Mais le seuil de 20 min a été choisi en regardant les tranches, et le test du hasard donne 7 % : **pas encore une preuve**.
- Ce que donnerait une règle « lot × 1,5 si l'ordre est touché plus de 20 min après la cassure » (indices seulement) sur le compte 3 actifs : +222,0 R au lieu de +211,2 R, pire creux −13,4 R (+4,8 / +0,2 / +5,7 R par année). Gain faible.
- **L'or fait l'inverse** : ses meilleures touches sont les plus rapides (0–2 min : +1,25 R par jour), et la touche lente n'y est pas meilleure (test du hasard : 86 %). La piste des indices ne s'applique pas à l'or.
- **Heure de la cassure** (indices) : avant 10:00 NY +0,47 R par entrée, 10:00–10:29 +0,08, 10:30–10:59 +0,49 ; mais 10:00–10:29 a été le meilleur créneau en 2026 (+32,9 R) : pas stable.

**Conclusion** : pas de règle par jour de la semaine, ni sur les indices ni sur l'or ; ne pas couper les ordres touchés tard. À surveiller dans l'application : le délai entre la cassure et la touche sur les indices (touche lente meilleure) ; à revoir avec quelques mois de trades réels avant d'en faire une règle de taille de position.

## 4 quaterdecies. Or : réduire les séries de pertes et les retournements (27/11/2026)

Demande : trouver, sur l'or, un motif qui réduise les séries de pertes sans changer la fréquence, ou une gestion des gains qui évite les retournements, sans perdre en efficacité. Moteur **v14** (desk-bt-m1) : mêmes trades que v13 (résultats identiques vérifiés), plus le chemin du prix après l'entrée, 34 gestions de sortie du trade 1 (combinées au second trade) et 16 nouvelles mesures par trade. 194 trades d'or sur 3 ans (configuration retenue : second trade, stop du trade 1 remonté).

**1. Les retournements sont rares.** Sur 107 trades finis en perte ou à zéro, 32 avaient atteint +1R, 14 avaient atteint +1,5R, **7 seulement avaient atteint +2R**. La plupart des perdants partent tout de suite dans le mauvais sens : sur 89 pertes pleines, 37 ne sont jamais montées au-delà de +0,3R, et 25 ont touché le stop en 10 minutes ou moins.

**2. Gestion des gains : rien ne bat « stop au Judas, TP 3R, sortie 13:00 ».** Écart en R par rapport à la règle actuelle :

| Gestion du trade 1 | 2024 | 2025 | 2026 | 3 ans | Pire creux de l'or | Pire creux du compte |
|---|---|---|---|---|---|---|
| **Actuelle (TP 3R)** | +13,8 | +47,9 | +51,2 | **+112,9 R** | −14,0 R | −13,6 R |
| Stop à l'entrée à +1R | −5,6 | −3,0 | −13,2 | −21,8 | −12,5 R | −12,6 R |
| Stop à l'entrée à +1,5R | | | | −11,5 | −16,0 R | −13,6 R |
| Stop à l'entrée à +2R | +1,0 | +2,0 | −0,7 | +2,3 | −13,0 R | −13,6 R |
| Stop à +1R quand +2R est atteint | +0,3 | +4,0 | −11,5 | −7,2 | −12,0 R | −13,6 R |
| Stop suiveur à 1,5R, actif à +2R | | | | −3,2 | −12,1 R | −13,6 R |
| Moitié sortie à +1R (reste à l'entrée) | −4,7 | −10,4 | −21,3 | −36,4 | −8,2 R | −12,0 R |
| Moitié sortie à +2R | −1,2 | −4,7 | −7,4 | −13,4 | −13,0 R | −13,6 R |
| TP 2R / TP 2,5R | | | | −36,6 / −17,3 | −14,6 / −14,7 R | −13,6 R |
| TP 4R, stop à +1R quand +2R est atteint | −0,2 | +10,5 | −8,0 | +2,3 | −11,4 R | −13,6 R |
| Sortie à 12:00 NY au lieu de 13:00 | | | | −18,2 | −14,5 R | −14,8 R |
| Sortie au marché si le trade est sous l'entrée 60 min après | +1,2 | +2,3 | +0,8 | +4,3 | −12,9 R | −12,7 R |
| idem à 30 min / à 90 min | +5,9 / −2,6 | −14,2 / −3,2 | −2,4 / −1,6 | −10,7 / −7,5 | | |

- Le stop à l'entrée à +1R sauve 22 trades (+19,5 R) mais coupe 16 gagnants qui seraient allés au TP (−41,4 R). La sortie de moitié à +1R sauve 40 trades (+34,4 R) mais en coupe 63 (−70,8 R).
- Les deux petites améliorations (stop à l'entrée à +2R, sortie à 60 min) ne tiennent pas : leurs voisines (+1,5R, +2,5R ; 30 min, 90 min) font moins bien. C'est du bruit. **On ne change pas la gestion.**

**3. Aucun filtre d'entrée ne réduit les pertes de façon fiable.** 39 mesures (heure, profondeur du Judas, taille du stop, volatilité, Asie, Londres, annonce de 8:30, 30 premières minutes, pente H4, tendance journalière, jour de la semaine, position dans le range de la veille, etc.), chacune testée en écartant les 10 %, 15 %, 20 % ou 25 % des trades les plus hauts ou les plus bas, avec le seuil choisi sur deux années et vérifié sur la troisième (3 fois) : **1 règle sur 312 gagne les 3 années**, et +3,6 R seulement. Avec des résultats mélangés au hasard, le même test en trouve 0,8 en moyenne : c'est le niveau du hasard.

**4. Les séries de pertes de l'or sont du hasard, pas un régime.** Après une perte, le trade suivant perd 50 % du temps ; après un gain, 60 %. Les pertes ne s'enchaînent donc pas plus que prévu. La plus longue série réelle (7) est même plus courte que celle qu'on obtient en mélangeant les trades au hasard (médiane 8, une fois sur 10 au moins 10). C'est pour cela que le feu rouge n'aide pas l'or, et que les règles de taille après une série de pertes de l'or ne marchent pas non plus :

| Règle sur l'or | 3 ans | Pire creux de l'or | Compte 3 ans | Pire creux du compte |
|---|---|---|---|---|
| Aucune | +112,9 R | −14,0 R | +211,2 R | −13,6 R |
| Mi-risque après 2 / 3 / 4 pertes | +102,8 / +105,6 / +106,3 | −13,8 / −15,0 / −17,4 | +201,1 / +204,0 / +204,7 | −11,2 / −12,2 / −12,6 |
| Pause après 3 / 4 pertes | +98,4 / +99,8 | −16,0 / −20,9 | +196,8 / +198,2 | −11,0 / −13,0 |
| Mi-risque si les 5 / 10 derniers < 0 | +100,2 / +103,0 | −15,7 / −12,9 | +198,6 / +201,3 | −12,7 / −11,8 |

**5. Ce qui réduit vraiment le pire creux : baisser le risque du compte quand il est en creux.** Règle testée : quand le compte (les 3 actifs) est à 4 R sous son plus haut, tous les trades passent à mi-risque ; on revient au risque normal quand le compte est remonté à 2 R de son plus haut. La règle ne touche ni les entrées ni les sorties, et ne change pas la fréquence.

| Compte 3 actifs | 2024 | 2025 | 2026 | 3 ans | Pire creux |
|---|---|---|---|---|---|
| Actuel | +69,7 R (creux −13,6) | +41,9 R (creux −10,0) | +99,7 R (creux −8,6) | +211,2 R | **−13,6 R** |
| Mi-risque à −4 R (retour à −2 R) | +53,6 R (creux −8,8) | +33,6 R (creux −8,1) | +88,5 R (creux −6,3) | +175,7 R | **−8,8 R** |
| Mi-risque à −6 R (retour à −3 R) | +57,4 R (−10,2) | +34,1 R (−9,9) | +96,6 R (−7,3) | +188,1 R | −10,2 R |

- Le creux baisse chaque année. Le gain baisse aussi (17 % de R en moins), mais moins que le creux (35 % en moins) : pour le même pire creux, on peut donc risquer plus par trade. Ramenée au même pire creux que l'actuel (−13,6 R), la règle donnerait environ +271 R au lieu de +211 R.
- Avec la règle à −4 R, 42 % des trades sont passés à mi-risque (12 périodes en 3 ans).
- Simulation (blocs de mois tirés au hasard dans les 3 ans, frais de 0,05 R par trade, la règle appliquée sur le chemin simulé ; le feu rouge des indices est pris tel qu'il s'est allumé dans l'historique, d'où des chiffres un peu différents de 4 terdecies) :

| Une année simulée | R médian | Creux médian | Creux 1 année sur 10 | Creux 1 année sur 100 | Risque par trade pour 5 % de chances de toucher −10 % | Gain médian à ce risque |
|---|---|---|---|---|---|---|
| Actuel | +63,5 R | −10,3 R | −16,2 R | −23,7 R | 0,54 % | +35 % |
| **Mi-risque à −4 R** | +52,1 R | −7,4 R | −10,3 R | −14,2 R | **0,87 %** | **+45 %** |
| Mi-risque à −6 R | +54,5 R | −8,4 R | −11,4 R | −15,2 R | 0,80 % | +43 % |
| Mi-risque à −8 R | +57,2 R | −9,5 R | −12,4 R | −16,2 R | 0,74 % | +42 % |

Les trois réglages améliorent le rapport gain / creux : le résultat ne dépend pas d'un seuil choisi au plus juste. C'est une règle de gestion du risque, pas un motif de marché : elle suppose que la règle reste gagnante, et elle retarde la remontée après un creux.

**Conclusion** : les règles de l'or ne changent pas (stop au Judas ± 1 $, TP 3R, second trade, sortie 13:00). Pour réduire les pires creux, la piste solide est la **réduction automatique du risque du compte en creux**, à décider par l'utilisateur (Desk Key et application), pas un filtre ni une sortie anticipée.

## 4 terdecies. L'or sur 3 ans, et le compte 3 actifs (2024, 2025, 2026) — 27/11/2026

**Or seul** (séance New York, sens « H4 ou H1 sans conflit », entrées 10:00–12:00 NY, TP 3R) :

| Or | 2024 | 2025 | 2026 | 3 ans | Pire creux | Plus longue série | Mois + / − |
|---|---|---|---|---|---|---|---|
| Trade 1 seul | 75 tr., 37 %, **+2,4 R** | 66 tr., 50 %, **+35,4 R** | 53 tr., 55 %, **+37,7 R** | +75,5 R | −13,1 R | 7 | 25 / 7 |
| **+ second trade, stop du trade 1 remonté** | 91 tr., 43 %, **+13,8 R** | 80 tr., 55 %, **+47,9 R** | 63 tr., 59 %, **+51,2 R** | **+112,9 R** | −14,0 R | 8 | 24 / 8 |
| idem avec feu rouge | +0,0 R | +33,2 R | +50,2 R | +83,4 R | −16,3 R | 6 | 21 / 11 |

- L'or est positif les 3 années ; 2024 a été une année faible (+2,4 R) mais pas perdante. **2025, l'année difficile des indices, est une très bonne année pour l'or.**
- Le second trade avec stop remonté est **confirmé hors échantillon** : +11,4 R en 2024 et +12,5 R en 2025, en plus de 2026.
- Le feu rouge **n'aide pas l'or** : il le tient à l'écart au moment où il repart (3 ans +83 R au lieu de +113 R, creux plus profond).

**Feu rouge par actif sur 3 ans** : US100 +53,4 → +59,3 R, creux −24,7 → −10,0 R ; SP500 +38,7 → +39,1 R, creux −10,5 → −5,1 R ; or +112,9 → +83,4 R, creux −14,0 → −16,3 R. Conclusion : **feu rouge sur l'US100 et le SP500, pas sur l'or.**

**Compte 3 actifs** (or avec second trade) :

| | 2024 | 2025 | 2026 | 3 ans | Pire creux | Plus longue série | Mois + / − |
|---|---|---|---|---|---|---|---|
| Sans feu rouge | +72,7 R | +25,9 R | +106,4 R | +205,0 R | −23,9 R | 8 | 29 / 7 |
| Feu rouge sur les 3 actifs | +55,9 R | +27,2 R | +98,7 R | +181,8 R | −15,6 R | 8 | 28 / 8 |
| **Feu rouge sur les indices seulement** | **+69,7 R** | **+41,9 R** | **+99,7 R** | **+211,2 R** | **−13,6 R** | 8 | **29 / 7** |

Configuration retenue (dernière ligne) : 456 trades en 3 ans (environ 150 par an), 47 % de gagnants ; frais compris (0,05 R par trade) +188,4 R et pire creux −14,8 R (25/01/2024 → 01/04/2024).

**Mois par mois (R), configuration retenue** — colonnes : US100 (feu), SP500 (feu), or (second trade), total, et total sans feu rouge :

| Mois | US100 | SP500 | Or | Total | Total sans feu |
|---|---|---|---|---|---|
| déc. 2023 | +0,3 | +0,1 | 0,0 | **+0,4** | +0,4 |
| janv. 2024 | −1,1 | 0,0 | +6,3 | **+5,3** | +5,3 |
| févr. 2024 | −1,0 | −0,1 | −3,4 | **−4,4** | −4,4 |
| mars 2024 | −3,7 | −1,0 | −3,5 | **−8,1** | −8,1 |
| avr. 2024 | +1,0 | +5,0 | +10,1 | **+16,2** | +19,2 |
| mai 2024 | +16,0 | +3,2 | +5,7 | **+24,9** | +24,9 |
| juin 2024 | +2,0 | −1,0 | −0,5 | **+0,5** | +0,5 |
| juil. 2024 | +8,6 | −2,0 | +7,6 | **+14,2** | +14,2 |
| août 2024 | +3,3 | +4,0 | +0,7 | **+8,0** | +8,0 |
| sept. 2024 | +7,7 | +3,0 | −5,8 | **+4,9** | +4,9 |
| oct. 2024 | +3,0 | +0,4 | −1,6 | **+1,8** | +1,8 |
| nov. 2024 | −2,9 | +2,4 | −1,8 | **−2,4** | −2,4 |
| déc. 2024 | +5,5 | +6,0 | 0,0 | **+11,5** | +11,5 |
| janv. 2025 | −3,6 | −2,0 | +1,7 | **−3,9** | −3,9 |
| févr. 2025 | −1,0 | −1,4 | 0,0 | **−2,4** | −1,8 |
| mars 2025 | 0,0 | −0,7 | +0,1 | **−0,6** | +0,9 |
| avr. 2025 | +6,0 | 0,0 | −2,8 | **+3,2** | +3,2 |
| mai 2025 | −3,0 | 0,0 | +4,0 | **+1,0** | −5,0 |
| juin 2025 | 0,0 | 0,0 | −4,0 | **−4,0** | −7,0 |
| juil. 2025 | 0,0 | 0,0 | +8,9 | **+8,9** | +3,2 |
| août 2025 | 0,0 | 0,0 | +14,1 | **+14,1** | +12,3 |
| sept. 2025 | −1,0 | 0,0 | +9,3 | **+8,3** | +9,8 |
| oct. 2025 | −4,0 | 0,0 | +9,2 | **+5,2** | +4,2 |
| nov. 2025 | 0,0 | +0,6 | +8,4 | **+9,0** | +7,5 |
| déc. 2025 | 0,0 | +2,1 | +1,1 | **+3,2** | +3,8 |
| janv. 2026 | +1,8 | +2,4 | +9,3 | **+13,5** | +16,1 |
| févr. 2026 | −1,0 | −2,0 | +9,8 | **+6,8** | +6,8 |
| mars 2026 | +0,7 | +1,0 | +2,0 | **+3,6** | +3,6 |
| avr. 2026 | 0,0 | −2,0 | +4,0 | **+2,0** | +2,0 |
| mai 2026 | +5,7 | +4,5 | +3,0 | **+13,1** | +16,1 |
| juin 2026 | +4,4 | +2,0 | 0,0 | **+6,4** | +6,4 |
| juil. 2026 | +2,0 | +2,0 | +12,5 | **+16,5** | +16,5 |
| août 2026 | +5,0 | +2,0 | +5,0 | **+12,0** | +12,0 |
| sept. 2026 | +7,0 | +5,0 | +0,4 | **+12,4** | +12,4 |
| oct. 2026 | −1,0 | +1,0 | +2,4 | **+2,4** | +2,4 |
| nov. 2026 | +2,6 | +4,5 | +0,8 | **+7,9** | +7,9 |

Pire mois : mars 2024 (−8,1 R). Meilleur : mai 2024 (+24,9 R). 7 mois négatifs sur 36, aucun en dessous de −8,1 R.

**Variance et risque** (Monte Carlo par blocs de mois tirés dans les 3 ans, feu rouge appliqué sur le chemin simulé, frais compris) : résultat médian +52,9 R par an ; une année sur 10 au pire +22,5 R ; année perdante 1 % ; creux médian −11,8 R, une année sur 10 −17,8 R, une année sur 100 −25,9 R ; séries de pertes 8 / 11 / 14.

| Risque par trade | Gain médian sur un an | Risque de toucher −10 % dans l'année | Pire creux réel sur 3 ans |
|---|---|---|---|
| 0,33 % | +17 % | 0,2 % | −4,9 % |
| **0,5 %** | **+26 %** | **5 %** | **−7,4 %** |
| 0,6 % | +32 % | 14 % | −8,9 % |
| 0,75 % | +40 % | 34 % | −11,1 % |
| 1 % | +53 % | 72 % | −14,8 % |

Le choix « feu rouge sur les indices seulement » a été fait après avoir vu les résultats de l'or : il reste à le confirmer en réel (suivi dans l'application).

## 4 septies. Années précédentes (2024, 2025) : il faut du M1

Pour juger l'US100 et le SP500 sur 2024 et 2025, on n'avait que du M5 (3 ans). Calibration : les mêmes règles calculées en M5 sur 2026, comparées au vrai résultat M1 de 2026.

| 2026 | Vrai M1 (référence A) | Approximation M5 |
|---|---|---|
| US100 | 58 trades, +30,8 R | 19 trades, +0,8 R |
| SP500 | 31 trades, +24,4 R | 9 trades, +12,0 R |

L'approximation M5 ne retrouve pas les mêmes setups (FVG M1, cassure nette M1, pivots M1) : **elle ne permet pas de juger la règle A**. Pour un vrai test des années précédentes, il faut exporter 3 ans de M1 (réglage « Profondeur de l'export M1 » du Bridge à 1 095 jours).

## 4 quinoctogies. Or : la méthode de l'utilisateur (niveau H4, oblique cassée, Fibonacci), premier test à part (23/12/2026)

Le robot or n'est pas touché : c'est une autre stratégie, testée à côté.

**Règles données par l'utilisateur** : supports et résistances H4 ; accumulation, prise du niveau, puis cassure nette d'une oblique (2 points suffisent, au moins 2 bougies clôturées de l'autre côté) ; Fibonacci sur le mouvement de cassure ; entrée autour de 50 % **quand le repli est terminé**, rien s'il est trop profond ; stop derrière le 0 % ; 161,8 = TP1 ; 3R pour les tests (à la main, il vise plutôt les liquidités).

**Choix faits pour coder (à confirmer)** : niveau = pivot H4 du robot, à moins de 0,5 ATR H1 du creux ; repli terminé = clôture M1 au-dessus des 5 derniers plus hauts ; trop profond = plus de 70 % ; accumulation = rectangle M1 de 30 à 120 min avant le creux ; 8:00 – 20:00 Paris, sortie 22:00, sans NFP ; frais 0,35 $ ; un trade à la fois.

Résultats à 3R, en R par année (nombre de trades) ; 2026 jusqu'au 26/11 :

| Version | 2024 | 2025 | 2026 |
|---|---|---|---|
| Oblique M1, entrée pile à 50 %, sans accumulation | −55,0 (298) | −27,1 (202) | −9,0 (167) |
| Oblique M1, repli terminé, sans accumulation | −37,7 (185) | +0,1 (122) | +5,4 (97) |
| **Oblique M1, repli terminé, avec accumulation** | +1,4 (36) | +8,3 (32) | +0,7 (26) |
| Oblique M5, repli terminé, avec accumulation | −14,0 (33) | +7,8 (38) | +12,0 (32) |
| Témoin M1 sans oblique, avec accumulation | +0,3 (74) | −9,9 (81) | +7,8 (80) |
| Témoin M1 sans niveau H4, avec accumulation | +3,2 (48) | +0,2 (56) | +2,5 (50) |

**Lecture** : attendre la fin du repli et exiger l'accumulation améliorent le résultat ; mais environ 30 trades par an et +0,1 R par trade, c'est trop peu pour conclure (le hasard suffit à l'expliquer), et loin du robot or. M15 : perdant ou nul. Les réglages voisins (rectangle, profondeur) restent entre −0,02 et +0,12 R par trade en M1. Défaut vu : quand la bougie de confirmation est énorme, l'entrée se fait presque à 100 % (16/07/2026).

**Suite** : l'utilisateur trie des setups détectés (oui / non) pour corriger le détecteur avant d'aller plus loin. Code : `mt5/tests/methode_fibo/` (`fibo.cpp`, `run.sh`, `an.py`, `juge.py` ; demande `m1.bin`, les bougies M1 de l'or).

### Entrée au BOS, après le retracement (demande de l'utilisateur, 23/12/2026)

Règle : 50 % touché, repli de 70 % au plus, entrée à la clôture M1 au-delà du 100 % (BOS), stop derrière l'extrême du repli (0,5 $), moitié à 161,8 puis stop à l'entrée, reste à 261,8 (`ENT=2 SLM=1 NAMD=1`, sortie `pA`). R par année (nombre de trades) :

| Version | 2024 | 2025 | 2026 | Gagnants |
|---|---|---|---|---|
| **BOS, stop sous le repli, oblique M1** | +1,9 (16) | +4,4 (18) | +1,8 (13) | 62 % |
| BOS, stop sous le repli, oblique M5 | −1,7 (16) | +6,0 (27) | +2,1 (18) | 57 % |
| Retest du 100 % après le BOS, M1 | +1,1 (15) | +7,6 (18) | −0,4 (12) | 58 % |
| BOS, stop derrière le 0 %, M1 | +1,0 (16) | +2,2 (18) | −1,4 (13) | 66 % |
| Cassure du petit sommet interne, stop sous le repli, M1 | −1,8 (8) | −7,4 (11) | +1,5 (9) | 29 % |
| BOS sans accumulation, M1 | −7,3 (99) | −8,0 (63) | +7,5 (51) | 54 % |

**Contrôle indépendant (3 vérifications)** : trades et sorties recalculés sans écart, aucune anticipation. Mais :
- +0,17 R par trade sur 47 trades : intervalle à 95 % de −0,11 à +0,46 R ; corrigé du nombre de variantes essayées, p = 0,71. Compatible avec la chance. Sans les 3 meilleurs trades, le total tombe de +8,1 à +2,9 R.
- Le résultat tient à des seuils de taille ajoutés par nous : jambe d'au moins 1 ATR H1 (`LEG`), chute d'au moins 1,5 ATR (`DROP`), clôture de cassure à 0,1 ATR (`NET`). Sans `LEG` ni `DROP` : 207 trades, −0,01 R par trade.
- Spread compté sur les ventes (prix du fichier supposés en bid) : environ +0,10 R par trade.
- Retirer l'oblique, le niveau ou l'accumulation ramène la moyenne vers zéro, mais ce n'est qu'un indice ; le témoin sans oblique retire aussi d'autres filtres, donc l'apport de l'oblique n'est pas prouvé.
- Il faudrait environ 275 nouveaux trades pour confirmer, soit plus de 14 ans à 16 trades par an.

**Suite proposée** : règles figées sur d'autres actifs (US100, SP500, FTSE) ou sur l'or 2018 – 2023, pour avoir plus de trades jamais vus. Pas de robot tant que ce n'est pas confirmé.

### Les niveaux H4 automatiques sont-ils de vrais niveaux clés ? Non (23/12/2026)

Question de l'utilisateur : « est-ce que tu es sûr que tu prends les trades à des bons niveaux clés ? ». Mesure : à chaque touche d'un niveau, le prix fait-il 1 ATR H1 dans le sens du rebond avant 1 ATR dans l'autre sens (sans avantage : 50 %) ?

| Niveaux | Touches | Rebond |
|---|---|---|
| Témoin : prix décalés au hasard | 53 409 | 49,4 % |
| Pivots H4 du robot (3 bougies de chaque côté) | 9 069 | 48,6 % |
| Au moins 4 pivots au même prix | 2 434 | 49,6 % |
| Gros pivots H4 (12 bougies), 1re et 2e touche | 319 | 40,8 % (±5,5) |
| Pivots Daily (2 de chaque côté), 1re et 2e touche | 260 | 41,5 % (±6,1) |
| Plus haut / bas de la veille, 1re touche | 665 | 46,6 % (±3,8) |

- Environ 49 niveaux actifs à la fois ; un niveau est à moins de 0,5 ATR du prix 59 % du temps : le filtre « niveau » ne trie presque rien.
- Un gros niveau est plutôt traversé d'au moins 1 ATR à la première arrivée (environ 6 fois sur 10) : compatible avec une prise de liquidité avant un éventuel retour.
- Méthode Fibonacci (BOS, `pA`) avec gros pivots (`PV=12`, 60 jours), sans accumulation : M1 +0,5 / +2,2 / +5,7 R (59 trades), M5 +0,5 / +2,3 / +9,4 R (53). Mieux que −7,3 / −8,0 / +7,5, mais `PV=20` est négatif : simple piste.
- Lignes de l'utilisateur (3777,52, 3704,63, 3685,12, 3642,36, 3569,06) : seule 3685 correspond à un pivot H4 connu au 27/11 ; l'historique s'arrête avant décembre, donc comparaison impossible pour les autres.

**Suite** : l'utilisateur trie 17 niveaux H4 numérotés (`h4.py`) pour apprendre sa façon de choisir ; ensuite seulement, nouveau test.

### Et le robot or ? Ses niveaux H4 comptent (23/12/2026)

Mêmes pivots H4 (3 bougies de chaque côté, 60 jours), mais utilisés autrement : repli **dans le sens de la tendance H1**, mèche à moins de 0,25 ATR du niveau, puis CHoCH en M1. Règle complète du robot, 3R, frais déduits :

| Version | 2024 | 2025 | 2026 |
|---|---|---|---|
| **Robot (niveau H4 touché)** | +33,9 (88) | +30,6 (73) | +31,2 (61) |
| Sans filtre de niveau | +1,7 (185) | +19,8 (174) | +27,6 (162) |
| Seulement hors niveau H4 | −25,0 (102) | −3,4 (112) | −1,6 (113) |
| Gros niveaux H4 (12 bougies, 180 jours) | +17,4 (27) | +4,0 (15) | +18,3 (31) |

Témoin : 400 tirages avec les niveaux décalés au hasard donnent en moyenne +12,8 R par an (90 % entre +4,3 et +20,8), jamais autant que le robot (+31,9). Au niveau contre hors niveau : +0,43 contre −0,09 R par trade (t = 4,0). Réserve : ce filtre a été choisi sur ces mêmes trois années. Script : `mt5/tests/methode_fibo/robot_niveaux_hasard.py` (à lancer avec la bibliothèque `pullback`, non versée au dépôt).

### Niveaux validés par l'utilisateur (23/12/2026)

Il a validé les 17 niveaux de l'image : pivots H4 avec **6** bougies de chaque côté (le robot : 3), 60 jours. Rouge = plusieurs pivots au même prix (0,6 ATR) ; bleu = un seul, « également, mais j'aurais été plus prudent ». Environ 25 niveaux actifs, contre 49 pour le robot.

**Robot or** : 111 de ses 222 trades sont sur un niveau de ce type, 111 sur un petit niveau seulement (R par année) :

| Trades du robot | 2024 | 2025 | 2026 | Moyenne |
|---|---|---|---|---|
| Sur un niveau validé | +8,9 (39) | +11,9 (39) | +4,5 (33) | +0,23 R |
| Sur un petit niveau | +25,1 (49) | +18,7 (34) | +26,6 (28) | +0,63 R |

Écart non prouvé (t d'environ 1,6). Le robot reste inchangé.

**Méthode Fibonacci sur ces niveaux** (oblique M1, avec accumulation) :

| Entrée | 2024 | 2025 | 2026 |
|---|---|---|---|
| BOS, stop sous le repli, moitié à 161,8 | +1,0 | +1,4 | +2,1 (29 trades en tout) |
| Repli terminé, stop derrière le 0 %, 3R | +1,0 | +11,8 | +4,6 (56 trades en tout) |

Sans accumulation : perdant ou nul. Les bleus font mieux que les rouges (petits échantillons). Trop peu de trades pour conclure.

### Entrer à 50 % sur les niveaux validés (23/12/2026)

**Règles du robot (tendance H1, niveau, CHoCH, MM100), niveaux de l'utilisateur, 3R, stop sous le creux** (R par année, trades) :

| Entrée | 2024 | 2025 | 2026 |
|---|---|---|---|
| **Actuelle : clôture au-dessus du dernier plus haut** | +8,9 (39) | +11,9 (39) | +4,5 (33) |
| Ordre pile à 50 % | −29,1 (83) | −3,4 (72) | +19,5 (68) |
| 50 % touché puis repli terminé | −10,9 (38) | +5,9 (21) | −1,4 (27) |
| 50 % touché puis BOS, stop sous le repli | +0,4 (10) | +4,1 (16) | +4,4 (15) |

À 61,8 % ou avec un délai de 3 h : même conclusion. L'ordre à 50 % prend aussi les replis qui continuent de baisser.

**Méthode Fibonacci (oblique M1, accumulation), niveaux de l'utilisateur, pile à 50 %, 3R** : −1,9 / +9,8 / +1,0 (85 trades). Seulement dans le sens de la tendance H1 : +3,5 / +10,9 / +2,6 (41 trades, +0,41 R par trade, t = 1,6) ; mais avec l'oblique en M5 : −2,8 / +17,7 / −3,3 (44). Piste à revoir sur d'autres données, rien de confirmé. Script : `robot_entree50.py`.

### Retour à la base : niveau, tendance H1, retour à 50 % (23/12/2026)

Test simplifié (`base.cpp`) : un creux touche un niveau validé (pivot de 6 bougies de chaque côté, H4 sur 60 jours ou H1 sur 20 jours, à 0,5 ATR H1 près), le prix part d'au moins K ATR H1, puis revient à 50 % : entrée à cours limité, stop 0,50 $ derrière le 0 %, 3R, 8:00-20:00, frais 0,35 $. Ni oblique, ni accumulation.

Dans le sens de la tendance H1, fermeture à 22:00 (R par année, trades) :

| Mouvement (creux M1) | 2024 | 2025 | 2026 |
|---|---|---|---|
| ≥ 1 ATR H1 | −58,4 (503) | +39,2 (382) | −2,5 (350) |
| ≥ 2 ATR H1 | +22,9 (245) | +27,5 (183) | +23,1 (165) |
| **≥ 3 ATR H1** | **+14,3 (164)** | **+20,5 (132)** | **+18,2 (109)** |
| ≥ 4 ATR H1 | +17,4 (118) | +9,0 (90) | +13,4 (72) |

- Le détecteur précédent (oblique M1) prenait des mouvements médians de 14 $ (1,6 ATR) ; ici, 37 $ et une dizaine d'heures. Les captures de l'utilisateur montrent environ 16, 49 et 68 $.
- ≥ 3 ATR : +0,13 R par trade (t = 2,3). Creux M5 : +9,1 / +21,6 / +2,7 ; creux M15 : +5,0 / +15,8 / −4,8. Contre la tendance (M5) : +1,6 / +0,5 / +1,8.
- Gardé jusqu'à 5 jours (creux M1) : +20,1 / +40,7 / +14,2 (296 trades, +0,25 R) ; en M5 et M15, 2026 est légèrement perdant.
- **Limites :** le gain vient surtout des achats (+0,18 R contre +0,07 R en vente ; ventes −2,4 / −1,9 / +18,0), dans un or longtemps haussier ; tranche de 2 à 3 ATR seule : nulle ; plusieurs dizaines de variantes regardées. À confirmer.

### Confirmation en petite unité de temps après le 50 % (23/12/2026)

Mêmes setups (mouvement ≥ 3 ATR H1). Après le contact du 50 %, attendre un BOS (clôture au-delà du dernier sommet confirmé), stop derrière le repli, 3R, fermeture 22:00 (`conf.py`, images `mtf.py`) :

| Entrée | 2024 | 2025 | 2026 | Pire baisse |
|---|---|---|---|---|
| Directe à 50 % | +14,3 (164) | +20,5 (132) | +18,2 (109) | −9,8 R |
| BOS M1 | −25,1 (205) | +17,7 (161) | +23,3 (146) | |
| BOS M5 | +18,4 (145) | +26,5 (123) | +10,0 (95) | −11,8 R |
| BOS M15 | +9,7 (95) | +14,6 (72) | +12,5 (57) | −7,2 R |

Vérifié par trois contrôles indépendants (réécriture complète : 2 704 setups sur 2 704 identiques ; aucune anticipation trouvée). **La confirmation n'est pas prouvée meilleure** : sur les mêmes setups, M5 +0,016 R (90 % : −0,056 à +0,087), M15 −0,048 R. En M5 elle évite 102 setups qui perdaient −81,9 R, mais entre plus tard sur les bons (+0,20 R au lieu de +0,45 R). Seulement 27 trades directs sur 405 touchent 3R ; 133 vont au stop, 245 finissent surtout à la fermeture de 22:00. Frais doublés et 0,50 $ de glissement ensemble : plus rien de sûr. L'ordre des setups déclenchés à la même minute est arbitraire (total de +52 à +62 R selon l'ordre).

### Méthode multi-unités de temps validée visuellement (24/12/2026)
Théorie : [methode-multi-tf.md](methode-multi-tf.md). Neuf exemples jugés à l'aveugle par l'utilisateur : oui pour 1 à 7, non pour 8 et 9 (rejets, cas C). Janvier 2024 au 27/11/2026, un trade à la fois, frais 0,35 $, stop 0,50 $ derrière le 0 %, fermeture 22:00.

| M5, 50 % direct, objectif 161,8 | Trades | 2024 | 2025 | 2026 |
|---|---|---|---|---|
| Tous | 365 | −19,1 | −34,5 | +3,5 |
| A, rebond trendline ou zone | 152 | −5,8 | −16,5 | −12,7 |
| B, niveau cassé | 71 | −3,2 | +2,0 | −0,4 |
| C, rejet | 156 | −12,2 | −25,2 | +16,5 |

(Chaque ligne est rejouée seule, un trade à la fois : les cas ne s'additionnent pas exactement.)

- Entrées comparées (50 % direct, englobante, mèche, étoile, une des trois), sorties (161,8, 3R, niveau de session) et M1 contre M5 : toutes entre −0,07 et −0,16 R par trade.
- Annonces : jours CPI / NFP / Fed −0,45 R par trade (46 trades) ; jours sans annonce américaine −9,1 / −11,6 / +4,1. Les éviter aide sans suffire.
- Cas C contre la tendance H1 : −9,6 / −13,0 / −1,1. Ventes sans tendance (comme 8 et 9) : −3,0 / −6,8 / +11,4, 46 trades.
- Les 9 exemples (161,8) : oui = −1,0 ; −1,0 ; +2,1 ; −1,0 ; +0,2 ; −1,0 ; +2,1. Non = +0,2 ; +2,1. Trop peu pour juger la sélection à l'œil.
- **Contrôles indépendants** : 400 trades M5 et 497 M1 rejoués à l'identique, aucune erreur trouvée. Avant frais, 161,8 : −0,11 R par trade ; entrées au hasard (mêmes heures, sens et distances) : environ 0. Le même motif sans zone ni trendline : −0,015 R ; le contexte détecté n'ajoute rien de mesurable (−0,10 R, intervalle −0,25 à +0,07).
- Conclusion : **les règles codées ne montrent aucun avantage**. Un petit avantage avec 3R ou les niveaux de session n'est pas exclu. Cela ne juge pas les choix faits à l'œil. L'inverse (vendre au lieu d'acheter) ressort positif, mais trouvé après coup, surtout en 2025 et absent du motif sans contexte : à ne pas utiliser.

### Méthode multi-unités de temps v3, objectifs 3-4 R (25/12/2026)
Règles tirées des 40 réponses de l'utilisateur, plus deux versions recodées à l'aveugle : −0,07, −0,11 et −0,21 R par trade sur 2024-2026, au niveau du hasard, quel que soit l'objectif. Détail : [methode-multi-tf.md](methode-multi-tf.md).

### Méthode manuelle, premium / discount H1 à RR 1 (25/12/2026)
Or M1 : 47,1 % de gagnants du bon côté, 51,4 % de l'autre, seuil 53,5 % ; six autres actifs 49,7 % contre 48,5 %. Aucun effet démontré. Détail : [methode-multi-tf.md](methode-multi-tf.md).

## 5. Idées testées et rejetées

| Idée | Effet |
|---|---|
| Entrer au 61,8 % au lieu du 50 % | Le win rate baisse (44 % → 39 % sur US100) |
| N'entrer que du bon côté du prix d'ouverture | +2 points de win rate, mais 25 % de trades en moins |
| Stop au point d'entrée (break-even) à +1R | Moins de pertes, mais moins de TP et environ −5 000 $ |
| Sortir la moitié de la position à +1R | Win rate de 61 % (US100), mais environ −40 % de gains |
| Divergence SMT US100 / SP500 | Aucun effet mesurable |
| Fondamental (macro), Daily sur US100, jour de la semaine | Incohérent d'un indice à l'autre : du bruit |
| Stop élargi sur US100 (5, 7, 10 pts) | Pas de gain fiable : l'écart vient de 2 trades |
| Entrer dès 9:30–10:00 NY | Perdant (US100 −4 000 $ sur 12 trades) |
| Viser 70 % des jours avec un trade | Impossible avec une règle rentable : environ 1,5 jour par semaine au maximum |

## 6. Le stop élargi sur le SP500 (0,8 → 2 pts)

Exemple réel : le 10 août 2026, avec une entrée à 7 751,13. Avec le stop à 0,8 pt, une mèche descend à 7 747,10 et touche le stop : −1R. Avec le stop à 2 pts, il manque 0,2 pt pour le toucher, et le TP 3R est atteint à 17:10 : +3R. Sur l'année, seuls 4 trades sur 44 changent avec le stop à 2 pts. L'avantage existe mais reste fragile.

![Même trade avec deux stops, 10 août 2026](img/stop-elargi-sp500-2026-08-10.png)

## 7. Précautions

- Les filtres de la section 4 ont été choisis sur les mêmes données que celles qui servent à les juger. Les tests de robustesse sont rassurants, mais avec 31 trades SP500 sur l'année, le win rate de 55 % reste fragile. Il faut les **valider sur les semaines à venir**, en démo ou en notant chaque setup dans le journal.
- Les CFD FTMO ont un spread et un slippage qui ne sont pas simulés ici. L'ordre de remplissage est prudent : si le stop et le TP sont touchés dans la même bougie M1, on compte le stop.

## Annexe technique

- Fonction de backtest : edge function Supabase `desk-bt-m1` (v8), avec les paramètres `sym`, `fvg`, `buf`, `fib`, `minbrk`, `minext`, `openside`, `rr`, `fillend`, `from` et `to`.
- Résultats : table `desk_bt` (une ligne par jour, filtre et niveau ; `rv` contient les variantes de gestion, `x` les mesures du setup).
- Runs de référence :
  - `ux` / `spx` : règles de base ;
  - `ux_b05` : US100 + cassure nette ;
  - `spx_e20` : SP500 + Judas après 9:50 ;
  - `uh1`, `sh1`, `uh1b`, `sh1b` : tests de tendance H1.
