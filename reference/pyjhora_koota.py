"""Reference Ashta Koota (North Indian Guna Milan) scores from PyJHora, used as a black box, for test/vedic_check.js.

Run in the cross-check image (reference/crosscheck.Dockerfile), repo at /work:
  python /work/reference/pyjhora_koota.py > /work/test/ref_koota.json
Every boy and girl nakshatra-pada pair (108 x 108). Each row:
  [boy nak, boy pada, girl nak, girl pada, varna, vashya, tara, yoni, graha maitri, gana, bhakoot, nadi, total]
"""
import contextlib
import io
import json
import sys

with contextlib.redirect_stdout(io.StringIO()):  # PyJHora prints its search path on import
    from jhora import const
    from jhora.horoscope.match.compatibility import Ashtakoota

style = [s for s in const.CHART_STYLE if "NORTH" in s.name.upper()][0]
rows = []
for bn in range(1, 28):
    for bp in range(1, 5):
        for gn in range(1, 28):
            for gp in range(1, 5):
                a = Ashtakoota(bn, bp, gn, gp, method=style)
                v = [a.varna_porutham()[0], a.vasiya_porutham()[0], a.tara_porutham()[0], a.yoni_porutham()[0],
                     a.raasi_adhipathi_porutham()[0], a.gana_porutham()[0], a.raasi_porutham()[0], a.naadi_porutham()[0]]
                rows.append([bn, bp, gn, gp, *[float(x) for x in v], float(sum(v))])
json.dump({"source": f"PyJHora Ashtakoota, method {style.name}", "rows": rows}, sys.stdout, separators=(",", ":"))
