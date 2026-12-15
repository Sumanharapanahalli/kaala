"""Show the call shapes of PyJHora's Ashtakoota and divisional-chart helpers (developer probe, not a test).

Run in the cross-check image:  python /work/reference/pyjhora_probe2.py
"""
import inspect

from jhora import const, utils
from jhora.horoscope.chart import charts
from jhora.horoscope.match.compatibility import Ashtakoota

print("Ashtakoota.__init__", inspect.signature(Ashtakoota.__init__))
print("Ashtakoota methods", [m for m, _ in inspect.getmembers(Ashtakoota, inspect.isfunction) if not m.startswith("__")])
print("varga methods", {k: v for k, v in vars(const).items() if "varga" in k.lower() and isinstance(v, (dict, list))} if hasattr(const, "__dict__") else "")
utils.set_language("en")
a = Ashtakoota(1, 2, 14, 3)  # Ashwini pada 2 (boy), Chitra pada 3 (girl), 1-based
for m in ("varna_porutham", "vasiya_porutham", "tara_porutham", "yoni_porutham", "raasi_adhipathi_porutham", "gana_porutham", "raasi_porutham", "naadi_porutham", "compatibility_score"):
    f = getattr(a, m, None)
    print(m, "->", (f() if callable(f) else "missing"))
