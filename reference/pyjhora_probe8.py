"""Call shapes and a sample of PyJHora's Yogini and Ashtottari dashas (developer probe, not a test). Fictional sample chart.

Run in the cross-check image:  python /work/reference/pyjhora_probe8.py
"""
import contextlib
import inspect
import io

with contextlib.redirect_stdout(io.StringIO()):
    from jhora import utils
    from jhora.horoscope.dhasa.graha import ashtottari, yogini
    from jhora.panchanga import drik

drik.set_ayanamsa_mode("LAHIRI")
place = drik.Place("sample", 13.0827, 80.2707, 5.5)
dob, tob = drik.Date(1990, 6, 15), (9, 30, 0)
jd = utils.julian_day_number(dob, tob)
for mod in (yogini, ashtottari):
    f = mod.get_dhasa_antardhasa
    print(f"{mod.__name__}.get_dhasa_antardhasa{inspect.signature(f)}\n   {(inspect.getdoc(f) or '')[:900]}")
    with contextlib.redirect_stdout(io.StringIO()):
        try:
            r = f(jd, place)
        except Exception as e:  # noqa: BLE001
            r = f"error {type(e).__name__}: {e}"
    print("  ->", repr(r)[:700])
print("ashtottari.applicability_check", inspect.signature(ashtottari.applicability_check), (inspect.getdoc(ashtottari.applicability_check) or "")[:300])
