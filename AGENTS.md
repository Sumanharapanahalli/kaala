# AGENTS.md: working on Kaala

Kaala is a single-file, offline web app that reads a Vedic (Jyotish) birth chart and turns it into day-by-day guidance:
- five life areas and 18 activities;
- Vimshottari dashas to five levels;
- the Panchanga;
- a year view and a best-time finder.

Everything is computed in the browser, and nothing leaves the device. This file is for coding agents and the people who direct them. `llms.txt` is the short index.

**To use Kaala rather than change it** (for example, so a personal agent can schedule by it), read `agent/README.md`. `agent/` serves the same engine to agents as MCP tools and as a JSON command line, and its answers equal what the app shows.

## Read only what your task needs

| Need | Read |
|---|---|
| What each file and function does, data flow, storage, performance | `docs/ARCHITECTURE.md` |
| How a score is made: sources, weights, muhurta and Panchanga rules, calibration, rounding, display thresholds | `docs/SCORING.md` |
| Every table and weight, machine-readable (generated) | `docs/rules.json` |
| Jyotish terms and conventions, with sources and the variants not applied | `docs/JYOTISH.md` |
| What is verified, how accurately, and the known gaps | `docs/ACCURACY.md` |
| Tests, reference data, the sample chart, calibration | `docs/TESTING.md` |
| Privacy rules for the app and the repo | `docs/PRIVACY.md` |
| Why things are as they are | `docs/DECISIONS.md` |

## Commands

Run these in containers, from the repo root. Nothing is installed on the host.

| Do | Command |
|---|---|
| Build `dist/kaala.html` | `docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/work python:3.11-slim python /work/tools/build.py` |
| Every check | `docker run --rm -v "$PWD":/app -w /app node:20-slim sh /app/test/run_all.sh` |
| Regenerate `docs/rules.json` | `docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/app node:20-slim node /app/tools/export_rules.js` |
| Recalibrate activities | `docker run --rm -v "$PWD":/app:ro node:20-slim node /app/tools/calibrate.js raw 40 6`, then paste `ACT_CAL` into `src/engine.js` and run `calibrate.js check 40 5`. Takes about 1–2 minutes. |
| Regenerate reference data (Python with Swiss Ephemeris) | See `reference/README.md`. |

## Rules that must hold

1. **No real person's birth details in any tracked file.**
   - Tests use the fictional chart in `test/sample.js`.
   - Personal set-ups live in git-ignored `personal.json` and `privacy_terms.local.txt`.
   - `test/privacy_check.js` runs in `run_all.sh`. Never print a user's details in logs or commit messages.
2. **The five areas keep parity with the Python reference** (`test/compare.js`: at least 95% of scores within ±5, slot boundaries within 120 s).
   - Their arithmetic and rounding are a port; do not "improve" one side only.
   - Activities, the Panchanga and the explanations ride alongside without touching area values.
3. **Changing any activity weight or rule needs four follow-ups:**
   - recalibrate (see Commands);
   - bump `SCORING_VERSION` in `src/engine.js`, which also invalidates every device's year cache;
   - run `tools/export_rules.js`;
   - update `docs/SCORING.md`.
4. **Time comes from the profile's time zone, never the device's.**
   - Use `JE.localTime`, `JE.parts`, `JE.offsetMin` and `JE.hhmm`.
   - Tests run with `TZ=Pacific/Kiritimati` to expose leaks.
5. **The app stays one offline file.**
   - No network requests and no runtime dependencies.
   - Third-party code goes in `vendor/` with its licence, plus a row in `THIRD_PARTY_NOTICES.md`.
   - Code under AGPL or other copyleft licences must not enter `src/` or `dist/`. The app is MIT and permissive only.
6. **Main views use behavioural language: no planet names in outcomes.** Planet names, points and Sanskrit terms belong in the "Why" boxes, the Chart page (dashas, divisional charts, Ashtakavarga, yogas and doshas, Jaimini, Varshaphala, Match, eclipses) and the dial popovers.
   - Chart-page features are display only: nothing in `src/vedic.js` feeds the day scores.
7. **Lite and full day plans give identical scores** (`test/lite_check.js`). Lite mode skips only explanations and labels.
8. **Every explanation adds up.** A slot's factors sum to its score exactly. The day's activity factors sum to its score exactly. `compare.js` asserts both.
9. **Accuracy claims cite measurements in `docs/ACCURACY.md`.** For example, the dasha dates depend on the natal Moon. For birth dates (before 2027) it is 0.85″ from Swiss Ephemeris on average and 4.2″ at worst; for future dates the gap is larger, mostly from ΔT forecasts. Don't claim more.

## Where to change what

| Task | Touch |
|---|---|
| Add an activity | `ACTS` in `src/engine.js` (houses, karakas) and `ACT_CAL`; icon `a_<key>` in `ICON` in `src/ui.js`; recalibrate (rule 3); the table in `docs/SCORING.md` |
| Add a muhurta rule | `actRule()` in `src/engine.js`; cite the source in `docs/JYOTISH.md`; recalibrate |
| Add a Panchanga rule | `panchaRules()` in `src/engine.js`; cite the source in `docs/JYOTISH.md`; recalibrate |
| Add a tab or view | `TABS`, `render()` and a `viewX()` in `src/ui.js`; styles in `src/style.css`; check that the tab bar fits at 360 px |
| Add an explanation popover | A new `kind` in `popHtml()` in `src/ui.js`; the trigger gets `data-pop="<kind>"` |
| Change the astronomy | `sidLon`, `ascSid` and `ayan` in `src/engine.js`; then `test/fit_offset.js` and `compare.js` |
| Change dashas | `mahadashas`, `subPeriods`, `dashaChain`, `dashaRange` and `dashaPoints` in `src/engine.js`; then `test/timing_check.js` |
| Add a Chart-page feature | Pure functions in `src/vedic.js` (exported as `JV`); a `…Card(N)` in `src/ui.js` added to `viewChart()` and `CHART_SECTIONS`; a reference test in `test/vedic_check.js` against an independent implementation (black box); the rule and its source in `docs/JYOTISH.md` |
| Change year cache or finder | `yfill`, `yget` and `findHtml` in `src/ui.js`; `packDay`, `unpackDay` and `findStretches` (shared with the agent tools) in `src/engine.js`; then `lite_check.js` and `agent_check.js` |
| Add or change an agent tool | `tools` and `TOOLS` (with an `enum`-checked `inputSchema`) in `agent/kaala.js`; validate every input; answers carry no birth details; a check in `test/agent_check.js`; the table in `agent/README.md` |

## Definition of done

- `sh test/run_all.sh` prints `ALL CHECKS PASS`.
- `tools/build.py` succeeds, and `python tools/build.py --check` confirms the committed `dist/kaala.html` matches the sources.
- Prose docs and `docs/rules.json` are updated in the same change.
- For UI changes: screenshots at 390 px and 360 px, light and dark, with no horizontal scroll and no console errors. The Playwright MCP server works well for this.
