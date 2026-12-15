"""Reference sensitive degrees from PyJHora, used as a black box, for test/vedic_check.js: Pushkara navamsa and bhaga, Mrityu bhaga.

Run in the cross-check image (reference/crosscheck.Dockerfile), repo at /work:
  python /work/reference/pyjhora_degrees.py > /work/test/ref_degrees.json
1000 random charts. Each row: [sidereal longitudes of L, Sun .. Ketu], PyJHora's raw answers (as returned, made JSON-safe).
"""
import contextlib
import io
import json
import random
import sys

with contextlib.redirect_stdout(io.StringIO()):
    from jhora.horoscope.chart import charts
    from jhora.panchanga import drik

place = drik.Place("sample", 13.0827, 80.2707, 5.5)
rng = random.Random(11)
rows = []
for _ in range(1000):
    lons = [round(rng.uniform(0, 360), 4) for _ in range(9)]
    lons.append(round((lons[8] + 180) % 360, 4))
    pp = [["L", (int(lons[0] // 30), lons[0] % 30)]] + [[p, (int(lons[p + 1] // 30), lons[p + 1] % 30)] for p in range(9)]
    with contextlib.redirect_stdout(io.StringIO()):
        push = charts.planets_in_pushkara_navamsa_bhaga(pp)
        mrit = charts.planets_in_mrityu_bhaga(drik.Date(1990, 6, 15), (9, 30, 0), place, pp)
    rows.append([lons, json.loads(json.dumps(push, default=str)), json.loads(json.dumps(mrit, default=str))])
json.dump({"source": "PyJHora charts.planets_in_pushkara_navamsa_bhaga, planets_in_mrityu_bhaga (black box)", "rows": rows}, sys.stdout, separators=(",", ":"))
