"""Inline src/ and vendor/ into single-file pages.

  dist/kaala.html           the shareable app: no one's details; opens on the set-up form (committed)
  dist/kaala-personal.html  built only when personal.json exists: opens with your details (git-ignored; never share)

Run with the repo at /work in any Python 3 container:  python /work/tools/build.py
  --check   build in memory and exit 1 if the committed dist/kaala.html is stale (nothing is written)
personal.json is git-ignored and has the keys of personal.example.json.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, VENDOR, DIST = ROOT / "src", ROOT / "vendor", ROOT / "dist"
PERSONAL = ROOT / "personal.json"


def notices():
    """The licences travel inside the single file (in <head>, so copies saved from the app keep them)."""
    text = ("Kaala: " + (ROOT / "LICENSE").read_text() + "\n"
            + "Fonts: Tiro Devanagari Sanskrit (subsets), https://github.com/TiroTypeworks/Indigo\n"
            + (VENDOR / "font" / "OFL.txt").read_text() + "\n"
            + "astronomy-engine: MIT License, Copyright (c) 2019-2023 Don Cross; full text in the header of the astronomy script below.\n")
    assert "-->" not in text
    return f"<!--\n{text}-->"


def font(name):
    return "data:font/woff2;base64," + base64.b64encode((VENDOR / "font" / name).read_bytes()).decode()


def script(text):
    assert "</script" not in text.lower(), "a script would close the tag early"
    return text


def build(defaults):
    css = (SRC / "style.css").read_text()
    css = css.replace("__FONT_LATIN__", font("tiro-3.woff2")).replace("__FONT_DEVA__", font("tiro-deva-mantras.woff2"))
    page = (SRC / "index.html").read_text()
    parts = {
        "__NOTICES__": notices(),
        "__CSS__": css,
        "__ASTRONOMY__": script((VENDOR / "astronomy.browser.min.js").read_text()),
        "__CITIES__": script((SRC / "cities.js").read_text()),
        "__DEFAULTS__": (f"globalThis.KAALA_DEFAULTS = {json.dumps(defaults)};\n" if defaults else "")
                        + f"globalThis.KAALA_STORE = 'kaala.{'personal' if defaults else 'public'}.v1';",
        "__ENGINE__": script((SRC / "engine.js").read_text()),
        "__VEDIC__": script((SRC / "vedic.js").read_text()),
        "__UI__": script((SRC / "ui.js").read_text()),
    }
    for key, value in parts.items():
        assert page.count(key) == 1, key
        page = page.replace(key, value)
    return page


if "--check" in sys.argv:
    current = (DIST / "kaala.html").read_text() if (DIST / "kaala.html").exists() else ""
    fresh = build(None) == current
    print("dist/kaala.html is current" if fresh else "FAIL: dist/kaala.html is stale; run tools/build.py")
    sys.exit(0 if fresh else 1)

DIST.mkdir(exist_ok=True)
personal = json.loads(PERSONAL.read_text()) if PERSONAL.exists() else None
for name, defaults in [("kaala.html", None)] + ([("kaala-personal.html", personal)] if personal else []):
    html = build(defaults)
    (DIST / name).write_text(html)
    print(f"{name}: {len(html.encode()) / 1024:.0f} KB")
shared = (DIST / "kaala.html").read_text()
assert 'KAALA_DEFAULTS = {"' not in shared, "the shareable build must not carry anyone's details"
assert shared.count("Permission is hereby granted") >= 2 and "SIL OPEN FONT LICENSE Version 1.1" in shared, "licences must be inside the file"
if personal:
    assert personal["birth"] not in shared, "the shareable build must not carry your birth time"
