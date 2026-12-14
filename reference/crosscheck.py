"""Independent cross-check of engine.py's natal output against PyJHora (Lahiri, mean node).

Run in the cross-check container (reference/crosscheck.Dockerfile, repo at /work):
  python /work/reference/crosscheck.py <engine.py --out-dir>/natal.json
"""
import json
import sys

from jhora import utils
from jhora.horoscope.chart import ashtakavarga, charts
from jhora.horoscope.dhasa.graha import vimsottari
from jhora.panchanga import drik

NAMES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
          "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"]

ours = json.load(open(sys.argv[1]))
b = ours["birth"]
dt = b["datetime"]  # e.g. 1990-06-15T09:30:00+05:30
ymd, hms = tuple(int(x) for x in dt[:10].split("-")), tuple(int(x) for x in dt[11:19].split(":"))
tzh = int(dt[19:22]) + (1 if dt[19] == "+" else -1) * int(dt[23:25]) / 60
drik.set_ayanamsa_mode("LAHIRI")
place = drik.Place("birth", b["lat"], b["lon"], tzh)
jd = utils.julian_day_number(ymd, hms)

bad = 0


def compare(what, theirs, mine, tol=None):
    global bad
    ok = abs(theirs - mine) <= tol if tol is not None else theirs == mine
    bad += not ok
    print(f"{'OK ' if ok else 'XX '} {what:<28} pyjhora={theirs!s:<14} engine={mine}")


asc = drik.ascendant(jd, place)
compare("Lagna rashi", RASHIS[asc[0]], ours["points"]["Lagna"]["rashi"])
compare("Lagna degree", round(asc[1], 3), ours["points"]["Lagna"]["degree"], 0.02)
for factor, key in ((1, None), (9, "navamsa")):
    for idx, (rasi, lon) in drik.dhasavarga(jd, place, divisional_chart_factor=factor, set_rahu_ketu_as_true_nodes=False):
        p = ours["points"][NAMES[idx]]
        if key:
            compare(f"{NAMES[idx]} D9", RASHIS[rasi], p[key])
        else:
            compare(f"{NAMES[idx]} rashi", RASHIS[rasi], p["rashi"])
            compare(f"{NAMES[idx]} degree", round(lon, 3), p["degree"], 0.02)

positions = charts.rasi_chart(jd, place)
h2p = utils.get_house_planet_list_from_planet_positions(positions)
# PyJHora's defaults switch on six textual variants of the Moon and Venus tables; with them off its tables
# should be the BPHS ones the engine uses.
variants = dict(moon_benefic_9_from_moon=False, moon_malefic_9_from_mars=False, moon_benefic_2_from_jupiter=False,
                moon_malefic_12_from_jupiter=False, venus_benefic_4_from_mars=False, venus_malefic_5_from_mars=False)
for label, kwargs in (("BPHS tables", variants), ("PyJHora defaults", {})):
    print(f"-- Ashtakavarga vs PyJHora {label}")
    bav, sav, _ = ashtakavarga.get_ashtaka_varga(h2p, **kwargs)
    for i, name in enumerate(NAMES[:7]):
        compare(f"{name} BAV", list(bav[i]), list(ours["ashtakavarga"]["bav_by_rashi"][name].values()))
    compare("SAV", list(sav), list(ours["ashtakavarga"]["sav_by_rashi"].values()))

print("-- Vimshottari (dates differ only by year-length convention if the lengths below differ)")
_, periods = vimsottari.get_dhasa_antardhasa(ymd, hms, place, dhasa_level_index=1, return_exact_bounds=True)
for (lords, s, e, years), m in zip(periods[:6], ours["mahadashas"]):
    lord = NAMES[lords[0]] if isinstance(lords, tuple) else NAMES[lords]
    y, mo, d, _ = utils.jd_to_gregorian(s + tzh / 24)
    compare(f"{lord} mahadasha start", f"{y:04d}-{mo:02d}-{d:02d}", m["start"])
    print(f"    pyjhora length {e - s:.3f} days = {years} years -> {(e - s) / years:.4f} days/year")
print("MISMATCHES:", bad)
