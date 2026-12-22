# Banc d'essai du robot or

Compile le vrai code MQL5 en C++ (`conv.py`) avec un faux MT5 (`shim.h`) et rejoue l'historique M1.

- `main.cpp` : robot complet, bougie par bougie (`banc signaux|trades|direct|apercu début fin [frein garde risque type]`, dates en secondes UTC). `apercu` vérifie que chaque signal est annoncé « prêt » avant l'entrée. Variables `OBJ=fichier` (objets dessinés) et `WEB=fichier` (envois au site).
- `unit.cpp` : cas particuliers des règles du compte.
- `cmp.py`, `chk.py` : comparaison avec les trades du backtest et contrôle du risque de chaque trade.

Il faut un fichier `m1.bin` (bougies M1 de XAUUSD : temps UTC, open, high, low, close en double), non versé ici.

```bash
python3 conv.py ../DeskUS_RobotOr.mq5 robot.cpp && g++ -O2 -std=c++17 -o banc main.cpp && g++ -O1 -std=c++17 -o unit unit.cpp && ./unit
```
