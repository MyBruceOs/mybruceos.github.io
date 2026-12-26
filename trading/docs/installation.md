# Installer Desk US sur un nouvel ordinateur

*Version du 30 novembre 2026 (Desk Key 1.15, DeskUS_Bridge 1.08). Pour le challenge FTMO 50k en direct. Compter environ 45 minutes, à faire **la veille** du premier jour de trading, pas le matin même. Les mêmes étapes valent pour le VPS.*

---

## 0. À avoir sous la main

| Quoi | Où le trouver |
|---|---|
| Identifiants du challenge : numéro de compte, mot de passe, serveur | Espace client FTMO → le challenge 50k → **Identifiants** |
| Clé Desk US (commence par `dk_`) | Application, sur l'ancien ordinateur ou le téléphone : **Réglages → Afficher / Copier la clé** |
| Jeton du bot Telegram et identifiant du chat | Telegram : **@BotFather** → `/mybots` → ton bot → **API Token** ; identifiant : **@userinfobot** |
| MetaQuotes ID du téléphone | Application MT5 du téléphone → Paramètres → **Messages** |

La clé Desk US et le jeton Telegram sont des secrets : ne les envoie à personne, ne les colle nulle part ailleurs que dans MT5 et l'application.

## 1. Windows

- **Heure automatique** : Paramètres → Heure et langue → « Régler l'heure automatiquement ».
- **Pas de mise en veille** : Paramètres → Système → Alimentation → mise en veille **Jamais** (sur secteur). L'écran peut s'éteindre, l'ordinateur non : Desk Key doit tourner jusqu'à 19:00 Paris (sortie de 13:00 NY).
- Faire les mises à jour Windows **avant**, pour éviter un redémarrage forcé pendant une séance.

## 2. MetaTrader 5 de FTMO

1. Télécharger MetaTrader 5 depuis l'espace client FTMO (bouton de téléchargement de la plateforme) et l'installer.
2. Ouvrir MT5 → **Fichier → Se connecter à un compte de trading** : numéro de compte, mot de passe, serveur indiqué dans les identifiants (par exemple `FTMO-Demo`). Cocher « Enregistrer le mot de passe ».
3. Vérifier en bas à droite que la connexion est établie, et dans la **Boîte à outils** (Ctrl+T) → onglet **Trading** : solde **50 000 USD**.

## 3. Réglages de MT5 (une seule fois)

1. **Outils → Options → Expert Advisors** :
   - cocher **« Autoriser le trading algorithmique »** ;
   - cocher **« Autoriser WebRequest pour les URL listées »** et ajouter :
     - `https://xakrdapoxthvvqpyjuji.supabase.co` (application Desk US) ;
     - `https://api.telegram.org` (Telegram) ;
     - `https://api.callmebot.com` seulement si tu utilises WhatsApp.
2. **Outils → Options → Graphiques → Barres max dans le graphique = Illimité**, puis redémarrer MT5 (sinon Desk Key manque d'historique pour la tendance et le feu rouge).
3. **Outils → Options → Notifications** : cocher « Activer les notifications Push », coller le **MetaQuotes ID** du téléphone, cliquer **Test**.
4. Dans la barre d'outils, le bouton **Algo Trading** doit être **vert**.

## 4. Les symboles

**Affichage → Observation du marché** (Ctrl+M) → clic droit → **Symboles** (Ctrl+U) → chercher puis **Afficher** :

| Actif | Nom chez FTMO | Pourquoi |
|---|---|---|
| Nasdaq 100 | `US100.cash` | trading (Desk Key) |
| S&P 500 | `US500.cash` | trading (Desk Key) |
| Or | `XAUUSD` | trading (Desk Key) |
| DAX 40 | `GER40.cash` | historique pour les backtests (règles rejetées sur le DAX) |
| FTSE 100 | `UK100.cash` | trading (Desk Key 1.16, objectif 2R) |
| Dow Jones, dollar, pétrole | `US30.cash`, `DXY.cash`, `USOIL.cash` | intermarché affiché dans l'application (le Dow n'est plus exporté pour les backtests) |

Prendre la version **`.cash`** de chaque indice.

## 5. Les robots

1. Dans le navigateur de l'ordinateur, ouvrir **https://mybruceos.github.io/trading/** → **Réglages** → « Autre appareil déjà configuré ? Collez votre clé » → coller la clé `dk_…` → **Utiliser cette clé**.
2. Toujours dans **Réglages**, télécharger **DeskUS_Bridge** et **Desk Key** (liens de la section MT5).
3. MT5 → **Fichier → Ouvrir le dossier des données** → `MQL5` → `Experts` : copier les deux fichiers `.mq5`.
4. Ouvrir **MetaEditor** (F4), ouvrir chaque fichier, **Compiler** (F7). En bas, il faut **0 erreur**. S'il y a des erreurs : capture d'écran et me l'envoyer.
5. Dans MT5 : **Navigateur** (Ctrl+N) → Expert Advisors → clic droit → **Actualiser** : DeskUS_Bridge et DeskUS_Key apparaissent.

## 6. Les graphiques : un actif = un profil = un graphique

Fermer les graphiques ouverts par défaut, puis **Fichier → Nouveau graphique** pour chacun :

| Graphique | Unité de temps | Robot |
|---|---|---|
| `US100.cash` | **M1** | Desk Key |
| `US500.cash` | **M1** | Desk Key |
| `XAUUSD` | **M1** | Desk Key |
| `UK100.cash` | **M1** | Desk Key (profil FTSE, Desk Key 1.16) |
| `US30.cash` (ou n'importe quel symbole) | M5 | DeskUS_Bridge, seul sur son graphique |

### DeskUS_Bridge (graphique US30.cash M5)
Glisser DeskUS_Bridge sur le graphique :
- onglet **Commun** : cocher « Autoriser le trading algorithmique » ;
- onglet **Paramètres d'entrée** :
  - **Clé Desk US** = la clé `dk_…` ;
  - tout le reste par défaut : le Bridge 1.07 suit `US100.cash,US500.cash` et exporte d'abord `GER40.cash` et `UK100.cash` sur 1100 jours (validation du PO3 sur 3 ans), sans réexporter l'US100 et le SP500, déjà en base ;
  - si l'export du DAX et du FTSE est déjà fait (par un autre ordinateur), mettre **Exporter l'historique** = `false`.
- Vérifier dans l'application → **Réglages** : **« Robot connecté »**. L'onglet **Experts** de la Boîte à outils affiche l'avancement de l'export (laisser MT5 ouvert jusqu'à « export terminé », environ 2 h).

### Desk Key (les 4 graphiques M1)
Glisser Desk Key sur le graphique **US100.cash** :
- onglet **Commun** : cocher « Autoriser le trading algorithmique » ;
- onglet **Paramètres d'entrée** :

| Réglage | Valeur pour le challenge 50k |
|---|---|
| Profil | Automatique (d'après le nom du symbole) |
| Taille du panneau | 0 (s'adapte à l'écran) |
| Heure du serveur | Automatique (FTMO change d'heure avec New York) |
| Été américain : séance avancée d'une heure | true (comme le backtest de référence) |
| US100 : séance de 9:00 NY toute l'année | true |
| Calcul du lot | Montant fixe (devise du compte) |
| Risque par trade | **750** (1,5 % de 50 000 $) |
| FTMO : perte max du jour / totale | 5 / 10 |
| Capital de départ | 0 (lu sur le compte : 50 000 $) |
| Objectif en R | **0** (objectif du profil : 3R ; FTSE 2R) |
| Mode automatique | **false** (AUTO désactivé) |
| Feu rouge | true |
| Or : second trade | true |
| Protection annonces FTMO | false (inutile en challenge) |
| Clé Desk US | vide (reprise du Bridge) |
| Notifications : téléphone (MT5) | true |
| Telegram : jeton du bot / identifiant du chat | à coller |

Astuce : une fois le premier graphique réglé, bouton **Enregistrer** de l'onglet Paramètres d'entrée → un fichier `.set` ; sur les graphiques **US500.cash**, **XAUUSD** et **UK100.cash**, glisser Desk Key puis **Charger** ce fichier (avec « Objectif en R » = 0, le FTSE prend 2R tout seul). Le `.set` contient le jeton Telegram : le garder sur cet ordinateur seulement.

Vérifier sur chaque graphique :
- le panneau Desk Key s'affiche avec le bon profil (US100, SP500, XAUUSD, UK100) et le bon objectif (3R ; 2R sur le FTSE) ;
- le **risque** affiché est 750 $ (il est commun au compte : changé sur un graphique, il change sur les autres) ;
- bouton **TESTER LES NOTIFS** : « Telegram : OK » dans le panneau, et une notification sur le téléphone.

## 7. Garder l'installation

- **Fichier → Profils → Enregistrer sous** → « Desk US » (graphiques et robots).
- Lancer MT5 au démarrage de Windows : touches Windows + R → `shell:startup` → y copier le raccourci de MT5. MT5 rouvre ses graphiques et ses robots tout seul.

## 8. L'application

**Réglages** de l'application :
- Préférences d'affichage → **Risque par trade pour les montants** : 750 (repris de Desk Key dès qu'il envoie le setup du jour) ;
- Règles FTMO → Phase **Challenge**, perte max du jour **5**, perte max totale **10**, objectif **10** ; capital initial : vide (lu dans MT5 : 50 000 $).

**Aujourd'hui** doit montrer le compte 50 000 $ et les cartes US100, SP500 et or. **Mon compte** ne compte que les trades du compte connecté (numéro de compte envoyé par le Bridge 1.07) : ceux de l'ancien compte démo n'y sont plus mêlés.

## 9. Le premier jour : liste de contrôle

| Heure (Paris) | Quoi |
|---|---|
| Avant 15:25 | MT5 ouvert, Algo Trading vert, 3 graphiques M1 avec Desk Key, application « Robot connecté » |
| 15:25 (9:25 NY) | Message « Desk Key en marche · ACHATS / VENTES uniquement aujourd'hui » pour chaque actif. Pas de message : MT5 ou le PC s'est arrêté |
| 16:00 – 17:00 (10:00 – 11:00 NY) | Fenêtre d'entrée des indices : **touche K** quand le setup est prêt (avant 16:00, K arme l'ordre) |
| 16:00 – 18:00 (10:00 – 12:00 NY) | Fenêtre de l'or, second trade compris |
| 19:00 (13:00 NY) | Desk Key ferme les positions encore ouvertes : le PC doit être allumé jusque-là |

Les heures de Paris bougent d'une heure pendant les semaines de décalage horaire (mars, fin octobre – début novembre) ; Desk Key suit toujours l'heure de New York.

## 10. Repères du challenge 50k (1,5 % par trade)

| | Montant |
|---|---|
| Risque par trade | 750 $ (gain à 3R : 2 250 $) |
| Objectif phase 1 / phase 2 | +5 000 $ (10 %) / +2 500 $ (5 %) |
| Perte max du jour | 2 500 $ (5 %) ; pire journée vue sur 3 ans avec nos 3 actifs : environ −1 660 $ |
| Perte max totale | 5 000 $ (10 %) : 6 pertes d'affilée passent encore (−4 725 $ avec les frais), pas 7 |
| Jours de trading minimum | 4 par phase |

Pas de trade à la main en plus des règles : le test doit mesurer la règle.

## 11. Le FTSE (Desk Key 1.16)

Le PO3 du DAX et du FTSE a été rejeté sur 3 ans. Le FTSE se trade avec la règle Judas → MSS à 9:00 NY, objectif 2R (regles.md, section 3 quater) : un graphique M1 `UK100.cash` de plus avec Desk Key 1.16 (étape 6). Le DAX n'est pas tradé.

## 12. Le FTSE matin : second graphique UK100 (Desk Key 1.17)

Le FTSE se trade deux fois par jour, avec deux règles différentes : l'après-midi (règle Judas → MSS de 9:00 NY, graphique de l'étape 6) et le matin (London reversal, ce second graphique). Règles : regles.md, section 3 quinquies.

1. **Mettre à jour Desk Key** : télécharger Desk Key (1.17 ou plus récent) depuis l'application (Réglages), le copier dans **MQL5 → Experts** à la place de l'ancien, le compiler dans MetaEditor (F7). Les graphiques déjà ouverts reprennent la nouvelle version au prochain chargement (clic droit → Liste des experts, ou fermer et rouvrir MT5).
2. **Ouvrir un second graphique** : Fichier → Nouveau graphique → **UK100.cash**, unité de temps **M1**. Garder le premier graphique UK100.cash tel quel (FTSE de l'après-midi).
3. **Glisser Desk Key** sur ce second graphique. Dans l'onglet **Paramètres d'entrée** :
   - **Profil** = **FTSE matin (UK100)** (le choix automatique donne le FTSE de l'après-midi : il faut le changer ici) ;
   - **Objectif en R** = **0** (objectif du profil : la liquidité externe, c'est-à-dire l'autre côté du range asiatique) ;
   - **Coefficient de risque de ce graphique** = **0** (celui du profil : **0,8**). Avec 1,25 % réglé dans le panneau, le FTSE matin prend 1 % ; avec 1 %, il prend 0,8 %. Pour un autre coefficient, mettre par exemple 0,67 (1 % quand les autres sont à 1,5 %) ou 1 ;
   - **FTSE matin : minutes pour entrer** = **3** et **écart maximal** = **0,20** (R) : après la clôture de la bougie de cassure, Desk Key accepte d'entrer pendant 3 minutes, si le prix n'est pas parti de plus de 0,2 R ;
   - onglet Commun : cocher **Autoriser le trading algorithmique**.
4. **Vérifier le panneau** : titre « DESK KEY · FTSE MATIN », ligne « range 0:00–6:00 · entrées 8:00–12:00 · sortie 17:30 (heure de Paris) ». Le cadre est rose. La ligne Risque indique « × 0,80 sur ce graphique ».
5. **Le matin** :
   - jusqu'à 6:00 Paris, Desk Key dessine le **range asiatique** ;
   - à partir de 8:00, il attend une **prise de liquidité** (le prix dépasse le haut ou le bas du range), puis une **cassure nette** dans l'autre sens ;
   - à la clôture de la bougie de cassure : **ENTRER AU MARCHÉ (K)**. Pour ne rien rater, appuyer sur **K** dès que la liquidité est prise (bouton « ARMER ») : l'ordre partira tout seul à la clôture de la cassure, comme avec AUTO, mais seulement pour ce setup ;
   - le stop et l'objectif sont posés avec l'ordre ; la position est fermée à **17:30 Paris** si ni l'un ni l'autre n'est touché.
6. **Ce qui n'est pas pris** : une cassure « molle » (moins de 10 % de la jambe au-delà du pivot), un trade contre le H4, une liquidité externe à moins de 1R. Desk Key l'écrit dans le panneau (« pas de trade : … ») et il n'y a plus de trade ce jour-là, comme dans le backtest.
7. **Historique** : bouton PÉRIODE (7, 30, 90, 250 séances) comme sur les autres graphiques ; les jours apparaissent dans le journal de l'application sous « FTSE matin ».

Les deux graphiques FTSE ont chacun leur numéro magique (7710200 l'après-midi, 7710300 le matin) : ils ne se gênent pas. En 3 ans, le trade du matin n'était encore ouvert à l'entrée de l'après-midi que 2 fois.

## 13. Le robot or en démo (DeskUS_RobotOr 1.01 et Desk Key 1.19)

Deux programmes sur le même compte : le **robot or** (pullback de tendance, automatique) et **Desk Key** sur l'or (règle habituelle de l'ouverture de New York). Règles et chiffres : backtests.md, 4 octogies à 4 sexoctogies.

**À faire d'abord sur un compte de démonstration.** La version 1.01 refuse les comptes réels, et AUTO est coupé au démarrage.

1. **Compte démo** : dans MT5, Fichier → Ouvrir un compte (essai gratuit FTMO ou démo), si possible 100 000 $, type « hedging ».
2. **Copier les fichiers** : MT5 → Fichier → Ouvrir le dossier des données → `MQL5/Experts`. Y mettre `DeskUS_RobotOr.mq5` et `DeskUS_Key_1.19_demo.mq5` (page Réglages de l'application). Ce second fichier porte un autre nom : il ne remplace pas la 1.18.
3. **Compiler** : ouvrir chaque fichier dans MetaEditor (F4), puis F7. Il faut **0 erreur**. Sinon : capture d'écran à m'envoyer.
4. **Robot or** : ouvrir un graphique **XAUUSD en M1** et y glisser le robot. Onglet Commun : cocher **Autoriser le trading algorithmique**. Paramètres pour un challenge en une étape : garder les valeurs par défaut (risque 1,5 %, une étape, frein 3 %, garde-fou 0 = 2,8 %, objectif 3R). En deux étapes : risque 2 % et type « deux étapes ».
5. **Vérifier le panneau** : capital de départ correct, tendance H1, « 30 jours : … trades ». Ces trades sont dessinés sur le graphique et écrits dans l'onglet Experts : ce sont ceux que la règle aurait pris.
6. **Desk Key sur l'or** : ouvrir un **second graphique XAUUSD en M1** et y glisser `DeskUS_Key_1.19_demo`. Risque = **pourcentage, 1**. Dans « Règles du compte » : **Activer = oui**, même type de challenge que le robot. En deux étapes : risque 1,25 %.
7. **Un jour en alertes seulement** : AUTO coupé, le robot prévient (téléphone et ordinateur) sans passer d'ordre. Vérifier que les alertes arrivent (bouton « Tester l'alerte »).
8. **Activer AUTO** : bouton AUTO du robot (une fenêtre rappelle le compte, le capital et le risque), puis bouton AUTO de Desk Key. Le bouton **Algo Trading** de MT5 doit être vert.
9. **Laisser MT5 ouvert** de 8:00 à 22:00 Paris, idéalement sur un VPS. Le stop et l'objectif sont chez le courtier, mais la fermeture de 22:00 et les nouveaux trades ont besoin de MT5. Après un redémarrage, AUTO est coupé : le rallumer (ou mettre « AUTO au démarrage » sur oui).

**Lire le graphique (1.01)**

- **Avant le trade** : bandes ocre = zones H4 où un repli est attendu. Quand le prix en touche une, le panneau coche les règles une à une (tendance, zone, MM100, CHoCH, petit repli). À « PRÊT », le graphique montre le prix à dépasser, le stop et l'objectif prévus ; la ligne verticale est l'heure limite. Le téléphone est prévenu une fois par creux (réglage « Prévenir sur le téléphone »).
- **Prêt ne veut pas dire trade** : sur 2024 – 2026, un trade prêt sur trois se déclenche, en moyenne 11 minutes après l'annonce. Le robot n'entre qu'à la clôture de la bougie, jamais avant.
- **Trades passés** : 1 = creux sur la zone H4, 2 = CHoCH, 3 = dernier plus haut puis repli, ensuite l'entrée. Boîte rouge = risque, boîte verte = objectif, avec le résultat en R. Boutons **< Trade** et **Trade >** pour passer de l'un à l'autre, **Maintenant** pour revenir au direct, **Masquer passés** pour alléger.
- « Dessiner aussi les signaux refusés » montre pourquoi la règle a dit non.

**Journal du site** : l'onglet **Or test** reçoit les 30 derniers jours au démarrage, puis chaque trade et le trade en préparation. Il reste à part des autres actifs. Il faut l'adresse autorisée à l'étape 3 (WebRequest) dans ce MT5 aussi, et la clé Desk US : reprise du robot DeskUS_Bridge si le MT5 est sur le même ordinateur, sinon à coller dans « Clé Desk US ». En cas de souci, le panneau l'écrit en orange.

**Ce que fait le robot tout seul** : aucun trade les jours de NFP ; fermeture à 22:00 Paris, à 21:40 les semaines où l'Europe et les États-Unis n'ont pas la même heure d'été, à 18:45 les jours fériés américains ; refus si le spread dépasse 1 $, si le prix est parti de plus de 0,2 R, ou s'il reste moins d'une heure avant la fermeture.

**Dates de NFP** : la liste officielle est dans le robot jusqu'en novembre 2026. Ensuite, il bloque le premier vendredi du mois (le 8 janvier en 2027) et ce que donne le calendrier de MT5. Si une date est déplacée, l'ajouter dans « Dates de NFP à ajouter » (robot et Desk Key).

**À surveiller pendant la démo** : environ 6 trades par mois pour le robot et 7 pour l'or de Desk Key, autour de 49 % et 51 % de gagnants. Comparer les prix d'entrée réels avec ceux du rejeu : c'est le glissement, que le backtest compte à 0,35 $ par trade, spread compris.

## 14. Les deux stratégies sur l'or (Desk Key 1.21)

Desk Key 1.21 = la 1.20 avec trois changements : la seconde stratégie de l'or vise **5R** (elle s'appelle maintenant « **Or 5R** »), une **alerte à 3R**, et les réglages d'un **compte FTMO Standard financé** déjà en place. Les cinq autres profils prennent les mêmes trades qu'avant. Règle : regles.md, « Or 5R ».

1. **Copier et compiler** : télécharger `DeskUS_Key_1.21.mq5`, le mettre dans **MQL5 → Experts**, l'ouvrir dans MetaEditor (F4), puis F7. Il faut **0 erreur**.
2. **Retirer l'ancienne version de chaque graphique** (clic droit → Liste des experts → Supprimer), puis glisser la 1.21. **Jamais deux versions en même temps sur le même compte** : elles prendraient le même trade deux fois. Les deux graphiques d'or doivent être en 1.21.
3. **Six graphiques, tous en M1** : US100.cash, US500.cash, UK100.cash, un second UK100.cash, XAUUSD, un second XAUUSD.
4. **Un seul paramètre à choisir, sur deux graphiques** : « Profil ». Tout le reste se laisse tel quel.

| Graphique (M1) | Profil à choisir | Risque réel |
|---|---|---|
| US100.cash | Automatique | 1,35 % |
| US500.cash | Automatique | 1,35 % |
| UK100.cash (après-midi) | Automatique | 1,35 % |
| UK100.cash (matin) | **FTSE matin** | 1,08 % |
| XAUUSD | Automatique | 1,35 % |
| XAUUSD (second) | **Or 5R** | 1 % |

**Intitulés exacts de la fenêtre (onglet « Paramètres d'entrée »), à contrôler une fois** :

| Intitulé | Valeur |
|---|---|
| Profil (un graphique = un actif) | US100, SP500, FTSE après-midi, premier or : « Automatique (d'après le nom du symbole) ». Second UK100 : « FTSE matin (UK100) : London reversal, second graphique ». Second or : « Or 5R (XAUUSD) : liquidité prise, cassure, retour à 50 %, second graphique » |
| Calcul du lot | Pourcentage du solde |
| Risque par trade (% ou montant) ou lot fixe | 1.35, sur les six graphiques |
| Coefficient de risque de ce graphique | 0, sur les six graphiques |
| Objectif en R | 0 |
| Mode automatique (place l'ordre sans vous) | false |
| Envoyer les setups à l'application Desk US | true |
| Protection allumée : risque divisé par deux en baisse + garde-fou du jour | true |
| Type de compte | FTMO Standard, deux étapes (perte max depuis le départ) |
| Risque divisé par deux quand le compte a perdu | 3.0 |
| Garde-fou du jour : perte maximale visée sur la journée | 4.6 |
| Or, première stratégie : aucun trade les jours de NFP | false |

Seule la première ligne est à changer, sur deux graphiques. Les autres sont déjà à ces valeurs.

5. **Vérifier les panneaux** : « OR 5R » sur le sixième graphique, et le risque attendu sur chacun. Le risque réglé avec le panneau d'une ancienne version est gardé s'il était déjà à 1,35 dans les paramètres.
6. **AUTO est coupé à chaque démarrage**, graphique par graphique : le rallumer si voulu. Sans AUTO, K arme le trade ou le prend dans les 3 minutes après le retour à 50 %.
7. **Une seule fois, sur le graphique Or 5R** : monter **PÉRIODE** jusqu'à 250. Le journal du site reçoit alors l'historique avec l'objectif 5R ; sans cela, les jours envoyés par la 1.20 restent comptés à 3R.

**Protection du compte, allumée par défaut**

| Réglage | Valeur | Effet |
|---|---|---|
| Protection allumée | oui | Active les deux lignes suivantes |
| Type de compte | FTMO Standard, deux étapes | En une étape, le garde-fou descend à 2,8 % |
| Risque divisé par deux | à −3 % | Sous 48 500 $ sur un 50 000 $, chaque nouveau trade risque la moitié. Au-dessus, le risque normal revient tout seul |
| Garde-fou du jour | 4,6 % | Pertes du jour + stops ouverts + nouveau trade ne dépassent pas 4,6 % : le trade est réduit, ou refusé s'il ne reste plus de place |

Il n'y a plus qu'**un seul garde-fou** (celui du haut de la fenêtre a disparu). Il ne ferme aucune position et ne peut rien contre un prix qui saute par-dessus le stop. Il compte les positions de tout le compte, trades à la main compris.

**Changer de compte sur le site (financé, démo, prochain compte)**

1. Sur le second ordinateur, ouvrir MT5 sur l'autre compte, avec **DeskUS_Bridge** et la **même clé Desk US** (application → Réglages → « Copier la clé »).
2. Le compte apparaît tout seul en haut du site. Le choisir dans la liste, puis Réglages → **Mes comptes** : lui donner un nom, un type (financé, challenge, vérification, démo, personnel) et son capital de départ.
3. Chaque compte garde ses trades, son journal, ses mois et ses limites. Le compte principal (★) s'ouvre par défaut partout ; un bandeau prévient quand un autre est affiché.
4. Pour un nouveau compte principal (prochain challenge financé) : l'afficher, puis « En faire mon compte principal ». L'ancien reste consultable.

Il faut **Desk Key 1.21 sur les deux ordinateurs** : les versions d'avant n'indiquent pas le compte, leurs trades seraient rangés dans le compte principal. Avec une ancienne version en démo, mettre « Envoyer les setups à l'application » sur non.

**Un seul trade d'or à la fois**

| Situation | Ce qui se passe |
|---|---|
| Les deux partent à la même minute | L'or existant passe, l'Or 5R laisse |
| L'or existant est déjà en position | L'Or 5R ne prend pas son trade |
| L'Or 5R est déjà en position | L'or existant attend ; son ordre est posé après la fermeture, si l'heure le permet |
| L'un des deux est fermé | L'autre peut trader |
| Un trade d'or pris à la main est ouvert | L'Or 5R ne prend rien |

Ce verrou marche dans **un seul MT5**. Avec deux ordinateurs sur le même compte, garder Algo Trading allumé sur un seul.

**L'Or 5R ne trade pas** les jours de CPI, de NFP et de Fed. Les dates sont dans le robot jusqu'en mars 2027 ; ensuite il lit le calendrier de MT5, et une date peut s'ajouter dans « Or 5R : jours sans trade à ajouter ». Il sort à 22:00 Paris, à 21:40 les semaines où l'Europe et les États-Unis n'ont pas la même heure d'été (l'or ferme à 22:00 Paris), à 18:45 les jours fériés américains.

## 15. En cas de problème

| Problème | À vérifier |
|---|---|
| Application : « Robot silencieux » | MT5 fermé, Bridge retiré du graphique, ou adresse Supabase absente de la liste WebRequest |
| Textes du panneau Desk Key qui se chevauchent | Écran agrandi par Windows (125 %, 150 %) : Desk Key 1.12 s'adapte tout seul. Si c'est encore mal réglé : paramètre « Taille du panneau » (1, 1.25, 1.5…) |
| Desk Key ne démarre pas | Le symbole du graphique ne correspond à aucun profil ; « Autoriser le trading algorithmique » pas coché ; bouton Algo Trading pas vert |
| Le second graphique UK100 affiche le FTSE de l'après-midi | Paramètre **Profil** resté sur « Automatique » : choisir « FTSE matin (UK100) » (section 12) |
| FTSE matin : « trop tard » ou « prix parti » | L'entrée au marché n'est permise que 3 minutes après la clôture de la cassure, à 0,2 R au plus : armer avec K dès la prise de liquidité, ou activer AUTO sur ce graphique |
| « M1 disponible : N séances » dans le panneau | Barres max = Illimité (étape 3), redémarrer MT5, faire défiler le graphique M1 vers la gauche |
| Telegram : refusé | Jeton ou identifiant faux, ou `/start` pas envoyé au bot. Desk Key passe tout seul par le relais du serveur si MT5 n'arrive pas à joindre Telegram |
| Robot or : « signal (AUTO coupé) » | Normal : le bouton AUTO du robot n'est pas activé |
| Robot or : « garde-fou du jour : plus de place aujourd'hui » | La perte du jour et les stops ouverts atteignent la limite : nouveau départ demain à minuit |
| Robot or : « une position du compte n'a pas de stop » | Une position manuelle sans stop bloque les nouveaux trades : lui mettre un stop, ou la fermer |
| Robot or : « historique incomplet » | Saisir « Capital de départ » dans les paramètres du robot et de Desk Key |
| Or 5R : « l'or de Desk Key est en position (un seul trade d'or à la fois) » | Normal : un seul trade d'or à la fois (section 14) |
| Le risque a changé tout seul sur tous les graphiques | Un graphique a une autre valeur dans « Risque par trade » ou « Calcul du lot » : mettre la même sur les six (section 14) |
| Erreurs à la compilation | Capture d'écran de l'onglet Erreurs de MetaEditor, à m'envoyer |
| Autre | Boîte à outils (Ctrl+T) → onglets **Experts** et **Journal** : capture d'écran |
