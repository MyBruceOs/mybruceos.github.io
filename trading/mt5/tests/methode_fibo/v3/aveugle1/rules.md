# Liquidity-first gold method: frozen rules (written before any P&L)
Input to the backtest program, all parameters fixed. Tuned only on counts and on charts that stop at the fill bar.
Clock Paris. Buys described; sells are the mirror. HTF bars usable only when the next bucket opens. H1 clock hours, H4 Paris 0/4/8/12/16/20, D1 Paris days.
1. Trend: per timeframe (D1 k=2, H4 k=2, H1 k=3 fractals on CLOSES, not wicks) up when a close exceeds the last confirmed swing close high, down when below the last swing close low, else persists. Trade only in the direction of the majority of the three (sum of -1/0/+1 not 0).
2. Zones: H4 (30 days) and H1 (10 days) wick swing: from the wick extreme to the candle body, width clamped 0.1-0.5 ATR14 of the timeframe. Swing low not closed through = demand (setup A/C, code 1); swing high closed through = broken level acting as support (setup B, code 2); a level closed back through is dead. Main H1/H4 trendline (code 3): last two rising wick lows, no close beneath since; within 0.25 ATR H1.
3. Liquidity (must be intact: never traded through since it appeared): accumulation low (longest 8-24 M5 bar window, height <= 0.6 ATR H1, two separated touches in the outer 20 % of each side; 8 h life), Asia/London/NY session low (0-8, 8-14, 14-22; 3 days), previous day low (5 days), H1 swing low (10 days), H4 swing low (30 days).
4. Sweep: M1 low trades below such a level. The extreme since the sweep must be at/near a zone (at most 0.25 ATR H1 above the zone top, at most 0.5 ATR H1 below its bottom) or the main trendline.
5. Trigger within 60 min of the extreme: the last two confirmed M1 swing highs (k=3) before the extreme are falling (micro-trend at least 10 min; its micro-trendline is then necessarily broken); an M1 candle CLOSES above the last one by > 0.1 ATR30 M1 with a body >= 50 % of range, and above the swept level. Impulse extreme-to-high >= 3 ATR30 M1.
6. Big Fibonacci (H4 zigzag, 3 ATR reversal, including the running leg): close not above 75 % of the range for a buy (not below 25 % for a sell).
7. Refused if an intact session / previous day / H1 / H4 low lies within 0.30 ATR H1 below the extreme (it could still be taken).
8. Entry: limit at 50 % between the extreme (0 %) and the running high since (known at the previous minute), for 60 min. Stop 0.50 $ behind 0 %. Risk 1.50 $ minimum, 1.25 ATR H1 maximum.
9. CHoCH and fill 08:00-20:00 Paris; no CPI / NFP / Fed day; flat 22:00; one position at a time.
10. PRIMARY EXIT: nearest intact liquidity (session, previous day, H1, H4) between 3R and 4R, otherwise 4R.
Secondary exits on the same setups: 161.8 %, 261.8 % of the CHoCH leg, 3R, 4R, nearest intact liquidity >= 3R uncapped (4R if none).
Costs 0.35 $ round trip; stop first; no target in the fill minute; gap through the stop at the open. Period 2024-01-01 to 2026-11-27.
Interval: week block bootstrap, 10000 draws. Baseline: same direction, clock hour, stop size and target distance, random day within +-8 weeks (no news day), 400 draws.
Pre-P&L count changes: premium limit 0.618 -> 0.75 and max risk 0.75 -> 1.25 ATR H1 (1.15 -> 1.8 setups a week).
