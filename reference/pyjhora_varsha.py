"""Reference Varshaphala data from PyJHora, used as a black box, for test/vedic_check.js.

Run in the cross-check image (reference/crosscheck.Dockerfile), repo at /work:
  python /work/reference/pyjhora_varsha.py > /work/test/ref_varsha.json
The fictional sample chart of test/sample.js (Lahiri). For ages 1..60: [age, return date and time (local, +05:30), annual lagna sign,
Muntha as PyJHora's muntha_house(natal lagna sign, completed years), lord of the year (0 Sun .. 6 Saturn; null where PyJHora fails)].
PyJHora's annual_chart counts years from 1 = birth year, so age N is years=N+1.
"""
import contextlib
import io
import json
import sys

with contextlib.redirect_stdout(io.StringIO()):
    from jhora import utils
    from jhora.horoscope.chart import charts
    from jhora.horoscope.transit import tajaka
    from jhora.panchanga import drik

drik.set_ayanamsa_mode("LAHIRI")
place = drik.Place("sample", 13.0827, 80.2707, 5.5)
jd = utils.julian_day_number((1990, 6, 15), (9, 30, 0))
rows = []
with contextlib.redirect_stdout(io.StringIO()):
    natal_lagna = charts.rasi_chart(jd, place)[0][1][0]
    for age in range(1, 61):
        positions, (ymd, hms) = tajaka.annual_chart(jd, place, years=age + 1)
        try:
            lord = tajaka.lord_of_the_year(jd, place, age + 1)
        except KeyError:  # PyJHora fails when a node is among its candidates; recorded as unknown
            lord = None
        rows.append([age, f"{ymd[0]:04d}-{ymd[1]:02d}-{ymd[2]:02d} {hms}", positions[0][1][0], tajaka.muntha_house(natal_lagna, age), lord])
json.dump({"source": "PyJHora tajaka.annual_chart, muntha_house, lord_of_the_year (black box)", "natalLagna": natal_lagna, "rows": rows},
          sys.stdout, separators=(",", ":"))
