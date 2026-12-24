# Méthode multi-unités de temps (or) : théorie, version 0

Statut : **à valider par l'utilisateur** (24/12/2026). Ordre décidé avec l'utilisateur : théorie, puis exemples visuels, puis backtest. Schéma : `mt5/tests/methode_fibo/theorie.py`. Le robot or n'est pas concerné.

## Demandé par l'utilisateur
- Analyse H4 / H1 / M15, prise de position en petite unité de temps, plus d'une opportunité par jour en moyenne.
- Trendlines, supports et résistances en **zones** plutôt qu'en lignes strictes, Fibonacci, price action.
- Dans une tendance H4 / H1, observer la micro-tendance M5 / M1 : cassure par sa trendline + CHoCH, sur un rebond (trendline principale H4 / H1, EMA, gros support ou résistance).
- Continuation : cassure d'un niveau H4 / H1 ; le retour dessus est une micro-tendance en petite unité de temps, même déclencheur.
- Entrée à tester : 50 % du Fibonacci, souvent sur un breaker block.

## Lecture proposée
1. Tendance H4 / H1. 2. Retour sur une zone : cas A, rebond dans la tendance ; cas B, retour sur un niveau cassé. 3. Micro-tendance contraire en M5 / M1. 4. Cassure de sa ligne + CHoCH. 5. Entrée à 50 % du mouvement du CHoCH, stop derrière le 0 %, TP1 à 161,8 %.

## À fixer (propositions)
- Tendance : sommets et creux montants (ou descendants) en H1, H4 pas contraire.
- Zone : au moins un appui parmi trendline H4 / H1, EMA, support ou résistance ; plusieurs appuis = meilleure note, pas une obligation.
- Déclencheur : cassure de la ligne et CHoCH, tous les deux obligatoires, en M5 puis en M1.
- Breaker block : bonus noté, pas obligatoire.
- EMA : période à donner par l'utilisateur.
- Objectif : 161,8 % puis liquidité H1 / H4 ; garder ou non la nuit : à préciser.
