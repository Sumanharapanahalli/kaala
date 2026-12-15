// Export every table and weight the engine scores with to docs/rules.json, so people and agents can read the
// model without parsing JavaScript. test/rules_check.js fails when the file is stale.
// Run inside node:20-slim with the repo at /app:  node /app/tools/export_rules.js
const fs = require('fs'), path = require('path');
const JE = require('../src/engine.js'), JV = require('../src/vedic.js'), M = JE.MODEL;

function rules() {
  const tithi = Array.from({ length: 30 }, (_, i) => ({ index: i + 1, name: M.tithiName(i), group: i === 29 ? 'Amavasya' : M.TITHI_GROUP[(i % 15) % 5],
    effects: Object.fromEntries(M.panchaRules('tithi', i)) }));
  const karana = Array.from({ length: 60 }, (_, i) => ({ index: i + 1, name: M.karanaName(i), effects: Object.fromEntries(M.panchaRules('karana', i)) }));
  const yoga = M.YOGA.map((name, i) => ({ index: i + 1, name, effects: Object.fromEntries(M.panchaRules('yoga', i)) }));
  return {
    about: 'Every table and weight the Kaala engine scores with. Generated from src/engine.js by tools/export_rules.js; do not edit by hand. Explained in docs/SCORING.md and docs/JYOTISH.md.',
    scoringVersion: JE.SCORING_VERSION,
    conventions: { zodiac: 'sidereal, Lahiri ayanamsha (cubic fitted to Swiss Ephemeris)', node: 'mean', houses: 'whole sign from the lagna',
      vimshottariYearDays: 365.25, horas: 'unequal: daytime/12 and night-time/12, Chaldean order from the weekday lord',
      wakingHours: M.WAKING, scoreRange: [5, 95], scoreStep: 5, neutral: 50 },
    areas: JE.CATS,
    houseWeights: M.HOUSE_WEIGHT,
    housePenalties: M.PENALTY,
    functionalNatureValues: M.NATURE,
    weights: { dashaLevel: M.DASHA_WEIGHT, slowPlanet: M.SLOW_WEIGHT, terms: M.W, activityKaraka: M.W_KARAKA },
    activities: JE.ACTS.map(a => ({ key: a.k, name: a.name, houses: a.houses, karakas: a.karakas,
      calibration: { rawMean: M.ACT_CAL[a.k][0], rawSd: M.ACT_CAL[a.k][1], targetSd: M.ACT_SD } })),
    activityMuhurtaRules: 'Moon nakshatra nature, tara, Chandrabala, Chandrashtama, Mars and Mercury state: actRule() in src/engine.js, tabled in docs/SCORING.md',
    panchanga: { tithi, karana: karana.filter(k => Object.keys(k.effects).length || k.index <= 8 || k.index >= 58), yoga,
      abhijitMuhurta: { definition: 'the 8th of the 15 daytime muhurtas', effects: Object.fromEntries(M.panchaRules('abhijit', 0)) } },
    nakshatras: JE.NAK_NAME.map((name, i) => ({ index: i + 1, name, nature: M.NAK_NATURE[i], natureMeaning: M.NATURE_EN[M.NAK_NATURE[i]], lord: M.DASHA_ORDER[i % 9] })),
    rashis: JE.RASHI_NAME,
    gochara: { favourableHousesFromMoonWithVedha: M.GOCHARA, noVedhaPairs: M.NO_VEDHA },
    specialAspects: M.ASPECTS,
    moon: { chandrabalaHousesFromNatalMoon: M.CHANDRABALA, taras: M.TARAS, goodTaras: M.GOOD_TARAS, weakTaras: M.WEAK_TARAS, chandrashtama: '8th sign from the natal Moon' },
    ashtakavarga: { kakshyaLords: M.KAKSHYA, binduHousesBy: M.BAV, totals: M.BAV_TOTALS },
    dayFrame: { weekdayLords: M.VARA, horaOrder: M.CHALDEAN, eighthOfDaytime: { rahuKalam: M.RK_PART, yamaganda: M.YAMA_PART, gulika: M.GULIKA_PART, index: 'Sunday first' } },
    vimshottari: { order: M.DASHA_ORDER, years: JE.DASHA_YEARS, levels: JE.DASHA_LEVELS },
    naturalFriendship: { note: '[friends, enemies]; the rest neutral (BPHS)', table: JE.NAT_FRIEND },
    divisionalCharts: { rules: 'Parashari (BPHS), table in docs/JYOTISH.md; code src/vedic.js varga()', charts: JV.VARGAS.map(([n, name, readFor]) => ({ n, name, readFor })) },
    ashtaKoota: { rules: 'North Indian Guna Milan; variants and differences from PyJHora in docs/JYOTISH.md; code src/vedic.js ashtaKoota()',
      kootas: JV.KOOTAS.map(([key, name, max, readFor]) => ({ key, name, max, readFor })), tables: JV.KOOTA_TABLES },
    jaimini: { rules: 'chara karakas by degree in sign (eight scheme: Rahu counted back from the end of its sign); arudha pada = as far from the lord as the lord is from the house, the 1st or 7th from the house becoming the 10th from there; Scorpio and Aquarius also with Ketu and Rahu as lord; code src/vedic.js',
      karakasEight: JV.charaKarakas({ points: Object.fromEntries(JV.POINTS.map(g => [g, { lon: 0, sign: 0 }])) }, true).map(k => k.karaka),
      padas: JV.arudhas({ points: Object.fromEntries(JV.POINTS.map(g => [g, { lon: 0, sign: 0 }])) }).map(a => `A${a.n} ${a.name}`) },
    sensitiveDegrees: { rules: 'Gandanta: within 3°20′ of 0°, 120°, 240°. Pushkara navamsa: fire 7th and 9th, earth 3rd and 5th, air 6th and 8th, water 1st and 3rd. Pushkara bhaga: the 21st degree of fire signs, 14th earth, 24th air, 7th water. Mrityu bhaga: within 1° of the commonly quoted table, Sun to Saturn. Code src/vedic.js degrees(); variants in docs/JYOTISH.md' },
    otherDashas: { rules: 'Yogini: Mangala (Moon) 1, Pingala (Sun) 2, Dhanya (Jupiter) 3, Bhramari (Mars) 4, Bhadrika (Mercury) 5, Ulka (Saturn) 6, Siddha (Venus) 7, Sankata (Rahu) 8 years; first = (nakshatra number + 3) mod 8. Ashtottari: Sun 6, Moon 15, Mars 8, Mercury 17, Saturn 10, Jupiter 19, Rahu 12, Venus 21 years; nakshatra groups of 4-3-4-3-3-3-4-3 from Ardra, balance over the group. Antars proportional from the maha lord; years of 365.25 days. Code src/vedic.js altDasha()' },
    varshaphala: { rules: 'year starts at the sidereal solar return (Newton search on the Sun); year chart cast for the current place; Muntha = birth lagna sign + completed years; year lord, Tajaka yogas and sahams not computed; code src/vedic.js varsha()' },
    yogasAndDoshas: { rules: 'XALEN\'s set by whole signs; notes and PyJHora differences in docs/JYOTISH.md; code src/vedic.js yogas()',
      list: JV.yogas({ points: Object.fromEntries(JV.POINTS.map(g => [g, { lon: 0, sign: 0 }])) }).map(({ key, name, kind, rule }) => ({ key, name: key === 'kala_sarpa' ? 'Kaal Sarp or Kaal Amrit' : name, kind, rule })) },
  };
}
module.exports = { rules, file: path.join(__dirname, '..', 'docs', 'rules.json') };
if (require.main === module) {
  fs.writeFileSync(module.exports.file, `${JSON.stringify(rules(), null, 1)}\n`);
  console.log(`wrote ${module.exports.file}`);
}
