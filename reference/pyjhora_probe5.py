"""Call shapes of PyJHora's Jaimini functions: chara karakas, arudhas, rashi drishti (developer probe, not a test).

Run in the cross-check image:  python /work/reference/pyjhora_probe5.py
"""
import contextlib
import inspect
import io

with contextlib.redirect_stdout(io.StringIO()):
    from jhora.horoscope.chart import arudhas, house

for mod, words in ((house, ("karaka", "drishti", "aspect")), (arudhas, ("",))):
    for n, f in inspect.getmembers(mod, inspect.isfunction):
        if f.__module__ == mod.__name__ and not n.startswith("_") and any(w in n for w in words):
            print(f"{mod.__name__}.{n}{inspect.signature(f)}")
pp = [['L', (0, 10.0)], [0, (3, 15.0)], [1, (6, 2.0)], [2, (9, 28.0)], [3, (3, 20.0)], [4, (0, 5.0)], [5, (4, 12.0)], [6, (10, 1.0)], [7, (2, 9.0)], [8, (8, 9.0)]]
with contextlib.redirect_stdout(io.StringIO()):
    out = {"chara_karakas": house.chara_karakas(pp), "bhava_arudhas": arudhas.bhava_arudhas_from_planet_positions(pp)}
for k, v in out.items():
    print(k, "->", v)
