# Testing

Run everything with `docker run --rm -v "$PWD":/app -w /app node:20-slim sh /app/test/run_all.sh`; it ends with `ALL CHECKS PASS`. The tests run with `TZ=Pacific/Kiritimati`, so any use of the device's time zone fails.

| Test | Checks |
|---|---|
| `test/compare.js` | The JS engine against the Python reference (`test/ref_days.json`). It passes when slot boundaries are within 120 s and at least 95% of area scores are within ±5. Every activity is complete and in range; explanations add up exactly, for each slot and for the day; dasha and Moon reasoning cover the day. |
| `test/timing_check.js` | Maha boundaries and the five-level chain against Swiss Ephemeris (`test/ref_dasha.json`), with the gap explained exactly by the natal Moon; the birth-time sensitivity; `dashaChain` equal to the older `dashaAt`; every level tiling its parent; dasha points equal to the dasha terms inside the scores; tithi, karana and yoga changes within 60 s (`test/ref_panchanga.json`) |
| `test/lite_check.js` | Lite day plans equal full ones over 65 days, including both London clock changes and New York; `packDay`/`unpackDay` round trip |
| `test/vedic_check.js` | All 16 divisional charts against XALEN Ephemeris (`test/ref_vargas.json`, made by `reference/xalen_refs.mjs`) at about 2,000 random longitudes plus both sides of every part boundary; eclipses 2026–2028 against the published catalogue (date and kind); birth-time margins against minute-by-minute stepping; Ashta Koota against PyJHora (`test/ref_koota.json`, made by `reference/pyjhora_koota.py`) for all 108 × 108 pada pairs, koota by koota, with only the documented differences allowed; yogas and doshas against PyJHora (`test/ref_yogas.json`, made by `reference/pyjhora_yogas.py`) on 1,000 random charts, with PyJHora's stricter readings pinned as exact rules; Graha Yuddha on synthetic charts; Jaimini chara karakas (both schemes) and arudha padas against PyJHora (`test/ref_jaimini.json`, made by `reference/pyjhora_jaimini.py`) on 1,000 random charts; Varshaphala solar returns, year lagna and Muntha against PyJHora (`test/ref_varsha.json`, made by `reference/pyjhora_varsha.py`) for the sample chart's ages 1–60, returns within 60 s; Choghadiya, Brahma muhurta and Disha Shool against PyJHora (`test/ref_muhurta.json`, made by `reference/pyjhora_muhurta.py`) on 32 days in Chennai and London, boundaries allowed to differ only by the two sunrise definitions' gap; Pushkara navamsa and bhaga and Mrityu bhaga against PyJHora (`test/ref_degrees.json`, made by `reference/pyjhora_degrees.py`) on 1,000 random charts, Gandanta at synthetic edges; Yogini and Ashtottari dashas against PyJHora (`test/ref_dashas.json`, made by `reference/pyjhora_dashas.py`) for ten fictional births: lords identical, maha starts within 5 days |
| `test/agent_check.js` | The agent tools on the sample chart. Four kinds of check: answers equal `dayPlan`, `actBest` and the shared finder; the finder's rules hold on synthetic days; bad input is refused; and a real MCP session over stdio works (`initialize` and 2026-07-28 flows, protocol and tool errors), as does the CLI. It also asserts that no answer contains the birth date, time or coordinates. |
| `test/rules_check.js` | `docs/rules.json` equals the engine's current tables |
| `test/privacy_check.js` | No personal details in files git would track (see `docs/PRIVACY.md`) |

There is one more check, which runs in Python: `python /work/tools/build.py --check`. It fails if the committed `dist/kaala.html` is stale, for example when `src/` changed without a rebuild.

Developer tools, which aren't pass/fail:

| Tool | Shows |
|---|---|
| `test/fit_offset.js` | Ephemeris errors against Swiss Ephemeris, and the Lahiri fit |
| `test/actdist.js` | One chart's activity spread over N days |
| `tools/calibrate.js check` | The activity calibration over many charts |
| `test/bench.js`, `test/profile.sh` | Time per day, and where it goes |

## The sample chart

`test/sample.js` holds a fictional birth, 1990-06-15 09:30 IST in Chennai, plus London and New York.
- All reference data comes from this chart.
- A real person's chart never goes into the repo.

## Regenerating reference data

The Python reference uses Swiss Ephemeris; see `reference/README.md`. Regenerate after changing the sample chart or the reference:

```
docker build -t kaala-reference reference
docker run --rm -v "$PWD":/work kaala-reference python /work/reference/ref_dayplans.py /work/test/ref_days.json
docker run --rm -v "$PWD":/work kaala-reference python /work/reference/ref_positions.py /work/test/ref_positions.json
docker run --rm -v "$PWD":/work kaala-reference python /work/reference/swiss_dasha.py > test/ref_dasha.json
docker run --rm -v "$PWD":/work kaala-reference python /work/reference/swiss_panchanga.py > test/ref_panchanga.json
```

## UI checks

There is no automated UI test. Check by hand, for example through the Playwright MCP server:
- every tab at 390 px and 360 px, light and dark;
- no horizontal scroll and no console errors;
- a dial popover adds up;
- the Year tab fills and the finder returns stretches;
- the Dasha tab drill-down and chart toggle work.
