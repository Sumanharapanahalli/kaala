"""Tithi, karana and yoga changes from Swiss Ephemeris (Lahiri), for test/timing_check.js.

Run in the reference container (see reference/README.md), repo mounted at /work:
  python /work/reference/swiss_panchanga.py > /work/test/ref_panchanga.json
New Delhi local days (Asia/Kolkata), so no personal data is involved.
"""
import json
import sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

sys.path.insert(0, "/work/reference")
import engine as E  # noqa: E402
import swisseph as swe  # noqa: E402

DATES = ["2026-12-20", "2027-01-15", "2027-03-01", "2027-06-21"]
TZ = ZoneInfo("Asia/Kolkata")


def ms(jd):
    return round((jd - 2440587.5) * 86400000)


def limbs(jd):
    mo, su = E.pos(jd, "Moon")[0], E.pos(jd, "Sun")[0]
    e = (mo - su) % 360
    return [int(e // 12) % 30, int(e // 6) % 60, int(((mo + su) % 360) // (360 / 27)) % 27]


E.initialize_ephemeris()
swe.set_sid_mode(swe.SIDM_LAHIRI)
out = {}
for d in DATES:
    t0 = E.jd_of(datetime.fromisoformat(d).replace(tzinfo=TZ))
    t1 = E.jd_of((datetime.fromisoformat(d) + timedelta(days=1)).replace(tzinfo=TZ))
    changes, cur, p = [[], [], []], limbs(t0), t0
    while p < t1:
        t = min(p + 1 / 24, t1)
        k = limbs(t)
        for j in range(3):
            if k[j] != cur[j]:
                lo, hi = p, t
                while (hi - lo) * 86400 > 1:
                    c = (lo + hi) / 2
                    if limbs(c)[j] == cur[j]:
                        lo = c
                    else:
                        hi = c
                changes[j].append([ms(hi), k[j]])
                cur[j] = k[j]
        p = t
    out[d] = {"start": ms(t0), "end": ms(t1), "first": limbs(t0), "tithi": changes[0], "karana": changes[1], "yoga": changes[2]}
json.dump(out, sys.stdout, indent=1)
