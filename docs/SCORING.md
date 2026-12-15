# Scoring

Every score starts at 50 (neutral) and moves by points. The machine-readable tables are in `docs/rules.json`, generated from `src/engine.js`; this page explains them. The scores compare times and areas under traditional rules. They are not probabilities.

## Areas and activities

- **Five areas:** Work, Money, Personal, Health, Mind. A source that activates house *h* adds `amount × HOUSE_WEIGHT[h][area]` to each area.
- **18 activities:** each lists the houses that speak for it, with weights, and its karakas (`ACTS`). The same activation adds `amount × weight` to every activity that lists house *h*.
- **Penalties:** houses 8 and 12 carry extra losses for some areas (`PENALTY`), applied to areas only.

## Sources, per row (scored at the row's midpoint)

`nature(g)` is the planet's functional nature for this lagna: yogakaraka +1, benefic +0.6, neutral 0, malefic −0.6. The nodes take their sign lord's nature. `houses(g)` is the house it occupies plus the houses it rules. A house it both occupies and rules counts twice, as in the reference.

| Source | Points |
|---|---|
| Dasha lords (maha, antar, pratyantar) | `DASHA_WEIGHT[level]` (2, 3, 2) × nature(lord), through houses(lord) |
| Slow planets (Sun, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu) | Transit score `q` = nature + (gochara favourable and no vedha ? +0.3 : −0.3) + (BAV ≥ 4 ? +0.2 : −0.2) + (kakshya bindu ? +0.2 : 0) − (combust ? 0.3 : 0), clamped to ±1. Adds `6 × SLOW_WEIGHT × q` through the transit house. If `q < 0`, adds `3 × SLOW_WEIGHT` of the house penalty. Each natal planet it conjoins adds `3 × SLOW_WEIGHT × (q + nature(x)) / 2` through houses(x); each it aspects adds `2 × SLOW_WEIGHT × (q + nature(x)) / 2`. |
| Moon | Moon quality `qm` = (Chandrabala ? +0.5 : −0.5) + tara (good +0.3, weak −0.3, other −0.1) + (kakshya bindu ? +0.2 : 0), clamped. Adds `12 × qm` through its house, plus a penalty of 6 in the 8th or 12th. Mind gets `(Chandrabala ? 8 : −8) + 16 × tara`. Natal planets in the Moon's sign, its nakshatra or the opposite sign add `3 × (qm + nature(x)) / 2` through houses(x). |
| Rising sign and hora | `ql` = 0.5 × nature(hora lord) + 0.5 × nature(rising sign's lord) + 0.2 × Σ nature(natal planets in the rising sign), clamped. Adds `14 × ql` through the rising sign's house, plus a penalty of 6 in the 8th or 12th. The hora lord adds `8 × nature` through the houses it rules. |
| Rahu Kalam | −4 through natal Rahu's house, but only when Rahu's sign lord is a functional malefic. Rahu Kalam is not bad for everyone. |
| Exact contacts | `10 × nature(transiting planet)` through houses(natal planet), on the day a transit becomes exact (1° orb) |

## Activities only

- **Karakas:** `10 × weight × strength`, where strength is `q` for a planet and `qm` for the Moon.
- **Muhurta rules** (`actRule`), in raw points:

| Activity | Rule |
|---|---|
| Travel | Moon nakshatra Chara (movable) +8, Kshipra (swift) +4, Dhruva (fixed) −4; Chandrashtama −8 |
| Start something new | Good tara +6, weak tara −8; Chandrabala ±6; Chandrashtama −10; Dhruva +4; Ugra or Tikshna −4 |
| Take risks | Chandrashtama −10; weak tara −6 |
| Health care | Chandrashtama −10; Moon on a kakshya bindu +4 |
| Sports | Mars weak in transit (`q < 0`) −6 |
| Talks, deals | Mercury combust or retrograde −6 |
| Property, vehicle | Dhruva +8 |
| Love | Mridu (soft) +4; Ugra or Tikshna −4 |
| Creative work | Mridu +4 |
| Disputes | Ugra or Tikshna +6 |
| Big decisions | Chandrabala ±6; Chandrashtama −10 |
| Invest or buy | Good tara +4, weak tara −4 |

- **Panchanga rules** (`panchaRules`, raw points), weighted by how much of each row the limb covers:

| Limb | Effect |
|---|---|
| Rikta tithi (4th, 9th, 14th) | Start −6, travel −4, money −4, property −4, love −3, decide −4, dispute +4 |
| Amavasya | Start −8, travel −6, money −4, property −4, love −4, decide −6, spiritual +4 |
| Purna tithi (5th, 10th, Purnima) | Start +3, money +3 |
| Jaya tithi (3rd, 8th, 13th) | Dispute +4, sport +3 |
| Bhadra tithi (2nd, 7th, 12th) | Property +3, money +2 |
| Nanda tithi (1st, 6th, 11th) | Creative +3, social +3 |
| Ekadashi | Spiritual +4 |
| Purnima | Spiritual +3 |
| Vishti karana | Start −8, travel −8, money −4, property −4, love −4, decide −4, dispute +4 |
| Vyatipata or Vaidhriti yoga | Start −8, travel −6, money −4, property −4, decide −6 |
| Abhijit muhurta | Start +6, decide +4, career +3 |

- **Calibration** (`calibrate`): each activity is rescaled as `act = (9 / sd) × (raw − (mean − 50))`, using constants measured over 40 random charts and two years (`ACT_CAL`, from `tools/calibrate.js`).
  - This removes formula bias: no activity is green or red by construction.
  - It keeps chart effects. For example, a yogakaraka's period keeps career high for months.
  - The explanation lists calibration as its own factor.

## Rounding

- **A slot:** `round5(clamp(50 + time-weighted mean, 5, 95))`, rounding halves to even as in the Python reference. Its explanation adds up to it exactly.
- **The day's areas:** the waking-hours average of the rounded slot scores, rounded to 5, which is the Python reference's rule. This can differ from the sum of the explanation by up to 5.
- **The day's activities:** `round5(clamp(50 + waking-hours mean))`. The explanation adds up exactly, and `raw` keeps the unrounded value.

## Display

- **Tone bands:** 70 and up `t-f3`, 60–65 `t-f2`, 55 `t-f1`, 50 `t-n0`, 45 `t-s1`, 35–40 `t-s2`, 30 and below `t-s3`.
- **Go for / Avoid:** Go for means 60 or more; Avoid means 40 or less. These bands are symmetric around 50 after rounding.
- **Best window:** the best slot, clipped to waking hours.

## Finder (Year tab)

- Rank every stretch of the chosen length by the mean of its unrounded daily values.
- **Strained days (40 or below):** none allowed up to 7 days; at most one per week for longer stretches. The first day must not be strained.
- **Travel and new starts:** the first day must score 55 or more, and its best hour must not fall in Chandrashtama. This follows the muhurta rule that the departure decides.
- Results never start today if today's best hour has passed.
- Show the 5 best that don't overlap, each with its rank among all stretches in the range.
- One function does all of this, `findStretches` in `src/engine.js`. The Year tab and the agents' `find_dates` both call it, so they always agree. For "all five areas", the first day's best hour is the slot with the highest mean of the five areas.
