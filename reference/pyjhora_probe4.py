"""Call shapes and one sample result of the PyJHora yoga and dosha functions Kaala is checked against (developer probe).

Run in the cross-check image:  python /work/reference/pyjhora_probe4.py
"""
import contextlib
import inspect
import io

with contextlib.redirect_stdout(io.StringIO()):
    from jhora.horoscope.chart import dosha, raja_yoga, yoga

# planet_positions: [[planet, (sign 0-11, degree in sign)], ...], lagna 'L' first; 0 Sun ... 6 Saturn, 7 Rahu, 8 Ketu
pp = [['L', (0, 10.0)], [0, (3, 15.0)], [1, (6, 2.0)], [2, (9, 28.0)], [3, (3, 20.0)], [4, (0, 5.0)], [5, (4, 12.0)], [6, (10, 1.0)], [7, (2, 9.0)], [8, (8, 9.0)]]
for mod, names in ((yoga, ["gaja_kesari_yoga_from_planet_positions", "kemadruma_yoga_from_planet_positions", "ruchaka_yoga_from_planet_positions"]),
                   (raja_yoga, ["dharma_karmadhipati_raja_yoga_from_planet_positions", "vipareetha_raja_yoga_from_planet_positions", "neecha_bhanga_raja_yoga_from_planet_positions"]),
                   (dosha, ["manglik", "kala_sarpa", "guru_chandala_dosha", "pitru_dosha", "shrapit"])):
    for n in names:
        f = getattr(mod, n)
        print(n, inspect.signature(f))
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                r = f(pp)
            print("   ->", repr(r)[:200])
        except Exception as e:  # noqa: BLE001
            print("   -> needs other arguments:", type(e).__name__, str(e)[:120])
