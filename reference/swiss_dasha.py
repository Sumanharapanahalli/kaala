"""Exact Vimshottari boundaries from the Python reference (Swiss Ephemeris), for test/timing_check.js.

Run in the reference container (see reference/README.md), repo mounted at /work:
  python /work/reference/swiss_dasha.py > /work/test/ref_dasha.json
Prints the maha starts and the five-level chain at a few instants, in Unix milliseconds, plus how far every
boundary moves per minute of birth-time error. The chart is the fictional sample used by all tests.
"""
import json
import sys
from datetime import datetime

sys.path.insert(0, "/work/reference")
import engine as E  # noqa: E402
import swisseph as swe  # noqa: E402

BIRTH, LAT, LON = "1990-06-15T09:30:00+05:30", 13.0827, 80.2707  # fictional sample (Chennai)
INSTANTS = ["2026-12-13T12:00:00+00:00", "2027-04-27T06:00:00+00:00", "2031-02-01T00:00:00+00:00"]


def ms(jd):
    return round((jd - 2440587.5) * 86400000)


E.initialize_ephemeris()
swe.set_sid_mode(swe.SIDM_LAHIRI)
birth_jd = E.jd_of(datetime.fromisoformat(BIRTH))
moon = E.pos(birth_jd, "Moon")[0]
mahas = E.mahadashas(moon, birth_jd)
moon1 = E.pos(birth_jd + 1 / 1440, "Moon")[0]
shift_days = -(moon1 - moon) / E.NAK * E.DASHA_YEARS[E.DASHA_ORDER[E.nak(moon) % 9]] * E.YEAR_DAYS
chains = {}
for t in INSTANTS:
    jd = E.jd_of(datetime.fromisoformat(t))
    chains[t] = [[p[0], ms(p[1]), ms(p[2])] for p in E.dasha_at(mahas, jd)]
json.dump({"birth": BIRTH, "lat": LAT, "lon": LON, "moon": moon, "mahas": [[m[0], ms(m[1]), ms(m[2])] for m in mahas],
           "chains": chains, "shift_days_per_birth_minute": shift_days}, sys.stdout, indent=1)
