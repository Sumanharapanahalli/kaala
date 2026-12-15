"""Docs and sample results of PyJHora's Tajaka (annual chart) functions (developer probe, not a test).

Run in the cross-check image:  python /work/reference/pyjhora_probe6.py
Uses the fictional sample chart of test/sample.js.
"""
import contextlib
import inspect
import io

with contextlib.redirect_stdout(io.StringIO()):
    from jhora import utils
    from jhora.horoscope.transit import tajaka
    from jhora.panchanga import drik

for n in ("annual_chart", "annual_chart_approximate", "lord_of_the_year", "muntha_house"):
    print(f"{n}{inspect.signature(getattr(tajaka, n))}\n   {inspect.getdoc(getattr(tajaka, n))}")
for n in ("next_solar_date", "julian_day_number"):
    f = getattr(drik, n, None) or getattr(utils, n, None)
    if f:
        print(f"{n}{inspect.signature(f)}\n   {inspect.getdoc(f)}")
place = drik.Place("sample", 13.0827, 80.2707, 5.5)
with contextlib.redirect_stdout(io.StringIO()):
    try:
        out = repr(tajaka.annual_chart_approximate((1990, 6, 15), (9, 30, 0), place, years=1))
    except Exception as e:  # noqa: BLE001
        out = f"error {type(e).__name__}: {e}"
print("annual_chart_approximate ->", out[:400])
