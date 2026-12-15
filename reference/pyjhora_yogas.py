"""Reference yogas and doshas from PyJHora, used as a black box, for test/vedic_check.js.

Run in the cross-check image (reference/crosscheck.Dockerfile), repo at /work:
  python /work/reference/pyjhora_yogas.py > /work/test/ref_yogas.json
1000 random charts. Each row: [sidereal longitudes of L, Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu], [results in NAMES order].
Manglik is the raw rule (houses 1, 2, 4, 7, 8, 12, no exceptions) from the lagna, the Moon and Venus.
"""
import contextlib
import io
import json
import random
import sys

with contextlib.redirect_stdout(io.StringIO()):
    from jhora import utils
    from jhora.horoscope.chart import dosha, yoga

YOGAS = ["ruchaka", "bhadra", "hamsa", "maalavya", "sasa", "gaja_kesari", "budha_aaditya", "chandra_mangala", "kemadruma", "harsha", "sarala", "vimala"]
first = lambda r: bool(r[0] if isinstance(r, (list, tuple)) else r)  # noqa: E731
rng = random.Random(5)
rows = []
for _ in range(1000):
    lons = [round(rng.uniform(0, 360), 4) for _ in range(9)]  # L, Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu
    lons.append(round((lons[8] + 180) % 360, 4))  # Ketu
    pp = [["L", (int(lons[0] // 30), lons[0] % 30)]] + [[p, (int(lons[p + 1] // 30), lons[p + 1] % 30)] for p in range(9)]
    out = []
    with contextlib.redirect_stdout(io.StringIO()):
        out += [bool(getattr(yoga, f"{y}_yoga_from_planet_positions")(pp)) for y in YOGAS]
        for ref in ("L", 1, 5):  # Manglik from the lagna, the Moon and Venus
            out.append(first(dosha.manglik(pp, manglik_reference_planet=ref, include_lagna_house=True, include_2nd_house=True, apply_exceptions=False)))
        out.append(first(dosha.kala_sarpa(utils.get_house_planet_list_from_planet_positions(pp))))
        out.append(first(dosha.guru_chandala_dosha(pp)))
        out.append(first(dosha.shrapit(pp)))
        pd = dosha.pitru_dosha(pp)
        out += [first(pd), sorted(pd[1]) if isinstance(pd, (list, tuple)) and len(pd) > 1 else []]
    rows.append([lons, out])
names = YOGAS + ["manglik_lagna", "manglik_moon", "manglik_venus", "kala_sarpa", "guru_chandala", "shrapit", "pitru", "pitru_reasons"]
json.dump({"source": "PyJHora yoga and dosha modules (black box)", "names": names, "rows": rows}, sys.stdout, separators=(",", ":"))
