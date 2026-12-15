# Decisions

Each entry gives what was decided, why, and when. The newest are at the bottom.

1. **One offline HTML file, no backend** (2026-12). It can be saved on a phone, sent to a friend or opened from a folder. iOS can't run a saved HTML file, so iPhones need a hosted link, for example GitHub Pages (see README).
2. **astronomy-engine with a fitted Lahiri ayanamsha in the app, Swiss Ephemeris only in the reference.** astronomy-engine is small and MIT; Swiss Ephemeris is AGPL and large. A cubic fit matches Swiss Lahiri to under 0.01″. For birth dates the Moon stays within 0.85″ on average; future dates differ more, mostly through ΔT forecasts (see ACCURACY). XALEN Ephemeris was measured as an alternative and rejected for the app (2026-12-15): it is less accurate for birth-era Moons, 15× slower and about 1.2 MB.
3. **A Python reference as the test oracle, with parity for the five areas.** The app was ported from a Python pipeline that used Swiss Ephemeris. Parity keeps the port honest, so the area arithmetic and rounding stay identical.
4. **Conventions:** mean node, whole-sign houses, 365.25-day dasha years, unequal Chaldean horas. These are common defaults; the Python reference and docs/JYOTISH.md name the alternatives.
5. **Behavioural language in the main views; astrology only in the "Why" boxes, Dasha tab and popovers.** The owner wanted assertive, point-wise outcomes, with the reasoning still there for an astrologer to verify.
6. **Green and red tone palette,** validated for contrast in light and dark, with shared tone bands for every mark.
7. **Rahu Kalam is scored only when natal Rahu's sign lord is a malefic.** The owner pointed out that Rahu Kalam isn't bad for everyone.
8. **Feedback and rating features removed** at the owner's request. The Python reference still holds the old rating hooks, unused.
9. **18 activities on top of the five areas,** sharing the same house activations plus karakas and muhurta rules (2026-12-13).
10. **Activity calibration across 40 random charts** (mean 50, spread 9). Raw activity scores had formula bias; for example, Talks sat low on every chart. Calibration removes the bias but keeps chart effects, such as a yogakaraka period.
11. **Panchanga rules affect activities only.** Area scores keep reference parity; muhurta is about timing an activity.
12. **The Abhijit "not on Wednesday" exception is not applied.** It is uncorroborated across the sources checked.
13. **Dasha down to Prana, not Deha,** with the precision shown per chart. Birth times rarely support finer levels: one minute of birth time moves dates by days.
14. **Fuel-gauge dials with tap-to-explain factor bars** (2026-12-13). The owner asked for a gauge per parameter with the icon in the middle. Every explanation adds up.
15. **One Day timeline:** rising-sign slots with their exact-minute changes nested inside. This replaced two lists that showed the same timeline.
16. **Lite day plans (same arithmetic, no explanations) and a packed year cache** (2026-12-14). They make the Year view and the finder affordable on phones.
17. **Finder rules:**
    - rank by the stretch's mean;
    - no strained day up to a week, at most one per week beyond;
    - the departure day decides for travel and starts;
    - show five stretches that don't overlap, with their rank in the range.
18. **The repo is agent-first** (2026-12-14): `AGENTS.md`, `llms.txt`, focused docs, generated `docs/rules.json`, privacy guard. The owner wants agents to find what they need by searching.
19. **MIT for the app and tools.** The shipped app holds only permissive components (MIT, OFL). The AGPL packages are used only by the reference tooling and are not included.
20. **One Chart page instead of a Dasha tab** (2026-12-15). The owner asked for "one webpage with all info" rather than scattered ones. Chart features are display only and live in `src/vedic.js`.
21. **Port Jyotish features from classical rules; other implementations are test oracles only.** XALEN's WASM build exposes only a few functions. PyJHora is AGPL. Kaala's own code stays MIT, and each feature is checked against an independent implementation as a black box. Xalen's own Ashta Koota is a self-described approximation, so it is not used as a reference for matching.
22. **Kept to Jyotish.** The Chinese and Western systems, numerology and astrocartography from the same request were left out of a Jyotish day planner.
23. **Yogas and doshas: XALEN's set, plain rules, the rest as notes** (2026-12-15). XALEN's Rust source (`crates/xalen-vedic/src/yoga.rs`, `dosha.rs`) defines the set; its WASM build does not expose it. The plain rule decides presence. Stricter readings and cancellations are notes, because texts disagree and the reader can weigh them. PyJHora's stricter readings were found by testing candidate rules against its answers and are pinned exactly in the test. Pitra dosha was left out because the two implementations agree on only 243 of 1,000 charts. Eight further lunar and solar yogas were dropped: they are not in XALEN's set and have no agreed reading to test against.
24. **Jaimini: both karaka schemes, and both padas where a sign has two lords** (2026-12-15). XALEN uses Jaimini's seven karakas and PyJHora uses Parashara's eight, so both are shown. Texts judge the stronger lord of Scorpio and Aquarius differently, so both candidate padas are shown rather than one rule picked.
25. **Varshaphala from the true sidereal solar return** (2026-12-15). XALEN approximates the return with mean tropical years and takes the weekday ruler as the year lord; both are its own stated placeholders. Kaala searches for the exact return, checked against PyJHora within a minute. The classical year lord needs Panchavargeeya strength, which is not built, so the card names it as not computed rather than showing a stand-in.
26. **Day-frame extras from XALEN's `muhurta.rs` go in the day's Why box, unscored** (2026-12-15). Choghadiya, Brahma muhurta and Disha Shool are shown with the other day-frame timings. They are not scored, so calibration and the Python parity are untouched. XALEN's night Choghadiya order and its fixed 48-minute Brahma muhurta differ from the standard tables, so the standard rules are used, checked against PyJHora. Panchaka is left out because XALEN's formula is not the classical one.
27. **Sensitive degrees follow the table an independent implementation confirms** (2026-12-15). For Pushkara bhaga and Mrityu bhaga, texts and XALEN differ. Kaala uses the readings PyJHora reproduces: the element rule for Pushkara bhaga, and the common Mrityu table with XALEN's 1° orb. Rows no two sources agree on, the nodes' and the lagna's, are left out.
28. **Yogini and Ashtottari as an "Other dashas" card; Vimshottari stays the scored dasha** (2026-12-15). XALEN gives these two as mahadashas only and takes the Ashtottari balance from the nakshatra alone. Kaala adds the antardashas and uses BPHS's group balance, which an independent implementation confirms within days. They are display only, so the scores and the five-level Vimshottari are unchanged.
29. **Agent-first means a runtime interface, not only docs** (2026-12-15). The owner wants a personal agent (Claude, Hermes, Gemini, Codex and others) to schedule by Kaala, and still to see everything in the app.
    - **One engine, three readers:** the app, an MCP server and a JSON command line. The server has no dependencies and works in both MCP eras (`initialize`, and 2026-07-28's `server/discover`).
    - **The scheduling primitive is `rank_times`.** The agent brings the free slots from its calendar, and Kaala ranks them.
    - **Answers are compact JSON** with RFC 3339 times. The server's instructions tell the agent that Kaala is advisory and never overrides the calendar, deadlines or safety.
    - **Answers never state the birth details.** The year start is a date and the chart is by sign, because exact times and degrees would pin down the birth moment.
    - **Night hours get no score.** The small hours are outside the hours Kaala scores, so they come back as "unknown" with a reason rather than with an invented score.
    - **The app stays one offline file.** `agent/` is not in `dist/`.
30. **The finder moved into the engine** (2026-12-15). `findStretches` serves both the Year tab and the agents, so they cannot drift apart.
    - **Bug fixed in the move:** for "all five areas" the best hour had been the day's first slot.
    - **Year cache refills:** changing `engine.js` changes the year-cache signature, so each device refills its year cache once in the background.
