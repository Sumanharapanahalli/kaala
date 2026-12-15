# Architecture

Kaala is one HTML file. `tools/build.py` inlines everything into `dist/kaala.html`; there is no server and no network use.

| File | Role |
|---|---|
| `src/index.html` | Template with the slots `__CSS__`, `__ASTRONOMY__`, `__CITIES__`, `__DEFAULTS__`, `__ENGINE__`, `__UI__`, and the font licence comment |
| `src/style.css` | All styles. Tone classes `t-s3 … t-f3` set `--tone`; the palette is validated for light and dark. Fonts are inlined as base64. |
| `src/cities.js` | `globalThis.KAALA_CITIES`: `[name, country, lat, lon, IANA zone]` for place search |
| `src/engine.js` | `JE`: all astronomy and astrology, with no DOM. As a UMD module it is `globalThis.JE` in the browser and `require()` in Node, which the tests use. |
| `src/vedic.js` | `JV`: the Chart page's extras as pure functions over longitudes and natal charts. The sixteen divisional charts (`varga`, `vargaChart`, `vargaTable`), birth-time margins (`birthMargins`), Ashta Koota (`ashtaKoota`, `KOOTAS`, `KOOTA_TABLES`, `moonNakPada`) named yogas and doshas (`yogas`), sensitive degrees (`degrees`: Gandanta, Pushkara, Mrityu bhaga), Jaimini chara karakas and arudha padas (`charaKarakas`, `arudhas`), the Tajaka year chart (`varsha`: solar return, year chart, Muntha), and Yogini and Ashtottari dashas (`altDasha`). Display only. UMD like the engine. |
| `src/ui.js` | All rendering and interaction. It reads `JE` and `JV`, and keeps state in `localStorage`. |
| `agent/kaala.js` | The agent tools over `JE` and `JV` (Node, no dependencies): `rank_times`, `best_windows`, `find_dates`, `day_summary`, `now`, `periods`, `chart`, `activities`, plus the server `INSTRUCTIONS`. It caches full plans (LRU, 60) and packed lite plans, as the app does. Not part of `dist/`. |
| `agent/mcp.js`, `agent/cli.js` | MCP over stdio (the `initialize` era and 2026-07-28), and the same tools as JSON from a shell |
| `vendor/astronomy.browser.min.js` | astronomy-engine (MIT): Sun, Moon and planet positions, sunrise, sidereal time. Tests use `vendor/astronomy.js`. |
| `vendor/font/` | Tiro Devanagari Sanskrit subsets (OFL) for the mantras |

## From birth chart to day plan

```
profile = { birth: ISO time with offset, birthLat, birthLon, lat, lon, tz }   (Settings, or personal.json at build)
  └─ JE.natalChart({ birth, lat: birthLat, lon: birthLon }) → N
       points (sign, degree, nakshatra, D9, house, dignity, retrograde, combust), func (functional nature by lordship),
       av (Ashtakavarga), mahas (Vimshottari), dashaShiftPerMin (birth-time sensitivity)
  └─ JE.dayPlan(N, { lat, lon, tz }, 'YYYY-MM-DD', { lite })
       1 dayFrame          sunrise, sunset, 24 unequal horas, Rahu Kalam, Yamaganda, Gulika, Abhijit (today and yesterday)
       2 cut points        hora starts, Rahu Kalam edges, rising-sign changes (to 1 s), Moon kakshya and nakshatra
                           crossings, edges of the Moon's 1° contacts with natal points, dasha ends
       3 rows              each stretch between cut points, scored at its midpoint by score(): five areas,
                           raw activities, and the explanation of both
       4 Panchanga         tithi, karana, yoga and Abhijit rules added to activities by exact overlap; then calibrate()
       5 slots             one per rising sign that overlaps waking hours (07:00–23:00); time-weighted, rounded to 5
       6 day               waking-hours averages (avg, actAvg, raw), best windows, moments (exact-minute changes),
                           reason (everything the Why boxes show), mantras, headline
       lite mode           returns after the averages in step 6: same numbers, half the time
```

Other engine entry points:
- `dashaChain`, `dashaRange` and `dashaPoints` serve the Dasha tab.
- `transitAt` gives the sky at any moment for the charts.
- `slowEvents` lists Jupiter, Saturn and node sign changes and stations.
- `eclipses` lists solar and lunar eclipses in a range, with their sidereal position and whether they are seen from a place (astronomy-engine searches).
- `panchanga` gives tithi, karana and yoga spans.
- `packDay` and `unpackDay` serve the year cache.
- `MODEL` holds every table, for `tools/export_rules.js`.

## engine.js

| Function | Does |
|---|---|
| `sidLon`, `ascSid`, `ayan` | Sidereal longitude, from astronomy-engine minus the fitted Lahiri ayanamsha and nutation (mean node without nutation); sidereal ascendant |
| `natalChart` | The birth chart, functional nature, Ashtakavarga, mahadashas and birth-time sensitivity |
| `functionalNature`, `dignity`, `combust` | Lordship-based nature for each lagna, dignity by sign, combustion orbs |
| `ashtakavarga` | BPHS bindus; asserts the totals 48/49/39/54/56/52/39 = 337 |
| `mahadashas`, `subPeriods`, `dashaAt`, `dashaChain`, `dashaRange`, `dashaPoints` | Vimshottari: balance at birth, proportional sub-periods (the last child ends exactly with its parent), the chain at a moment, periods in a range, a lord's points |
| `slowAt` | Each slow planet's state: house, from-Moon house, gochara with vedha, BAV, kakshya bindu, combust, retrograde, and transit score `q` |
| `score` | One row: every source added through house weights (see `docs/SCORING.md`), with or without explanations |
| `actRule`, `panchaRules`, `calibrate` | Muhurta rules, Panchanga rules, and activity calibration |
| `dayFrame`, `panchanga`, `slowEvents`, `transitAt` | The day's frame, the Panchanga spans, the year's turning points, the sky at a moment |
| `choghadiya`, `CHOG_ORDER`, `DISHA_SHOOL` | Display-only day extras added to a full plan's `reason` (`choghadiya`, `brahma`, `dishaShool`); not in lite plans, not scored |
| `dayPlan` | The day, as above |
| `parts`, `localTime`, `offsetMin`, `hhmm` | Time-zone arithmetic through `Intl` in the profile's zone, never the device's |

## ui.js

| Area | Functions |
|---|---|
| Frame | `render`, `TABS`, `unit` (the step for Previous and Next), click delegation at the end of the file |
| Now | `viewNow`, `wheel`, `wheelInner`, `nowStack`, `nowActs`, and the slider's `input` handler |
| Day | `viewDay`, `guideCard` (dials), `timelineCard` (ribbon plus slots with exact changes), `ribbon`, `chants`, `whyDay` |
| Week, Month | `viewWeek`, `viewMonth`, `fillMonth` (fills progressively), `periodPlan`, `whyPeriod`, `shifts` |
| Year, finder | `viewYear`, `yearScan`, `yfill` (lite plans in 40 ms bursts, nearest days first), `yget`, `ycls`, `findHtml`, `yload`, `ysave` |
| Chart page | `viewChart` (one page, sticky section links `CHART_SECTIONS`). Dasha: `viewDasha`, `dashaWhy`, `relation`. Charts: `chartView` → `southGrid` or `northChart`, also used by `southChart` in the dasha reasoning. Cards: `chartCard` (any division), `vargaCard`, `avCard`, `yogaCard`, `degreesCard`, `jaiminiCard`, `varshaCard` (year in `state.vage`), `altDashaCard`, `matchCard` (partner kept in `store.match`), `eclipseCard`, `eclipseLine` (also used for the Year turning points). |
| Explanations | `popHtml` (kinds: moment, slot or wheel, cell, day, yday, gauge), `gauge`, `factorBars`, `barRows`, `planetTable`, `actFactors` |
| Settings | `viewSettings`, `wireSettings`, `saveCopy` (a copy of this page with or without your details), `addToCalendar` (.ics) |
| Chant mode | `openJapa`, `countJapa`, `japaControl`, `drawJapa`, `beep`, `audioOn`, `earOn`, `mediaMeta` |
| Reminders | `upcoming`, `schedule`, `fire`, `toast` |

## Storage

Everything is in `localStorage`, on this device only:
- `kaala.public.v1` (or `kaala.personal.v1`): profile, theme, chant counts, the finder's last choice.
- `<that key>.year`: the year cache, `{ sig, days: { 'YYYY-MM-DD': 69 characters } }`.
  - `sig` is a hash of the engine's code, plus `SCORING_VERSION`, the birth details and the place, so any change refreshes it.
  - Each day holds 23 shown values (5 areas, 18 activities, one base-36 character each) and the same 23 unrounded values (two characters each). About three years are kept, roughly 75 KB.
- In memory, the full plans of the latest 60 days.

## Performance

Measured in Node 20 on a desktop:
- A full day takes about 20 ms and a lite day about 10 ms.
- The first read of a year takes about 5 s on a desktop and about 25 s with the CPU throttled 4× (a typical phone).
- It starts in the background 4 s after the app opens, nearest days first. After that, the Year tab opens in 1–2 s on a phone.
- To see where time goes, run `sh test/profile.sh`.
