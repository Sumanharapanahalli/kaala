# Python reference (test oracle)

This is the Python pipeline the app was ported from. It computes with Swiss Ephemeris through stellium and pyswisseph, and it exists to produce and check the data in `test/ref_*.json`. The app does not use it at run time.

| File | Does |
|---|---|
| `engine.py` | Birth chart and day factors for a date range: positions, dashas, horas, Rahu Kalam, transits, contacts, CSV/JSON output (`--birth`, `--birth-lat`, `--birth-lon`, `--start`, `--days`, `--lat`, `--lon`, `--tz`, `--out-dir`, `--node mean\|true`) |
| `dayplan.py` | Scores one `engine.py` run into slots and areas, the same rules as `src/engine.js`. It still contains unused rating and calendar hooks from an earlier version. |
| `ref_dayplans.py`, `ref_positions.py`, `swiss_dasha.py`, `swiss_panchanga.py` | Write `test/ref_days.json`, `ref_positions.json`, `ref_dasha.json` and `ref_panchanga.json` for the fictional sample chart |
| `test_engine.py` | Self-checks of the rule tables (BPHS Ashtakavarga totals, functional natures) |
| `xalen_refs.mjs` | Writes `test/ref_vargas.json` from XALEN Ephemeris, used as a black box: Node, with the pinned `@xalen/wasm@0.7.0` unpacked locally; the steps are in the file |
| `pyjhora_koota.py` | Writes `test/ref_koota.json`: PyJHora's North Indian Ashta Koota for every pada pair, used as a black box; run in the cross-check image |
| `pyjhora_yogas.py` | Writes `test/ref_yogas.json`: PyJHora's yogas and doshas for 1,000 random charts (longitudes kept), used as a black box; run in the cross-check image |
| `pyjhora_jaimini.py` | Writes `test/ref_jaimini.json`: PyJHora's chara karakas and arudha padas for 1,000 random charts, used as a black box; run in the cross-check image |
| `pyjhora_varsha.py` | Writes `test/ref_varsha.json`: PyJHora's annual charts (return moment, year lagna, Muntha, year lord) for the sample chart's ages 1–60, used as a black box; run in the cross-check image |
| `pyjhora_muhurta.py` | Writes `test/ref_muhurta.json`: PyJHora's Choghadiya, Brahma muhurta and Disha Shool on 32 days in Chennai and London, used as a black box; run in the cross-check image |
| `pyjhora_degrees.py` | Writes `test/ref_degrees.json`: PyJHora's Pushkara navamsa and bhaga and Mrityu bhaga for 1,000 random charts, used as a black box; run in the cross-check image |
| `pyjhora_mrityu_cells.py` | Checks each of the 84 Mrityu bhaga cells (Sun to Saturn) with PyJHora by placing the planet on it; prints any cell not confirmed |
| `pyjhora_dashas.py` | Writes `test/ref_dashas.json`: PyJHora's Yogini and Ashtottari maha and antar periods for ten fictional births, used as a black box; run in the cross-check image |
| `pyjhora_probe.py` … `pyjhora_probe8.py` | List what PyJHora offers and how its functions are called, for the Chart-page batches; run in the cross-check image |
| `crosscheck.py` | An independent check of `engine.py`'s birth chart against PyJHora (Lahiri, mean node), in its own image (`crosscheck.Dockerfile`) |

## Run

From the repo root:

```
docker build -t kaala-reference reference
docker run --rm -v "$PWD":/work kaala-reference python /work/reference/ref_dayplans.py /work/test/ref_days.json
docker run --rm -v "$PWD":/work -w /work/reference kaala-reference python test_engine.py
```

The other generators are listed in `docs/TESTING.md`. Swiss Ephemeris data files are set up by stellium inside the image.

## Licences

The scripts are MIT, like the rest of the repo. stellium (AGPL-3.0-or-later) and pyswisseph / Swiss Ephemeris (AGPL-3.0 or the professional licence) are installed by the Dockerfile and are not included here. See `THIRD_PARTY_NOTICES.md`; distributing a built image means following the AGPL.
