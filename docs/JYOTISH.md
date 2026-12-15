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
| Choghadiya (shown in the day's Why box, not scored) | Daytime ÷ 8 and night ÷ 8. Each part is ruled by a planet: Sun Udveg, Venus Char, Mercury Labh, Moon Amrit, Saturn Kaal, Jupiter Shubh, Mars Rog. Amrit, Shubh and Labh are the good parts. The day starts with the weekday lord's part and steps forward through Sun, Venus, Mercury, Moon, Saturn, Jupiter, Mars. The night starts two places back and steps back two at a time, so Sunday night begins with Shubh. XALEN's `muhurta.rs` continues the day order into the night, which gives other night parts, so it is not followed. The names, order and boundaries are checked against PyJHora (`gauri_choghadiya`) on 32 days in Chennai and London. PyJHora's sunrise is 3–7 minutes later here (another sunrise definition), and the boundaries differ only by that. |
| Brahma muhurta (shown, not scored) | The 14th of the night's 15 muhurtas: two night-muhurtas before sunrise to one, measured on the night that ends at that sunrise, as PyJHora does. XALEN uses a fixed 48 minutes. |
| Disha Shool (shown, not scored) | The direction to avoid travelling toward, by weekday: Monday and Saturday east; Tuesday and Wednesday north; Thursday south; Friday and Sunday west. The same as XALEN and PyJHora. |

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

## Divisional charts (Chart page)

Parashari rules from BPHS. Each sign of 30° is divided into *n* equal parts; part *p* (from 0) maps to a sign as below. "Odd" means Aries, Gemini and so on.

| Chart | Rule |
|---|---|
| D1 Rashi | the sign itself |
| D2 Hora | odd signs: 0–15° Leo, 15–30° Cancer; even signs the reverse |
| D3 Drekkana | the sign, its 5th, its 9th |
| D4 Chaturthamsa | the sign, its 4th, 7th, 10th |
| D7 Saptamsa | odd signs from the sign, even signs from its 7th |
| D9 Navamsa | movable signs from the sign, fixed from its 9th, dual from its 5th (equivalently, counted on from Aries) |
| D10 Dasamsa | odd signs from the sign, even signs from its 9th |
| D12 Dwadasamsa | from the sign |
| D16 Shodasamsa | movable from Aries, fixed from Leo, dual from Sagittarius |
| D20 Vimsamsa | movable from Aries, fixed from Sagittarius, dual from Leo |
| D24 Chaturvimsamsa | odd signs from Leo, even signs from Cancer |
| D27 Bhamsa | fire signs from Aries, earth from Cancer, air from Libra, water from Capricorn |
| D30 Trimsamsa | odd signs: Mars 5° (Aries), Saturn 5° (Aquarius), Jupiter 8° (Sagittarius), Mercury 7° (Gemini), Venus 5° (Libra). Even signs reversed: Venus 5° (Taurus), Mercury 7° (Virgo), Jupiter 8° (Pisces), Saturn 5° (Capricorn), Mars 5° (Scorpio). |
| D40 Khavedamsa | odd signs from Aries, even signs from Libra |
| D45 Akshavedamsa | movable from Aries, fixed from Leo, dual from Sagittarius |
| D60 Shashtyamsa | half-degree parts, counted from the sign itself |

Vargottama means the same sign in D1 and D9. All 16 agree with XALEN Ephemeris at about 9,500 longitudes, including both sides of every boundary (`test/vedic_check.js`).

**Chart styles:**
- South Indian: fixed signs, Meena at top left, running clockwise.
- North Indian: fixed houses, the 1st in the top diamond, running counter-clockwise; the numbers show signs.

**Eclipses:**
- Computed with astronomy-engine's eclipse searches: kind, mid-time, and visibility from the chosen place. A solar eclipse uses the local circumstances; a lunar one, the Moon above the horizon at mid-eclipse.
- An eclipse "falls on" a natal point within 3°.
- They match the published 2026–2028 catalogue in date and kind.
- They are shown, not scored. Traditionally new starts pause around them.

## Ashta Koota (Chart page, Match)

North Indian Guna Milan, 36 points, from the two Moons' nakshatra and pada. Roles follow the classical groom (boy) and bride (girl) tables, which are not symmetric.

| Koota | Points | Kaala's rule | Against PyJHora (North style), all 11,664 pada pairs |
|---|---|---|---|
| Varna | 1 | By Moon sign: water Brahmin, fire Kshatriya, air Vaishya, earth Shudra. 1 when the groom ranks at or above the bride. Some sources swap air and earth; this follows Jagannatha Hora. | identical |
| Vashya | 2 | Categories quadruped, human, aquatic, wild (Leo) and insect (Scorpio). Sagittarius is human then quadruped, Capricorn quadruped then aquatic, each split at 15°. The score table matches PyJHora. | differs only when a Moon is in Sagittarius or Capricorn (1,830 pairs): PyJHora splits those signs by each nakshatra's first and last two padas |
| Tara | 3 | Count from each Moon's nakshatra to the other's; taras 3, 5 and 7 (Vipat, Pratyari, Naidhana) are bad; 1.5 points per good direction | differs in 3,888 pairs: PyJHora scores 0 exactly where both directions are good (same nakshatra, or Sampat with Parama Mitra) |
| Yoni | 4 | 14 animals by nakshatra; sworn enemies score 0 (horse and buffalo, elephant and lion, sheep and monkey, serpent and mongoose, dog and deer, cat and rat, cow and tiger) | identical |
| Graha Maitri | 5 | The Moon-sign lords' natural friendship, each seen by the other: 5, 4, 3, 1, 0.5, 0 | identical |
| Gana | 6 | Deva, Manushya, Rakshasa by nakshatra. Groom Deva with bride Manushya scores 5; groom Deva with bride Rakshasa scores 1. | identical |
| Bhakoot | 7 | 0 when the Moon signs are 2-12, 5-9 or 6-8 apart | differs in 81 pairs: PyJHora gives 7 for a Cancer groom with an Aquarius bride |
| Nadi | 8 | Adi, Madhya, Antya by nakshatra; the same Nadi scores 0 | identical |

18 points or more is the traditional minimum. Cancellations of Nadi or Bhakoot dosha, for example when the Moon-sign lords are the same or friends, are mentioned but not applied.

XALEN's own Ashta Koota calls itself an approximation (Varna by nakshatra, simplified Vashya, all-or-nothing Tara), so it is not used as a reference here.

## Yogas and doshas (Chart page)

The set is XALEN's (its `yoga.rs` and `dosha.rs`), plus three that need no judgement (Chandra-Mangala, Guru Chandala, Shrapit). Houses are whole signs from the lagna. The plain rule decides whether a yoga is present; stricter readings and cancellations are shown as notes and never applied. `test/vedic_check.js` compares every rule with PyJHora (black box) on 1,000 random charts (`test/ref_yogas.json`); where PyJHora reads a yoga more strictly, its exact rule is pinned there.

| Name | Present when | Notes shown | Against PyJHora |
|---|---|---|---|
| Ruchaka, Bhadra, Hamsa, Malavya, Sasa (Pancha Mahapurusha) | Mars, Mercury, Jupiter, Venus or Saturn in its own or exaltation sign, in a kendra from the lagna | | identical |
| Gaja Kesari | Jupiter in a kendra from the Moon (XALEN's rule) | weaker when Jupiter is debilitated, in an enemy's sign (Mercury's or Venus's) or combust, the stricter reading many texts give | PyJHora applies the stricter reading, judging combustion by Jupiter sharing the Sun's sign; exact with that (149 charts differ from the plain rule) |
| Budha-Aditya | the Sun and Mercury in the same sign | weaker when Mercury is combust | identical |
| Chandra-Mangala | the Moon and Mars in the same sign | | identical |
| Harsha, Sarala, Vimala (Viparita Raja) | the 6th, 8th or 12th lord in the 6th, 8th or 12th | | PyJHora counts only the lord in its own house, and for Scorpio or Aquarius may take Ketu or Rahu as the lord; XALEN counts only the other two houses. Kaala keeps the inclusive reading. |
| Kemadruma | no planet (Mars to Saturn) 2nd or 12th from the Moon (XALEN's rule) | the planets (Sun, Mars to Saturn) in a kendra from the lagna or the Moon, often taken as cancelling it | PyJHora also counts Rahu and Ketu beside the Moon, and cancels it for any graha with the Moon or for the Sun, Mars to Saturn, Rahu or Ketu in a kendra from the lagna; exact with those (392 charts differ) |
| Manglik (Mangal dosha) | Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from the lagna, the Moon or Venus. The 2nd is included as in South Indian usage; some texts leave it out. | which of the three it counts from; the cancellations XALEN lists: Mars in its own sign or exalted, Jupiter aspecting Mars (Mars 5th, 7th or 9th from Jupiter), Mars in Mrigashira, Chitra or Dhanishta | identical from each of the three (PyJHora's exceptions off) |
| Kaal Sarp or Kaal Amrit | all seven planets between Rahu and Ketu: Kaal Sarp counting forward from Rahu, Kaal Amrit forward from Ketu | the type by Rahu's house (Anant, Kulik, Vasuki, Shankhpal, Padma, Mahapadma, Takshak, Karkotak, Shankhachud, Ghatak, Vishdhar, Sheshnag); partial when a planet shares a sign with a node | identical (PyJHora does not name the direction) |
| Guru Chandala | Jupiter with Rahu or Ketu | | identical |
| Shrapit | Saturn with Rahu | | identical |
| Graha Yuddha (planetary war) | two of Mars to Saturn within 1° of longitude | the pair and the gap. The winner depends on brightness and latitude at the time and is not judged. | not in PyJHora's checked set; synthetic charts, including across 0° |

Combustion itself (XALEN's orbs, narrower for retrograde Mercury and Venus) was already in the engine and shows in the chart table.

Left out:
- **Pitra dosha.** XALEN's triggers (the Sun with Saturn in the 9th, Rahu or Saturn in the 9th, the 9th lord debilitated) and PyJHora's agree on 243 of 1,000 charts, and PyJHora finds one in most charts. There is no settled definition to check against.
- **Sunapha, Anapha, Durudhura, Vesi, Vasi, Ubhayachari, Adhi and Amala.** They are not in XALEN's set, and PyJHora reads each differently from the textbook rule.

## Sensitive degrees (Chart page)

XALEN's `gandanta.rs`, `pushkara.rs` and `mrityu_bhaga.rs`, checked against PyJHora (black box) on 1,000 random charts (`test/ref_degrees.json`).

| Placement | Rule | Against PyJHora |
|---|---|---|
| Gandanta | within 3°20′ (one pada) of a water–fire junction: 0°, 120°, 240° | PyJHora has none; edges checked on synthetic longitudes |
| Pushkara navamsa | fire signs: the 7th and 9th navamsas; earth: 3rd and 5th; air: 6th and 8th; water: 1st and 3rd (as XALEN) | identical for the nine grahas (PyJHora does not check the lagna) |
| Pushkara bhaga | the 21st degree of fire signs, 14th of earth, 24th of air, 7th of water, counted as that degree (20–21° and so on) | identical. XALEN uses a per-sign table it attributes to Jataka Parijata; the element rule was taken because an independent implementation agrees with it exactly. |
| Mrityu bhaga | within 1° (XALEN's orb) of the commonly quoted degree for the planet and sign, Sun to Saturn | every placement PyJHora finds is found here; its orb is narrower, so Kaala flags 297 more. All 84 table cells are confirmed one by one (`reference/pyjhora_mrityu_cells.py`). XALEN's Moon row differs from the common one (it resembles the lagna row), so the common Moon row is used. The node and lagna rows vary between sources and are left out. |

## Other dashas (Chart page)

XALEN's `yogini.rs` and `ashtottari.rs`, with antardashas added. Both run from the natal Moon, with years of 365.25 days as for Vimshottari. Each antardasha takes its share in proportion (maha years × antar years ÷ the cycle), starting with the maha lord.

- **Yogini, a 36-year cycle.** The eight yoginis are Mangala (Moon, 1 year), Pingala (Sun, 2), Dhanya (Jupiter, 3), Bhramari (Mars, 4), Bhadrika (Mercury, 5), Ulka (Saturn, 6), Siddha (Venus, 7) and Sankata (Rahu, 8). The first is (birth nakshatra number + 3) mod 8, and its balance is the unrun part of the birth nakshatra.
- **Ashtottari, 108 years.** Sun 6, Moon 15, Mars 8, Mercury 17, Saturn 10, Jupiter 19, Rahu 12 and Venus 21 years. Each lord rules a group of nakshatras from Ardra, in groups of 4, 3, 4, 3, 3, 3, 4 and 3 (Abhijit dropped). The balance is the unrun part of the whole group, as in BPHS.
  - XALEN takes the balance from the birth nakshatra alone. That puts its dates years away from the group rule, so it is not followed.
  - BPHS applies Ashtottari when Rahu is in a kendra or trikona from the lagna lord, but not in the lagna. The card says so rather than deciding.
- **Against PyJHora (black box), ten fictional births over 108 years** (`test/ref_dashas.json`): maha and antar lords identical. Maha starts agree within 4 days and antar starts within 5. Two causes:
  - The balance at birth differs by up to about 3 days, and that gap stays roughly constant through the life.
  - PyJHora's years run 365.240–365.250 days against Kaala's 365.25, adding under a day over 108 years.

## Jaimini (Chart page)

XALEN's `jaimini.rs` set: chara karakas and arudha padas. `test/vedic_check.js` compares both with PyJHora (black box) on 1,000 random charts (`test/ref_jaimini.json`).

- **Chara karakas.** The planets rank by their degree within their sign, highest first: Atmakaraka, Amatyakaraka, Bhratrikaraka, Matrikaraka, (Pitrikaraka,) Putrakaraka, Gnatikaraka, Darakaraka.
  - Both schemes are shown. Jaimini's seven uses the Sun to Saturn, as XALEN does. Parashara's eight (BPHS) adds Rahu, counting its degree back from the end of its sign, as PyJHora does.
  - The eight match PyJHora exactly, and the seven keep the same order without Rahu.
- **Arudha padas A1 to A12.** Count from the house to its lord, then as far again. If that lands on the house itself or the 7th from it, the 10th from there is taken (BPHS; XALEN's rule).
  - A1 is the Arudha Lagna and A12 the Upapada.
  - Scorpio and Aquarius have a second lord in Jaimini (Ketu and Rahu). Which lord is stronger is judged differently across texts, so where the second lord gives another pada, both are shown.
  - PyJHora picks one by its own strength rule. In 835 of those padas it took the second lord, and its answer is always one of the two shown.
- **Not shown:** rashi drishti (sign aspects) is a fixed table rather than chart data. Chara dasha is not in XALEN's set.

## Varshaphala (Chart page)

The Tajaka year chart (Tajaka Neelakanthi).
- **The year starts** at the moment the Sun returns to its birth sidereal longitude, found by a Newton search on the Sun's position.
  - XALEN's `varshaphal.rs` instead adds mean tropical years, which it calls a coarse placeholder, so Kaala does not follow it.
  - Against PyJHora's `annual_chart` (Swiss Ephemeris, Lahiri) on the sample chart, ages 1 to 60, the start agrees within 37 s for 1991 to 2026 and 42 s to 2050. The year lagna matches for every year.
- **The chart is cast for where you live now.** The year chart traditionally uses the place where the native is at the return. PyJHora defaults to the birth place, which the test uses.
- **The Muntha** starts in the birth lagna and moves one sign per completed year. The card gives its house in the year chart and where its lord sits.
- **The Sudarshana chakra year** (XALEN's `sudarshana.rs`, which cites BPHS chapter 29): each year wakes the (completed years mod 12 + 1)th house from the lagna, the Moon and the Sun. A sign woken in two wheels marks the year. It is plain arithmetic, like the Muntha, which equals its lagna wheel.
- **Not computed:**
  - The year lord (Varsheshwara): Tajaka picks it from five office-bearers by Panchavargeeya strength. XALEN's year lord is the weekday ruler of its approximate return; PyJHora's `lord_of_the_year` fails for some years.
  - Tri-Pataki, Tajaka aspects and yogas (Ithasala and the rest), and sahams.

## Not implemented (yet)

These are the next Chart-page batches, each to be checked against an independent implementation:
- Shadbala.
- KP star and sub lords with Placidus cusps.
- Tajaka strength, year lord, yogas and sahams.

Also not implemented:
- Prashna (horary): it reads the chart of the moment a question is asked, so it would be a separate mode.
- Durmuhurta, Varjyam and Amrit Kalam: their tables vary between sources.
- **Panchaka.** XALEN's `(weekday + nakshatra) mod 9` is not the classical rule. The classical rule counts tithi, weekday, nakshatra and the rising sign, so it changes with each lagna through the day.
- Vimshopaka.
- Jaimini Chara dasha: a sign-based dasha whose rules vary between schools.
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
