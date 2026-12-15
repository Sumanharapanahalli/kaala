"""Check every cell of Kaala's Mrityu bhaga table (Sun to Saturn, 7 x 12) with PyJHora, used as a black box.

Run in the cross-check image:  python /work/reference/pyjhora_mrityu_cells.py
For each planet and sign, a chart puts that planet 0.05 degrees past Kaala's table degree; PyJHora must report the planet there.
Prints the cells PyJHora does not confirm (an empty list means all 84 agree).
"""
import contextlib
import io

with contextlib.redirect_stdout(io.StringIO()):
    from jhora.horoscope.chart import charts
    from jhora.panchanga import drik

KAALA = {0: [20, 9, 12, 6, 8, 24, 16, 17, 22, 2, 3, 23], 1: [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12], 2: [19, 28, 25, 23, 29, 28, 14, 21, 2, 15, 11, 6],
         3: [15, 14, 13, 12, 8, 18, 20, 10, 21, 22, 7, 5], 4: [19, 29, 12, 27, 6, 4, 13, 10, 17, 11, 15, 28], 5: [28, 15, 11, 17, 10, 13, 4, 6, 27, 12, 29, 19],
         6: [10, 4, 7, 9, 12, 16, 3, 18, 28, 14, 13, 15]}  # copied from src/vedic.js MRITYU (Sun..Saturn)
place = drik.Place("sample", 13.0827, 80.2707, 5.5)
missing = []
for p, row in KAALA.items():
    for s, deg in enumerate(row):
        pp = [["L", (0, 0.5)]] + [[q, ((s + 6) % 12, 1.5)] for q in range(9)]
        pp[p + 1] = [p, (s, min(deg + 0.05, 29.99))]
        with contextlib.redirect_stdout(io.StringIO()):
            found = charts.planets_in_mrityu_bhaga(drik.Date(1990, 6, 15), (9, 30, 0), place, pp)
        if not any(f[0] == p for f in found):
            missing.append((p, s, deg))
print("cells PyJHora does not confirm (planet 0=Sun, sign 0=Aries, degree):", missing)
