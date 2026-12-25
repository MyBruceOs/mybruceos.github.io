# Banc d'essai de Desk Key

Compile le vrai code MQL5 de Desk Key en C++ (`conv.py`) avec un faux MT5 (`shim.h`), puis rejoue l'historique M1 prix par prix. Ne remplace pas une compilation dans MetaEditor.

```bash
python3 conv.py ../../DeskUS_Key.mq5 ancien.cpp && python3 conv.py ../../DeskUS_Key_1.20.mq5 nouveau.cpp && g++ -O2 -std=c++17 -w -o banc main.cpp
./banc <mode> <profil> <symbole> <m1.bin> <début> <fin>
```

- Modes : `ancien` (1.18), `nouveau` (1.20), `or3` (Or 3R seul), `deux` (les deux graphiques d'or), `scan` (règle Or 3R jour par jour), `garde` (garde-fou du jour).
- Profils : 1 US100, 2 SP500, 3 or, 4 FTSE, 5 FTSE matin, 6 Or 3R. Dates en secondes UTC.
- Variables : `SPR` spread, `HIST` séances d'historique, `H0` et `H1` heures UTC rejouées, `LOG`, `NOTIF` (alertes), `WEB` (envois à l'application, fichiers lourds), `INV` (ordre des graphiques), `SCEN` et `NIV` (scénarios provoqués), `GARDE`.
- `m1.bin` : temps UTC, open, high, low, close en double ; non versé ici. `ancien.cpp`, `nouveau.cpp` et `banc` sont générés : ne pas les verser.
