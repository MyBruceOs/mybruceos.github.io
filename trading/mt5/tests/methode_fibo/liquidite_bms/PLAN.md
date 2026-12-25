# Plan écrit avant les résultats (25/12/2026)
Règle : sommet/creux M1 (15 barres de chaque côté, âge 30 min à 12 h) pris par une mèche ; dépassement <= 0,5 ATR H1 ;
clôture au-delà du dernier creux/sommet avant l'extrême (BMS) dans les 2 h ; ordre à 50 % de la jambe, valable 90 min ; stop derrière l'extrême.
Principal : SP500, entrée 15 h 30 - 20 h (9 h 30 - 14 h New York), M1 et M3, RR 1, annonces exclues, à plat 22 h, frais déduits, une position à la fois.
Lectures annoncées : sens de la structure H1 (tr), retracement 38-100 % de la jambe des 24 h (rt), Londres, autres actifs, 2R et 3R.
Témoin : même enchaînement SANS prise de liquidité. Retenu seulement si > seuil sur SP500, positif sur au moins un autre indice US et meilleur que le témoin.

Deuxième passe, écrite après la première (mécanique seule = hasard) et avant ses résultats : contexte de la checklist.
- ligne : droite M15 par deux sommets/creux (pivots 2 h) espacés d'au moins 6 h, dernière touche à plus de 3 h, jamais cassée en clôture, extrême à <= 0,25 ATR H1.
- niveau : extrême à <= 0,25 ATR d'un plus haut/bas de la veille, semaine, mois précédents ou d'Asie.
- premier signal du jour seulement. Même mesure sur le témoin sans liquidité et sur les autres actifs.

Troisième passe (sans trendline), écrite avant ses résultats.
1. Réglage du détecteur choisi UNIQUEMENT sur le nombre de trades du journal retrouvés, jamais sur le gain ; ces trois semaines sont ensuite retirées de la mesure.
2. tendance : régression sur les clôtures H1, pente dans le sens du trade et R2 >= 0,4 (« presque en trendline »), sur 5 jours (T5) et 2 jours (T2).
3. repli : les 4 h avant l'extrême vont contre le trade, régression M5, R2 >= 0,5.
4. zone : extrême à <= 0,25 ATR H4 d'un pivot H4 (6 bougies de chaque côté, 60 jours) ou <= 0,25 ATR H1 d'un pivot H1 (6 bougies, 20 jours).
Lecture principale annoncée : zone + T5, RR 1, New York. But de l'utilisateur : plus de 60 %. Comparaisons : hors zone, contre tendance, sans liquidité, 7 actifs.

Quatrième passe : filtres sur l'or dans la tendance (T5 >= 0,4, M1), liste fixée avant les résultats.
Session d'entrée, origine du niveau pris (Asie, Londres, New York, veille), jour, sens, stop / ATR, profondeur de la mèche, vitesse de la cassure, premier signal du jour, tendance forte.
Choix sur 01/2024 - 06/2025, vérification sur 07/2025 - 11/2026 et sur les 6 autres actifs. Un filtre n'est gardé que s'il améliore le R par trade dans les deux moitiés ET sur les autres actifs.

Cinquième passe : liquidité interne -> externe (règles données par l'utilisateur, écrites avant les résultats).
- imbalance : FVG M1 d'au moins 0,05 ATR H1 entre l'extrême et la bougie de cassure (cassure = bougie du milieu au plus tard), connue avant l'entrée.
- retour non direct : entre la fin de la jambe et l'entrée à 50 %, un petit sommet (2 bougies de chaque côté, confirmé) se forme puis est pris.
- interne : le niveau pris n'est pas l'extrême des dernières 24 h.
- objectifs, au-delà de la fin de la jambe et non encore pris à l'entrée : L1 et L2 = 1er et 2e pivots M5 (6 bougies de chaque côté, 48 h) ; EXT = plus proche extrême Asie / Londres du jour, veille ou semaine précédente. Sortie à 22 h sinon.
Principal : or, tendance 5 jours, New York, les trois règles ensemble, objectifs 1R, 2R, 3R, L1, L2, EXT. Contrôles : règle absente, deux moitiés, 6 autres actifs.

Sixième passe : la combinaison « premier signal + imbalance + non direct » par fenêtre de la session américaine (heure de New York). Premier signal compté dans chaque fenêtre (a) et dans la journée 9 h 30 - 14 h (b). Mêmes contrôles : années, deux moitiés, 6 autres actifs, tirage au hasard.

Septième passe : réussite du challenge FTMO en deux phases (+10 % puis +5 %, perte totale 10 % du départ, perte du jour 5 %, 4 jours de trading au moins, sans limite de temps). Règle or figée (14 h 30 - 20 h, premier signal, imbalance, retour non direct) ; rien n'est ajusté sur la règle, seuls objectif, risque et plan de risque varient. Monte Carlo par semaines tirées dans chaque année séparément, puis sur les 3 ans, horizon 24 mois ; scénario « moitié de l'avantage ». Départs réels au début de chaque mois. Comparaison : or seul, Desk Key actuel (5 graphiques, FTSE matin × 0,8), les deux ensemble. Critères de l'utilisateur : 90 % par phase, 80 % pour les deux.

Huitième passe (demande de l'utilisateur) : or 3R à 1 %, 1,25 %, 1,5 % ajouté à Desk Key à 1 %, 1,25 % et 1,25 % puis 1 %, comparé au 1R et au 2R. Mêmes règles de challenge, 30 000 tirages.

Neuvième passe (demande de l'utilisateur) : fréquence de trades tout compris (mois, année, séries de pertes) et rentabilité de la chaîne financé -> retrait -> compte perdu -> rachat -> challenge. Départ avec un compte 50k déjà financé, 12 mois, un seul compte à la fois. Mesure = argent net touché (part 80 %, challenges payés). Varient : risque en financé, or 3R ajouté ou non, risque en challenge, arrêt à +5 / +8 / +10 / +15 % jusqu'au retrait, rythme des retraits (14 jours puis mensuel ; à la demande dès 14 jours), garde-fou du jour 4,8 %. Années séparées et avantage divisé par deux. Règles de trading inchangées.

Dixième passe (demande de l'utilisateur) : les deux stratégies or côte à côte (or de Desk Key, 3R et second trade, tel que tradé ; nouvelle règle à 1R et 3R) : fréquence, réussite, rentabilité, baisse, par année ; jours communs, sens, positions simultanées ; Desk Key avec son or, avec la nouvelle règle à la place, avec les deux.

Onzième passe (décidée après la dixième, donc à prendre comme une règle de prudence et non comme un filtre prouvé) : nouvelle règle or ignorée quand un trade or de Desk Key est déjà ouvert ou part à la même minute, pour ne pas doubler le risque. Garde-fou strict : le risque de chaque trade du jour compte, gagnant ou perdant. Grille finale de rentabilité et déroulé réel mois par mois.

Douzième passe (demande de l'utilisateur : meilleure stratégie de risque en compte financé, de quoi racheter 2 comptes, objectif allocation maximale ; l'arrêt à +10 % est abandonné) : simulation à plusieurs comptes. Départ : un 50k financé, solde à zéro, budget = prix de 2 challenges. Plafond FTMO 400 000 $ tous comptes et challenges compris (page officielle), plan d'évolution +25 % / 90 % tous les 4 mois. Toutes les tailles tradent les mêmes trades. Les versements vont dans une caisse qui achète la suite.
Varient : risque en financé (1 à 3 %), risque en challenge (1 à 3 %), taille des comptes achetés (50k, 100k, 200k + 100k), nombre de rachats gardés en réserve (0, 1, 2), puis risque dynamique (moitié en baisse, plus quand le compte a de l'avance, proportionnel à la marge restante, comptes à risques différents).
Critères, dans l'ordre : chance d'avoir 400k financés en 6 et 12 mois, argent net à 12 et 24 mois, 1 cas sur 10 le plus mauvais, risque de tout perdre (plus de compte ni de quoi en racheter). Chaque année séparée et avantage divisé par deux ; un réglage n'est retenu que s'il reste bon avec l'avantage divisé par deux.
Deux jeux de trades : Desk Key seule sans garde-fou (ce qui tourne aujourd'hui, 1.18) et Desk Key + or 3R avec garde-fou.

Notes écrites après coup sur la douzième passe : les tirages par semaine cassaient les vraies séries de pertes et surestimaient les risques élevés (contrôle dans l'ordre réel des séances) ; toutes les conclusions utilisent donc des blocs de 8 semaines et le déroulé réel. Le report de gains FTMO (« Reward Rollover ») a été ajouté après avoir vu les premiers résultats, puis contrôlé dans l'ordre réel depuis toutes les dates de départ (`alloc12.py`, `alloc13.py`).
