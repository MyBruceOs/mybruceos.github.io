# Stratégie de financement : des challenges FTMO au compte propre

*Écrite le 28/11/2026, **chiffres refaits le 02/12/2026 avec le compte à 5 graphiques** (Desk Key 1.17 / 1.18 : US100, SP500, or, FTSE de l'après-midi, FTSE matin × 0,8 ; backtests.md 4 terseptuagies ; avant : Desk Key 1.15, 4 septtricies). Simulations : backtests.md 4 vicies, 4 duovicies, 4 trevicies et ci-dessous. Versements FTMO : le premier 14 jours après le passage en compte financé, puis un par mois ; plan d'évolution FTMO (tous les 4 mois, si +10 % et 2 versements : +25 % de capital et part de 90 %). Les chiffres supposent que la règle garde son avantage ; les colonnes « 50 % » montrent ce qui se passe si elle n'en garde que la moitié.*

## Où j'en suis : un 50k financé, objectif 400 k$ (25/12/2026)
Ce plan remplace les phases 1 et 2 ci-dessous, écrites pour un départ de zéro. Il se rejoue dans l'onglet Simulateur, carte « Ma situation ».

1. **Risque 1,35 % par trade**, sur le compte financé et en challenge (FTSE matin 1,08 %). La pire journée des 3 ans fait −4,5 % ; à 1,5 % elle fait −5,0 %, juste sur la perte du jour.
2. **Garder l'argent des 2 rachats (1 080 €) en réserve**, seulement pour remplacer un compte perdu. Les nouveaux challenges 100k sont payés par les versements, le premier dès 14 jours, jusqu'à 50k + 3 × 100k + 50k.
3. **Une fois les 400 k$ financés**, reporter les premiers gains nets sur chaque compte jusqu'à +5 % (« Reward Rollover » de FTMO, pour les comptes 2-Step), puis tout retirer. À confirmer avec le support FTMO : la perte max reste comptée sur le capital de départ après un report.
4. Garder **10 000 €** de caisse pour les rachats (dans 95 % des parcours, le creux de caisse reste sous 7 000 €, même avec un avantage réduit de moitié).

| Desk Key seul, 4 000 parcours | Avantage du backtest | Avantage réduit de moitié |
|---|---|---|
| 400 k$ financés en 6 mois · 12 mois | 94 % · ≈ 100 % | 66 % · 92 % |
| Délai médian | 2,8 mois | 4,7 mois |
| Gain net moyen, 12 · 24 mois | ≈ 310 · 960 k€ | ≈ 110 · 365 k€ |
| Sans report de gains, 12 · 24 mois | ≈ 300 · 800 k€ | ≈ 115 · 310 k€ |
| Comptes financés perdus par an | 1,0 | 2,2 |
| Plus de compte ni d'argent | 0,4 % | 4,5 % |

Détails : methode-multi-tf.md, « Allocation maximale ».

## Principe
- Les challenges FTMO sont le moteur : pour quelques centaines d'euros, tu trades jusqu'à 400 k$ de capital. C'est de loin ce qui rapporte le plus par euro risqué.
- Le compte propre est la deuxième jambe : il est construit avec les versements FTMO, il lisse tes revenus (moins de mois sans rien) et il continue de tourner si FTMO change ses règles.
- Tous les comptes prennent les mêmes trades : une mauvaise série touche tout en même temps. D'où une **caisse challenges** qu'on ne vide jamais, et un compte propre à risque modéré.

## Phase 1 · Démarrage (budget 1 200 €)
1. Acheter **un seul challenge 50k** (345 €). Garder les 855 € restants : deux autres essais en cas d'échec.
2. Challenge : **phase 1 à 1,25 %** par trade (FTSE matin 1 %), **phase 2 à 1 %** (décidé le 02/12) : les deux phases réussies dans 93 % des parcours, en 36 séances en médiane (1,5 % sur les deux phases : 88 %, un peu plus de gains sur 2 – 3 ans, voir l'onglet Simulateur, « Les meilleures stratégies »). Compte financé à **1,5 %** (FTSE matin 1,2 % ; décidé le 28/11 avec le plan d'évolution FTMO), coussin de **5 %** laissé à chaque versement (si FTMO l'autorise).
3. Ne rien acheter d'autre avant le premier versement (vers le 3e mois en médiane).

## Phase 2 · Montée en charge (à partir du premier versement)
1. Chaque versement va dans la **caisse challenges**.
2. Dès que la caisse le permet, acheter un **challenge 100k** aux mêmes risques, jusqu'à **400 k$** au total (50k + 3 × 100k + 50k).
3. Compte perdu ou challenge raté : racheter tout de suite, au même risque.
4. **Ne rien sortir de la caisse tant qu'elle n'a pas 10 000 €.** C'est de quoi relancer quatre fois tous les challenges. Avec 2 500 € de caisse, la machine s'arrête faute d'argent dans 12 % des parcours sur 3 ans ; avec 10 000 €, dans 4 %.

## Phase 3 · Construire le compte propre
Chaque fin de mois, ce qui dépasse 10 000 € dans la caisse challenges :
- **70 % sur le compte propre** ;
- **30 % pour toi**.
On s'arrête quand le compte propre atteint **100 000 €**.

## Phase 4 · Croisière
- FTMO : tout ce qui dépasse 10 000 € dans la caisse challenges est **pour toi**.
- Le compte propre continue de travailler seul, avec ses propres retraits (ci-dessous).

## Plan d'évolution, Prime et Supreme
- Le plan d'évolution de FTMO fait grossir de 25 % les comptes qui durent (tous les 4 mois). Avec lui, **un compte financé à 1,5 % au lieu de 2,15 %** gagne même un peu plus en moyenne sur 3 ans (1 168 k€ contre 1 123 k€ touchés), avec un pire cas bien meilleur (1 parcours sur 10 : 570 k€ touchés au lieu de 382 k€), moins de comptes perdus, et on reste sous la perte du jour FTMO (pire journée des 3 ans : −2,38R, soit −3,6 % à 1,5 %). **Retenu par l'utilisateur le 28/11 : compte financé à 1,5 %.**
- **Prime** (plafond 600 k$, un challenge offert) puis **Supreme** (1 M$, plus de perte du jour) : atteints dans environ 8 parcours sur 10 vers le 12e et le 15e mois si la règle garde son avantage ; ils ouvrent 2 puis 4 comptes de 100k de plus. Sur 3 ans, la stratégie à 1,5 % passe alors de 1 168 k€ à 2 015 k€ touchés (médiane 1 966 k€, 1 parcours sur 10 : 731 k€). Conditions à vérifier chez FTMO (sources tierces) ; Supreme demande un compte de 400k (par exemple deux 200k fusionnés).
- Détails : backtests.md 4 sexvicies.

## Option : toujours un compte au repos
Pour des revenus plus réguliers : parmi les comptes financés, **toujours en garder un au repos** (réglage « Compte de secours » du simulateur, choix « rotation » : dès qu'il y a au moins deux comptes financés, le dernier financé ne trade pas ; quand les autres sautent, il prend le relais). Avec la stratégie à 1,5 % sur 3 ans : environ 21 % de moins au total (916 k€ au lieu de 1 161 k€, FTMO seul), environ un tiers de mois sans revenu de moins par an, périodes creuses plus courtes ; si l'avantage réel n'est que la moitié du backtest, la plus longue période sans revenu passe de 5 à 3 mois en médiane. Le 50k toujours au repos coûte moins (−12 %) et lisse un peu moins. Le compte propre lisse aussi, en construisant du capital : il passe en premier. À vérifier chez FTMO : la règle sur les comptes inactifs. Détails : backtests.md 4 quatervicies et 4 septvicies.

## Le compte propre et tes retraits
- **Courtier** : un courtier régulé avec MT5, l'US100, l'US500 et l'or en CFD, et des spreads proches de ceux de FTMO. Desk Key tourne dessus comme sur FTMO (un MT5 à part, idéalement sur le VPS).
- **Risque : 1 % du solde par trade** (Desk Key, risque « % du solde »). C'est ton argent : moins que sur FTMO. Pire baisse attendue : environ 15 % en médiane sur 3 ans, environ 19 % une fois sur dix. À 0,5 %, environ 8 % de baisse mais moitié moins de gains ; à 1,5 %, 25 à 30 % de baisse.
- **Retraits, le 1er de chaque mois** :
  - si le solde est **au-dessus de son plus haut** (les dépôts venant de FTMO montent le plus haut d'autant), retirer **50 % de l'écart** ; le plus haut devient le solde après retrait ;
  - si le solde est **sous son plus haut** : **ne rien retirer**, laisser remonter ;
  - ne jamais retirer le capital déposé.
- Les 50 % laissés à chaque fois font grossir le compte : les retraits grossissent avec lui.
- Mettre de côté une part de tout ce que tu retires (FTMO et compte propre) pour les impôts ; le taux dépend de ton statut, à voir avec un comptable.

## Ce que ça donne (simulation sur 36 mois, budget de départ 1 200 €)

| | Avantage du backtest | Avantage réduit de moitié |
|---|---|---|
| Argent touché par toi sur 3 ans | 2 010 k€ (médiane 1 978 k€) | 546 k€ (médiane 509 k€) |
| Touché la 3e année | 1 058 k€, environ 1 mois sur 12 sans rien | 320 k€, environ 4 mois sur 12 sans rien |
| Compte propre au bout de 3 ans | environ 352 k€ (médiane 337 k€) | environ 148 k€ (médiane 155 k€) |
| Patrimoine total (médiane) · 1 parcours sur 10 | 2 332 k€ · 1 526 k€ | 678 k€ · rien |
| Machine FTMO arrêtée faute de caisse | 1 % | 11 % |

Comparé à « tout pour moi, pas de compte propre » (même caisse de 10 000 €) : un peu moins d'argent touché sur 3 ans (1 873 k€), pas de compte propre et un peu plus de mois sans rien la 3e année (1,1 au lieu de 0,8 sur 12). Avec un avantage réduit de moitié, la stratégie avec compte propre fait mieux sur le patrimoine (678 k€ au lieu de 571 k€) et sur la régularité (3,7 mois sans rien au lieu de 4,5). Chiffres du 02/12/2026 (5 graphiques, challenge 1,25 % puis 1 %) ; ceux du 30/11 (3 actifs, challenge 1,5 %) : 1 170 k€ touchés, 213 k€ de compte propre.

## Points de contrôle
- Après 3 à 6 mois de trades réels, comparer avec le backtest (onglet Suivi du test) : si on est plutôt dans la colonne « moitié », garder la même méthode mais relever la caisse challenges et ne pas dépasser 1 % sur le compte propre.
- Vérifier chez FTMO avant de compter dessus : le plafond de 400 k$, le coussin au versement, le rythme des versements (premier à 14 jours, puis mensuel).
- Le simulateur de l'application permet de refaire ces calculs (avantage 100 / 75 / 50 %, coussin, risques).
