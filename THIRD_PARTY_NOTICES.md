# Third-party notices

Kaala's own code is under the MIT License (`LICENSE`). Here is what it includes or uses from others. The single file `dist/kaala.html` carries all three licence texts that apply to it, inside its `<head>`.

## Shipped inside the app (`dist/kaala.html`)

All of it is permissive.

| Component | Version | Licence | Where | Notice |
|---|---|---|---|---|
| [astronomy-engine](https://github.com/cosinekitty/astronomy) | 2.1.19 | MIT | `vendor/astronomy.browser.min.js` (inlined), `vendor/astronomy.js` (tests) | Copyright (c) 2019-2023 Don Cross. The full MIT text is in the header of `vendor/astronomy.js`. |
| [Tiro Devanagari Sanskrit](https://github.com/TiroTypeworks/Indigo) | via Google Fonts | SIL Open Font License 1.1 | `vendor/font/*.woff2` (subset, inlined as base64) | Copyright 2020 The Indigo Project Authors. The full licence is in `vendor/font/OFL.txt`. Its copyright line declares no Reserved Font Name, so the subset may keep the font's name (OFL §3). |

## Used only by the reference tools (`reference/`), not included in this repo

The Python reference generates the test data in `test/ref_*.json` and checks the app's astronomy. Its Dockerfiles install these packages at build time. None of their code or ephemeris files is in this repo.

| Package | Licence | Used for |
|---|---|---|
| [stellium](https://github.com/katelouie/stellium) 0.22.0 | AGPL-3.0-or-later | ephemeris set-up, sunrise and planetary hours in `reference/engine.py` |
| [pyswisseph](https://astrorigin.com/pyswisseph) 2.10.3.2 / [Swiss Ephemeris](https://www.astro.com/swisseph/) | AGPL-3.0 or the Swiss Ephemeris Professional Licence | planet positions in `reference/*.py` |
| [PyJHora](https://github.com/naturalstupid/PyJHora) 5.0.6 | AGPL-3.0 | the independent cross-check `reference/crosscheck.py` |
| [icalendar](https://github.com/collective/icalendar) 7.3.3 | BSD-2-Clause | calendar export in `reference/dayplan.py` |
| [XALEN Ephemeris](https://github.com/vedika-io/xalen-ephemeris) `@xalen/wasm` 0.7.0 | Apache-2.0 | a black-box oracle for the divisional charts (`reference/xalen_refs.mjs`). Only its output is in `test/ref_vargas.json`; none of its code is in this repo. |

Kaala's reference scripts are MIT like the rest of the repo. Running them combines them with AGPL software. If you distribute that combination, for example as a built container image, or offer it as a network service, follow the AGPL. The JSON data in `test/` is output computed with these tools; it contains none of their code.
