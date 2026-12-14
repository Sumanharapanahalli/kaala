# Accuracy

What is measured, against what, and what the numbers mean. All figures come from tests in `test/`; regenerate them before quoting them anywhere else.

## Positions: app (astronomy-engine plus fitted Lahiri) against Swiss Ephemeris

The sample covers 301 dates between 1950 and 2080 (`test/fit_offset.js`):

| Body | Mean | Worst |
|---|---|---|
| Sun | 0.8″ | 3.6″ |
| Moon | 7.6″ | 45″ |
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
- Across charts, the Moon's error (8″ mean, 45″ worst) means dates differ from Swiss-based software by typically 10–29 hours. At worst it is about a week, for charts starting in a long dasha. That is still less than 90 seconds of birth time.
- **The birth time matters far more.** One minute of birth time moves every date by about 1.3–5.8 days, depending on the first lord's years and the Moon's speed at birth. How accurate the birth time must be to keep a boundary within its period depends on the running period: typically minutes for a Pratyantar and seconds for a Prana. The Dasha tab computes this for the chart and period in use.

## Panchanga

Tithi, karana and yoga change times agree with Swiss Ephemeris within 9 s on four New Delhi days (`test/timing_check.js`).

## Activities

There is no external reference for activity scores. What is checked:
- explanations add up exactly (`test/compare.js`);
- lite and full plans are identical (`test/lite_check.js`);
- calibration gives every activity a mean of 50 ± 1 and a spread of about 9 across 40 random charts (`tools/calibrate.js check`).

Whether the rules predict anything is not tested. They follow the cited texts.

## Known gaps

- **The natal Moon.** A fuller lunar theory (ELP/MPP02) for the birth chart alone would cut the dasha gap to minutes; the daily Moon is fine as it is.
- The Python reference's own trust comes from Swiss Ephemeris, and from `reference/crosscheck.py` against PyJHora.
- **Only one chart is tested against the reference.** The day-plan comparison uses the single sample chart; more charts would widen coverage.
