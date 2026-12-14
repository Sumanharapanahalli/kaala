"""Reference positions from the Python engine (Swiss Ephemeris) for checking the JavaScript port.

Run in the reference container (see reference/README.md), repo mounted at /work:
  python /work/reference/ref_positions.py /work/test/ref_positions.json
"""
import json
import random
import sys

import swisseph as swe

sys.path.insert(0, "/work/reference")
import engine as e  # noqa: E402

e.initialize_ephemeris()
swe.set_sid_mode(swe.SIDM_LAHIRI)
TROP = swe.FLG_SWIEPH | swe.FLG_SPEED
PLACES = [("London", 51.5074, -0.1278), ("Chennai", 13.0827, 80.2707), ("New York", 40.7128, -74.0060),
          ("Sydney", -33.8688, 151.2093), ("Reykjavik", 64.1466, -21.9426)]

rng = random.Random(42)
jd0, jd1 = swe.julday(1950, 1, 1, 0), swe.julday(2080, 1, 1, 0)
jds = [swe.julday(1990, 6, 15, 4.0)] + [rng.uniform(jd0, jd1) for _ in range(300)]  # the fictional sample birth, then random
out = []
for jd in jds:
    y, m, d, h = swe.revjul(jd)
    row = {"jd_ut": jd, "sid": {g: e.pos(jd, g)[0] for g in e.GRAHAS},
           "trop": {g: swe.calc_ut(jd, e.SWE_ID[g], TROP)[0][0] for g in e.PLANETS7},
           "mean_node_trop": swe.calc_ut(jd, swe.MEAN_NODE, TROP)[0][0],
           "ayanamsa_ut": swe.get_ayanamsa_ut(jd),
           "asc": [{"place": n, "lat": la, "lon": lo, "sid": e.asc(jd, la, lo)} for n, la, lo in PLACES]}
    out.append(row)
json.dump(out, open(sys.argv[1], "w"))
print(f"{len(out)} samples")
