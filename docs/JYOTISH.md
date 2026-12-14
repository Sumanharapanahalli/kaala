# Jyotish conventions used

This page covers the terms, the choices made, and what is left out. The numbers are in `docs/rules.json`; how they become scores is in `docs/SCORING.md`.

## Sky and chart

| Topic | Kaala uses |
|---|---|
| Zodiac | Sidereal, Lahiri ayanamsha: a cubic fitted to Swiss Ephemeris `SIDM_LAHIRI`, residual under 0.01″. True positions: nutation in longitude is subtracted. |
| Nodes | Mean node for Rahu; Ketu is Rahu + 180°. The reference can also use the true node. |
| Houses | Whole sign from the lagna (rising sign) |
| Lagna | `atan2(cos RAMC, −(sin RAMC cos ε + tan φ sin ε))`, sidereal |
| Functional nature | From lordship for the chart's lagna (BPHS). A yogakaraka rules both a kendra and a trikona. Benefic, neutral and malefic follow the house lordships. The nodes act like their sign lord. |
| Dignity and combustion | Exaltation, own sign and debilitation by sign; classical combustion orbs, tighter for retrograde Mercury and Venus |
| Navamsa (D9) | `floor(longitude × 108 / 360) mod 12`. Shown in explanations; not scored. |

## Time frame of a day

| Topic | Kaala uses |
|---|---|
| Day | Local midnight to midnight in the chosen place's time zone. Waking hours, which set the averages, are 07:00–23:00. |
| Sunrise and sunset | astronomy-engine `SearchRiseSet`, upper limb, standard refraction |
| Horas | Unequal: daytime ÷ 12 and night ÷ 12, in Chaldean order (Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon) starting from the weekday's lord at sunrise |
| Rahu Kalam, Yamaganda, Gulika | One eighth of daytime each. Rahu Kalam parts are Sun 8, Mon 2, Tue 7, Wed 5, Thu 6, Fri 4, Sat 3; Yamaganda 5, 4, 3, 2, 1, 7, 6; Gulika 7, 6, 5, 4, 3, 2, 1. Only Rahu Kalam is scored, and only when natal Rahu's sign lord is a malefic. |
| Abhijit muhurta | The 8th of the 15 daytime muhurtas. The "not on Wednesday" exception found in some texts could not be corroborated, so it is not applied. |

## Panchanga

| Limb | Definition | Use |
|---|---|---|
| Tithi | (Moon − Sun) ÷ 12°, 30 per month | Groups Nanda (1, 6, 11), Bhadra (2, 7, 12), Jaya (3, 8, 13), Rikta (4, 9, 14), Purna (5, 10, 15). Amavasya is treated on its own. |
| Karana | Half a tithi, 60 per month: Kimstughna; then the 7 movable karanas (Bava … Vishti) 8 times; then Shakuni, Chatushpada, Naga | Vishti (Bhadra) is avoided for new undertakings |
| Yoga | (Sun + Moon, sidereal) ÷ 13°20′, 27 | Vyatipata and Vaidhriti are avoided for new undertakings |
| Nakshatra | Moon ÷ 13°20′. Natures: Dhruva (fixed), Chara (movable), Ugra (fierce), Mishra (mixed), Kshipra (swift), Mridu (soft), Tikshna (sharp). | Muhurta: movable for travel, fixed for property, soft for love and arts, fierce and sharp for disputes |

## Moon-based strength

| Topic | Rule |
|---|---|
| Tara bala | The nakshatra count from the birth nakshatra, mod 9: Janma, Sampat, Vipat, Kshema, Pratyari, Sadhaka, Naidhana, Mitra, Parama Mitra. Good: Sampat, Kshema, Sadhaka, Mitra, Parama Mitra. Weak: Vipat, Pratyari, Naidhana. |
| Chandrabala | Transit Moon in the 1st, 3rd, 6th, 7th, 10th or 11th sign from the natal Moon |
| Chandrashtama | Transit Moon in the 8th sign from the natal Moon. Avoided for starts, travel, risks and treatment. |

## Transits (gochara)

| Topic | Rule |
|---|---|
| Favourable houses from the natal Moon | Per planet, with vedha (an obstructing planet in a paired house). Sun–Saturn and Moon–Mercury do not obstruct each other. |
| Ashtakavarga | BPHS bindu tables; totals 48, 49, 39, 54, 56, 52 and 39, summing to 337. Four or more bindus in the transit sign count as good. |
| Kakshya | Each sign in eight 3°45′ parts, ruled by Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon and Lagna. A transit in a part whose lord gave a bindu is strengthened. |
| Special aspects | Mars 4, 7, 8; Jupiter 5, 7, 9; Saturn 3, 7, 10; Rahu and Ketu 5, 7, 9; others 7 |
| Saturn from the natal Moon | 12th, 1st and 2nd: Sade Sati (rising, peak, setting); 4th: Ardhashtama; 8th: Ashtama Shani. Flagged in explanations; their effect is already inside Saturn's transit score. |

## Vimshottari dasha

| Topic | Rule |
|---|---|
| Order and years | Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17 (120 years) |
| Balance at birth | The unelapsed fraction of the Moon's nakshatra × the years of that nakshatra's lord |
| Year | 365.25 days. Other software may use 365.2425 or 360-day years, which gives different dates. |
| Sub-periods | Proportional: child years ÷ 120 × the parent's span, in order from the parent's lord. Five levels are shown, from Maha to Prana. Deha is not shown: its periods last minutes, finer than birth times support. |
| Reading a sub-period | From the sub-lord's place counted from the period lord (BPHS dasha-phala): kendra or trikona is supportive, 3rd or 11th growing, 6th, 8th or 12th strained, 2nd neutral. Natural friendship is shown alongside (BPHS: friends, neutrals, enemies). |
| Scored levels | Maha, antar and pratyantar only (see SCORING). Sookshma and Prana are timing only. |

## Not implemented (yet)

- Prashna (horary): it reads the chart of the moment a question is asked, so it would be a separate mode.
- Durmuhurta, Varjyam and Amrit Kalam: their tables vary between sources.
- Shadbala and Vimshopaka.
- Divisional charts beyond D9.
- Yogini or Chara dashas as cross-checks.
- Birth-time rectification: best done from dated life events against dasha periods; not in the app.

## Sources

- Brihat Parashara Hora Shastra (BPHS): functional nature, Ashtakavarga, dashas and dasha results, natural friendship.
- Muhurta Chintamani, and B. V. Raman, *Muhurtha (Electional Astrology)*: tithi groups, Vishti, the inauspicious yogas, nakshatra natures, tara bala, Chandrabala.
- The weekday tables and tithi groups were checked against several panchang references, with 2026 web searches as corroboration:
  - [tithi categories](https://sohemvastu.blogspot.com/2025/08/five-categories-of-thithis-and-good-and.html);
  - [tithi classification](https://jyotishkalpadrum.blogspot.com/2015/12/classification-of-tithi.html);
  - [Nanda tithi](https://www.hindu-blog.com/2016/03/what-is-nanda-tithi-in-hindu-astrology.html);
  - [Rahu Kalam, Yamaganda and Gulika tables](https://hindutone.com/astrology/rahu-kalam-yamagandam-gulika-kalam-explained/);
  - [Abhijit as the 8th muhurta](https://vaya.so/tools/abhijit-muhurat?l=sabya).

  These secondary sources disagree in places; where they did, the standard panchang rows were used.
