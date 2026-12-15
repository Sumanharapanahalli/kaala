"""PyJHora's day-frame functions: Choghadiya, Brahma muhurta, Disha Shool (developer probe, not a test).

Run in the cross-check image:  python /work/reference/pyjhora_probe7.py
"""
import contextlib
import inspect
import io

with contextlib.redirect_stdout(io.StringIO()):
    from jhora import utils
    from jhora.panchanga import drik

names = ["gauri_choghadiya", "durmuhurtam", "brahma_muhurtha", "disha_shool", "panchaka_rahitha"]  # wrapped, so not inspect.isfunction
place = drik.Place("sample", 13.0827, 80.2707, 5.5)
jd = utils.julian_day_number((2026, 12, 13), (10, 0, 0))  # a Sunday
for n in names:
    with contextlib.redirect_stdout(io.StringIO()):
        try:
            r = repr(getattr(drik, n)(jd, place))
        except Exception as e:  # noqa: BLE001
            r = f"error {type(e).__name__}: {e}"
    print(n, "->", r[:600])
