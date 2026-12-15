"""Reference Choghadiya, Brahma muhurta and Disha Shool from PyJHora, used as a black box, for test/vedic_check.js.

Run in the cross-check image (reference/crosscheck.Dockerfile), repo at /work:
  python /work/reference/pyjhora_muhurta.py > /work/test/ref_muhurta.json
Chennai (the sample place) on the 1st and 15th of each month of 2026, and London on winter dates (no summer time).
Each row: [place key, date, gauri_choghadiya [[index, start, end] x 16, local hh:mm:ss], brahma_muhurtha [start, end] local hours, disha_shool index].
"""
import contextlib
import io
import json
import sys

with contextlib.redirect_stdout(io.StringIO()):
    from jhora import utils
    from jhora.panchanga import drik

PLACES = {"chennai": drik.Place("chennai", 13.0827, 80.2707, 5.5), "london": drik.Place("london", 51.5074, -0.1278, 0.0)}
DATES = {"chennai": [(2026, m, d) for m in range(1, 13) for d in (1, 15)],
         "london": [(2026, 1, 1), (2026, 1, 15), (2026, 2, 1), (2026, 2, 15), (2026, 11, 1), (2026, 11, 15), (2026, 12, 1), (2026, 12, 15)]}
rows = []
for key, place in PLACES.items():
    for ymd in DATES[key]:
        jd = utils.julian_day_number(ymd, (10, 0, 0))
        with contextlib.redirect_stdout(io.StringIO()):
            chog = [list(c) for c in drik.gauri_choghadiya(jd, place)]
            brahma = list(drik.brahma_muhurtha(jd, place))
            shool = drik.disha_shool(jd, place)
        rows.append([key, "%04d-%02d-%02d" % ymd, chog, brahma, shool])
json.dump({"source": "PyJHora drik.gauri_choghadiya, brahma_muhurtha, disha_shool (black box)", "rows": rows}, sys.stdout, separators=(",", ":"))
