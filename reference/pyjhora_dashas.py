"""Reference Yogini and Ashtottari dashas (maha and antar) from PyJHora, used as a black box, for test/vedic_check.js.

Run in the cross-check image (reference/crosscheck.Dockerfile), repo at /work:
  python /work/reference/pyjhora_dashas.py > /work/test/ref_dashas.json
The fictional sample chart plus nine random fictional births in Chennai (+05:30), Lahiri.
Each birth: {birth: ISO local time, yogini: [[lords, start_jd, end_jd]], ashtottari: [...]} with PyJHora's local-time Julian days.
"""
import contextlib
import io
import json
import random
import sys

with contextlib.redirect_stdout(io.StringIO()):
    from jhora.horoscope.dhasa.graha import ashtottari, yogini
    from jhora.panchanga import drik

drik.set_ayanamsa_mode("LAHIRI")
place = drik.Place("chennai", 13.0827, 80.2707, 5.5)
rng = random.Random(13)
births = [(1990, 6, 15, 9, 30)] + [(rng.randint(1950, 2010), rng.randint(1, 12), rng.randint(1, 28), rng.randint(0, 23), rng.randint(0, 59)) for _ in range(9)]
out = []
for y, mo, d, h, mi in births:
    dob, tob = drik.Date(y, mo, d), (h, mi, 0)
    with contextlib.redirect_stdout(io.StringIO()):
        yg = yogini.get_dhasa_antardhasa(dob, tob, place, return_exact_bounds=True)
        ash = ashtottari.get_dhasa_antardhasa(dob, tob, place, return_exact_bounds=True)
    rows = lambda rs: [[[int(x) for x in r[0]], r[1], r[2]] for r in rs]  # noqa: E731
    out.append({"birth": f"{y:04d}-{mo:02d}-{d:02d}T{h:02d}:{mi:02d}:00+05:30", "yogini": rows(yg), "ashtottari": rows(ash)})
json.dump({"source": "PyJHora dhasa.graha.yogini / ashtottari get_dhasa_antardhasa, exact bounds (black box)", "births": out}, sys.stdout, separators=(",", ":"))
