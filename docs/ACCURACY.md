# Accuracy

What is measured, against what, and what the numbers mean. All figures come from tests in `test/`; regenerate them before quoting them anywhere else.

## Positions: app (astronomy-engine plus fitted Lahiri) against Swiss Ephemeris

The sample covers 301 dates between 1950 and 2080 (`test/fit_offset.js`):

| Body | Mean | Worst |
|---|---|---|
| Sun | 0.8″ | 3.6″ |
| Moon, dates before 2027 (birth charts) | 0.85″ | 4.2″ |
| Moon, 2027–2080 (mostly the engines' different ΔT forecasts) | 17.9″ | 45″ |
| Mars, Mercury, Jupiter, Venus, Saturn | 1.5–2.9″ | 13″ |
| Rahu (mean node) | 0.13″ | 0.23″ |
| Ascendant, London / Chennai / Reykjavik | 0.4–0.5″ | 4.5″ / 2.3″ / 18.8″ |

## Day plans: app against the Python reference

Seven days across five cities, including both European clock changes (`test/compare.js`):
- Slot boundaries agree within 1 s.
- On the sample chart, 99.4% of area scores are identical and 100% are within ±5.

## Dasha

- The arithmetic matches the reference exactly. Dates differ only through the natal Moon: each arcsecond of Moon moves every date by *(first lord's years × 365.25 × 24 ÷ 48000)* hours, from 1.1 h for a Sun start (6 years) to 3.65 h for a Venus start (20 years).
- On the sample chart (Rahu start, 3.3 h per arcsecond), the Moon is 0.76″ off Swiss Ephemeris, so every date is 2.5 h off. The test checks that the whole gap is explained this way.
- For birth charts (dates before 2027) the Moon's error is 0.85″ mean and 4.2″ worst. So dasha dates agree with Swiss-based software within about 1–3 hours typically, and about 15 hours at worst: well under a minute of birth time. The larger Moon differences for future dates (17.9″ mean) come mostly from differing forecasts of Earth's rotation (ΔT), which nobody knows yet. They move a day's Moon change times by under a minute.
- **The birth time matters far more.** One minute of birth time moves every date by about 1.3–5.8 days, depending on the first lord's years and the Moon's speed at birth. How accurate the birth time must be to keep a boundary within its period depends on the running period: typically minutes for a Pratyantar and seconds for a Prana. The Dasha tab computes this for the chart and period in use.

## Panchanga

Tithi, karana and yoga change times agree with Swiss Ephemeris within 9 s on four New Delhi days (`test/timing_check.js`).

Sunrise and sunset are the apparent ones (upper limb, standard refraction). PyJHora's default sunrise is 3–4 minutes later and its sunset as much earlier in Chennai, and 6–7 minutes in London's winter. Day-frame parts derived from them, such as Choghadiya, differ by no more than that (`test/vedic_check.js`).

## Yogini and Ashtottari dashas

Maha starts agree with PyJHora within 4 days, and antar starts within 5. This was measured for ten fictional births over 108 years (`test/vedic_check.js`). Up to about 3 days is a different balance at birth, constant within a life. Under a day comes from PyJHora's slightly shorter year (365.240–365.250 days against 365.25).

## Varshaphala

The year's start (the sidereal solar return) agrees with PyJHora (Swiss Ephemeris, Lahiri) within 37 s for 1991 to 2026 and within 42 s to 2050. This was measured on the sample chart, ages 1 to 60 (`test/vedic_check.js`). The year lagna is identical in all 60 years. The Muntha is plain arithmetic (birth lagna plus completed years), so matching it is not independent evidence.

## Activities

There is no external reference for activity scores. What is checked:
- explanations add up exactly (`test/compare.js`);
- lite and full plans are identical (`test/lite_check.js`);
- calibration gives every activity a mean of 50 ± 1 and a spread of about 9 across 40 random charts (`tools/calibrate.js check`).

Whether the rules predict anything is not tested. They follow the cited texts.

## Known gaps

- **Alternative engines.** XALEN Ephemeris 0.7.0 (Apache-2.0, WASM) was measured on the same 301 dates.
  - Better: planets (1.6″ worst) and future Moons (3″ mean).
  - Worse: birth-era Moons (2.1″ mean, 13.7″ worst), the ascendant (169″ worst) and the mean node (10.5″).
  - It is also 15× slower per position and about 1.2 MB. So it is not used in the app; it serves as a test oracle for divisional charts.
- The Python reference's own trust comes from Swiss Ephemeris, and from `reference/crosscheck.py` against PyJHora.
- **Only one chart is tested against the reference.** The day-plan comparison uses the single sample chart; more charts would widen coverage.
