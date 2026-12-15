"""List PyJHora's yoga and dosha function names that Kaala's named list maps to (developer probe, not a test).

Run in the cross-check image:  python /work/reference/pyjhora_probe3.py
"""
import contextlib
import inspect
import io

with contextlib.redirect_stdout(io.StringIO()):
    from jhora.horoscope.chart import dosha, raja_yoga, yoga

want = ("ruchaka", "bhadra", "hamsa", "malavya", "maalavya", "sasa", "sasha", "gaja_kesari", "budha_aaditya", "chandra_mangala", "kemadruma",
        "sunaph", "anaph", "dhurud", "durudh", "vesi", "vosi", "vasi", "ubhaya", "adhi_yoga", "amala", "harsha", "sarala", "vimala", "neecha",
        "viparee", "lakshmi", "saraswathi", "dhana_yoga")
for mod in (yoga, raja_yoga, dosha):
    names = [n for n, f in inspect.getmembers(mod, inspect.isfunction) if f.__module__ == mod.__name__ and not n.startswith("_")]
    hits = [n for n in names if (mod is not yoga or any(w in n for w in want)) and "from_jd" not in n]
    print(f"{mod.__name__}: {len(names)} public; matching: {' '.join(hits[:80])}")
