"""List what the installed PyJHora offers for the features Kaala ports (developer probe, not a test).

Run in the cross-check image:  python /work/reference/pyjhora_probe.py
"""
import importlib
import inspect
import pkgutil

import jhora

mods = sorted(m.name for m in pkgutil.walk_packages(jhora.__path__, "jhora."))
want = ("match", "compat", "chart", "strength", "yoga", "dosha", "kp", "jaimini", "tajaka", "eclipse", "drik", "arudha", "karaka")
print("modules:", [m for m in mods if any(w in m for w in want)])
for name, fn in (("jhora.horoscope.chart.charts", "divisional_chart"), ("jhora.horoscope.match.compatibility", None),
                 ("jhora.panchanga.drik", "next_solar_eclipse"), ("jhora.panchanga.drik", "next_lunar_eclipse")):
    try:
        m = importlib.import_module(name)
    except Exception as e:  # noqa: BLE001
        print(name, "not importable:", type(e).__name__)
        continue
    if fn:
        f = getattr(m, fn, None)
        print(f"{name}.{fn}:", inspect.signature(f) if f else "missing")
    else:
        print(name, "classes:", [c for c, _ in inspect.getmembers(m, inspect.isclass) if c[0].isupper()][:10])
        print(name, "functions:", [c for c, _ in inspect.getmembers(m, inspect.isfunction)][:25])
