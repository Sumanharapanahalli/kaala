"""Reference Jaimini data from PyJHora, used as a black box, for test/vedic_check.js.

Run in the cross-check image (reference/crosscheck.Dockerfile), repo at /work:
  python /work/reference/pyjhora_jaimini.py > /work/test/ref_jaimini.json
rows: 1000 random charts, each [sidereal longitudes of L, Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu],
      [chara karakas, 8-karaka scheme, planet ids 0 Sun .. 7 Rahu], [bhava arudhas A1..A12, signs 0-11].
"""
import contextlib
import io
import json
import random
import sys

with contextlib.redirect_stdout(io.StringIO()):
    from jhora.horoscope.chart import arudhas, house

rng = random.Random(7)
rows = []
for _ in range(1000):
    lons = [round(rng.uniform(0, 360), 4) for _ in range(9)]  # L, Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu
    lons.append(round((lons[8] + 180) % 360, 4))  # Ketu
    pp = [["L", (int(lons[0] // 30), lons[0] % 30)]] + [[p, (int(lons[p + 1] // 30), lons[p + 1] % 30)] for p in range(9)]
    with contextlib.redirect_stdout(io.StringIO()):
        rows.append([lons, list(house.chara_karakas(pp)), list(arudhas.bhava_arudhas_from_planet_positions(pp))])
json.dump({"source": "PyJHora house.chara_karakas, arudhas.bhava_arudhas_from_planet_positions (black box)", "rows": rows}, sys.stdout, separators=(",", ":"))
